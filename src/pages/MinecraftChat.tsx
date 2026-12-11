import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MessageSquare, Send, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Footer from "@/components/site/Footer";
import { SEO } from "@/components/site/SEO";
import { edgeFunctionError } from "@/lib/edge-function-error";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Chat = { slug: string; name: string };
type Msg = { id: string; author: string; avatar: string | null; content: string; at: string; fromWebsite: boolean; rank?: string | null };
const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/minecraft-chat`;

export default function MinecraftChat() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [chats, setChats] = useState<Chat[] | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mc, setMc] = useState<string | null | undefined>(undefined);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.from("minecraft_chat_channels").select("slug, name").eq("enabled", true).order("sort_order").then(({ data }) => setChats((data ?? []) as Chat[]));
  }, []);
  useEffect(() => {
    if (chats && chats.length && !chats.some((c) => c.slug === slug)) navigate(`/chat/${chats[0].slug}`, { replace: true });
  }, [chats, slug, navigate]);
  useEffect(() => {
    if (!user) return setMc(null);
    supabase.from("profiles").select("mc_username").eq("id", user.id).maybeSingle().then(({ data }) => setMc(data?.mc_username ?? null));
  }, [user]);

  useEffect(() => {
    if (!slug) return;
    let stop = false;
    setMessages([]);
    const load = async () => {
      try {
        const r = await fetch(`${FN_URL}?chat=${encodeURIComponent(slug)}`, { headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY } });
        const body = await r.json();
        if (stop) return;
        if (!r.ok) setLoadError(body.error ?? "Chat could not load");
        else { setLoadError(null); setMessages(body.messages ?? []); }
      } catch { if (!stop) setLoadError("Chat could not load"); }
    };
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 1500);
    const onVis = () => { if (!document.hidden) load(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, [slug]);

  const lastId = messages.length ? (messages[messages.length - 1] as { id?: string }).id ?? String(messages.length) : "";
  useEffect(() => {
    // Scroll only the chat box (not the page) to the newest message.
    const box = bottom.current?.parentElement;
    if (box) box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
  }, [lastId, slug]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !slug) return;
    setSending(true);
    const { data, error } = await supabase.functions.invoke("minecraft-chat", { body: { chat: slug, message: text } });
    setSending(false);
    if (error) return toast.error(await edgeFunctionError(error, "Message could not be sent"));
    setText("");
    if (data?.messages) setMessages(data.messages);
  };

  const current = chats?.find((c) => c.slug === slug);

  return (
    <div className="flex min-h-screen flex-col">
      <SEO title={`${current?.name ?? "Minecraft Chat"} · WardenMC`} description="Talk with players in the WardenMC Minecraft chats from the website." path={`/chat/${slug ?? ""}`} />
      <main className="container max-w-5xl flex-1 pt-12 pb-16">
        <div className="mb-6 flex items-center gap-3">
          <MessageSquare className="h-7 w-7 text-primary" />
          <h1 className="font-display text-4xl font-bold">Minecraft Chat</h1>
        </div>
        {chats && chats.length === 0 ? (
          <p className="text-muted-foreground">No chats are open yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-[200px_1fr]">
            <nav className="flex gap-2 overflow-x-auto md:flex-col" aria-label="Chats">
              {(chats ?? []).map((c) => (
                <Link key={c.slug} to={`/chat/${c.slug}`} className={cn("whitespace-nowrap rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors", c.slug === slug ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>{c.name}</Link>
              ))}
            </nav>
            <section className="flex h-[65vh] flex-col rounded-lg border border-border bg-card">
              <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
                {loadError && <p role="alert" className="text-sm text-destructive">{loadError}</p>}
                {!loadError && messages.length === 0 && <p className="text-sm text-muted-foreground">No messages yet.</p>}
                {messages.map((m) => (
                  <div key={m.id} className="flex gap-3">
                    <img src={m.rank !== undefined && m.rank !== null || m.fromWebsite || !m.avatar ? `https://mc-heads.net/avatar/${encodeURIComponent(m.author)}/32` : m.avatar} alt="" className="h-8 w-8 shrink-0 rounded" loading="lazy" />
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2 text-sm">
                        {m.rank && <span className="rounded bg-muted px-1.5 text-[10px] font-semibold uppercase text-muted-foreground">{m.rank}</span>}
                        <span className="font-semibold">{m.author}</span>
                        {m.fromWebsite && <span className="rounded bg-primary/15 px-1.5 text-[10px] font-semibold uppercase text-primary">Web</span>}
                        <span className="text-xs text-muted-foreground">{new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                      <p className="whitespace-pre-wrap break-words text-sm">{m.content}</p>
                    </div>
                  </div>
                ))}
                <div ref={bottom} />
              </div>
              <div className="border-t border-border p-3">
                {!user ? (
                  <p className="text-sm text-muted-foreground"><Link to={`/auth?redirect=/chat/${slug ?? ""}`} className="text-primary underline">Sign in</Link> and link your Minecraft account to chat.</p>
                ) : mc === null ? (
                  <p className="text-sm text-muted-foreground"><Link to="/dashboard" className="text-primary underline">Link your Minecraft account</Link> to send messages.</p>
                ) : (
                  <form onSubmit={send} className="flex gap-2">
                    <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={256} placeholder={mc ? `Message as ${mc}` : "Message"} aria-label="Message" disabled={sending || mc === undefined} />
                    <Button type="submit" disabled={sending || !text.trim()} aria-label="Send">{sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}</Button>
                  </form>
                )}
              </div>
            </section>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
