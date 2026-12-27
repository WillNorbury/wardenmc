import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { UpdatePrompt } from "@/components/site/UpdatePrompt";
import VersionChecker from "@/components/site/VersionChecker";
import { CustomCursor } from "@/components/site/CustomCursor";
import { SiteContextMenu } from "@/components/site/SiteContextMenu";
import { IntroVideoGate } from "@/components/site/IntroVideoGate";
import { ChristmasDecorations } from "@/components/site/ChristmasDecorations";
import { AuthProvider, useAuth } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { DeviceVerificationGate } from "@/components/site/DeviceVerificationGate";
import { MaintenanceGate } from "./components/site/MaintenanceGate.tsx";
import Index from "./pages/Index.tsx";
import Auth from "./pages/Auth.tsx";
import ResetPassword from "./pages/ResetPassword.tsx";
import OAuthConsent from "./pages/OAuthConsent.tsx";
import TwitchReturn from "./pages/oauth/TwitchReturn";
import Admin from "./pages/Admin.tsx";
import CombinedPage from "./pages/CombinedPage";
import CustomApplicationRoute from "./pages/CustomApplicationRoute";
import Users from "./pages/Users.tsx";
import Discord from "./pages/Discord.tsx";
import Bot from "./pages/Bot.tsx";
import BotCommands from "./pages/BotCommands.tsx";
import Forums from "./pages/Forums";
import Discover from "./pages/Discover.tsx";
import BotStatus from "./pages/BotStatus.tsx";
import Posts from "./pages/Posts.tsx";
import PostCompose from "./pages/PostCompose.tsx";
import UserProfile from "./pages/UserProfile.tsx";
import ClipShare from "./pages/ClipShare.tsx";
import Plugins from "./pages/Plugins.tsx";
import PluginCategories from "./pages/PluginCategories.tsx";
import PluginDevelopers from "./pages/PluginDevelopers.tsx";
import PluginDetail from "./pages/PluginDetail.tsx";
import PluginSettings from "./pages/PluginSettings.tsx";
import PluginManifest from "./pages/PluginManifest.tsx";
import NotFound from "./pages/NotFound.tsx";
import { useParams } from "react-router-dom";

// Old /user/:slug links keep working by forwarding to /@slug.
const LegacyUserRedirect = () => {
  const { slug, tab } = useParams();
  return <Navigate to={`/@${slug}${tab ? `/${tab}` : ""}`} replace />;
};
import ApplicationStatus from "./pages/ApplicationStatus.tsx";
import Apply from "./pages/Apply.tsx";
import SkywarsSMPApply from "./pages/SkywarsSMPApply.tsx";
import DupeHApply from "./pages/DupeHApply.tsx";
import DupeH from "./pages/DupeH";
import DupeHStatus from "./pages/DupeHStatus";
import Support from "./pages/Support";
import Partners from "./pages/Partners.tsx";
import PartnerDetail from "./pages/PartnerDetail.tsx";
import Changelog from "./pages/Changelog.tsx";
import Search from "./pages/Search.tsx";
import BanAppeals from "./pages/BanAppeals";
import Live from "./pages/Live.tsx";
import Watch from "./pages/Watch";
import Clips from "./pages/Clips";
import Punishments from "./pages/Punishments";
import StatusIncident from "./pages/StatusIncident.tsx";
import StatusUnsubscribe from "./pages/StatusUnsubscribe.tsx";
import EmailSubscription from "./pages/EmailSubscription.tsx";
import MinecraftChat from "./pages/MinecraftChat.tsx";
import GameModeDetail from "./pages/GameModeDetail.tsx";
import SkywarsDiscord from "./pages/SkywarsDiscord";
import ServerDetail from "./pages/ServerDetail.tsx";
import Organizations from "./pages/Organizations.tsx";
import Organization from "./pages/Organization.tsx";
import OrganizationSettings from "./pages/OrganizationSettings.tsx";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/site/AppSidebar";
import { Menu } from "lucide-react";

const queryClient = new QueryClient();

// Any unmatched /admin/<seg> URL becomes /admin?tab=<seg>.
const AdminTabRedirect = () => {
  const { pathname, search, hash } = useLocation();
  const firstSeg = pathname.replace(/^\/admin\/?/, "").split("/")[0] ?? "";
  if (!firstSeg) return <Navigate to={`/admin${search}${hash}`} replace />;
  return <Navigate to={`/admin?tab=${encodeURIComponent(firstSeg)}`} replace />;
};

