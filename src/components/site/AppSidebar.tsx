import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/lib/auth";
import logo from "@/assets/warden-network-icon.png";
import DiscordMark from "./DiscordMark";
import spectorLogo from "@/assets/spectorclient-logo.png";
import skywarsLogo from "@/assets/skywarssmp-logo.png";
import {
  Home,
  Gamepad2,
  LayoutDashboard,
  Puzzle,
  Layers,
  Users,
  MessageSquare,
  ShieldCheck,
  ScrollText,
  HelpCircle,
  FileText,
  User as UserIcon,
  Shield,
  LogIn,
  Activity,
  Headset,
  Bot,
  Radio,
  Sparkles,
  Server,
  Building2,
  Film,
  ShoppingBag,
  ShoppingCart,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type NavItem = { to: string; label: string; icon?: typeof Home; image?: string; external?: boolean };
type NavGroup = { id: string; label: string; items: NavItem[]; defaultOpen?: boolean };

const spectorclientGroup: NavGroup = {
  id: "spectorclient",
  label: "SpectorClient",
  items: [
    { to: "https://spectorclient.com", label: "Download", image: spectorLogo, external: true },
    { to: "https://modrinth.com/organization/spectordev", label: "Modrinth Org", image: spectorLogo, external: true },
  ],
};

const mainGroup: NavGroup = {
  id: "main",
  label: "Main",
  defaultOpen: true,
  items: [{ to: "/", label: "Home", icon: Home }],
};

const browseGroup: NavGroup = {
  id: "browse",
  label: "Browse",
  items: [
    { to: "/discover", label: "Discover", icon: Compass },
    { to: "/servers", label: "Servers", icon: Server },
    { to: "/gamemodes", label: "Game Modes", icon: Gamepad2 },
    { to: "/plugins", label: "Plugins", icon: Puzzle },
    { to: "/plugins/categories", label: "Categories", icon: Layers },
    { to: "/plugins/developers", label: "Developers", icon: Users },
    { to: "/organizations", label: "Organizations", icon: Building2 },
    { to: "/posts", label: "Posts", icon: MessageSquare },
  ],
};

const communityGroup: NavGroup = {
  id: "community",
  label: "Community",
  items: [
    { to: "/community", label: "Community hub", icon: Users },
    { to: "/forums", label: "Forums", icon: MessageSquare },
    { to: "/users", label: "Members", icon: Users },
    { to: "/staff", label: "Staff", icon: ShieldCheck },
    { to: "/partners", label: "Partners", icon: Users },
  ],
};

const discordGroup: NavGroup = {
  id: "discord",
  label: "Discord",
  items: [
    { to: "/discord", label: "Discord", icon: DiscordMark },
    { to: "/yapin", label: "Yapin'", icon: Sparkles },
    { to: "/bot", label: "Bot", icon: Bot },
    { to: "/bot/commands", label: "Bot commands", icon: ScrollText },
  ],
};

const mediaGroup: NavGroup = {
  id: "media",
  label: "Streaming",
  items: [
    { to: "/live", label: "Live", icon: Radio },
    { to: "/famous-streamers", label: "Famous Streamers", icon: Radio },
    { to: "/clips", label: "Clips", icon: Film },
  ],
};

const helpGroup: NavGroup = {
  id: "help",
  label: "Help & Info",
  items: [
    { to: "/support", label: "Support", icon: Headset },
    { to: "/ban-appeals", label: "Ban Appeals", icon: Shield },
    { to: "/faq", label: "FAQ", icon: HelpCircle },
    { to: "/rules", label: "Rules", icon: ScrollText },
    { to: "/punishments", label: "Punishments", icon: Shield },
    { to: "/status", label: "Status", icon: Activity },
    { to: "/changelog", label: "Changelog", icon: FileText },
  ],
};

const skywarssmpGroup: NavGroup = {
  id: "skywarssmp",
  label: "SkywarsSMP",
  items: [
    { to: "/skywarssmp", label: "SkywarsSMP", image: skywarsLogo },
    { to: "/skywarssmp/apply", label: "Apply", icon: FileText },
  ],
};

const accountGroup: NavGroup = {
  id: "account",
  label: "Account",
  items: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/profile", label: "Profile", icon: UserIcon },
  ],
};

