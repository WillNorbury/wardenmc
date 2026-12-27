import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import NotFound from "./NotFound";
import Footer from "@/components/site/Footer";
import { VerifiedBadge } from "@/components/site/VerifiedBadge";
import AffiliatesCard from "@/components/site/AffiliatesCard";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { ALL_ROLES, roleLabel, isVerifiedRole, type AppRole } from "@/lib/roles";
import { matchesUserSlug, userProfileSlug, userProfilePath } from "@/lib/userSlug";
import {
  Loader2,
  Download,
  Heart,
  Calendar,
  Pencil,
  MoreHorizontal,
  Camera,
  Film,
  Play,
  Upload,
  Users,
  Globe,
  Flag,
  Link as LinkIcon,
  Boxes,
  Building2,
  Swords,
  Skull,
  Target,
  Crosshair,
  Trophy,
  Clock,
  Coins,
  Bug,
  BadgeCheck,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import ReportDialog from "@/components/site/ReportDialog";
import { PostCard } from "@/components/site/PostCard";
import { fetchPosts, toggleLike, type Post } from "@/lib/posts";
import AvatarFilePicker from "@/components/profile/AvatarFilePicker";
import { uploadAvatar, uploadBanner } from "@/lib/avatarUpload";
import { fetchLiveTwitchLogins } from "@/lib/twitch-live";
import { twitchWatchPath } from "@/lib/twitch-watch";
import ProfileRecentBroadcasts from "@/components/site/ProfileRecentBroadcasts";

type Profile = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  mc_username: string | null;
  bio: string | null;
  created_at: string;
  twitch_login: string | null;
  banner_url: string | null;
};

type ProfileClip = { id: string; title: string; created_at: string; url: string };

type Project = {
  kind: "mod" | "plugin";
  id: string;
  slug?: string;
  name: string;
  description: string | null;
  icon_url: string | null;
  category: string | null;
  tags: string[];
  likes: number;
  short_id: string;
  updated_at: string | null;
};

type PlayerStats = {
  player_name: string;
  kills: number;
  deaths: number;
  killstreak: number;
  best_killstreak: number;
  playtime_seconds: number;
  balance: number;
  mob_kills: number;
  kdr: number;
  last_seen_at: string | null;
  updated_at: string | null;
};

const roleRank = (r: AppRole) => {
  const idx = ALL_ROLES.findIndex((x) => x.value === r);
  return idx === -1 ? 999 : idx;
};

const timeAgo = (iso: string | null) => {
  if (!iso) return "recently";
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  const d = s / 86400;
  if (d < 1) return "today";
  if (d < 30) return `${Math.floor(d)} days ago`;
  const mo = d / 30;
  if (mo < 12) return `${Math.floor(mo)} month${Math.floor(mo) === 1 ? "" : "s"} ago`;
  const y = Math.floor(d / 365);
  return `${y} year${y === 1 ? "" : "s"} ago`;
};

