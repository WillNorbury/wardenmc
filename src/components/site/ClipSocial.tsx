import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Loader2, MessageCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const MAX_CLIP_COMMENT = 500;

export function ClipLikeButton({ clipId, compact }: { clipId: string; compact?: boolean }) {
  const { user } = useAuth();
  const [count, setCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    void supabase.rpc("get_clip_like_count", { _clip_id: clipId }).then(({ data }) => { if (live && typeof data === "number") setCount(data); });
    if (user) void supabase.from("clip_likes").select("user_id").eq("clip_id", clipId).eq("user_id", user.id).maybeSingle().then(({ data }) => { if (live) setLiked(!!data); });
    else setLiked(false);
    return () => { live = false; };
  }, [clipId, user]);
  const toggle = async () => {
    if (!user) { toast.error("Sign in to like clips."); return; }
    setBusy(true);
    const { error } = liked
      ? await supabase.from("clip_likes").delete().eq("clip_id", clipId).eq("user_id", user.id)
      : await supabase.from("clip_likes").insert({ clip_id: clipId, user_id: user.id });
    setBusy(false);
    if (error) { toast.error("Could not update your like."); return; }
    setCount(c => c + (liked ? -1 : 1));
    setLiked(!liked);
  };
  return (
    <Button variant={liked ? "default" : "outline"} size="sm" disabled={busy} aria-pressed={liked} aria-label={liked ? "Unlike clip" : "Like clip"} onClick={toggle}>
      <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />{compact ? count : `${count} ${count === 1 ? "like" : "likes"}`}
    </Button>
  );
}

type Comment = { parent_id: string | null; id: string; user_id: string; body: string; created_at: string; name: string; avatar: string | null };

