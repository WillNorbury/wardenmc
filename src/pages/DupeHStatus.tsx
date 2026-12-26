import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Activity, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SEO } from "@/components/site/SEO";
import Footer from "@/components/site/Footer";
import { Button } from "@/components/ui/button";
import { DUPEH_SERVER, DUPEH_SERVICE_KEY, dupeHCurrentStatus, dupeHUptime } from "@/lib/dupeh-status";

export default function DupeHStatus() {
  const status = useQuery({ queryKey: ["dupeh-status"], refetchInterval: 60_000, queryFn: async () => {
    const [checks, daily, active, recent] = await Promise.all([
      supabase.rpc("get_public_uptime_checks_for_service", { _service_key: DUPEH_SERVICE_KEY, _limit: 30 }),
      supabase.rpc("get_uptime_daily", { _days: 90 }),
      supabase.rpc("get_public_active_uptime_incidents", { _limit: 100 }),
      supabase.rpc("get_public_uptime_incidents", { _limit: 100 }),
    ]);
    for (const result of [checks, daily, active, recent]) if (result.error) throw result.error;
    // The public lookup is capped: never claim there are no active outages if it is full.
    if ((active.data ?? []).length >= 100) throw new Error("Active incident lookup is incomplete");
    return {
      checks: checks.data ?? [],
      uptime: dupeHUptime(daily.data ?? []),
      active: (active.data ?? []).filter(row => row.service_key === DUPEH_SERVICE_KEY),
      recent: (recent.data ?? []).filter(row => row.service_key === DUPEH_SERVICE_KEY),
    };
  }});
  const latest = status.data?.checks[0];
  const health = status.isError ? "Status unknown" : dupeHCurrentStatus(latest, !!status.data?.active.length);
  const incidents = [...new Map([...(status.data?.active ?? []), ...(status.data?.recent ?? [])].map(incident => [incident.id, incident])).values()];
  return <div className="min-h-screen flex flex-col bg-background">
    <SEO title="DupeH Status — Warden Network" description="DupeH server uptime, recent checks and outages." path="/dupeh/status" />
    <main className="container max-w-5xl flex-1 pt-24 md:pt-12 pb-20">
      <p className="text-primary text-sm font-semibold tracking-widest mb-4">WARDEN NETWORK · DUPEH</p>
      <nav aria-label="DupeH status navigation" className="flex flex-wrap gap-2 mb-10">
        <Button asChild variant="outline"><Link to="/dupeh">DupeH home</Link></Button>
        <Button asChild variant="outline"><Link to="/dupeh/support">DupeH support</Link></Button>
        <Button asChild variant="outline"><Link to="/status">Network status</Link></Button>
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-5xl sm:text-6xl">DupeH <span className="text-primary">Status</span></h1>
        <Button variant="outline" onClick={() => status.refetch()} disabled={status.isFetching}><RefreshCw className="h-4 w-4 mr-2" />Refresh status</Button>
      </div>
      <p className="text-muted-foreground mt-4">{DUPEH_SERVER} · Automated server checks. This page refreshes every minute.</p>
      {status.isPending ? <p role="status" className="mt-8">Loading DupeH status…</p> : status.isError ? <p role="alert" className="mt-8">DupeH status couldn’t load. Status is unknown — try refreshing.</p> : <>
        <section aria-label="DupeH server health" className="rounded-2xl border bg-card p-6 sm:p-8 mt-8">
          <Activity className="text-primary h-8 w-8 mb-4" />
          <h2 className="font-display text-4xl">{health}</h2>
          {!latest ? <p className="text-muted-foreground mt-3">Waiting for the first DupeH monitoring check. No uptime history has been recorded yet.</p> : <p className="text-muted-foreground mt-3">Last checked: {new Date(latest.checked_at).toLocaleString()}</p>}
          {latest && health === "Status unknown" && <p className="text-muted-foreground mt-2">The latest check is too old to confirm the server’s current status.</p>}
          <div className="grid sm:grid-cols-3 gap-4 mt-6">
            <div><p className="text-muted-foreground text-sm">Uptime · last 90 days (recorded checks)</p><p className="text-2xl font-semibold">{status.data.uptime === null ? "—" : `${status.data.uptime.toFixed(2)}%`}</p></div>
            <div><p className="text-muted-foreground text-sm">Open DupeH incidents</p><p className="text-2xl font-semibold">{status.data.active.length}</p></div>
            <div><p className="text-muted-foreground text-sm">Latest probe response time</p><p className="text-2xl font-semibold">{latest?.latency_ms == null ? "—" : `${latest.latency_ms} ms`}</p></div>
          </div>
        </section>
        <section className="mt-10" aria-label="DupeH incidents">
          <h2 className="font-display text-3xl mb-4">DupeH outages</h2>
          <p className="text-muted-foreground text-sm mb-4">Open DupeH incidents and DupeH entries from the network’s latest 100 incidents.</p>
          {incidents.length ? <div className="space-y-3">{incidents.map(incident => <Link className="block rounded-xl border bg-card p-5" key={incident.id} to={`/status/${incident.incident_number}`}><span className="font-semibold">Incident #{incident.incident_number} · {incident.closed_at ? "Resolved" : "Ongoing"}</span><p className="text-sm text-muted-foreground mt-2">Opened {new Date(incident.opened_at).toLocaleString()}{incident.closed_at && ` · Resolved ${new Date(incident.closed_at).toLocaleString()}`}</p></Link>)}</div> : <p className="text-muted-foreground">No DupeH outages in the available incident records.</p>}
        </section>
      </>}
    </main><Footer />
  </div>;
}
