import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const token = authHeader.replace("Bearer ", "");
    const { data: claims, error: claimsErr } = await supabase.auth.getClaims(token);
    if (claimsErr || !claims?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claims.claims.sub as string;

    const body = await req.json().catch(() => ({}));
    const rawReturnTo = typeof body.return_to === "string" ? body.return_to : null;

    // Allowlist of acceptable redirect origins for post-OAuth return.
    const ALLOWED_ORIGINS = new Set([
      "https://xylomc.net",
      "https://www.xylomc.net",
      "https://wardenhq.xyz",
      "https://www.wardenhq.xyz",
      "https://warden.rip",
      "https://www.warden.rip",
      "https://alsnetwork.fun",
      "https://www.alsnetwork.fun",
      "https://xylomc.lovable.app",
    ]);

    let returnTo: string | null = null;
    if (rawReturnTo) {
      try {
        const parsed = new URL(rawReturnTo);
        const isAllowed =
          ALLOWED_ORIGINS.has(parsed.origin) ||
          /\.lovable\.app$/.test(parsed.hostname);
        if (isAllowed && (parsed.protocol === "https:" || parsed.protocol === "http:")) {
          returnTo = parsed.toString();
        }
      } catch { /* invalid URL, ignore */ }
    }

    const state = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, "");

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { error: insErr } = await admin.from("discord_link_states").insert({
      state, user_id: userId,
    });
    if (insErr) {
      return new Response(JSON.stringify({ error: insErr.message }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const clientId = Deno.env.get("DISCORD_APPLICATION_ID")!;
    const redirectUri = `${Deno.env.get("SUPABASE_URL")}/functions/v1/discord-link-callback`;
    const stateWithReturn = returnTo ? `${state}.${btoa(returnTo)}` : state;

    const url = new URL("https://discord.com/api/oauth2/authorize");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "identify");
    url.searchParams.set("state", stateWithReturn);
    url.searchParams.set("prompt", "consent");

    return new Response(JSON.stringify({ url: url.toString() }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