const applyGroup: NavGroup = {
  id: "apply",
  label: "Apply",
  items: [{ to: "/apply", label: "Apply", icon: FileText }],
};

const storeGroup: NavGroup = {
  id: "store",
  label: "Store",
  items: [
    { to: "/store", label: "Ranks", icon: ShoppingBag },
    { to: "/cart", label: "Cart", icon: ShoppingCart },
  ],
};

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const { pathname } = useLocation();
  const { user, isAdmin } = useAuth();
  const nav = useNavigate();

  const isActive = (path: string) => pathname === path;
  const isExternal = (path: string) => /^https?:\/\//.test(path);

  const renderIcon = (l: NavItem) => {
    const Icon = l.icon;
    if (l.image) {
      return (
        <img
          src={l.image}
          alt=""
          aria-hidden="true"
          className="h-5 w-5 shrink-0 object-contain drop-shadow-[0_0_6px_hsl(var(--primary)/0.45)]"
        />
      );
    }
    return Icon ? <Icon className="h-4 w-4 shrink-0" /> : null;
  };

  const renderItem = (l: NavItem) => (
    <SidebarMenuItem key={l.to}>
      <SidebarMenuButton asChild isActive={!isExternal(l.to) && isActive(l.to)} tooltip={l.label}>
        {l.external || isExternal(l.to) ? (
          <a href={l.to} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
            {renderIcon(l)}
            {!collapsed && <span className="uppercase tracking-wider text-xs">{l.label}</span>}
          </a>
        ) : (
          <Link to={l.to} onClick={() => isMobile && setOpenMobile(false)} className="flex items-center gap-2">
            {renderIcon(l)}
            {!collapsed && <span className="uppercase tracking-wider text-xs">{l.label}</span>}
          </Link>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  const renderGroup = (g: NavGroup) => {
    const hasActive = g.items.some((i) => !isExternal(i.to) && isActive(i.to));

    if (collapsed) {
      return (
        <SidebarGroup key={g.id} className={hasActive ? "data-active-group" : undefined}>
          <SidebarGroupContent>
            <SidebarMenu>{g.items.map(renderItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      );
    }

    return (
      <SidebarGroup key={g.id}>
        <SidebarGroupLabel>{g.label}</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>{g.items.map(renderItem)}</SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    );
  };

  const groups: NavGroup[] = [
    spectorclientGroup,
    mainGroup,
    browseGroup,
    communityGroup,
    discordGroup,
    mediaGroup,
    storeGroup,
    helpGroup,
    skywarssmpGroup,
    ...(user ? [accountGroup] : []),
    ...(isAdmin
      ? [
          applyGroup,
          { id: "admin", label: "Admin", items: [{ to: "/admin", label: "Admin", icon: Shield }] } as NavGroup,
        ]
      : []),
  ];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link to="/" className="flex items-center gap-2 px-2 py-1 group">
          <img src={logo} alt="WardenMC" className="h-8 w-8 transition-transform group-hover:scale-110" />
          {!collapsed && (
            <span className="font-display font-bold text-base tracking-wider">
              WARDEN<span className="text-gradient">MC</span>
            </span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden [&::-webkit-scrollbar]:w-0"
        style={{ scrollbarWidth: "none" }}
      >
        {groups.map(renderGroup)}
      </SidebarContent>

      <SidebarFooter className="shrink-0 border-t border-sidebar-border bg-sidebar p-2">
        {user ? (
          <Button variant="outline" size="sm" onClick={() => nav("/profile")} className="w-full justify-start">
            <UserIcon className="h-4 w-4" />
            {!collapsed && <span className="ml-1">Profile</span>}
          </Button>
        ) : (
          <Button size="sm" onClick={() => nav("/auth")} className="w-full justify-start">
            <LogIn className="h-4 w-4" />
            {!collapsed && <span className="ml-1">Sign in</span>}
          </Button>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
