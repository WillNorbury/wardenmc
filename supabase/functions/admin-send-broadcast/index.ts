import { optedOutUserIds } from '../_shared/email-opt-outs.ts'
import { createClient } from 'npm:@supabase/supabase-js@2.108.2'
import { scrubEmails } from '../_shared/mask-email.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

type Category = 'all' | 'admins' | 'owners' | 'subscribers' | 'test'

// Build the canonical RFC 5322 "Display <email>" string.
const formatFrom = (email: string, displayName: string | null) => {
  const e = (email ?? '').trim()
  const dn = (displayName ?? '').trim()
  if (!dn) return e
  const needsQuote = /[",@<>()\[\]:;\\]/.test(dn)
  const safeDn = needsQuote ? `"${dn.replace(/"/g, '\\"')}"` : dn
  return `${safeDn} <${e}>`
}

// The email service's own reason (for example a rate limit) lives in the
// response body; the thrown error's message is only a generic status line.
const describeInvokeError = async (error: any): Promise<string> => {
  const context = error?.context
  if (context instanceof Response) {
    try {
      const body = await context.json()
      const reason = body?.error ?? body?.reason ?? body?.message
      if (typeof reason === 'string' && reason.trim()) return reason.trim()
    } catch (_) { /* the body was not JSON */ }
  }
  return typeof error?.message === 'string' && error.message.trim() ? error.message : 'Send failed'
}

// Addresses of confirmed site accounts. Direct sends and BCC copies may only
// target these, so the app never mails an outsider from the brand's domain.
const listConfirmedAccountEmails = async (admin: any): Promise<Set<string>> => {
  const known = new Set<string>()
  let page = 1
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) throw new Error(String(error.message ?? 'Could not load site accounts'))
    const users = data?.users ?? []
    for (const u of users) if (u.email && u.email_confirmed_at) known.add(String(u.email).toLowerCase())
    if (users.length < 1000 || ++page > 50) break
  }
  return known
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
    const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const ANON_KEY =
      Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY')!

    const auth = req.headers.get('Authorization') ?? ''
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: auth } },
    })
    const { data: userData } = await userClient.auth.getUser()
    if (!userData?.user) return json({ ok: false, error: 'Unauthorized' }, 401)

    const { data: roleRows } = await userClient
      .from('user_roles')
      .select('role')
      .eq('user_id', userData.user.id)
      .in('role', ['admin', 'owner'])
    const roles = (roleRows ?? []).map((r) => r.role)
    const isAdmin = roles.includes('admin') || roles.includes('owner')
    const isOwner = roles.includes('owner')
    if (!isAdmin) return json({ ok: false, error: 'Forbidden — admin only' }, 403)

    const body = await req.json().catch(() => ({} as any))
    const subject = String(body?.subject ?? '').trim()
    const message = String(body?.message ?? '').trim()
    const category = String(body?.category ?? 'all') as Category
    const mode = body?.mode ?? 'send'
    if (!['send', 'gmail-draft'].includes(mode)) return json({ ok: false, error: 'Invalid mode' }, 400)
    if (mode === 'gmail-draft') {
      if (category !== 'all') return json({ ok: false, error: 'Gmail drafts support All Users only' }, 400)
      // Reuse the exact-account owner guard: general admins must never export member emails.
      const { error } = await userClient.rpc('owner_list_user_emails')
      if (error) return json({ ok: false, error: 'Only the site owner can open drafts containing member emails' }, 403)
    }
    const from = typeof body?.from === 'string' ? body.from.trim() : undefined
    const testEmail =
      typeof body?.testEmail === 'string' && body.testEmail.trim()
        ? body.testEmail.trim().toLowerCase()
        : undefined
    const emailRe0 = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    const bccRaw = Array.isArray(body?.bcc)
      ? body.bcc
      : typeof body?.bcc === 'string'
        ? String(body.bcc).split(/[,\s;]+/)
        : []
    const bccList = [
      ...new Set(
        bccRaw
          .map((e: unknown) => String(e ?? '').trim().toLowerCase())
          .filter((e: string) => e.length > 0)
      ),
    ] as string[]
    if (bccList.length > 20) return json({ ok: false, error: 'too many BCC addresses (max 20)' }, 400)
    const badBcc = bccList.find((e) => !emailRe0.test(e))
    if (badBcc) return json({ ok: false, error: `invalid BCC address: ${badBcc}` }, 400)

    if (!subject || subject.length > 200) return json({ ok: false, error: 'subject required (<=200 chars)' }, 400)
    if (!message || message.length > 10000) return json({ ok: false, error: 'message required (<=10000 chars)' }, 400)
    if (!['all', 'admins', 'owners', 'subscribers', 'test'].includes(category))
      return json({ ok: false, error: 'invalid category' }, 400)

    // Owner-only categories
    if ((category === 'owners' || category === 'admins') && !isOwner) {
      return json({ ok: false, error: 'Forbidden — owner only category' }, 403)
    }
    const extractEmail = (s: string) => {
      const m = s.match(/<([^>]+)>/)
      return (m ? m[1] : s).trim().toLowerCase()
    }

    const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { persistSession: false },
    })

    // Load active allowed sender addresses from DB
    const { data: allowedRows } = await admin
      .from('allowed_from_addresses')
      .select('email,display_name,active')
      .eq('active', true)
    const allowedList = (allowedRows ?? []).map((r: any) => ({
      email: String(r.email).toLowerCase(),
      canonical: formatFrom(r.email, r.display_name),
    }))

    let effectiveFrom = from
    if (from) {
      const inEmail = extractEmail(from)
      const matched = allowedList.find((a) => a.email === inEmail)
      if (!matched) return json({ ok: false, error: 'invalid from address' }, 400)
      effectiveFrom = matched.canonical
    } else if (allowedList.length > 0) {
      effectiveFrom = allowedList[0].canonical
    }



    // Build recipient list
    let list: string[] = []

    if (category === 'test') {
      if (!testEmail) return json({ ok: false, error: 'testEmail required for test category' }, 400)
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRe.test(testEmail)) return json({ ok: false, error: 'invalid testEmail' }, 400)
      let accounts: Set<string>
      try {
        accounts = await listConfirmedAccountEmails(admin)
      } catch (e) {
        return json({ ok: false, error: (e as Error).message }, 500)
      }
      if (!accounts.has(testEmail))
        return json({ ok: false, error: `That address is not a confirmed site account: ${testEmail}` }, 400)
      list = [testEmail]
    } else if (category === 'owners' || category === 'admins') {
      const targetRoles = category === 'owners' ? ['owner'] : ['admin', 'owner']
      const { data: rows, error } = await admin
        .from('user_roles')
        .select('user_id')
        .in('role', targetRoles)
      if (error) return json({ ok: false, error: error.message }, 500)
      const ids = [...new Set((rows ?? []).map((r: any) => r.user_id))]
      const emails = new Set<string>()
      const optedOut = await optedOutUserIds(admin)
      // Batch lookup via listUsers
      let page = 1
      const perPage = 1000
      while (true) {
        const { data, error: e2 } = await admin.auth.admin.listUsers({ page, perPage })
        if (e2) return json({ ok: false, error: e2.message }, 500)
        const users = data?.users ?? []
        for (const u of users) {
          if (u.email && u.email_confirmed_at && !optedOut.has(u.id) && ids.includes(u.id)) {
            emails.add(u.email.toLowerCase())
          }
        }
        if (users.length < perPage) break
        page += 1
        if (page > 50) break
      }
      list = [...emails]
    } else {
      // all / subscribers => every confirmed user (we don't track a separate subscribers list)
      const emails = new Set<string>()
      const optedOut = await optedOutUserIds(admin)
      let page = 1
      const perPage = 1000
      while (true) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage })
        if (error) return json({ ok: false, error: error.message }, 500)
        const users = data?.users ?? []
        for (const u of users) {
          if (u.email && u.email_confirmed_at && !optedOut.has(u.id)) emails.add(u.email.toLowerCase())
        }
        if (users.length < perPage) break
        page += 1
        if (page > 50) break
      }
      list = [...emails]
    }

    // BCC recipients get their own hidden copy — restricted to confirmed site accounts
    if (bccList.length > 0) {
      let known: Set<string>
      try {
        known = await listConfirmedAccountEmails(admin)
      } catch (_) {
        return json({ ok: false, error: 'Could not verify BCC recipients' }, 500)
      }
      const unknown = bccList.find((e) => !known.has(e))
      if (unknown) return json({ ok: false, error: `BCC address is not a registered account: ${unknown}` }, 400)
      list = [...new Set([...list, ...bccList])]
    }

    // Drop suppressed
    if (list.length > 0) {
      const { data: suppressed, error: suppressionError } = await admin.from('suppressed_emails').select('email')
      if (suppressionError) return json({ ok: false, error: 'Could not check email suppression' }, 500)
      for (const r of suppressed ?? []) {
        if (r?.email) {
          const idx = list.indexOf(String(r.email).toLowerCase())
          if (idx >= 0) list.splice(idx, 1)
        }
      }
    }

    if (mode === 'gmail-draft') return json({ ok: true, recipients: list, total: list.length })

    if (list.length === 0) return json({ ok: true, queued: 0, total: 0, message: 'No recipients' })

    const categoryLabel =
      category === 'owners' ? 'Owner Only'
        : category === 'admins' ? 'Admins'
        : category === 'test' ? 'Direct'
        : 'All Users'

    const fromAddress = effectiveFrom ?? 'Warden Network <noreply@warden.rip>'
    const stamp = Date.now()

    let queued = 0
    const errors: string[] = []
    for (const email of list) {
      try {
        const { error } = await admin.functions.invoke('send-app-email', {
          body: {
            templateName: 'admin-broadcast',
            recipientEmail: email,
            idempotencyKey: `broadcast-${stamp}-${email}`,
            from: fromAddress,
            templateData: {
              subject,
              message,
              category: categoryLabel,
              siteName: 'Warden Network',
            },
          },
        })
        if (error) errors.push(scrubEmails(`${email}: ${await describeInvokeError(error)}`))
        else queued += 1
      } catch (e) {
        errors.push(scrubEmails(`${email}: ${(e as Error).message}`))
      }
    }

    // Audit log
    try {
      await admin.from('admin_broadcast_logs').insert({
        sender_id: userData.user.id,
        category: categoryLabel,
        from_address: fromAddress,
        subject,
        message_preview: message.slice(0, 500),
        total_recipients: list.length,
        queued_count: queued,
        failed_count: errors.length,
        test_email: testEmail ?? null,
      })
    } catch (_) { /* non-fatal */ }

    return json({
      ok: true,
      total: list.length,
      queued,
      failed: errors.length,
      errors: errors.slice(0, 10),
      category: categoryLabel,
    })
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 500)
  }
})
