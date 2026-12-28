import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEO } from "@/components/site/SEO";
import Footer from "@/components/site/Footer";
import { Button } from "@/components/ui/button";
import { dupeHSections, dupeHSlugError } from "@/lib/dupeh-pages";

export default function DupeH() {
  const { page } = useParams();
  const slug = page ? `dupeh/${page}` : "dupeh";
  const pages = useQuery({ queryKey: ["dupeh-public-pages"], queryFn: async () => {
    const { data, error } = await supabase.from("site_pages").select("slug,title,highlight,intro,seo_description,sections,updated_label").or("slug.eq.dupeh,slug.like.dupeh/%").eq("published", true).order("sort_order").order("slug").limit(100);
    if (error) throw error;
    return data.filter(row => !dupeHSlugError(row.slug));
  }});
  const current = pages.data?.find(row => row.slug === slug);
  return <div className="min-h-screen flex flex-col bg-background">
    <SEO title={`${current?.title || "DupeH"} — Warden Network`} description={current?.seo_description || "DupeH support and staff applications."} path={`/${slug}`} />
    <main className="container max-w-6xl flex-1 pt-24 md:pt-12 pb-20">
      <p className="text-primary text-sm font-semibold tracking-widest mb-4">WARDEN NETWORK · DUPEH</p>
      <nav aria-label="DupeH pages" className="flex flex-wrap gap-2 mb-10">
        <Button asChild variant={slug === "dupeh" ? "secondary" : "outline"}><Link to="/dupeh">DupeH home</Link></Button>
        <Button asChild variant="outline"><Link to="/dupeh/support">DupeH support</Link></Button>
        <Button asChild variant="outline"><Link to="/dupeh/status">DupeH status</Link></Button>
        <Button asChild variant="outline"><Link to="/dupeh/apply">Staff applications</Link></Button>
        <Button asChild variant="outline"><Link to="/dupeh/media">Media applications</Link></Button>
        {pages.data?.filter(row => row.slug !== "dupeh").map(row => <Button key={row.slug} asChild variant={row.slug === slug ? "secondary" : "outline"}><Link to={`/${row.slug}`}>{row.title}</Link></Button>)}
      </nav>
      {pages.isPending ? <p role="status">Loading DupeH pages…</p> : pages.isError ? <div role="alert"><p>DupeH pages couldn’t load.</p><Button onClick={() => pages.refetch()} className="mt-4">Try again</Button></div> : current ? <>
        <h1 className="font-display text-5xl sm:text-6xl break-words">{current.title} <span className="text-primary">{current.highlight}</span></h1>
        {current.intro && <p className="text-lg text-muted-foreground whitespace-pre-wrap mt-5 max-w-3xl">{current.intro}</p>}
        {current.updated_label && <p className="text-xs text-muted-foreground mt-4">Last updated · {current.updated_label}</p>}
        <div className="space-y-6 mt-10">{dupeHSections(current.sections).map((section, index) => <section key={`${section.id}-${index}`} className="rounded-xl border border-border bg-card p-6 sm:p-8"><h2 className="font-display text-3xl mb-4">{section.heading}</h2><div className="space-y-4">{section.body.map((line, i) => <p key={i} className="text-muted-foreground whitespace-pre-wrap break-words">{line}</p>)}</div></section>)}</div>
      </> : page ? <><h1 className="font-display text-4xl">Page not found</h1><p className="text-muted-foreground mt-4">This DupeH page hasn’t been published.</p></> : <><h1 className="font-display text-6xl">DupeH</h1><p className="text-muted-foreground text-lg mt-5">Get support or apply to join the DupeH staff team.</p></>}
    </main><Footer />
  </div>;
}