import { useQuery } from "@tanstack/react-query";
import { changelogEntryPath } from "../../supabase/functions/_shared/changelog-links";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import Footer from "@/components/site/Footer";
import { SEO } from "@/components/site/SEO";
import { GlassCard, PageHero, Reveal } from "@/components/site/ui-kit";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollText, CalendarDays, Tag, ArrowLeft, ArrowRight } from "lucide-react";

type Entry = {
  id: string;
  title: string;
  content: string;
  category: string;
  version: string | null;
  entry_date: string;
  image_url: string | null;
};

const CATEGORY_STYLES: Record<string, string> = {
  feature: "border-emerald-400/40 text-emerald-300",
  improvement: "border-sky-400/40 text-sky-300",
  fix: "border-amber-400/40 text-amber-300",
  security: "border-red-400/40 text-red-300",
};

const categoryClass = (c: string) =>
  CATEGORY_STYLES[c.toLowerCase()] ?? "border-primary/40 text-primary";

const formatDate = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const Changelog = () => {
  const { number } = useParams();
  const isEntryId = !!number && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(number);
  const list = useQuery({ queryKey: ["published-changelog"], queryFn: async () => {
    const all: Entry[] = [];
    while (true) {
      const { data, error } = await supabase.from("changelog_entries")
        .select("id,title,content,category,version,entry_date,image_url")
        .eq("published", true).order("entry_date", { ascending: false })
        .order("created_at", { ascending: false }).order("id", { ascending: false })
        .range(all.length, all.length + 99);
      if (error) throw error;
      if (!data?.length) return all;
      all.push(...data as Entry[]);
    }
  }});
  const detail = useQuery({ queryKey: ["published-changelog-entry", number], enabled: isEntryId, queryFn: async () => {
    const { data, error } = await supabase.from("changelog_entries")
      .select("id,title,content,category,version,entry_date,image_url")
      .eq("published", true).eq("id", number!).maybeSingle();
    if (error) throw error;
    return data as Entry | null;
  }});
  const entries = list.data ?? [];
  const loading = isEntryId ? detail.isPending : list.isPending;
  const failed = isEntryId ? detail.isError : list.isError;
  const retry = () => isEntryId ? detail.refetch() : list.refetch();

  if (number !== undefined) {
    const numeric = Number(number);
    const valid = /^\d+$/.test(number) && Number.isInteger(numeric) && numeric >= 1 && numeric <= entries.length;
    const e = isEntryId ? detail.data : valid ? entries[entries.length - numeric] : null;
    const index = e ? entries.findIndex(entry => entry.id === e.id) : -1;
    const n = index >= 0 ? entries.length - index : 0;
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <SEO
          title={e ? `${e.title} — Changelog` : "Changelog — Warden Network"}
          description={e ? e.content.slice(0, 155) : "Warden Network update"}
        />
        
        <main className="flex-1 container max-w-3xl pt-10 pb-24">
          <Button asChild variant="ghost" className="mb-6 px-2">
            <Link to="/changelog"><ArrowLeft className="h-4 w-4 mr-1" /> All updates</Link>
          </Button>
          {loading ? (
            <Skeleton className="h-64 rounded-2xl" />
          ) : failed ? (
            <div role="alert"><p>Updates couldn’t load.</p><Button onClick={retry}>Try again</Button></div>
          ) : !e ? (
            <GlassCard className="p-12 text-center">
              <p className="text-muted-foreground">Update #{number} doesn't exist.</p>
            </GlassCard>
          ) : (
            <GlassCard className="p-8">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <Badge variant="outline" className={categoryClass(e.category)}>
                  <Tag className="h-3 w-3 mr-1" />{e.category}
                </Badge>
                {e.version && <Badge variant="secondary" className="font-mono text-xs">v{e.version}</Badge>}
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground ml-auto">
                  <CalendarDays className="h-3 w-3" />{formatDate(e.entry_date)}
                </span>
              </div>
              <h1 className="font-display text-3xl md:text-4xl tracking-wide mb-4">
                {n > 0 && <span className="text-muted-foreground font-mono text-xl mr-2">#{n}</span>}{e.title}
              </h1>
              {e.image_url && (
                <img src={e.image_url} alt="" className="mb-4 rounded-xl border border-border/40 w-full object-cover" />
              )}
              <p className="text-muted-foreground whitespace-pre-line leading-relaxed">{e.content}</p>
              <div className="flex justify-between mt-8 gap-2">
                {n > 1 ? (
                  <Button asChild variant="outline"><Link to={changelogEntryPath(entries[index + 1].id)}><ArrowLeft className="h-4 w-4 mr-1" /> #{n - 1}</Link></Button>
                ) : <span />}
                {n > 0 && n < entries.length && (
                  <Button asChild variant="outline"><Link to={changelogEntryPath(entries[index - 1].id)}>#{n + 1} <ArrowRight className="h-4 w-4 ml-1" /></Link></Button>
                )}
              </div>
            </GlassCard>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO
        title="Changelog — Warden Network"
        description="Every update, fix and new feature on Warden Network, in order."
      />
      
      <main className="flex-1">
        <PageHero
          eyebrow={
            <>
              <ScrollText className="h-3 w-3 mr-1" /> Changelog
            </>
          }
          title="What's"
          highlight="New"
          description="Every update, fix and new feature on the network — newest first."
        >
          {!loading && entries.length > 0 && (
            <Badge variant="secondary" className="border-primary/30">
              {entries.length} update{entries.length === 1 ? "" : "s"} published
            </Badge>
          )}
        </PageHero>

        <div className="container pb-24 max-w-3xl">
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-36 rounded-2xl" />
              ))}
            </div>
          ) : failed ? (
            <div role="alert"><p>Updates couldn’t load.</p><Button onClick={retry}>Try again</Button></div>
          ) : entries.length === 0 ? (
            <GlassCard className="p-12 text-center">
              <p className="text-muted-foreground">No updates published yet — check back soon.</p>
            </GlassCard>
          ) : (
            <div className="relative space-y-6 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-border/50">
              {entries.map((e, i) => (
                <Reveal key={e.id} delay={Math.min(i * 60, 300)}>
                  <div className="relative pl-8">
                    <span className="absolute left-0 top-7 h-3.5 w-3.5 rounded-full border-2 border-primary bg-background shadow-[0_0_10px_hsl(var(--primary)/0.6)]" />
                    <GlassCard className="p-6">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <Badge variant="outline" className={categoryClass(e.category)}>
                          <Tag className="h-3 w-3 mr-1" />
                          {e.category}
                        </Badge>
                        {e.version && (
                          <Badge variant="secondary" className="font-mono text-xs">
                            v{e.version}
                          </Badge>
                        )}
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground ml-auto">
                          <CalendarDays className="h-3 w-3" />
                          {formatDate(e.entry_date)}
                        </span>
                      </div>
                      <h2 className="font-display text-2xl tracking-wide mb-2">
                        <Link to={changelogEntryPath(e.id)} className="hover:text-primary transition-colors">
                          <span className="text-muted-foreground font-mono text-base mr-2">#{entries.length - i}</span>
                          {e.title}
                        </Link>
                      </h2>
                      {e.image_url && (
                        <img
                          src={e.image_url}
                          alt=""
                          className="mb-3 rounded-xl border border-border/40 max-h-64 w-full object-cover"
                        />
                      )}
                      <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed line-clamp-4">
                        {e.content}
                      </p>
                      <Button asChild variant="link" className="px-0 mt-2">
                        <Link to={changelogEntryPath(e.id)}>Read full update <ArrowRight className="h-4 w-4 ml-1" /></Link>
                      </Button>
                    </GlassCard>
                  </div>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Changelog;
