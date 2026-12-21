import { Link } from "react-router-dom";
import skywarsLogo from "@/assets/skywarssmp-logo.png";
import wardenmcLogo from "@/assets/warden-network-icon.png";
type Member = { icon: string; name: string; role: string; bio: string; facts: string[]; askFor?: string };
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
];

export default function StaffTeamIntro() {
  return <section id="team" aria-labelledby="team-heading" className="mt-10 scroll-mt-20 border-b border-border pb-10">
    <h2 id="team-heading" className="font-display text-3xl">The people behind Warden</h2>
    <p className="mt-3 text-muted-foreground">These are the people who run the servers, answer tickets and keep the community going.</p>
    <div className="mt-6 grid gap-5 sm:grid-cols-2">{TEAM.map(member => <article key={member.name} className="rounded-xl border border-border bg-card p-6">
      <img src={member.icon} alt={`${member.name} logo`} className="mb-5 h-20 w-20 object-contain" />
      <h3 className="font-display text-2xl">{member.name}</h3>
      <p className="mt-2 text-sm font-semibold text-primary">{member.role}</p>
      <p className="mt-3 text-sm text-muted-foreground">{member.bio}</p>
      <ul className="mt-4 list-disc space-y-1 pl-5 text-sm">{member.facts.map(fact => <li key={fact}>{fact}</li>)}</ul>
      <p className="mt-4 text-sm text-muted-foreground">{member.askFor}</p>
    </article>)}</div>
    <div className="mt-6 flex flex-wrap gap-5 text-sm font-semibold"><Link to="/apply" className="text-primary hover:underline">Apply for staff</Link><Link to="/support" className="text-primary hover:underline">Open a ticket</Link><Link to="/discord" className="text-primary hover:underline">Join the Discord</Link></div>
  </section>;
}
