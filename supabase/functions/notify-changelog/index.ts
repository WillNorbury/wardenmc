import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

// Keep older published clients compatible, but never collect recipients or send mail.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  return new Response(JSON.stringify({
    ok: true,
    disabled: true,
    sent: 0,
    queued: 0,
    message: 'Changelog email announcements are disabled. Use Discord announcements instead.',
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})
