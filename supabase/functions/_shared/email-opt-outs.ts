// Website email choices live in profiles_private.preferences:
// email_subscribed=false (the /unsubscribe page) stops every notification email,
// and notify_news / notify_updates / notify_tickets / notify_applications=false
// stop one kind. Every sender of those emails must honour them.
export type EmailKind = 'notify_news' | 'notify_updates' | 'notify_tickets' | 'notify_applications'

// deno-lint-ignore no-explicit-any
export async function optedOutUserIds(admin: any, kind?: EmailKind): Promise<Set<string>> {
  const filter = kind ? `preferences->>email_subscribed.eq.false,preferences->>${kind}.eq.false` : 'preferences->>email_subscribed.eq.false'
  const { data, error } = await admin.from('profiles_private').select('user_id').or(filter)
  if (error) throw new Error('Could not check email preferences')
  return new Set((data ?? []).map((r: { user_id: string }) => r.user_id))
}

// deno-lint-ignore no-explicit-any
export async function memberAllowsEmail(admin: any, userId: string, kind: EmailKind): Promise<boolean> {
  const { data, error } = await admin.from('profiles_private').select('preferences').eq('user_id', userId).maybeSingle()
  if (error) return false
  const p = (data?.preferences ?? {}) as Record<string, unknown>
  return p.email_subscribed !== false && p[kind] !== false
}

// deno-lint-ignore no-explicit-any
export async function emailAllows(admin: any, email: string, kind: EmailKind): Promise<boolean> {
  const wanted = email.trim().toLowerCase()
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) return false
    const users = data?.users ?? []
    const u = users.find((x: { email?: string }) => x.email?.toLowerCase() === wanted)
    if (u) return memberAllowsEmail(admin, u.id, kind)
    if (users.length < 1000) break
  }
  return true // not a site account: no saved choice to honour
}
