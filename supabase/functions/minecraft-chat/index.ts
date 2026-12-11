// Website ↔ Discord bridge for Minecraft chats. Discord ↔ game is handled by the servers' own bridge plugin.
// GET  ?chat=<slug>         -> recent messages (public, cached ~1s to protect Discord rate limits)
// POST {chat, message}      -> signed-in member with a linked Minecraft name posts into the Discord channel
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { getDiscordBotToken } from '../_shared/discord-token.ts'
import { cleanOutgoing, formatOutgoing, toChatMessages } from './format.ts'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
let TOKEN = ''
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

async function channelFor(slug: string | null) {
  if (!slug || !/^[a-z0-9-]{1,40}$/.test(slug)) return null
  const { data } = await admin.from('minecraft_chat_channels').select('id, discord_channel_id').eq('slug', slug).eq('enabled', true).maybeSingle()
  return data
}

async function fetchMessages(ch: { id: string; discord_channel_id: string }, force = false) {
  if (!force) {
    const { data } = await admin.from('minecraft_chat_cache').select('messages, fetched_at').eq('channel_id', ch.id).maybeSingle()
    if (data && Date.now() - new Date(data.fetched_at).getTime() < 1000) return data.messages
  }
  const r = await fetch(`https://discord.com/api/v10/channels/${ch.discord_channel_id}/messages?limit=50`, { headers: { Authorization: `Bot ${TOKEN}` } })
  if (!r.ok) throw new Error(r.status === 401 ? 'The saved Discord bot token was rejected' : r.status === 403 || r.status === 404 ? 'WardenBot cannot read that Discord channel' : `Discord returned ${r.status}`)
  const messages = toChatMessages(await r.json())
  await admin.from('minecraft_chat_cache').upsert({ channel_id: ch.id, messages, fetched_at: new Date().toISOString() })
  return messages
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  TOKEN = (await getDiscordBotToken()) ?? ''
  if (!TOKEN) return json({ error: 'The Discord bot is not configured' }, 503)
  try {
    if (req.method === 'GET') {
      const ch = await channelFor(new URL(req.url).searchParams.get('chat'))
      if (!ch) return json({ error: 'Unknown chat' }, 404)
      return json({ messages: await fetchMessages(ch) })
    }
    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '')
    const { data: u } = await admin.auth.getUser(jwt)
    if (!u?.user) return json({ error: 'Sign in to chat' }, 401)
    let body: any = {}
    try { body = await req.json() } catch { /* empty */ }
    const ch = await channelFor(typeof body.chat === 'string' ? body.chat : null)
    if (!ch) return json({ error: 'Unknown chat' }, 404)
    const msg = cleanOutgoing(body.message)
    if (!msg.ok) return json({ error: msg.error }, 400)

    const { data: profile } = await admin.from('profiles').select('mc_username').eq('id', u.user.id).maybeSingle()
    const mc = profile?.mc_username
    if (!mc || !/^[A-Za-z0-9_]{3,16}$/.test(mc)) return json({ error: 'Link your Minecraft account in your dashboard to chat' }, 403)

    const since = new Date(Date.now() - 3000).toISOString()
    const { count } = await admin.from('minecraft_chat_sends').select('id', { count: 'exact', head: true }).eq('user_id', u.user.id).gte('created_at', since)
    if ((count ?? 0) > 0) return json({ error: 'You are sending messages too fast' }, 429)
    await admin.from('minecraft_chat_sends').insert({ user_id: u.user.id, channel_id: ch.id })

    const r = await fetch(`https://discord.com/api/v10/channels/${ch.discord_channel_id}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bot ${TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: formatOutgoing(mc, msg.text), allowed_mentions: { parse: [] } }),
    })
    if (!r.ok) return json({ error: r.status === 403 ? 'WardenBot cannot post in that Discord channel' : `Discord returned ${r.status}` }, 502)
    return json({ ok: true, messages: await fetchMessages(ch, true) })
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Chat failed' }, 502)
  }
})
