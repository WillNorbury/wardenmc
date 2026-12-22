import { resolveSiteInvite } from "./invites.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Signed-in members only, so outsiders can't use the site to look up invites.
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json({ ok: false, error: "Sign in required" }, 401);
    const authRes = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/user`, {
      headers: { Authorization: authHeader, apikey: Deno.env.get("SUPABASE_ANON_KEY") ?? "" },
    });
    if (!authRes.ok) return json({ ok: false, error: "Sign in required" }, 401);
    const url = new URL(req.url);
    const raw = url.searchParams.get("invite") ?? url.searchParams.get("code") ?? "";
    const resolved = resolveSiteInvite(raw);
    if (!resolved) return json({ ok: false, error: "Only this network's Discord invites can be looked up" }, 400);
    const candidates = [resolved];

    let lastError = "No valid invite resolved";
    for (const code of candidates) {
      try {
        const r = await fetch(
          `https://discord.com/api/v10/invites/${encodeURIComponent(code)}?with_counts=true&with_expiration=true`,
          { headers: { "User-Agent": "Warden Network-Site/1.0" } },
        );
        const j = await r.json().catch(() => null);
        if (!r.ok) {
          lastError = j?.message ? `${j.message} (${code})` : `Discord ${r.status} for ${code}`;
          continue;
        }
        if (j && typeof j.approximate_member_count === "number") {
          return json({
            ok: true,
            code,
            approximate_member_count: j.approximate_member_count,
            approximate_presence_count: j.approximate_presence_count ?? null,
            guild: j.guild ? { id: j.guild.id, name: j.guild.name, icon: j.guild.icon } : null,
          });
        }
      } catch (e) { lastError = (e as Error).message; }
    }

    // Always return 200 so the SDK doesn't throw; clients check `ok`.
    return json({ ok: false, error: lastError });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message });
  }
});
