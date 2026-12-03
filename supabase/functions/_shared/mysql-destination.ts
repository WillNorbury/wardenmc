import ipaddr from 'npm:ipaddr.js@2.2.0'

export function publicMysqlAddress(address: string): boolean {
  try {
    let parsed = ipaddr.parse(address)
    if (parsed.kind() === 'ipv6' && (parsed as ipaddr.IPv6).isIPv4MappedAddress()) parsed = (parsed as ipaddr.IPv6).toIPv4Address()
    return parsed.range() === 'unicast'
  } catch { return false }
}

/** Resolve once and connect to that address, preventing DNS rebinding. */
export async function resolveMysqlDestination(host: string, port: number): Promise<string> {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid database port')
  const normalized = host.trim().replace(/^\[|\]$/g, '')
  if (ipaddr.isValid(normalized)) {
    if (!publicMysqlAddress(normalized)) throw new Error('Database address must be public')
    return normalized
  }
  if (!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i.test(normalized) || normalized.length > 253) throw new Error('Invalid database host')
  const results = await Promise.allSettled([Deno.resolveDns(normalized, 'A'), Deno.resolveDns(normalized, 'AAAA')])
  const addresses = results.flatMap(result => result.status === 'fulfilled' ? result.value : [])
  if (!addresses.length || addresses.some(address => !publicMysqlAddress(address))) throw new Error('Database address must resolve only to public addresses')
  return addresses[0];
}