export function ClipComments({ clipId }: { clipId: string }) {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [own, setOwn] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [reacting, setReacting] = useState(false);
  const load = useCallback(async () => {
    setError("");
    try {
      const rows = [];
      let offset = 0;
      while (true) {
        const { data, error } = await supabase.from("clip_comments").select("id,user_id,body,created_at,parent_id").eq("clip_id", clipId).order("created_at", { ascending: true }).order("id").range(offset, offset + 199);
        if (error) throw error;
        if (!data?.length) break;
        rows.push(...data); offset += data.length;
      }
      const ids = [...new Set(rows.map(r => r.user_id))];
      const { data: profs, error: profileError } = ids.length ? await supabase.from("profiles").select("id,display_name,mc_username,avatar_url").in("id", ids) : { data: [], error: null };
      if (profileError) throw profileError;
      const map = new Map((profs ?? []).map(p => [p.id, p]));
      setComments(rows.map(r => { const p = map.get(r.user_id); return { ...r, name: p?.display_name || p?.mc_username || "Member", avatar: p?.avatar_url ?? null }; }));
      const { data: totals, error: countError } = await supabase.rpc("get_clip_comment_reaction_counts", { _clip_id: clipId });
      if (countError) throw countError;
      setCounts(Object.fromEntries((totals ?? []).map(r => [`${r.comment_id}:${r.reaction}`, Number(r.total)])));
      const mine = new Set<string>();
      if (user && rows.length) {
        let position = 0;
        while (true) {
          const { data, error } = await supabase.from("clip_comment_reactions").select("comment_id,reaction").eq("user_id", user.id).in("comment_id", rows.map(r => r.id)).order("comment_id").order("reaction").range(position, position + 199);
          if (error) throw error;
          if (!data?.length) break;
          data.forEach(r => mine.add(`${r.comment_id}:${r.reaction}`)); position += data.length;
        }
      }
      setOwn(mine);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not load comments."); }
    finally { setLoading(false); }
  }, [clipId, user?.id]);
  useEffect(() => { setLoading(true); void load(); }, [load]);
  const send = async (parent: string | null = null) => {
    const body = (parent ? replyText : text).trim();
    if (!user || !body || sending) return;
    setSending(true);
    const { error } = await supabase.from("clip_comments").insert({ clip_id: clipId, user_id: user.id, parent_id: parent, body: body.slice(0, MAX_CLIP_COMMENT) });
    setSending(false);
    if (error) { toast.error(error.message); return; }
    if (parent) { setReplyText(""); setReplyTo(null); } else setText("");
    void load();
  };
  const react = async (id: string, reaction: string) => {
    if (!user) { toast.error("Sign in to react to comments."); return; }
    if (reacting) return;
    setReacting(true);
    const key = `${id}:${reaction}`;
    const { error } = own.has(key)
      ? await supabase.from("clip_comment_reactions").delete().eq("comment_id", id).eq("user_id", user.id).eq("reaction", reaction)
      : await supabase.from("clip_comment_reactions").insert({ comment_id: id, user_id: user.id, reaction });
    setReacting(false);
    if (error) { toast.error(error.message); return; }
    void load();
  };
  const remove = async (id: string) => {
    const { error } = await supabase.from("clip_comments").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    void load();
  };
  const renderComment = (c: Comment) => <article aria-label={`Comment by ${c.name}`} className="flex gap-3">
    {c.avatar ? <img src={c.avatar} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" /> : <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">{c.name[0]?.toUpperCase()}</div>}
    <div className="min-w-0 flex-1">
      <p className="text-xs"><span className="font-semibold">{c.name}</span> <span className="text-muted-foreground">{new Date(c.created_at).toLocaleString()}</span></p>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm">{c.body}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        {[["like", "👍", "Like"], ["heart", "❤️", "Heart"], ["laugh", "😂", "Laugh"]].map(([key, emoji, label]) => <Button key={key} variant={own.has(`${c.id}:${key}`) ? "secondary" : "ghost"} size="sm" className="h-8 rounded-full px-2" aria-label={`${label} comment`} aria-pressed={own.has(`${c.id}:${key}`)} disabled={reacting} onClick={() => void react(c.id, key)}>{emoji} {counts[`${c.id}:${key}`] ?? 0}</Button>)}
        <Button variant="ghost" size="sm" className="h-8 rounded-full" onClick={() => { if (!user) { toast.error("Sign in to reply to comments."); return; } setReplyTo(comments.find(root => root.id === c.parent_id) ?? c); setReplyText(""); }}>Reply</Button>
        {user?.id === c.user_id && <Button variant="ghost" size="icon" aria-label="Delete comment" onClick={() => void remove(c.id)}><Trash2 className="h-4 w-4" /></Button>}
      </div>
    </div>
  </article>;
  return <section className="border-t border-border px-5 py-4" aria-label="Comments">
    <h3 className="flex items-center gap-2 text-sm font-semibold"><MessageCircle className="h-4 w-4" />Comments ({comments.length})</h3>
    {user ? <div className="mt-3 space-y-2"><Textarea value={text} maxLength={MAX_CLIP_COMMENT} onChange={e => setText(e.target.value)} placeholder="Write a comment…" aria-label="Write a comment" rows={2} /><div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">{text.length}/{MAX_CLIP_COMMENT}</span><Button size="sm" disabled={sending || !text.trim()} onClick={() => void send()}>Post</Button></div></div> : <p className="mt-3 text-sm text-muted-foreground"><Link to="/auth" className="text-primary underline">Sign in</Link> to comment, react or reply.</p>}
    {error && <div role="alert" className="mt-4"><p className="text-sm text-destructive">{error}</p><Button variant="ghost" size="sm" onClick={() => void load()}>Try again</Button></div>}
    {loading ? <Loader2 className="mt-4 h-5 w-5 animate-spin text-primary" /> : <ul className="mt-5 space-y-6">
      {comments.filter(c => !c.parent_id).map(c => <li key={c.id}>{renderComment(c)}
        {comments.some(r => r.parent_id === c.id) && <ul aria-label={`Replies to ${c.name}`} className="ml-5 mt-4 space-y-4 border-l border-border pl-4 sm:ml-10">{comments.filter(r => r.parent_id === c.id).map(r => <li key={r.id}>{renderComment(r)}</li>)}</ul>}
        {replyTo?.id === c.id && <div className="ml-5 mt-3 space-y-2 sm:ml-10"><LabelText name={c.name} /><Textarea autoFocus aria-label="Write a reply" placeholder="Write a reply…" value={replyText} maxLength={MAX_CLIP_COMMENT} onChange={e => setReplyText(e.target.value)} /><div className="flex justify-end gap-2"><Button variant="ghost" size="sm" onClick={() => { setReplyTo(null); setReplyText(""); }}>Cancel</Button><Button size="sm" disabled={sending || !replyText.trim()} onClick={() => void send(c.id)}>Post reply</Button></div></div>}
      </li>)}
      {!comments.length && !error && <li className="text-sm text-muted-foreground">No comments yet. Be the first!</li>}
    </ul>}
  </section>;
}
function LabelText({ name }: { name: string }) { return <p className="text-xs text-muted-foreground">Replying to {name}</p>; }
