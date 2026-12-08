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
      <PageHero eyebrow={<><Server className="h-3.5 w-3.5" /> Connect</>} title="Server" highlight="addresses" description="Pick a server and jump in. No mods or whitelist required." />
      <section className="container max-w-3xl pb-20">
        <ul className="divide-y divide-border border-y border-border">
          {GAMEMODES.map((g) => (
            <li key={g.slug} className="flex flex-wrap items-center justify-between gap-4 py-5">
              <Link to={`/${g.slug}`} className="group">
                <p className="font-display text-lg font-bold group-hover:text-primary">{g.name}</p>
                <p className="text-sm text-muted-foreground">{g.tagline}</p>
              </Link>
              {g.ip ? <IpCopyButton ip={g.ip} /> : (
                <Link to={`/${g.slug}`} className="inline-flex items-center gap-1 text-sm text-primary">View <ArrowRight className="h-4 w-4" /></Link>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
    <Footer />
  </div>
);

export default Connect;
