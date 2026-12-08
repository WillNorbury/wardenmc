import { Link } from "react-router-dom";
import { ArrowRight, Server } from "lucide-react";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { SEO } from "@/components/site/SEO";
import { IpCopyButton, PageHero } from "@/components/site/ui-kit";
import { GAMEMODES } from "@/lib/network-servers";

const Connect = () => (
  <div className="min-h-screen flex flex-col bg-background">
    <SEO title="Server addresses — Warden Network" description="Every Warden Network server and how to join." path="/connect" />
    <Navbar />
    <main className="flex-1 pt-24">
      <PageHero
        eyebrow={<><Server className="h-3.5 w-3.5" /> Connect</>}
        title="Server"
        highlight="addresses"
        description={`Warden Network is a free Minecraft server network. Servers: ${GAMEMODES.map((g) => g.name).join(", ")}. No whitelist or mods required.`}
      />
      <section className="container max-w-4xl pb-20">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Choose your world</p>
        <h2 className="mb-8 font-display text-3xl font-bold">Game modes</h2>
        <ol className="divide-y divide-border border-y border-border">
          {GAMEMODES.map((g, i) => (
            <li key={g.slug} className="grid gap-4 py-8 md:grid-cols-[4rem_1fr_auto] md:items-center">
              <span className="font-display text-3xl font-bold text-primary/60">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="font-display text-xl font-bold">
                  <Link to={`/${g.slug}`} className="hover:text-primary">{g.name}</Link>
                </h3>
                <p className="mt-1 max-w-xl text-sm text-muted-foreground">{g.about}</p>
                <p className="mt-2 font-mono text-xs text-muted-foreground">{g.ip ?? "Address coming soon"}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {g.ip && <IpCopyButton ip={g.ip} />}
                <Link to={`/${g.slug}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                  Explore {g.name} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
    <Footer />
  </div>
);

export default Connect;