const UserProfile = () => {
  const { handle, tab } = useParams<{ handle: string; tab?: string }>();
  const isHandle = !!handle && handle.startsWith("@") && handle.length > 1;
  const slug = isHandle ? handle.slice(1) : undefined;
  const [activeTab, setActiveTab] = useState("home");
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setActiveTab("home");
  }, [slug]);

  useEffect(() => {
    if (isHandle && tab) navigate(`/@${slug}`, { replace: true });
  }, [isHandle, slug, tab, navigate]);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [orgs, setOrgs] = useState<{ id: string; slug: string; name: string; avatar_url: string | null; role: string }[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followingCount, setFollowingCount] = useState(0);
  const [affiliateCount, setAffiliateCount] = useState(0);
  const [affiliateOf, setAffiliateOf] = useState<{ id: string; display_name: string | null; mc_username: string | null; avatar_url: string | null }[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [followBusy, setFollowBusy] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editDisplay, setEditDisplay] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editAvatar, setEditAvatar] = useState("");
  const [editAvatarFile, setEditAvatarFile] = useState<File | null>(null);
  const [editAvatarPreview, setEditAvatarPreview] = useState<string | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [clips, setClips] = useState<ProfileClip[]>([]);
  const [clipCount, setClipCount] = useState(0);
  const [editBannerFile, setEditBannerFile] = useState<File | null>(null);
  const [editBannerPreview, setEditBannerPreview] = useState<string | null>(null);
  const [editBannerRemoved, setEditBannerRemoved] = useState(false);

  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [ignStats, setIgnStats] = useState<PlayerStats | null>(null);
  const [twitchLive, setTwitchLive] = useState(false);

  const isOwn = !!user && !!profile && user.id === profile.id;

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setNotFound(false);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, display_name, avatar_url, mc_username, bio, created_at, verified, account_type, business_website, business_contact, business_category, twitch_login, banner_url");
      const match = (profiles ?? []).find((p) => matchesUserSlug(p, slug))
        ?? (user?.id.toLowerCase().startsWith(slug.trim().toLowerCase())
          ? (profiles ?? []).find((p) => p.id === user.id)
          : null);
      if (!match) {
        // No website account matches — fall back to an in-game name (IGN) view
        // so leaderboard rows for unlinked players still resolve to a page.
        const ign = (slug ?? "").trim();
        const { data: sdata } = await (supabase as any).rpc("get_player_stats_by_name", { _player_name: ign });
        const s = (sdata as any[])?.[0];
        if (!cancelled) {
          setIgnStats(
            s
              ? {
                  player_name: s.player_name,
                  kills: s.kills ?? 0,
                  deaths: s.deaths ?? 0,
                  killstreak: s.killstreak ?? 0,
                  best_killstreak: s.best_killstreak ?? 0,
                  playtime_seconds: s.playtime_seconds ?? 0,
                  balance: s.balance ?? 0,
                  mob_kills: s.mob_kills ?? 0,
                  kdr: Number(s.kdr) || 0,
                  last_seen_at: s.last_seen_at ?? null,
                  updated_at: s.updated_at ?? null,
                }
              : null,
          );
          setNotFound(true);
          setProfile(null);
          setLoading(false);
        }
        return;
      }
      setIgnStats(null);
      const p = match as Profile;
      setProfile(p);
      setTwitchLive(false);
      if (p.twitch_login) {
        fetchLiveTwitchLogins([p.twitch_login]).then((live) => {
          if (!cancelled) setTwitchLive(live.has(p.twitch_login!.toLowerCase()));
        });
      }
      const canonicalSlug = userProfileSlug(p);
      if (canonicalSlug !== slug.trim().toLowerCase()) {
        navigate(`/@${canonicalSlug}`, { replace: true });
      }
      document.title = `${p.display_name ?? "Player"} — Warden Network`;

      // Roles
      const { data: r } = await supabase
        .from("user_roles").select("role").eq("user_id", p.id);
      setRoles(((r ?? []) as { role: AppRole }[]).map((x) => x.role).sort((a, b) => roleRank(a) - roleRank(b)));

      // Gameplay stats (matched by Minecraft username)
      if (p.mc_username) {
        (supabase as any).rpc("get_player_stats_by_name", { _player_name: p.mc_username })
          .then(({ data: sdata }: any) => {
            if (cancelled) return;
            const s = (sdata as any[])?.[0];
            if (s) setStats({
              player_name: s.player_name,
              kills: s.kills ?? 0,
              deaths: s.deaths ?? 0,
              killstreak: s.killstreak ?? 0,
              best_killstreak: s.best_killstreak ?? 0,
              playtime_seconds: s.playtime_seconds ?? 0,
              balance: s.balance ?? 0,
              mob_kills: s.mob_kills ?? 0,
              kdr: Number(s.kdr) || 0,
              last_seen_at: s.last_seen_at ?? null,
              updated_at: s.updated_at ?? null,
            });
          });
      }

      // Projects: match by author = display_name or mc_username
      const authorMatches = [p.display_name, p.mc_username].filter(Boolean) as string[];
      let allProjects: Project[] = [];
      if (authorMatches.length > 0) {
        const [{ data: mods }, { data: plugins }] = await Promise.all([
          (supabase.from("mods" as any) as any)
            .select("id, slug, short_id, name, description, icon_url, category, tags, updated_at")
            .eq("published", true)
            .in("author", authorMatches),
          (supabase.from("plugins" as any) as any)
            .select("id, short_id, name, description, icon_url, category, tags, updated_at")
            .eq("published", true)
            .in("author", authorMatches),
        ]);
        const modIds = (mods ?? []).map((m: any) => m.id);
        let likesByMod: Record<string, number> = {};
        if (modIds.length) {
          const { data: likes } = await (supabase as any).rpc("get_mod_like_counts", { _mod_ids: modIds });
          for (const l of (likes ?? []) as { mod_id: string; likes: number }[]) {
            likesByMod[l.mod_id] = Number(l.likes) || 0;
          }
        }

        allProjects = [
          ...((mods ?? []) as any[]).map((m) => ({
            kind: "mod" as const, id: m.id, slug: m.slug, short_id: m.short_id,
            name: m.name, description: m.description, icon_url: m.icon_url,
            category: m.category, tags: m.tags ?? [], updated_at: m.updated_at,
            likes: likesByMod[m.id] ?? 0,
          })),
          ...((plugins ?? []) as any[]).map((pl) => ({
            kind: "plugin" as const, id: pl.id, short_id: pl.short_id,
            name: pl.name, description: pl.description, icon_url: pl.icon_url,
            category: pl.category, tags: pl.tags ?? [], updated_at: pl.updated_at,
            likes: 0,
          })),
        ];
      }
      setProjects(allProjects);

      // Organizations the user is a member of
      const { data: memberships } = await supabase
        .from("organization_members")
        .select("role, organizations(id, slug, name, avatar_url)")
        .eq("user_id", p.id);
      setOrgs(
        ((memberships ?? []) as any[])
          .filter((m) => m.organizations)
          .map((m) => ({
            id: m.organizations.id,
            slug: m.organizations.slug,
            name: m.organizations.name,
            avatar_url: m.organizations.avatar_url,
            role: m.role,
          }))
      );

      // Follower counts (via secure RPC so the social graph is not enumerable)
      const { data: followers } = await supabase
        .rpc("get_follower_count", { _user_id: p.id });
      setFollowerCount((followers as number | null) ?? 0);
      const { data: following } = await supabase.rpc("get_following_count", { _user_id: p.id });
      setFollowingCount((following as number | null) ?? 0);
      const { count: affiliatesTotal } = await (supabase as any).from("user_affiliates").select("affiliate_id", { count: "exact", head: true }).eq("owner_id", p.id);
      setAffiliateCount(affiliatesTotal ?? 0);
      const { data: affRows } = await (supabase as any).from("user_affiliates").select("owner_id").eq("affiliate_id", p.id);
      const ownerIds = (affRows ?? []).map((r: any) => r.owner_id as string).filter(Boolean);
      if (ownerIds.length > 0) {
        const { data: ops } = await supabase.from("profiles").select("id, display_name, mc_username, avatar_url").in("id", ownerIds);
        setAffiliateOf((ops as any) ?? []);
      } else setAffiliateOf([]);
      // Clips this member uploaded; playback links come from the listed-clips function.
      setClips([]); setClipCount(0);
      supabase.from("community_clips").select("id, title, created_at", { count: "exact" })
        .eq("user_id", p.id).order("created_at", { ascending: false }).order("id").limit(60)
        .then(async ({ data: clipRows, count }) => {
          if (cancelled || !clipRows?.length) return;
          setClipCount(count ?? clipRows.length);
          setClips(clipRows.map((c) => ({ ...c, url: "" })));
          const { data: links } = await supabase.functions.invoke("clip-playback-urls", { body: { clip_ids: clipRows.map((c) => c.id) } });
          const urls: Record<string, string> = links?.urls ?? {};
          if (!cancelled) setClips(clipRows.map((c) => ({ ...c, url: urls[c.id] ?? "" })));
        });
      fetchPosts({ authorId: p.id, viewerId: user?.id ?? null }).then(setPosts).catch(() => setPosts([]));
      if (user?.id && user.id !== p.id) {
        const { data: a } = await supabase
          .from("user_follows").select("follower_id")
          .eq("follower_id", user.id).eq("followee_id", p.id).maybeSingle();
        setIsFollowing(!!a);
      } else {
        setIsFollowing(false);
      }

      setLoading(false);
    })();
  }, [slug, user?.id, navigate]);

  const openEdit = () => {
    if (!profile) return;
    setEditDisplay(profile.display_name ?? "");
    setEditBio(profile.bio ?? "");
    setEditAvatar(profile.avatar_url ?? "");
    setEditAvatarFile(null);
    setEditAvatarPreview(null);
    setEditBannerFile(null);
    if (editBannerPreview) URL.revokeObjectURL(editBannerPreview);
    setEditBannerPreview(null);
    setEditBannerRemoved(false);
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!profile) return;
    setEditBusy(true);
    let nextAvatar = editAvatar;
    if (editAvatarFile) {
      try {
        nextAvatar = await uploadAvatar(profile.id, editAvatarFile);
      } catch (error) {
        setEditBusy(false);
        toast.error(error instanceof Error ? error.message : "Could not upload photo.");
        return;
      }
    }
    let nextBanner = editBannerRemoved ? null : profile.banner_url;
    if (editBannerFile) {
      try {
        nextBanner = await uploadBanner(profile.id, editBannerFile);
      } catch (error) {
        setEditBusy(false);
        toast.error(error instanceof Error ? error.message : "Could not upload banner.");
        return;
      }
    }
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: editDisplay.trim() || null,
        bio: editBio.trim() || null,
        avatar_url: nextAvatar || null,
        banner_url: nextBanner,
      })
      .eq("id", profile.id);
    setEditBusy(false);
    if (error) { toast.error(error.message); return; }
    setProfile({ ...profile, display_name: editDisplay.trim() || null, bio: editBio.trim() || null, avatar_url: nextAvatar || null, banner_url: nextBanner });
    setEditOpen(false);
    toast.success("Profile updated");
  };

  useEffect(() => {
    const onFollowed = (event: Event) => {
      const detail = (event as CustomEvent<{ followerId: string; followeeId: string }>).detail;
      if (detail?.followerId === user?.id && detail?.followeeId === profile?.id && !isFollowing) {
        setIsFollowing(true);
        setFollowerCount(count => count + 1);
      }
    };
    window.addEventListener("site-user-followed", onFollowed);
    return () => window.removeEventListener("site-user-followed", onFollowed);
  }, [user?.id, profile?.id, isFollowing]);

  const toggleFollow = async () => {
    if (!user) { toast.error("Sign in to follow players"); return; }
    if (!profile) return;
    setFollowBusy(true);
    if (isFollowing) {
      const { error } = await supabase
        .from("user_follows").delete()
        .eq("follower_id", user.id).eq("followee_id", profile.id);
      if (error) toast.error(error.message);
      else { setIsFollowing(false); setFollowerCount((c) => Math.max(0, c - 1)); }
    } else {
      const { error } = await supabase
        .from("user_follows")
        .insert({ follower_id: user.id, followee_id: profile.id });
      if (error) toast.error(error.message);
      else { setIsFollowing(true); setFollowerCount((c) => c + 1); }
    }
    setFollowBusy(false);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Profile link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const actions = !profile ? null : (
    <>
      {isOwn ? (
        <>
          <Button variant="secondary" className="rounded-full" onClick={openEdit}>Customize profile</Button>
          <Button asChild variant="secondary" className="rounded-full"><Link to="/clips">Manage clips</Link></Button>
        </>
      ) : user ? (
        <Button className="rounded-full group" variant={isFollowing ? "secondary" : "default"} onClick={toggleFollow} disabled={followBusy}>
          {followBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isFollowing ? (
            <><span className="group-hover:hidden">Following</span><span className="hidden group-hover:inline">Unfollow</span></>
          ) : (
            <>Follow</>
          )}
        </Button>
      ) : (
        <Button asChild className="rounded-full"><Link to="/auth">Follow</Link></Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="icon" className="rounded-full" aria-label="More options">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onClick={copyLink}>
            <LinkIcon className="h-4 w-4 mr-2" /> Copy profile link
          </DropdownMenuItem>
          {profile.mc_username && <DropdownMenuItem onSelect={() => navigate(`/punishments/${encodeURIComponent(profile.mc_username ?? "")}`)}><Flag className="h-4 w-4 mr-2" /> Punishment history</DropdownMenuItem>}
          {isOwn ? (
            <DropdownMenuItem onClick={() => navigate("/profile")}>
              <Pencil className="h-4 w-4 mr-2" /> Account settings
            </DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setReportOpen(true); }} className="text-destructive focus:text-destructive">
                <Flag className="h-4 w-4 mr-2" /> Report user
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
        <Footer />
      </div>
    );
  }

  if (notFound || !profile) {
    const ign = ignStats?.player_name ?? (slug ?? "");
    return (
      <div className="min-h-screen flex flex-col">
        
        <main className="flex-1 container mx-auto px-4 pt-10 pb-16 max-w-3xl">
          {ignStats ? (
            <>
              <div className="flex items-center gap-5 pb-6 border-b border-border">
                <Avatar className="h-20 w-20 rounded-md border border-border shrink-0">
                  <AvatarImage src={`https://mc-heads.net/avatar/${encodeURIComponent(ign)}/256`} />
                  <AvatarFallback>{ign.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <h1 className="text-2xl md:text-3xl font-display font-bold leading-tight truncate">{ign}</h1>
                  <p className="text-sm text-muted-foreground mt-1">
                    In-game player · no linked website account
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
                {[
                  { label: "Kills", value: ignStats.kills, icon: Swords },
                  { label: "Deaths", value: ignStats.deaths, icon: Skull },
                  { label: "K/D", value: ignStats.kdr.toFixed(2), icon: Target },
                  { label: "Best streak", value: ignStats.best_killstreak, icon: Crosshair },
                  { label: "Killstreak", value: ignStats.killstreak, icon: Trophy },
                  { label: "Playtime", value: `${Math.floor(ignStats.playtime_seconds / 3600)}h`, icon: Clock },
                  { label: "Balance", value: `$${Math.round(ignStats.balance).toLocaleString()}`, icon: Coins },
                  { label: "Mob kills", value: ignStats.mob_kills, icon: Bug },
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <Card key={s.label} className="p-4">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        <Icon className="h-3.5 w-3.5" /> {s.label}
                      </div>
                      <div className="font-display text-xl font-bold">{s.value}</div>
                    </Card>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 mt-6">
                <Button asChild variant="outline">
                  <Link to={`/punishments/${encodeURIComponent(ign)}`}>View punishment history</Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link to="/leaderboard">Back to leaderboard</Link>
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center py-16">
              <h1 className="text-3xl font-display font-bold mb-2">Player not found</h1>
              <p className="text-muted-foreground mb-6">
                No member or in-game player matches “{slug}”.
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                <Button asChild><Link to="/users">Browse all members</Link></Button>
                <Button asChild variant="outline">
                  <Link to={`/punishments/${encodeURIComponent(slug ?? "")}`}>Check punishments</Link>
                </Button>
              </div>
            </div>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  const initials = (profile.display_name ?? "?").slice(0, 2).toUpperCase();
  const avatar = profile.avatar_url || (profile.mc_username ? `https://mc-heads.net/avatar/${profile.mc_username}/256` : undefined);
  const isVerified = !!((profile as any).verified || roles.some(isVerifiedRole) || followerCount >= 1000);
  const joined = new Date(profile.created_at).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const businessWebsite: string | null = /^https?:\/\//i.test((profile as any).business_website ?? "") ? (profile as any).business_website : null;
  const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;
  const tabTrigger = "shrink-0 rounded-none border-b-2 border-transparent bg-transparent px-1 py-3 text-base font-semibold text-muted-foreground shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none";
  const likePost = user ? async (post: Post) => {
    try {
      await toggleLike(post.id, user.id, post.likedByMe);
      setPosts((ps) => ps.map((x) => x.id === post.id ? { ...x, likedByMe: !x.likedByMe, likes: x.likes + (x.likedByMe ? -1 : 1) } : x));
    } catch (e: any) { toast.error(e.message); }
  } : undefined;
  const clipTile = (clip: ProfileClip, className = "") => (
    <Link key={clip.id} to={`/clips?clip=${clip.id}`} className={`group block min-w-0 ${className}`}>
      <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
        {clip.url ? (
          <video src={`${clip.url}#t=0.5`} muted playsInline preload="metadata" aria-hidden="true" tabIndex={-1} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center"><Film className="h-8 w-8 text-muted-foreground" /></div>
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-background/0 opacity-0 transition group-hover:bg-background/40 group-hover:opacity-100 group-focus-visible:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground"><Play className="ml-0.5 h-5 w-5" /></span>
        </span>
      </div>
      <p className="mt-3 line-clamp-2 break-words font-semibold leading-snug text-foreground">{clip.title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{timeAgo(clip.created_at)}</p>
    </Link>
  );

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <main className="flex-1 w-full max-w-[1284px] mx-auto min-w-0 px-4 sm:px-6 pt-16 md:pt-6 pb-16">
        <div className="min-w-0">
        {/* Channel banner */}
        <div data-context-user-id={profile.id} className="relative h-24 w-full overflow-hidden rounded-xl sm:h-auto sm:aspect-[6.2/1] bg-gradient-to-r from-primary/40 via-primary/10 to-accent/30">
          {profile.banner_url && <img src={profile.banner_url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          {isOwn && (
            <Button size="sm" variant="secondary" className="absolute bottom-3 right-3 rounded-full" onClick={openEdit}>
              <Camera className="mr-2 h-4 w-4" /> Edit
            </Button>
          )}
        </div>

        {/* Channel header */}
        <div data-context-user-id={profile.id} className="mt-5 flex items-start gap-4 sm:mt-7 sm:gap-6">
          <div className="relative shrink-0">
            {twitchLive && profile.twitch_login ? (
              <Link to={twitchWatchPath(profile.twitch_login)} aria-label="Watch livestream on website">
                <Avatar className="h-20 w-20 sm:h-40 sm:w-40 rounded-full bg-card twitch-live-glow">
                  <AvatarImage src={avatar} />
                  <AvatarFallback className="text-3xl">{initials}</AvatarFallback>
                </Avatar>
              </Link>
            ) : (
              <Avatar className="h-20 w-20 sm:h-40 sm:w-40 rounded-full bg-card">
                <AvatarImage src={avatar} />
                <AvatarFallback className="text-3xl">{initials}</AvatarFallback>
              </Avatar>
            )}
            {twitchLive && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-[#a855f7] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Live</span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="flex flex-wrap items-center gap-2 break-words font-display text-2xl font-bold leading-tight sm:text-4xl">
              {profile.display_name ?? "Unnamed Player"}
              {isVerified && <VerifiedBadge className="h-5 w-5 sm:h-6 sm:w-6" />}
              {affiliateOf.map((a) => {
                const name = a.display_name ?? a.mc_username ?? "Player";
                return (
                  <Link key={a.id} to={userProfilePath(a as any)} aria-label={`Affiliate of ${name}`}>
                    <Avatar className="h-6 w-6 rounded-sm border border-border">
                      <AvatarImage src={a.avatar_url || (a.mc_username ? `https://mc-heads.net/avatar/${a.mc_username}/64` : undefined)} />
                      <AvatarFallback className="text-[8px] rounded-sm">{name.slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                  </Link>
                );
              })}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">@{userProfileSlug(profile)}</span>
              <span aria-hidden="true">·</span><span>{plural(followerCount, "follower")}</span>
              <span aria-hidden="true">·</span><span>{plural(clipCount, "clip")}</span>
              <span aria-hidden="true">·</span><span>{plural(posts.length, "post")}</span>
            </p>
            <button type="button" onClick={() => setAboutOpen(true)} className="mt-2 flex max-w-2xl items-baseline gap-1 text-left text-sm text-muted-foreground hover:text-foreground">
              <span className="line-clamp-1 break-words">{profile.bio || (isOwn ? "Add a description to tell people about yourself." : `Joined ${joined}`)}</span>
              <span className="shrink-0 font-semibold text-foreground">...more</span>
            </button>
            {businessWebsite && (
              <a href={businessWebsite} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-flex max-w-full items-center gap-1.5 text-sm text-primary hover:underline">
                <LinkIcon className="h-4 w-4 shrink-0" /> <span className="truncate">{businessWebsite.replace(/^https?:\/\//i, "").replace(/\/$/, "")}</span>
              </a>
            )}
            {roles.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {roles.slice(0, 3).map((r) => <Badge key={r} variant="secondary" className="rounded-full">{roleLabel(r)}</Badge>)}
              </div>
            )}

            <div className="mt-4 hidden flex-wrap items-center gap-2 sm:flex">{actions}</div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 sm:hidden">{actions}</div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
          <TabsList className="h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-b border-border bg-transparent p-0">
            <TabsTrigger value="home" className={tabTrigger}>Home</TabsTrigger>
            <TabsTrigger value="clips" className={tabTrigger}>Clips</TabsTrigger>
            <TabsTrigger value="posts" className={tabTrigger}>Posts</TabsTrigger>
            <TabsTrigger value="projects" className={tabTrigger}>Projects</TabsTrigger>
            {stats && <TabsTrigger value="stats" className={tabTrigger}>Stats</TabsTrigger>}
            <TabsTrigger value="affiliates" className={tabTrigger}>Affiliates</TabsTrigger>
            <TabsTrigger value="organizations" className={tabTrigger}>Organizations</TabsTrigger>
          </TabsList>

          <TabsContent value="home" className="mt-0 space-y-10 py-6">
            <ProfileRecentBroadcasts login={profile.twitch_login} />
            {clips.length === 0 && posts.length === 0 && projects.length === 0 && !profile.twitch_login ? (
              <div className="py-16 text-center">
                <Film className="mx-auto h-10 w-10 text-muted-foreground" />
                <h2 className="mt-4 font-display text-xl font-bold">Nothing posted yet</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isOwn ? "Clips and posts you share will show up here." : "This member hasn't shared any clips or posts."}
                </p>
              </div>
            ) : (
              <>
                {clips.length > 0 && (
                  <section aria-labelledby="profile-home-clips">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h2 id="profile-home-clips" className="font-display text-xl font-bold">Clips</h2>
                      <Button variant="ghost" size="sm" className="rounded-full" onClick={() => setActiveTab("clips")}>View all</Button>
                    </div>
                    <div className="flex snap-x gap-4 overflow-x-auto pb-2">
                      {clips.slice(0, 12).map((clip) => clipTile(clip, "w-64 shrink-0 snap-start sm:w-80"))}
                    </div>
                  </section>
                )}
                {posts.length > 0 && (
                  <section aria-labelledby="profile-home-posts">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h2 id="profile-home-posts" className="font-display text-xl font-bold">Posts</h2>
                      <Button variant="ghost" size="sm" className="rounded-full" onClick={() => setActiveTab("posts")}>View all</Button>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {posts.slice(0, 3).map((p) => <PostCard key={p.id} post={p} onLike={likePost} />)}
                    </div>
                  </section>
                )}
                {projects.length > 0 && (
                  <section aria-labelledby="profile-home-projects">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h2 id="profile-home-projects" className="font-display text-xl font-bold">Projects</h2>
                      <Button variant="ghost" size="sm" className="rounded-full" onClick={() => setActiveTab("projects")}>View all</Button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {projects.slice(0, 4).map((p) => (
                        <Link key={`${p.kind}-${p.id}`} to={p.kind === "mod" ? `/mod/${p.slug}` : `/plugin/${p.short_id}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/50">
                          {p.icon_url ? (
                            <img src={p.icon_url} alt="" className="h-12 w-12 shrink-0 rounded-md border border-border object-cover" />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-primary/10"><Boxes className="h-5 w-5 text-primary" /></div>
                          )}
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{p.name}</div>
                            <div className="text-xs capitalize text-muted-foreground">{p.kind} · {timeAgo(p.updated_at)}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="clips" className="mt-0 py-6">
            {isOwn && (
              <div className="mb-5 flex justify-end">
                <Button asChild variant="secondary" size="sm" className="rounded-full"><Link to="/clips"><Upload className="mr-2 h-4 w-4" /> Upload clip</Link></Button>
              </div>
            )}
            {clips.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">{isOwn ? "You haven't uploaded any clips yet." : "No clips yet."}</p>
            ) : (
              <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {clips.map((clip) => clipTile(clip))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="posts" className="mt-0 min-h-40 max-w-2xl space-y-3 py-6">
            {posts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-10">No posts yet.</p>
            ) : posts.map((p) => <PostCard key={p.id} post={p} onLike={likePost} />)}
          </TabsContent>

        {stats && (
          <TabsContent value="stats" className="mt-0 max-w-3xl py-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Kills", value: stats.kills.toLocaleString(), icon: Swords },
                { label: "Deaths", value: stats.deaths.toLocaleString(), icon: Skull },
                { label: "KDR", value: Number(stats.kdr).toFixed(2), icon: Target },
                { label: "Killstreak", value: stats.killstreak.toLocaleString(), icon: Crosshair },
                { label: "Best Streak", value: stats.best_killstreak.toLocaleString(), icon: Trophy },
                { label: "Playtime", value: stats.playtime_seconds >= 3600 ? `${Math.floor(stats.playtime_seconds / 3600)}h` : `${Math.floor(stats.playtime_seconds / 60)}m`, icon: Clock },
                { label: "Balance", value: `$${stats.balance.toLocaleString()}`, icon: Coins },
                { label: "Mob Kills", value: stats.mob_kills.toLocaleString(), icon: Bug },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.label} className="rounded-lg border border-border/60 bg-card/50 p-3 text-center">
                    <Icon className="h-4 w-4 mx-auto mb-1.5 text-muted-foreground" />
                    <div className="font-display text-lg font-bold text-foreground">{s.value}</div>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.label}</div>
                  </div>
                );
              })}
            </div>
            {stats.last_seen_at && (
              <p className="text-xs text-muted-foreground mt-3">Last seen {timeAgo(stats.last_seen_at)}</p>
            )}
          </TabsContent>
        )}

          <TabsContent value="projects" className="mt-0 max-w-3xl py-6">
          <div className="space-y-3">
            {projects.length === 0 ? (
              <Card className="p-10 text-center">
                <Boxes className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <h2 className="font-bold text-lg mb-1">No projects yet</h2>
                <p className="text-sm text-muted-foreground">
                  {isOwn ? "Projects you publish will show up here." : "This member hasn't published any projects."}
                </p>
              </Card>
            ) : (
              projects.map((p) => {
                const href = p.kind === "mod" ? `/mod/${p.slug}` : `/plugin/${p.short_id}`;
                return (
                  <Link key={`${p.kind}-${p.id}`} to={href}>
                    <Card className="p-4 hover:border-primary/50 transition-colors">
                      <div className="flex items-start gap-4">
                        {p.icon_url ? (
                          <img src={p.icon_url} alt="" className="h-16 w-16 rounded-md object-cover border border-border bg-card shrink-0" />
                        ) : (
                          <div className="h-16 w-16 rounded-md bg-primary/10 border border-primary/30 flex items-center justify-center shrink-0">
                            <Boxes className="h-7 w-7 text-primary" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-base">{p.name}</h3>
                            <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                              <Globe className="h-3 w-3" /> Public
                            </span>
                          </div>
                          {p.description && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{p.description}</p>
                          )}
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {p.category && (
                              <Badge variant="secondary" className="rounded-full">{p.category}</Badge>
                            )}
                            {p.tags?.slice(0, 3).map((t) => (
                              <Badge key={t} variant="secondary" className="rounded-full">{t}</Badge>
                            ))}
                          </div>
                        </div>
                        <div className="text-right text-sm text-muted-foreground shrink-0 space-y-1">
                          <div className="flex items-center justify-end gap-3">
                            <span className="flex items-center gap-1"><Download className="h-3.5 w-3.5" /> 0</span>
                            <span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> {p.likes}</span>
                          </div>
                          <div className="text-xs">{timeAgo(p.updated_at)}</div>
                        </div>
                      </div>
                    </Card>
                  </Link>
                );
              })
            )}
          </div>
          </TabsContent>
          <TabsContent value="affiliates" className="mt-0 max-w-3xl py-6">
            <AffiliatesCard profileId={profile.id} isOwn={isOwn} viewerId={user?.id} />
          </TabsContent>
          <TabsContent value="organizations" className="mt-0 max-w-3xl py-6">
            <div className="space-y-3">
              <h3 className="font-bold mb-3 flex items-center gap-2">
                <Building2 className="h-4 w-4" /> Organizations
              </h3>
              {orgs.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {isOwn ? "You're not a member of any organizations yet." : "No organizations."}
                </p>
              ) : (
                <ul className="space-y-2">
                  {orgs.map((o) => {
                    const initials = o.name.slice(0, 2).toUpperCase();
                    return (
                      <li key={o.id}>
                        <Link
                          to={`/organization/${o.slug}`}
                          className="flex items-center gap-3 rounded-md p-2 -mx-2 hover:bg-muted transition-colors"
                        >
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={o.avatar_url ?? undefined} />
                            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-sm truncate">{o.name}</div>
                            <div className="text-xs text-muted-foreground capitalize">{o.role}</div>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </TabsContent>
        </Tabs>
        </div>
      </main>

      <ReportDialog
        targetType="user"
        targetId={profile.id}
        targetLabel={profile.display_name ?? profile.mc_username ?? "User"}
        open={reportOpen}
        onOpenChange={setReportOpen}
      />

      {/* About dialog */}
      <Dialog open={aboutOpen} onOpenChange={setAboutOpen}>
        <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>About {profile.display_name ?? "this account"}</DialogTitle>
          </DialogHeader>
          {profile.bio && <p className="whitespace-pre-line break-words text-sm">{profile.bio}</p>}
          <ul className="space-y-4 text-sm text-muted-foreground">
            <li className="flex items-center gap-4"><Calendar className="h-5 w-5 text-foreground shrink-0" /> Joined {joined}</li>
            <li className="flex items-center gap-4"><Users className="h-5 w-5 text-foreground shrink-0" /> {plural(followerCount, "follower")} · {followingCount.toLocaleString()} following</li>
            <li className="flex items-center gap-4"><LinkIcon className="h-5 w-5 text-foreground shrink-0" /> <button onClick={() => { setActiveTab("affiliates"); setAboutOpen(false); }} className="hover:underline">{plural(affiliateCount, "affiliate")}</button></li>
            {isVerified && (
              <li className="flex items-center gap-4"><BadgeCheck className="h-5 w-5 text-foreground shrink-0" /> Verified account</li>
            )}
            {roles.length > 0 && (
              <li className="flex items-center gap-4"><ShieldCheck className="h-5 w-5 text-foreground shrink-0" /> {roles.slice(0, 3).map(roleLabel).join(", ")}</li>
            )}
            {affiliateOf.map((a) => (
              <li key={a.id} className="flex items-center gap-4">
                <LinkIcon className="h-5 w-5 text-foreground shrink-0" />
                <span>An affiliate of <Link to={userProfilePath(a as any)} className="text-primary hover:underline">@{a.mc_username ?? a.display_name ?? "Player"}</Link></span>
              </li>
            ))}
            {(profile as any).account_type === "business" && (
              <li className="flex items-center gap-4"><Building2 className="h-5 w-5 text-foreground shrink-0" /> {(profile as any).business_category || "Business"}</li>
            )}
            {(profile as any).account_type === "business" && (profile as any).business_contact && (
              <li className="flex items-center gap-4 break-all"><Globe className="h-5 w-5 text-foreground shrink-0" /> {(profile as any).business_contact}</li>
            )}
            {profile.mc_username && (
              <li className="flex items-center gap-4"><Globe className="h-5 w-5 text-foreground shrink-0" /> Connected via Minecraft</li>
            )}
          </ul>
          {isOwn && (profile as any).account_type === "business" && (
            <Link to="/profile" className="text-xs text-primary hover:underline">Edit business details</Link>
          )}
        </DialogContent>
      </Dialog>
      {/* Edit dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit profile</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="dn">Display name</Label>
              <Input id="dn" value={editDisplay} onChange={(e) => setEditDisplay(e.target.value)} />
            </div>
            <div>
              <Label>Profile photo</Label>
              <div className="flex items-center gap-3 mt-2">
                <Avatar className="h-12 w-12 shrink-0"><AvatarImage src={editAvatarPreview || editAvatar || undefined} /><AvatarFallback>{initials}</AvatarFallback></Avatar>
                <AvatarFilePicker disabled={editBusy} onChange={(file, preview) => { setEditAvatarFile(file); setEditAvatarPreview(preview); }} />
              </div>
            </div>
            <div>
              <Label>Banner</Label>
              <div className="mt-2 aspect-[6.2/1] overflow-hidden rounded-lg bg-gradient-to-r from-primary/40 via-primary/10 to-accent/30">
                {(editBannerPreview || (!editBannerRemoved && profile.banner_url)) && <img src={editBannerPreview || profile.banner_url || undefined} alt="Banner preview" className="h-full w-full object-cover" />}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" disabled={editBusy} asChild>
                  <label className="cursor-pointer">
                    <Camera className="mr-2 h-4 w-4" /> Choose banner
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={editBusy} onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (!file) return;
                      if (editBannerPreview) URL.revokeObjectURL(editBannerPreview);
                      setEditBannerFile(file);
                      setEditBannerPreview(URL.createObjectURL(file));
                      setEditBannerRemoved(false);
                    }} />
                  </label>
                </Button>
                {(editBannerPreview || (!editBannerRemoved && profile.banner_url)) && (
                  <Button type="button" variant="ghost" size="sm" disabled={editBusy} onClick={() => { setEditBannerFile(null); setEditBannerPreview(null); setEditBannerRemoved(true); }}>Remove</Button>
                )}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">PNG, JPG, or WebP; wide images work best; up to 10 MB.</p>
            </div>
            <div>
              <Label htmlFor="bio">Bio</Label>
              <Textarea id="bio" value={editBio} onChange={(e) => setEditBio(e.target.value)} rows={3} placeholder="A few words about you" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={saveEdit} disabled={editBusy}>
              {editBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

// Single-segment paths that don't start with "@" aren't profiles.
const UserProfileRoute = () => {
  const { handle } = useParams<{ handle: string }>();
  if (!handle?.startsWith("@") || handle.length < 2) return <NotFound />;
  return <UserProfile />;
};

export default UserProfileRoute;
