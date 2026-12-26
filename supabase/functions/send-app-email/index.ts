import { emailAllows } from '../_shared/email-opt-outs.ts'
import { APPLICATION_ALERT_EMAIL_ACCOUNT_IDS } from '../_shared/application-alert-recipients.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { EmailAPIError } from 'npm:@lovable.dev/email-js@0.1.0'
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts'

// Sends an app email through Lovable's managed email API.
// Suppression, retries, rate limits and unsubscribe are handled by Lovable.
//
// Auth note: verify_jwt = true in config.toml, so Supabase's gateway validates
// the caller's JWT before the request reaches this code.

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing required environment variables')
    return new Response(JSON.stringify({ error: 'Server configuration error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  let templateName: string
  let recipientEmail: string
  let idempotencyKey: string
  let templateData: Record<string, any> = {}
  let fromOverride: string | undefined
  let subjectOverride: string | undefined
  let bodyHtmlOverride: string | undefined
  let bodyTextOverride: string | undefined

  try {
    const body = await req.json()
    templateName = body.templateName || body.template_name
    recipientEmail = body.recipientEmail || body.recipient_email
    idempotencyKey = body.idempotencyKey || body.idempotency_key || crypto.randomUUID()
    if (body.templateData && typeof body.templateData === 'object') {
      templateData = body.templateData
    }
    if (typeof body.from === 'string' && body.from.trim()) fromOverride = body.from.trim()
    if (typeof body.subjectOverride === 'string' && body.subjectOverride.trim()) {
      subjectOverride = body.subjectOverride.trim()
    }
    if (typeof body.bodyHtmlOverride === 'string' && body.bodyHtmlOverride.trim()) {
      bodyHtmlOverride = body.bodyHtmlOverride
    }
    if (typeof body.bodyTextOverride === 'string' && body.bodyTextOverride.trim()) {
      bodyTextOverride = body.bodyTextOverride
    }
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON in request body' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  if (!templateName) {
    return new Response(JSON.stringify({ error: 'templateName is required' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  // ---------------------------------------------------------------------
  // Authorization.
  // Internal (service-role) callers and staff may send anything.
  // Everyone else may only trigger a small set of transactional templates.
  // Client-supplied subject/body/from overrides are ignored for them, and
  // the recipient is derived server-side (account email, fixed staff inbox,
  // or the contact address on a verified ban appeal row).
  // ---------------------------------------------------------------------
  const SELF_TEMPLATES = new Set([
    'order-confirmation',
    'application-received',
  ])
  // Templates that always go to the site's own staff inbox — the client
  // never chooses the recipient for these.
  const STAFF_INBOX_TEMPLATES = new Set([
    'ban-appeal-admin',
    'application-admin',
    'report-admin',
  ])
  // Staff may reply to the address supplied on a contact message or appeal,
  // including guests who do not have a site account.
  const STAFF_EXTERNAL_RECIPIENT_TEMPLATES = new Set([
    'contact-reply',
    'ban-appeal-status',
  ])
  // Ban appeals may be filed without an account, so these two are reachable
  // by anonymous callers, but only when a matching appeal row exists.
  const APPEAL_TEMPLATES = new Set([
    'ban-appeal-received',
    'ban-appeal-admin',
  ])
  // Free-text broadcasts only go out through the audited broadcast sender,
  // which calls this function with the project's own key.
  const INTERNAL_ONLY_TEMPLATES = new Set(['admin-broadcast'])
  // Server-side From addresses, so callers never need to pass `from`.
  const TEMPLATE_FROM: Record<string, string> = {
    'application-received': 'Warden Network Applications <applications@warden.rip>',
    'application-admin': 'Warden Network Applications <applications@warden.rip>',
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!token) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  let callerRole = ''
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    callerRole = typeof payload?.role === 'string' ? payload.role : ''
  } catch {
    callerRole = ''
  }

  // Internal callers (other edge functions such as notify-changelog, uptime-check
  // and notify-post) present the project's own key. Newer API keys are not JWTs,
  // so the role claim above cannot see them; an exact key match is the same
  // level of trust and is what lets those server-side sends through.
  const isInternalCaller = !!supabaseServiceKey && token === supabaseServiceKey

  const forbidden = () =>
    new Response(JSON.stringify({ error: 'forbidden' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  // Confirms an appeal matching the supplied details was really filed here.
  const findRecentAppeal = async (username: unknown, callerId: string) => {
    if (typeof username !== 'string' || !username.trim()) return null
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString()
    const { data } = await supabase
      .from('ban_appeals')
      .select('id, email, minecraft_username, created_at')
      .eq('minecraft_username', username.trim())
      .eq('user_id', callerId)
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    return data ?? null
  }

  // Any signed-in person choosing the recipient, staff included, leaves only a masked address behind.
  let callerChoseRecipient = false
  if (!isInternalCaller && callerRole !== 'service_role') {
    callerChoseRecipient = true
    if (INTERNAL_ONLY_TEMPLATES.has(templateName)) return forbidden()
    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: userData } = await userClient.auth.getUser()
    const caller = userData?.user

    const { data: isAdmin } = caller
      ? await userClient.rpc('is_current_user_admin')
      : { data: false }

    if (!isAdmin) {
      // Untrusted caller: never honour client-supplied content overrides.
      subjectOverride = undefined
      bodyHtmlOverride = undefined
      bodyTextOverride = undefined
      fromOverride = TEMPLATE_FROM[templateName]

      if (APPEAL_TEMPLATES.has(templateName)) {
        if (!caller) return forbidden()
        const appeal = await findRecentAppeal(templateData?.minecraftUsername, caller.id)
        if (!appeal) return forbidden()
        recipientEmail = templateName === 'ban-appeal-admin' ? '' : (appeal.email ?? '')
        if (!recipientEmail && templateName === 'ban-appeal-received') return forbidden()
      } else if (!caller) {
        return new Response(JSON.stringify({ error: 'unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      } else if (STAFF_INBOX_TEMPLATES.has(templateName)) {
        // Fixed internal recipient — ignore anything the client supplied.
        recipientEmail = ''
      } else if (SELF_TEMPLATES.has(templateName)) {
        if (!caller.email) return forbidden()
        recipientEmail = caller.email
      } else {
        return forbidden()
      }
    } else {
      // Staff sends use the template's own wording and sender. Except for
      // replies to a supplied contact or appeal address, recipients must be
      // confirmed accounts on this site (or the fixed staff inbox).
      subjectOverride = undefined
      bodyHtmlOverride = undefined
      bodyTextOverride = undefined
      fromOverride = TEMPLATE_FROM[templateName] ?? fromOverride
      const wanted = String(recipientEmail ?? '').trim().toLowerCase()
      let storedExternal = false
      if (STAFF_EXTERNAL_RECIPIENT_TEMPLATES.has(templateName) && wanted) {
        // Replies may only go to an address someone actually wrote in from.
        const table = templateName === 'contact-reply' ? 'contact_messages' : 'ban_appeals'
        const { data: match } = await supabase.from(table).select('id').ilike('email', wanted.replace(/[\\%_]/g, (c) => '\\' + c)).limit(1)
        storedExternal = (match?.length ?? 0) > 0
      }
      if (!STAFF_INBOX_TEMPLATES.has(templateName) && !storedExternal) {
        if (!wanted) return forbidden()
        let found = false
        for (let page = 1; page <= 50 && !found; page++) {
          const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 })
          if (error) return forbidden()
          const users = data?.users ?? []
          found = users.some((u) => u.email?.toLowerCase() === wanted && !!u.email_confirmed_at)
          if (users.length < 1000) break
        }
        if (!found) return forbidden()
      }
    }
  }

  const maskEmail = (email: string) => {
    const [local, domain] = String(email ?? '').split('@')
    return local && domain ? `${local.slice(0, 1)}***@${domain}` : ''
  }
  const loggedEmail = (email: string) => (callerChoseRecipient ? maskEmail(email) : email)
  // Keep a member's address out of stored and printed error text too.
  const scrub = (text: string) =>
    callerChoseRecipient ? text.replace(/[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+/g, '[email]') : text
  const log = async (status: string, errorMessage?: string) => {
    const { error } = await supabase.from('email_send_log').insert({
      template_name: templateName,
      recipient_email: loggedEmail(recipientEmail ?? ''),
      status,
      error_message: errorMessage ? scrub(errorMessage) : null,
    })
    if (error) console.error('Failed to write email_send_log row', error)
  }

  // Honour the recipient's website email choices for member notifications.
  const KIND: Record<string, 'notify_tickets' | 'notify_applications'> = { 'ticket-reply': 'notify_tickets', 'application-status': 'notify_applications' }
  if (KIND[templateName] && recipientEmail && !(await emailAllows(supabase, recipientEmail, KIND[templateName]))) {
    await log('suppressed', 'Recipient turned off these emails')
    return new Response(JSON.stringify({ success: true, skipped: true, reason: 'recipient_opted_out' }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }

  // Some application types also email named reviewers. The accounts are fixed
  // server-side and only used when such an application was really just filed.
  if (templateName === 'application-admin') {
    const appType = String(templateData?.applicationType ?? '')
    const accountIds = APPLICATION_ALERT_EMAIL_ACCOUNT_IDS[appType] ?? []
    if (accountIds.length > 0) {
      const since = new Date(Date.now() - 15 * 60 * 1000).toISOString()
      const { data: recent } = await supabase.from('applications').select('id').eq('type', appType).gte('created_at', since).limit(1)
      if (recent?.length) {
        const inbox = (Deno.env.get('ALERT_EMAIL') ?? '').trim().toLowerCase()
        for (const accountId of accountIds) {
          try {
            const { data } = await supabase.auth.admin.getUserById(accountId)
            const email = data?.user?.email
            if (!email || !data.user.email_confirmed_at || email.toLowerCase() === inbox) continue
            const extra = await sendTemplateEmail(templateName, email, {
              templateData,
              idempotencyKey: idempotencyKey ? `${idempotencyKey}-${accountId}` : undefined,
              from: fromOverride,
            })
            const { error: logErr } = await supabase.from('email_send_log').insert({ template_name: templateName, recipient_email: loggedEmail(email), status: extra.sent ? 'sent' : 'suppressed' })
            if (logErr) console.error('Failed to write email_send_log row', logErr)
          } catch (e) {
            console.error('Extra application reviewer email failed', { accountId, message: scrub(e instanceof Error ? e.message : String(e)) })
          }
        }
      }
    }
  }

  try {
    const result = await sendTemplateEmail(templateName, recipientEmail, {
      templateData,
      idempotencyKey,
      from: fromOverride,
      subjectOverride,
      htmlOverride: bodyHtmlOverride,
      textOverride: bodyTextOverride,
    })

    if (!result.sent) {
      await log('suppressed')
      console.log('Email suppressed', { templateName })
      return new Response(
        JSON.stringify({ success: false, reason: 'email_suppressed' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    await log('sent')
    return new Response(JSON.stringify({ success: true, sent: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    const message = scrub(error instanceof Error ? error.message : String(error))
    const code = error instanceof EmailAPIError ? error.code : undefined
    console.error('Failed to send app email', { templateName, code, message })

    // Rate limit: report it as a normal outcome (with the wait time) so bulk
    // callers can pace themselves and retry instead of counting a failure.
    if (error instanceof EmailAPIError && error.status === 429) {
      const retryAfterSeconds = (error as { retryAfterSeconds?: number }).retryAfterSeconds ?? 60
      await log('rate_limited', message.slice(0, 500))
      return new Response(
        JSON.stringify({ success: false, reason: 'rate_limited', retryAfterSeconds }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    await log('failed', message.slice(0, 500))

    const notFound = message.includes('not found. Available:')
    return new Response(JSON.stringify({ error: message, code }), {
      status: notFound ? 404 : 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
