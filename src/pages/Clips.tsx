import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Film, Upload, Search, Loader2, Trash2, Link2, Play, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { userProfilePath } from "@/lib/userSlug";
import Footer from "@/components/site/Footer";
import ClipPlayer from "@/components/site/ClipPlayer";
import { ClipComments, ClipLikeButton } from "@/components/site/ClipSocial";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { CLIP_BUCKET, clipStoragePath, validateClip } from "@/lib/clips";

type Clip = { id: string; user_id: string; title: string; description: string; storage_path: string; created_at: string; url: string };

type Creator = { id: string; display_name: string | null; mc_username: string | null; avatar_url: string | null };

function ClipVideo({ clip, preview = false }: { clip: Clip; preview?: boolean }) {
  const [failed, setFailed] = useState(false);
  const [duration, setDuration] = useState(0);
  return <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-video">
    {failed ? <p role="alert" className="flex h-full items-center justify-center px-4 text-center text-sm text-muted-foreground">This video could not play. Try another browser or an MP4 version.</p> : <video key={clip.url} src={`${clip.url}#t=0.5`} onLoadedMetadata={e => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)} controls={!preview} muted={preview} playsInline preload="metadata" aria-label={clip.title} className="h-full w-full object-cover" onError={() => setFailed(true)} />}{preview && duration > 0 && <span className="absolute bottom-2 right-2 rounded bg-video/85 px-1.5 py-0.5 text-xs font-semibold text-video-foreground">{Math.floor(duration / 60)}:{String(Math.floor(duration % 60)).padStart(2, "0")}</span>}
  </div>;
}

