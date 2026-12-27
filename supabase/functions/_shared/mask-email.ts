// Staff screens and stored error text only ever carry a masked address.
// Matches the database's `recipient_masked` columns: "alex@x.com" → "a***@x.com".
export function maskEmail(email: string): string {
  const [local, domain] = String(email ?? "").split("@");
  return local && domain ? `${local.slice(0, 1)}***@${domain}` : "";
}

export function scrubEmails(text: string): string {
  return String(text ?? "").replace(/[^\s@<>"':]+@[^\s@<>"':]+\.[^\s@<>"':]+/g, (m) => maskEmail(m));
}
