import { Link } from "react-router-dom";
import { ArrowRight, Gamepad2 } from "lucide-react";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { SEO } from "@/components/site/SEO";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { IpCopyButton } from "@/components/site/ui-kit";
import { getGamemode } from "@/lib/network-servers";
import NotFound from "./NotFound";

const AddressCard = ({ name, ip }: { name: string; ip?: string }) => (
  <div className="rounded-xl border border-border bg-card/60 p-6 backdrop-blur">
    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Server address</p>
    <p className="mt-2 text-sm text-muted-foreground">Open Minecraft and add the server. Free to join.</p>
    <div className="mt-4">
      {ip ? <IpCopyButton ip={ip} /> : <p className="font-mono text-lg">Address coming soon</p>}
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
      <Link to="/connect" className="inline-flex items-center gap-1 text-primary">Show me how to join <ArrowRight className="h-4 w-4" /></Link>
      <span className="text-muted-foreground">· No whitelist · {name}</span>
    </div>
  </div>
);

const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="mb-6 font-display text-3xl font-bold">{children}</h2>;

const Gamemode = ({ slug }: { slug: string }) => {
  const m = getGamemode(slug);
  if (!m) return <NotFound />;
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEO title={`${m.name} — Warden Network`} description={m.about} path={`/${m.slug}`} />
      <Navbar />
      <main className="flex-1 pt-24">
        <section className="container grid gap-10 py-16 md:grid-cols-2 md:items-center">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary"><Gamepad2 className="h-3.5 w-3.5" /> Minecraft {m.name} Server</p>
            <h1 className="mt-3 font-display text-5xl font-black md:text-7xl">{m.name}</h1>
            <p className="mt-3 text-xl text-muted-foreground">{m.tagline}</p>
            <Button asChild size="lg" className="mt-6"><Link to="/connect">Join Warden Network</Link></Button>
          </div>
          <AddressCard name={m.name} ip={m.ip} />
        </section>

        <section className="border-y border-border">
          <div className="container grid grid-cols-3 divide-x divide-border">
            {m.stats.map((s) => (
              <div key={s.label} className="py-6 text-center">
                <p className="font-display text-2xl font-bold">{s.value}</p>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="container py-16">
          <H2>Gameplay</H2>
          <div className="grid gap-6 md:grid-cols-3">
            {m.gameplay.map((g) => (
              <div key={g.title} className="rounded-xl border border-border bg-card/40 p-6">
                <h3 className="font-display text-lg font-bold">{g.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{g.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="container max-w-3xl pb-16">
          <H2>How to play</H2>
          <div className="space-y-4 text-muted-foreground">
            {m.howToPlay.map((p) => <p key={p}>{p}</p>)}
            <p>On Java Edition, open Multiplayer, click Add Server and paste the address. No mods, downloads or whitelist.</p>
          </div>
        </section>

        <section className="container pb-16">
          <H2>Features</H2>
          <div className="grid gap-x-8 gap-y-6 border-t border-border pt-6 sm:grid-cols-2 lg:grid-cols-3">
            {m.features.map((f) => (
              <div key={f.title}>
                <p className="font-semibold">{f.title}</p>
                <p className="text-sm text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="container max-w-3xl pb-16">
          <H2>FAQ</H2>
          <Accordion type="single" collapsible>
            {m.faq.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger>{f.q}</AccordionTrigger>
                <AccordionContent>{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        <section className="container grid gap-10 pb-24 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="font-display text-4xl font-black">Join {m.name}</h2>
            <p className="mt-2 text-muted-foreground">Free to join.</p>
          </div>
          <AddressCard name={m.name} ip={m.ip} />
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Gamemode;