export default function Clips() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [clips, setClips] = useState<Clip[]>([]);
  const [creators, setCreators] = useState<Record<string, Creator>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [mine, setMine] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteClip, setDeleteClip] = useState<Clip | null>(null);
  const [formError, setFormError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const requestedId = params.get("clip") ?? "";
  const [directClip, setDirectClip] = useState<Clip | null>(null);
  const [directLoading, setDirectLoading] = useState(Boolean(requestedId));
  const selected = clips.find(clip => clip.id === requestedId) ?? directClip;

  // A share link can point at a clip outside the page's most recent load, so
  // fetch that one clip directly instead of reporting it as unavailable.
  useEffect(() => {
    let cancelled = false;
    setDirectClip(null);
    if (!requestedId) { setDirectLoading(false); return; }
    if (loading) return;
    if (clips.some(clip => clip.id === requestedId)) { setDirectLoading(false); return; }
    setDirectLoading(true);
    void (async () => {
      try {
        const { data, error } = await supabase.from("community_clips").select("*").eq("id", requestedId).maybeSingle();
        if (cancelled) return;
        if (error || !data) { setDirectClip(null); return; }
        const { data: links, error: linkError } = await supabase.functions.invoke("clip-playback-urls", { body: { clip_ids: [data.id] } });
        if (cancelled) return;
        const url = (links?.urls as Record<string, string> | undefined)?.[data.id] ?? "";
        if (linkError || !url) { setDirectClip(null); return; }
        setDirectClip({ ...data, url });
        const { data: profile } = await supabase.from("profiles").select("id,display_name,mc_username,avatar_url").eq("id", data.user_id).maybeSingle();
        if (!cancelled && profile) setCreators(previous => previous[profile.id] ? previous : { ...previous, [profile.id]: profile });
      } catch {
        if (!cancelled) setDirectClip(null);
      } finally {
        if (!cancelled) setDirectLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [requestedId, loading, clips]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { data, error } = await supabase.from("community_clips").select("*").order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      const ids = (data ?? []).map(clip => clip.id);
      if (!ids.length) { setClips([]); return; }
      const { data: links, error: urlError } = await supabase.functions.invoke("clip-playback-urls", { body: { clip_ids: ids } });
      if (urlError) throw urlError;
      const urls: Record<string, string> = links?.urls ?? {};
      const resolved = (data ?? []).map(clip => ({ ...clip, url: urls[clip.id] ?? "" }));
      setClips(resolved);
      const { data: profiles } = await supabase.from("profiles").select("id,display_name,mc_username,avatar_url").in("id", [...new Set(resolved.map(clip => clip.user_id))]);
      setCreators(Object.fromEntries((profiles ?? []).map(profile => [profile.id, profile])));
    } catch (err) { setError(err instanceof Error ? err.message : "Clips could not be loaded."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    document.title = "Community Clips — Warden Network";
    void load();
    const timer = window.setInterval(() => void load(), 50 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [load]);

  async function upload(event: React.FormEvent) {
    event.preventDefault();
    if (!user || uploading) return;
    if (!file) { setFormError("Choose a video to upload."); return; }
    const validation = validateClip(file, title);
    if (validation) { setFormError(validation); return; }
    setUploading(true); setFormError("");
    const path = clipStoragePath(user.id, crypto.randomUUID(), file.name);
    try {
      const { error: uploadError } = await supabase.storage.from(CLIP_BUCKET).upload(path, file, { contentType: file.type || "video/mp4", upsert: false });
      if (uploadError) throw uploadError;
      const { data, error: saveError } = await supabase.from("community_clips").insert({ user_id: user.id, title: title.trim(), description: description.trim(), storage_path: path }).select("id").single();
      if (saveError) { await supabase.storage.from(CLIP_BUCKET).remove([path]); throw saveError; }
      setUploadOpen(false); setTitle(""); setDescription(""); setFile(null);
      toast.success("Clip uploaded");
      await load(); setParams({ clip: data.id });
    } catch (err) { setFormError(err instanceof Error ? err.message : "Upload failed. Please try again."); }
    finally { setUploading(false); }
  }

  async function removeClip() {
    if (!deleteClip || user?.id !== deleteClip.user_id || deleting) return;
    setDeleting(true);
    try {
      // Delete the video first so existing playback links stop working.
      const { error: storageError } = await supabase.storage.from(CLIP_BUCKET).remove([deleteClip.storage_path]);
      if (storageError) throw new Error("The clip's video could not be deleted. Please try again.");
      const { error } = await supabase.from("community_clips").delete().eq("id", deleteClip.id).eq("user_id", user.id);
      if (error) throw error;
      toast.success("Clip deleted");
      setDeleteClip(null); setParams({}); await load();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Could not delete clip."); }
    finally { setDeleting(false); }
  }

  const filtered = clips.filter(clip => (!mine || clip.user_id === user?.id) && `${clip.title} ${clip.description}`.toLowerCase().includes(query.toLowerCase()));
  const watch = (clip: Clip) => setParams(previous => { const next = new URLSearchParams(previous); next.set("clip", clip.id); return next; });
  const closeWatch = () => setParams(previous => { const next = new URLSearchParams(previous); next.delete("clip"); return next; });
  const creatorName = (clip: Clip) => creators[clip.user_id]?.display_name || creators[clip.user_id]?.mc_username || "Community member";
  const creatorAvatar = (clip: Clip) => <Avatar className="h-9 w-9 shrink-0"><AvatarImage src={creators[clip.user_id]?.avatar_url ?? undefined} alt="" /><AvatarFallback className="bg-secondary text-xs">{creatorName(clip).slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>;
  const creatorLink = (clip: Clip) => creators[clip.user_id] ? <Link to={userProfilePath(creators[clip.user_id])} className="hover:text-foreground">{creatorName(clip)}</Link> : creatorName(clip);
  const tile = (clip: Clip, related = false) => <article key={clip.id} className={related ? "flex items-start gap-3" : "min-w-0"}>
    <button aria-label={`Watch ${clip.title}`} onClick={() => watch(clip)} className={`group relative block overflow-hidden rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${related ? "w-[46%] shrink-0" : "w-full"}`}>
      <ClipVideo clip={clip} preview /><span className="absolute inset-0 flex items-center justify-center bg-video/10 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><Play className="h-10 w-10 fill-current text-video-foreground" /></span>
    </button>
    <div className={related ? "min-w-0 flex-1" : "mt-3 flex items-start gap-3"}>
      {!related && creatorAvatar(clip)}
      <div className="min-w-0 flex-1">
        <button onClick={() => watch(clip)} className="line-clamp-2 w-full break-words text-left text-sm font-semibold leading-snug hover:text-primary">{clip.title}</button>
        <p className="mt-1 truncate text-xs text-muted-foreground">{creatorLink(clip)}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{new Date(clip.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p>
      </div>
      {!related && user?.id === clip.user_id && <Button variant="ghost" size="icon" aria-label={`Delete ${clip.title}`} onClick={() => setDeleteClip(clip)}><Trash2 className="h-4 w-4" /></Button>}
    </div>
  </article>;
  async function copyLink(clip: Clip) {
    try {
      // The dedicated share address is what people post; the ?clip= viewer stays
      // an internal watching state, not a share link.
      const sharePath = `/clip-share/${clip.id}.html`;
      const response = await fetch(sharePath).catch(() => null);
      const html = response?.ok ? await response.text() : "";
      const hasPreview = html.includes(`<meta name="warden-clip-id" content="${clip.id}">`);
      await navigator.clipboard.writeText(`https://wardenhq.xyz${sharePath}`);
      toast.success(hasPreview ? "Clip share link copied" : "Clip share link copied — Discord preview available after the next site publish");
    } catch { toast.error("Could not copy the link."); }
  }
  return <div className="flex min-h-screen flex-col">
    <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pt-20 pb-16 sm:px-6 md:pt-10 lg:px-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">{params.get("clip") && <Button variant="ghost" size="icon" aria-label="Back to clips" onClick={closeWatch}><ArrowLeft className="h-5 w-5" /></Button>}<Film className="h-6 w-6 text-primary" /><h1 className="font-sans text-2xl font-semibold tracking-tight">Clips</h1></div>
        <div className="relative order-3 w-full sm:order-none sm:max-w-md sm:flex-1"><Search className="absolute left-4 top-3 h-4 w-4 text-muted-foreground" /><Input className="rounded-full bg-card pl-11" placeholder="Search clips…" aria-label="Search clips" value={query} onChange={e => setQuery(e.target.value)} /></div>
        {user ? <Button variant="secondary" className="rounded-full" onClick={() => setUploadOpen(true)}><Upload className="mr-2 h-4 w-4" />Upload clip</Button> : <Button asChild variant="secondary" className="rounded-full"><Link to="/auth"><Upload className="mr-2 h-4 w-4" />Sign in to upload</Link></Button>}
      </header>
      {loading || directLoading ? <div className="py-16 text-center" role="status"><Loader2 className="mx-auto h-7 w-7 animate-spin text-primary" /><p className="mt-3 text-muted-foreground">Loading clips…</p></div> : error ? <div role="alert" className="py-10"><p className="text-destructive">{error}</p><Button className="mt-4" variant="outline" onClick={() => void load()}>Try again</Button></div> : selected ?
        <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0">
            <ClipPlayer key={selected.id} src={selected.url} title={selected.title} autoPlay />
            <h2 className="mt-4 break-words font-sans text-xl font-semibold leading-tight tracking-normal">{selected.title}</h2>
            <div className="my-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">{creatorAvatar(selected)}<div className="min-w-0"><p className="truncate text-sm font-semibold">{creatorLink(selected)}</p><p className="text-xs text-muted-foreground">Community creator</p></div></div>
              <div className="flex flex-wrap items-center gap-2 [&_button]:rounded-full"><ClipLikeButton clipId={selected.id} /><Button variant="secondary" size="sm" onClick={() => void copyLink(selected)}><Link2 className="h-4 w-4" />Copy link</Button>{user?.id === selected.user_id && <Button variant="ghost" size="icon" aria-label={`Delete ${selected.title}`} onClick={() => setDeleteClip(selected)}><Trash2 className="h-4 w-4" /></Button>}</div>
            </div>
            <div className="rounded-xl bg-muted p-4"><p className="text-sm font-semibold">{new Date(selected.created_at).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}</p>{selected.description && <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">{selected.description}</p>}</div>
            <div className="mt-5 [&>section]:border-0 [&>section]:px-0"><ClipComments key={selected.id} clipId={selected.id} /></div>
          </div>
          <aside aria-label="More clips" className="min-w-0 space-y-4"><h2 className="font-sans text-base font-semibold tracking-normal">More clips</h2>{filtered.filter(clip => clip.id !== selected.id).map(clip => tile(clip, true))}{!filtered.some(clip => clip.id !== selected.id) && <p className="text-sm text-muted-foreground">No more clips to show.</p>}</aside>
        </div> : <>
          <nav aria-label="Clip filters" className="mb-7 flex gap-2 overflow-x-auto pb-1"><Button size="sm" variant={!mine ? "default" : "secondary"} aria-pressed={!mine} onClick={() => setMine(false)}>All clips</Button>{user && <Button size="sm" variant={mine ? "default" : "secondary"} aria-pressed={mine} onClick={() => setMine(true)}>My clips</Button>}</nav>
          {params.get("clip") && <p role="status" className="mb-6 text-muted-foreground">This clip is no longer available.</p>}
          {filtered.length ? <div className="grid gap-x-5 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">{filtered.map(clip => tile(clip))}</div> : <div className="py-20 text-center"><Film className="mx-auto h-12 w-12 text-primary" /><h2 className="mt-5 font-sans text-xl font-semibold">{query || mine ? "No matching clips" : "No clips yet"}</h2></div>}
        </>}
    </main><Footer />
    <Dialog open={uploadOpen} onOpenChange={open => { if (!uploading) { setUploadOpen(open); setFormError(""); } }}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>Upload clip</DialogTitle></DialogHeader><form onSubmit={upload} className="space-y-5"><div><Label htmlFor="clip-title">Title</Label><Input id="clip-title" value={title} onChange={e => setTitle(e.target.value)} maxLength={120} required disabled={uploading} /></div><div><Label htmlFor="clip-description">Description (optional)</Label><Textarea id="clip-description" value={description} onChange={e => setDescription(e.target.value)} maxLength={1000} disabled={uploading} /></div><div><Label htmlFor="clip-file">Video</Label><Input ref={fileRef} id="clip-file" type="file" accept=".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime" onChange={e => setFile(e.target.files?.[0] ?? null)} disabled={uploading} className="mt-2" /><p className="mt-2 text-xs text-muted-foreground">MP4, WebM or MOV · Up to 50 MB · Public clip</p></div>{formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}<Button type="submit" disabled={uploading} className="w-full">{uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}{uploading ? "Uploading…" : "Publish clip"}</Button></form></DialogContent></Dialog>
    <Dialog open={!!deleteClip} onOpenChange={open => { if (!open && !deleting) setDeleteClip(null); }}><DialogContent><DialogHeader><DialogTitle>Delete clip?</DialogTitle></DialogHeader><p className="break-words text-muted-foreground">{deleteClip?.title}</p><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setDeleteClip(null)} disabled={deleting}>Cancel</Button><Button variant="destructive" onClick={() => void removeClip()} disabled={deleting}>{deleting ? "Deleting…" : "Delete clip"}</Button></div></DialogContent></Dialog>
  </div>;
}