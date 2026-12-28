export const DUPEH_SERVICE_KEY = "dupeh";
export const DUPEH_SERVER = "dupeh.minehut.gg";
export const DUPEH_SERVICE = { key: DUPEH_SERVICE_KEY, name: "DupeH", desc: DUPEH_SERVER, url: "https://wardenhq.xyz/dupeh/status" };

export function withDupeHService<T extends { key: string }>(services: T[]): (T | typeof DUPEH_SERVICE)[] {
  return services.some(service => service.key === DUPEH_SERVICE_KEY) ? services : [...services, DUPEH_SERVICE];
}

export type DupeHCheck = { checked_at: string; is_up: boolean; latency_ms: number | null };
export function dupeHCurrentStatus(check: DupeHCheck | undefined, hasIncident: boolean, now = Date.now()): "Operational" | "Offline" | "Status unknown" {
  if (!check || !Number.isFinite(Date.parse(check.checked_at)) || now - Date.parse(check.checked_at) > 15 * 60_000 || Date.parse(check.checked_at) > now + 60_000) return "Status unknown";
  return hasIncident || !check.is_up ? "Offline" : "Operational";
}

export function dupeHUptime(rows: { service_key: string; total_checks: number | string; up_checks: number | string }[]): number | null {
  const own = rows.filter(row => row.service_key === DUPEH_SERVICE_KEY);
  const total = own.reduce((sum, row) => sum + Number(row.total_checks), 0);
  return total ? 100 * own.reduce((sum, row) => sum + Number(row.up_checks), 0) / total : null;
}
