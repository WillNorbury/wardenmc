import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import Support from "./Support";
import Faq from "./Faq";
import Rules from "./Rules";
import Terms from "./Terms";
import Privacy from "./Privacy";
import Status from "./Status";
import Connect from "./Connect";
import GameModes from "./GameModes";
import SkywarsSMP from "./SkywarsSMP";
import Gamemode from "./Gamemode";
import Servers from "./Servers";
import Staff from "./Staff";
import Apply from "./Apply";
import ApplicationStatus from "./ApplicationStatus";
import Dashboard from "./Dashboard";
import Profile from "./Profile";
import Store from "./Store";
import Cart from "./Cart";
import Checkout from "./Checkout";

export const PAGE_GROUPS = {
  information: { title: "Information & Support", path: "/information", views: [
    { id: "support", label: "Support" }, { id: "faq", label: "FAQ" }, { id: "rules", label: "Rules" },
    { id: "terms", label: "Terms of Service" }, { id: "privacy", label: "Privacy Policy" }, { id: "status", label: "Status" },
  ] },
  network: { title: "Network", path: "/network", views: [
    { id: "connect", label: "Joining information" }, { id: "gamemodes", label: "Game modes" },
    { id: "skywarssmp", label: "SkywarsSMP" }, { id: "lifesteal", label: "Lifesteal" }, { id: "servers", label: "Server directory" },
  ] },
  staff: { title: "Staff & Applications", path: "/staff", views: [
    { id: "staff", label: "Staff" }, { id: "apply", label: "Apply for staff" }, { id: "applications", label: "My applications" },
  ] },
  account: { title: "Account & Store", path: "/account", views: [
    { id: "dashboard", label: "Dashboard" }, { id: "profile", label: "Profile" }, { id: "store", label: "Store" },
    { id: "cart", label: "Cart" }, { id: "checkout", label: "Checkout" },
  ] },
} as const;

export type PageGroup = keyof typeof PAGE_GROUPS;

export function combinedPageUrl(group: PageGroup, view: string, search = "", hash = "") {
  const params = new URLSearchParams(search);
  params.set("view", view);
  return `${PAGE_GROUPS[group].path}?${params}${hash}`;
}

/** Old addresses remain entry points, but their full content lives in a combined view. */
export default function CombinedPage({ group, legacyView }: { group: PageGroup; legacyView?: string }) {
  const location = useLocation();
  const [params] = useSearchParams();
  const config = PAGE_GROUPS[group];
  if (legacyView) return <Navigate to={combinedPageUrl(group, legacyView, location.search, location.hash)} replace />;
  const requested = params.get("view");
  const view = config.views.find(item => item.id === requested)?.id ?? config.views[0].id;
  const content = {
    support: <Support />, faq: <Faq />, rules: <Rules />, terms: <Terms />, privacy: <Privacy />, status: <Status />,
    connect: <Connect />, gamemodes: <GameModes />, skywarssmp: <SkywarsSMP />, lifesteal: <Gamemode slug="lifesteal" />, servers: <Servers />,
    staff: <Staff />, apply: <Apply />, applications: <ApplicationStatus />,
    dashboard: <Dashboard />, profile: <Profile />, store: <Store />, cart: <Cart />, checkout: <Checkout />,
  }[view];
  return <div className="min-w-0 flex-1">
    <header className="border-b border-border bg-card px-5 pb-5 pt-20 md:px-10 md:pt-8">
      <p className="mb-4 font-display text-xl font-semibold">{config.title}</p>
      <nav aria-label={config.title} className="flex flex-wrap gap-2">
        {config.views.map(item => <Link key={item.id} to={combinedPageUrl(group, item.id)} aria-current={view === item.id ? "page" : undefined}
          className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${view === item.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
          {item.label}
        </Link>)}
      </nav>
    </header>
    <div key={view}>{content}</div>
  </div>;
}