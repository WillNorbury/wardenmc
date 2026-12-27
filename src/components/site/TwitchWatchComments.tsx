import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { z } from "zod";

export const watchCommentBody = z.string().trim().min(1).max(500);
export default function TwitchWatchComments({ channel, videoId }: { channel: string; videoId: string }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const key = ["twitch-watch-comments", channel, videoId];
  const [text, setText] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [page, setPage] = useState(0);
  const query = useQuery({ queryKey: [...key, page], queryFn: async () => {
    const data = [];
    const target = (page + 1) * 100;
    while (data.length < target) {
      const { data: batch, error } = await supabase.from("twitch_watch_comments").select("id,user_id,parent_id,body,created_at").eq("channel", channel).eq("video_id", videoId).order("created_at").order("id").range(data.length, Math.min(data.length + 99, target - 1));
      if (error) throw error;
      if (!batch?.length) break;
      data.push(...batch);
    }
    const ids = [...new Set(data.map(c => c.user_id))];
    const profiles = [];
    for (let offset = 0; offset < ids.length; offset += 100) {
      const { data: batch, error } = await supabase.from("profiles").select("id,display_name").in("id", ids.slice(offset, offset + 100));
      if (error) throw error;
      profiles.push(...(batch ?? []));
    }
    return data.map(c => ({ ...c, name: profiles?.find(p => p.id === c.user_id)?.display_name || "Member" }));
  }});
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const subscription = supabase.channel(`watch-${channel}-${videoId}-${Math.random()}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "twitch_watch_comments", filter: `channel=eq.${channel}` }, () => {
      clearTimeout(timer); timer = setTimeout(() => void client.invalidateQueries({ queryKey: ["twitch-watch-comments", channel, videoId] }), 300);
    }).subscribe();
    return () => { clearTimeout(timer); void supabase.removeChannel(subscription); };
  }, [channel, videoId, client]);
  const send = useMutation({ mutationFn: async (parent: string | null) => {
    if (!user) throw new Error("Sign in to comment.");
    const body = watchCommentBody.parse(parent ? replyText : text);
    const { error } = await supabase.from("twitch_watch_comments").insert({ channel, video_id: videoId, user_id: user.id, parent_id: parent, body });
    if (error) throw error;
  }, onSuccess: () => { setText(""); setReply(null); setReplyText(""); void client.invalidateQueries({ queryKey: key }); } });
  const remove = useMutation({ mutationFn: async (id: string) => {
    if (!user) throw new Error("Sign in to delete comments.");
    const { error } = await supabase.from("twitch_watch_comments").delete().eq("id", id).eq("user_id", user.id);
    if (error) throw error;
  }, onSuccess: () => void client.invalidateQueries({ queryKey: key }) });
  const rows = query.data ?? [];
  const render = (c: typeof rows[number]) => <article key={c.id} aria-label={`Comment by ${c.name}`} className="min-w-0 space-y-2 rounded-xl border border-border bg-card p-4">
    <p className="text-sm font-semibold">{c.name} <span className="font-normal text-xs text-muted-foreground">{new Date(c.created_at).toLocaleString()}</span></p>
    <p className="whitespace-pre-wrap break-words text-sm">{c.body}</p>
    <div className="flex gap-2">{user && !c.parent_id && <Button variant="ghost" size="sm" onClick={() => { setReply(c.id); setReplyText(""); }}>Reply</Button>}{user?.id === c.user_id && <Button variant="ghost" size="sm" disabled={remove.isPending} onClick={() => remove.mutate(c.id)}>Delete comment</Button>}</div>
    {reply === c.id && <form onSubmit={e => { e.preventDefault(); send.mutate(c.id); }} className="space-y-2"><Textarea aria-label="Your reply" maxLength={500} value={replyText} onChange={e => setReplyText(e.target.value)} /><Button disabled={send.isPending || !watchCommentBody.safeParse(replyText).success}>Post reply</Button><Button type="button" variant="ghost" onClick={() => setReply(null)}>Cancel reply</Button></form>}
  </article>;
  return <section aria-label="Website comments" className="space-y-4">
    <h2 className="font-display text-2xl font-bold">Website comments</h2><p className="text-sm text-muted-foreground">Join the conversation with your Warden account. These comments are public and separate from Twitch chat.</p>
    {user ? <form className="space-y-2" onSubmit={e => { e.preventDefault(); send.mutate(null); }}><Textarea aria-label="Your comment" placeholder="Add a comment…" value={text} maxLength={500} onChange={e => setText(e.target.value)} /><Button disabled={send.isPending || !watchCommentBody.safeParse(text).success}>Post comment</Button></form> : <Button asChild variant="outline"><Link to={`/auth?next=${encodeURIComponent(window.location.pathname + window.location.search)}`}>Sign in to comment</Link></Button>}
    {(send.isError || remove.isError) && <p role="alert">Your comment could not be saved. Please try again.</p>}
    {query.isPending ? <p role="status">Loading comments…</p> : query.isError ? <div role="alert"><p>Comments couldn’t load.</p><Button variant="outline" onClick={() => void query.refetch()}>Retry comments</Button></div> : rows.length === 0 ? <p className="text-muted-foreground">No comments yet. Start the conversation!</p> : rows.filter(c => !c.parent_id).map(c => <div key={c.id} className="space-y-2">{render(c)}<div className="ml-5 space-y-2 border-l border-border pl-3">{rows.filter(r => r.parent_id === c.id).map(render)}</div></div>)}
    {rows.length === (page + 1) * 100 && <Button variant="outline" onClick={() => setPage(p => p + 1)}>Load more comments</Button>}
  </section>;
}