const Shell = () => {
  const { pathname } = useLocation();
  const showChristmas = !/^\/(admin|auth|reset-password|oauth|\.lovable)(\/|$)/.test(pathname);
  // The Admin console has its own navigation sidebar; clips and member profiles
  // are full-width pages, so the site sidebar is hidden on all three.
  const hideSidebar =
    pathname.startsWith("/admin") ||
    pathname === "/watch" ||
    pathname === "/clips" ||
    pathname.startsWith("/clips/") ||
    pathname.startsWith("/clip-share") ||
    pathname.startsWith("/@");
  return (
    <MaintenanceGate>
      <SidebarProvider>
        <div className="flex min-h-svh w-full">
          {!hideSidebar && <AppSidebar />}
          <div className="flex min-h-svh w-full min-w-0 flex-1 flex-col">
            <VersionChecker />
            {!hideSidebar && (
              <SidebarTrigger
                aria-label="Open menu"
                className="fixed left-[max(0.75rem,env(safe-area-inset-left))] top-[calc(env(safe-area-inset-top)+0.75rem)] z-40 h-11 w-auto gap-2 rounded-xl border border-border bg-background px-3 text-foreground shadow-lg touch-manipulation md:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
                <span>Menu</span>
              </SidebarTrigger>
            )}
            <IntroVideoGate />
            {showChristmas && <ChristmasDecorations />}
            {pathname.startsWith("/admin") && (
              <div aria-hidden="true" {...{ inert: "" }} className="pointer-events-none fixed inset-0 overflow-hidden">
                <Index />
              </div>
            )}
            <Routes>
              <Route path="/information" element={<CombinedPage group="information" />} />
              <Route path="/network" element={<CombinedPage group="network" />} />
              <Route path="/account" element={<CombinedPage group="account" />} />
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />

              <Route path="/admin" element={<Admin />} />
              <Route path="/admin/*" element={<AdminTabRedirect />} />

              <Route path="/staff" element={<CombinedPage group="staff" />} />
              <Route path="/terms" element={<CombinedPage group="information" legacyView="terms" />} />
              <Route path="/tos" element={<Navigate to="/terms" replace />} />
              <Route path="/privacy" element={<CombinedPage group="information" legacyView="privacy" />} />
              <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
              <Route path="/users" element={<Users />} />
              <Route path="/members" element={<Users />} />
              <Route path="/discord" element={<Discord />} />
              <Route path="/yapin" element={<Navigate to="/discover#community" replace />} />
              <Route path="/yapper" element={<Navigate to="/discover#community" replace />} />
              <Route path="/bot" element={<Bot />} />
              <Route path="/bot/commands" element={<BotCommands />} />
              <Route path="/community" element={<Navigate to="/discover#community" replace />} />
              <Route path="/forums" element={<Forums />} />
              <Route path="/forums/:slug" element={<Forums />} />
              <Route path="/bot/status" element={<BotStatus />} />
              <Route path="/servers" element={<CombinedPage group="network" legacyView="servers" />} />
              <Route path="/server/:slug" element={<ServerDetail />} />
              <Route path="/servers/:slug" element={<ServerDetail />} />
              <Route path="/server" element={<Discord />} />
              <Route path="/posts" element={<Posts />} />
              <Route path="/posts/new" element={<PostCompose />} />
              <Route path="/rules" element={<CombinedPage group="information" legacyView="rules" />} />
              <Route path="/faq" element={<CombinedPage group="information" legacyView="faq" />} />

              <Route path="/profile" element={<CombinedPage group="account" legacyView="profile" />} />
              <Route path="/dashboard" element={<CombinedPage group="account" legacyView="dashboard" />} />
              <Route path="/organizations" element={<Organizations />} />
              <Route path="/organization/:slug" element={<Organization />} />
              <Route path="/organization/:slug/settings" element={<OrganizationSettings />} />
              <Route path="/org/:slug" element={<Organization />} />
              <Route path="/org/:slug/settings" element={<OrganizationSettings />} />
              {/* Profiles live at /@name; the router can't match "@" inside a segment, so UserProfile checks it. */}
              <Route path="/:handle" element={<CustomApplicationRoute fallback={<UserProfile />} />} />
              <Route path="/:handle/:tab" element={<CustomApplicationRoute fallback={<UserProfile />} />} />
              <Route path="/user/:slug" element={<LegacyUserRedirect />} />
              <Route path="/user/:slug/:tab" element={<LegacyUserRedirect />} />

              <Route path="/plugins" element={<Plugins />} />
              <Route path="/plugins/categories" element={<PluginCategories />} />
              <Route path="/plugins/developers" element={<PluginDevelopers />} />
              <Route path="/plugin/:slug" element={<PluginDetail />} />
              <Route path="/plugins/:slug" element={<PluginDetail />} />
              <Route path="/plugin/:slug/settings" element={<PluginSettings />} />
              <Route path="/plugins/:slug/settings" element={<PluginSettings />} />
              <Route path="/plugin/:slug/manifest" element={<PluginManifest />} />
              <Route path="/plugins/:slug/manifest" element={<PluginManifest />} />

              <Route path="/apply" element={<CombinedPage group="staff" legacyView="apply" />} />
              <Route path="/apply/:slug" element={<Apply />} />
              <Route path="/lifesteal" element={<CombinedPage group="network" legacyView="lifesteal" />} />
              <Route path="/connect" element={<CombinedPage group="network" legacyView="connect" />} />
              <Route path="/skywarssmp" element={<CombinedPage group="network" legacyView="skywarssmp" />} />
              <Route path="/skywarssmp/apply" element={<SkywarsSMPApply />} />
              <Route path="/dupeh/apply" element={<DupeHApply />} />
              <Route path="/dupeh/status" element={<DupeHStatus />} />
              <Route path="/dupeh/support" element={<Support network="DupeH" />} />
              <Route path="/dupeh" element={<DupeH />} />
              <Route path="/dupeh/:page" element={<DupeH />} />
              <Route path="/skywarssmp/discord" element={<SkywarsDiscord />} />
              <Route path="/team" element={<Navigate to="/staff#team" replace />} />
              <Route path="/applications" element={<CombinedPage group="staff" legacyView="applications" />} />
              <Route path="/applications/:id" element={<ApplicationStatus />} />

              <Route path="/partners" element={<Partners />} />
              <Route path="/partners/:slug" element={<PartnerDetail />} />

              <Route path="/changelog" element={<Changelog />} />
              <Route path="/changelog/:number" element={<Changelog />} />
              <Route path="/search" element={<Search />} />
              <Route path="/discover" element={<Discover />} />
              <Route path="/support" element={<CombinedPage group="information" legacyView="support" />} />
              <Route path="/ban-appeals" element={<BanAppeals />} />
              <Route path="/appeal" element={<Navigate to="/ban-appeals" replace />} />
              <Route path="/punishments" element={<Punishments />} />
              <Route path="/punishments/:player" element={<Punishments />} />
              <Route path="/cart" element={<CombinedPage group="account" legacyView="cart" />} />
              <Route path="/store" element={<CombinedPage group="account" legacyView="store" />} />
              <Route path="/checkout" element={<CombinedPage group="account" legacyView="checkout" />} />

              <Route path="/watch" element={<Watch />} />
              <Route path="/live" element={<Live />} />
              <Route path="/chat" element={<MinecraftChat />} />
              <Route path="/chat/:slug" element={<MinecraftChat />} />
              <Route path="/clips" element={<Clips />} />
              <Route path="/clip-share/:clipId" element={<ClipShare />} />
              <Route path="/status" element={<CombinedPage group="information" legacyView="status" />} />
              <Route path="/status/unsubscribe" element={<StatusUnsubscribe />} />
              <Route path="/subscribe" element={<EmailSubscription mode="subscribe" />} />
              <Route path="/unsubscribe" element={<EmailSubscription mode="unsubscribe" />} />
              <Route path="/status/:number" element={<StatusIncident />} />
              <Route path="/gamemodes" element={<CombinedPage group="network" legacyView="gamemodes" />} />
              <Route path="/gamemodes/:slug" element={<GameModeDetail />} />

              <Route path="*" element={<CustomApplicationRoute fallback={<NotFound />} />} />
              <Route path="/404" element={<NotFound />} />
            </Routes>
          </div>
        </div>
      </SidebarProvider>
    </MaintenanceGate>
  );
};

// OAuth completion verifies the session server-side and must not be covered by
// maintenance, device prompts, or the welcome tour in the consent popup.
const AppContent = () => {
  const { pathname } = useLocation();
  const { user } = useAuth();
  if (pathname === "/oauth/twitch/return") return <TwitchReturn />;
  return (
    <DeviceVerificationGate key={user?.id ?? "signed-out"}>
      <CartProvider>
        <Shell />
      </CartProvider>
    </DeviceVerificationGate>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <CustomCursor />
      <Toaster />
      <Sonner />
      <UpdatePrompt />
      <BrowserRouter>
        <AuthProvider>
          <SiteContextMenu>
            <AppContent />
          </SiteContextMenu>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
