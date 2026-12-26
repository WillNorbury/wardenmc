import { createClient } from 'npm:@supabase/supabase-js@2.108.2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3'
import { publishedChangelogNumber } from '../_shared/changelog-links.ts'
import { sendChangelogEmbed } from '../_shared/changelog-discord.ts'

const Body = z.union([
  z.object({ entryId: z.string().uuid() }).strict(),
  z.object({ backfill: z.literal(true), limit: z.number().int().min(1).max(20).default(20) }).strict(),
])
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const url = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const anonKey = Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY')
    const webhook = Deno.env.get('CHANGELOG_DISCORD_WEBHOOK_URL')
    if (!url || !serviceKey || !anonKey || !webhook) return json({ error: 'Discord delivery is not configured' }, 500)
    const authorization = req.headers.get('Authorization') ?? ''
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : ''
    if (!token) return json({ error: 'Unauthorized' }, 401)
    if (token !== serviceKey) {
      const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } })
      const { data: auth, error } = await userClient.auth.getUser()
      if (error || !auth.user) return json({ error: 'Unauthorized' }, 401)
      const [{ data: roles }, { data: custom }] = await Promise.all([
        userClient.from('user_roles').select('role').eq('user_id', auth.user.id).in('role', ['admin', 'owner', 'star']).limit(1),
        userClient.from('user_custom_roles').select('role_key').eq('user_id', auth.user.id).eq('role_key', 'founder').limit(1),
      ])
      if (!roles?.length && !custom?.length) return json({ error: 'Forbidden' }, 403)
    }
    const parsed = Body.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return json({ error: 'Provide a valid entryId or backfill request' }, 400)
    const input = parsed.data
    const admin = createClient(url, serviceKey, { auth: { persistSession: false } })
    let query = admin.from('changelog_entries').select('id,title,content,category,version,entry_date,created_at,published,discord_posted_at')
    if ('entryId' in input) query = query.eq('id', input.entryId)
    else query = query.eq('published', true).is('discord_posted_at', null).order('entry_date', { ascending: true }).order('created_at', { ascending: true }).limit(input.limit)
    const { data: entries, error } = await query
    if (error) return json({ error: 'Could not load changelogs' }, 500)
    if ('entryId' in input && !entries?.length) return json({ error: 'Entry not found' }, 404)
    let sent = 0, skipped = 0
    const messages: string[] = []
    for (const entry of entries ?? []) {
      if (!entry.published || entry.discord_posted_at) { skipped++; continue }
      const claim = new Date().toISOString()
      const stale = new Date(Date.now() - 5 * 60 * 1000).toISOString()
      const { data: claimed, error: claimError } = await admin.from('changelog_entries').update({ discord_webhook_claimed_at: claim }).eq('id', entry.id).eq('published', true).is('discord_posted_at', null).or(`discord_webhook_claimed_at.is.null,discord_webhook_claimed_at.lt.${stale}`).select('id').maybeSingle()
      if (claimError) return json({ ok: false, sent, error: 'Could not reserve delivery' }, 500)
      if (!claimed) { skipped++; continue }
      let messageId: string
      try {
        messageId = await sendChangelogEmbed(webhook, { ...entry, update_number: await publishedChangelogNumber(admin, entry) })
      } catch (error) {
        await admin.from('changelog_entries').update({ discord_webhook_claimed_at: null }).eq('id', entry.id).eq('discord_webhook_claimed_at', claim)
        return json({ ok: false, sent, error: error instanceof Error ? error.message : 'Discord delivery failed' }, 502)
      }
      const { error: saved } = await admin.from('changelog_entries').update({ discord_posted_at: new Date().toISOString(), discord_webhook_claimed_at: null }).eq('id', entry.id).eq('discord_webhook_claimed_at', claim)
      if (saved) return json({ ok: false, sent, error: 'Discord received the message, but delivery recording failed' }, 500)
      messages.push(messageId)
      sent++
      if ('backfill' in input) await new Promise(resolve => setTimeout(resolve, 600))
    }
    const { count } = await admin.from('changelog_entries').select('id', { count: 'exact', head: true }).eq('published', true).is('discord_posted_at', null)
    return json({ ok: true, sent, skipped, remaining: count, messageIds: messages })
  } catch {
    return json({ ok: false, error: 'Discord delivery could not be completed' }, 500)
  }
})
