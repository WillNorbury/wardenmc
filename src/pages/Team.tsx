import { useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { Button } from "@/components/ui/button";
import skywarsLogo from "@/assets/skywarssmp-logo.png";
import wardenmcLogo from "@/assets/warden-network-icon.png";
import roxxLogo from "@/assets/roxxmc-logo.png";

type Member = { icon: string; name: string; role: string; bio: string; facts: string[]; askFor?: string };

// Edit this list to change who appears on /team.
const TEAM: Member[] = [
  {
    icon: wardenmcLogo,
    name: "Will Norbury",
    role: "Founder/CEO",
    bio: "Will founded Warden Network and looks after the big picture: the servers, the website, WardenBot and where the network goes next.",
    facts: ["Runs the network day to day", "Builds the website and WardenBot"],
    askFor: "Ask Will about partnerships and anything technical.",
  },
  {
    icon: skywarsLogo,
    name: "skywars869",
    role: "SkywarsSMP Founder",
    bio: "skywars869 runs SkywarsSMP, reviews staff applications for it and keeps the server fair and fun.",
    facts: ["Reviews SkywarsSMP applications", "Moderates SkywarsSMP"],
    askFor: "Ask skywars869 questions about SkywarsSMP",
  },
  {
    icon: roxxLogo,
    name: "roxxtifed",
    role: "RoxxMC Founder",
    bio: "roxxtifed runs RoxxMC, keeps the server fair and fun.",
    facts: ["Moderates RoxxMC", "Loves playing WardenMC"],
    askFor: "Ask roxxtifed questions about RoxxMC",
  },
];

const initials = (n: string) =>
  n
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const Team = () => {
  useEffect(() => {
    document.title = "Our team — Warden Network";
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="container max-w-[1000px] flex-1 pt-28 pb-20">
        <nav className="mb-6 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            Home
          </Link>{" "}
          / <span className="text-foreground">Our team</span>
        </nav>
        <h1 className="font-display text-6xl leading-none tracking-wide md:text-7xl">
          The people <span className="text-gradient">behind Warden</span>
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          These are the people who run the servers, answer tickets and keep the community going.
        </p>

        <div className="mt-12 space-y-8">
          {TEAM.map((m, i) => (
            <article
              key={m.name}
              className={`glass flex flex-col gap-6 rounded-2xl p-6 md:items-center md:p-8 ${i % 2 ? "md:flex-row-reverse" : "md:flex-row"}`}
            >
              <div className="flex aspect-square w-full max-w-[220px] shrink-0 items-center justify-center rounded-2xl bg-primary/15 font-display text-7xl text-primary">
                {m.icon ? (
                  <img src={m.icon} alt={`${m.name} logo`} className="h-full w-full object-contain p-6" />
                ) : (
                  initials(m.name)
                )}
              </div>
              <div>
                <h2 className="font-display text-4xl tracking-wide">{m.name}</h2>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">{m.role}</p>
                <p className="mt-3 text-muted-foreground">{m.bio}</p>
                <ul className="mt-4 list-disc space-y-1 pl-5">
                  {m.facts.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                {m.askFor && <p className="mt-4 text-sm text-muted-foreground">{m.askFor}</p>}
              </div>
            </article>
          ))}
        </div>

        <section className="glass mt-12 rounded-2xl p-8">
          <h2 className="font-display text-4xl tracking-wide">Want to join us?</h2>
          <p className="mt-2 text-muted-foreground">
            We're always keen to hear from mature, active players who want to help run the network.
          </p>
          <Button asChild className="mt-5 rounded-full">
            <Link to="/apply">Apply for staff</Link>
          </Button>
        </section>

        <section className="mt-8 rounded-2xl border border-border p-8">
          <h2 className="font-display text-4xl tracking-wide">Need help?</h2>
          <p className="mt-2 text-muted-foreground">Tell us what's going on and a team member will get back to you.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild className="rounded-full">
              <Link to="/support">Open a ticket</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/discord">Join the Discord</Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Team;
