export function punishmentFailure(error: unknown, isPublicLookup: boolean) {
  const e = error && typeof error === 'object' ? error as { code?: string; message?: string } : {}
  const unavailable = /ER_ACCESS_DENIED_ERROR|ER_DBACCESS_DENIED_ERROR|ECONNREFUSED|ETIMEDOUT|EHOSTUNREACH|ENOTFOUND/.test(e.code ?? '') || /connect|timeout|access denied|not configured/i.test(e.message ?? '')
  if (unavailable && isPublicLookup) return {
    status: 200,
    body: { unavailable: true, error: 'Punishment history is temporarily unavailable. Please try again later.', player: { uuid: null, username: null }, counts: { bans: 0, mutes: 0, kicks: 0, warnings: 0 }, bans: [], mutes: [], kicks: [], warnings: [] },
  }
  return { status: unavailable ? 503 : 500, body: { error: unavailable ? 'Punishment database unavailable. Check the saved LiteBans connection and database access.' : 'Punishment lookup failed. Please try again later.' } }
}