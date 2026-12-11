// Members who unsubscribed on the website (/unsubscribe or Profile) have
// preferences.email_subscribed = false; bulk senders must skip them.
// deno-lint-ignore no-explicit-any
export async function optedOutUserIds(admin: any): Promise<Set<string>> {
  const { data, error } = await admin.from('profiles_private').select('user_id').eq('preferences->>email_subscribed', 'false')
  if (error) throw new Error('Could not check email preferences')
  return new Set((data ?? []).map((r: { user_id: string }) => r.user_id))
}
