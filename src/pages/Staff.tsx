import { useEffect, useState } from "react";
import Footer from "@/components/site/Footer";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { ALL_ROLES, STAFF_DIRECTORY_ROLES, type AppRole } from "@/lib/roles";
import { userProfilePath, userProfileSlug } from "@/lib/userSlug";
import { Link } from "react-router-dom";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { SEO } from "@/components/site/SEO";
import { Skeleton } from "@/components/ui/skeleton";

import StaffTeamIntro from "@/components/site/StaffTeamIntro";

type StaffMember = {
  user_id: string;
  role: AppRole;
  display_name: string | null;
  avatar_url: string | null;
  mc_username: string | null;
  affiliate_count: number;
};

const roleRank = (r: AppRole) => {
  const idx = STAFF_DIRECTORY_ROLES.findIndex((x) => x === r);
  return idx === -1 ? 999 : idx;
};

const Staff = () => {
  const [members, setMembers] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Staff — Warden Network";
    (async () => {
      const { data: roles } = await supabase.from("user_roles").select("user_id,role").in("role", [...STAFF_DIRECTORY_ROLES]);
      const ids = Array.from(new Set((roles ?? []).map((r) => r.user_id)));
      if (ids.length === 0) {
        setLoading(false);
        return;
      }
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id,display_name,avatar_url,mc_username")
        .in("id", ids);
      const profMap = new Map((profiles ?? []).map((p) => [p.id, p]));
      const { data: affiliates } = await supabase.from("user_affiliates").select("owner_id").in("owner_id", ids);
      const affiliateCounts = new Map<string, number>();
      (affiliates ?? []).forEach((a) => {
        affiliateCounts.set(a.owner_id, (affiliateCounts.get(a.owner_id) ?? 0) + 1);
      });
      // For each user, pick their highest-ranked staff role
      const byUser = new Map<string, StaffMember>();
      (roles ?? []).forEach((r) => {
        const existing = byUser.get(r.user_id);
        const role = r.role as AppRole;
        if (!existing || roleRank(role) < roleRank(existing.role)) {
          const prof = profMap.get(r.user_id);
          byUser.set(r.user_id, {
            user_id: r.user_id,
            role,
            display_name: prof?.display_name ?? null,
            avatar_url: prof?.avatar_url ?? null,
            mc_username: prof?.mc_username ?? null,
            affiliate_count: affiliateCounts.get(r.user_id) ?? 0,
          });
        }
      });
      const list = Array.from(byUser.values()).sort((a, b) => roleRank(a.role) - roleRank(b.role));
      setMembers(list);
      setLoading(false);
    })();
  }, []);

  // Group by role
  const grouped = STAFF_DIRECTORY_ROLES.map((role) => ({
    role,
    members: members.filter((m) => m.role === role),
  }));

  const rankName = (role: AppRole) => ALL_ROLES.find((r) => r.value === role)?.label ?? role;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO title="Staff — Warden Network" description="Meet the Warden Network staff team and apply to join us." path="/staff" />
      <main className="flex-1 mx-auto w-full max-w-6xl px-5 pb-24 pt-24 md:px-10 md:pt-12">
        <header className="border-b border-border pb-8 md:pb-10">
          <p className="mb-5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Community
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">Staff</h1>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-5">
            <p className="text-sm text-muted-foreground">Warden Network staff team.</p>
            <Link to="/apply" className="inline-flex items-center gap-3 rounded-md text-sm font-semibold text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background">
              Join the team <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <StaffTeamIntro />

        {loading ? (
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4" aria-label="Loading staff">
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-md" />)}
          </div>
        ) : grouped.length === 0 ? (
          <div className="mt-8 rounded-md border border-border bg-card p-10 text-center">
            <p className="text-muted-foreground">No staff members to show yet.</p>
          </div>
        ) : (
          <div className="mt-8 grid items-start gap-8 md:grid-cols-[180px_minmax(0,1fr)] md:gap-10">
            <nav aria-label="Staff ranks" className="flex flex-wrap gap-1 rounded-md border border-border bg-card p-2 md:sticky md:top-6 md:flex-col">
              {grouped.map(({ role, members }) => (
                <a key={role} href={`#staff-${role}`} className="flex min-h-10 items-center justify-between gap-5 rounded-sm px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary focus-visible:bg-primary/10 focus-visible:text-primary focus-visible:outline-none">
                  <span>{rankName(role)}</span><span className="text-[10px] tabular-nums">{members.length}</span>
                </a>
              ))}
            </nav>
            <div className="min-w-0 space-y-12">
              {grouped.map(({ role, members }) => (
                <section key={role} id={`staff-${role}`} className="scroll-mt-24 md:scroll-mt-8" aria-labelledby={`staff-heading-${role}`}>
                  <div className="mb-6 flex items-center justify-between gap-4 border-b border-border pb-4">
                    <h2 id={`staff-heading-${role}`} className="font-display text-2xl font-semibold tracking-tight">{rankName(role)}</h2>
                    <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{members.length} {members.length === 1 ? "member" : "members"}</span>
                  </div>
                  {members.length === 0 && <p className="rounded-md border border-dashed border-border px-5 py-6 text-sm text-muted-foreground">No members assigned to this rank yet.</p>}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 md:gap-4">
                    {members.map((m) => {
                      const name = m.display_name ?? m.mc_username ?? "Unknown";
                      const slug = userProfileSlug({ id: m.user_id, display_name: m.display_name, mc_username: m.mc_username });
                      return (
                        <article key={m.user_id} data-context-user-id={m.user_id} className="group overflow-hidden rounded-md border border-border bg-card transition-colors hover:border-primary/50">
                          <Link to={userProfilePath({ id: m.user_id, display_name: m.display_name, mc_username: m.mc_username })} className="block px-4 pt-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                            <Avatar className="mx-auto h-44 w-full rounded-none sm:h-48">
                              <AvatarImage src={m.mc_username ? `https://mc-heads.net/body/${encodeURIComponent(m.mc_username)}/180` : m.avatar_url ?? undefined} alt={`Minecraft skin of ${name}`} className="object-contain transition-transform duration-200 group-hover:-translate-y-1" />
                              <AvatarFallback className="mx-auto my-auto h-20 w-20 rounded-xl bg-primary/10 text-2xl font-bold text-primary">{name.slice(0, 2).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <p className="mt-4 truncate border-t border-border py-4 text-center text-sm font-medium">{name}</p>
                          </Link>
                          <Link to={`/@${slug}/affiliates`} className="block px-2 pb-3 text-center text-[11px] text-muted-foreground hover:text-primary hover:underline">
                            {m.affiliate_count} Affiliate{m.affiliate_count === 1 ? "" : "s"}
                          </Link>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Staff;
