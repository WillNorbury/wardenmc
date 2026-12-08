import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, BellOff, CheckCircle2, Loader2, Mail, XCircle } from "lucide-react";
import Footer from "@/components/site/Footer";
import PageHeader from "@/components/site/PageHeader";
import { SEO } from "@/components/site/SEO";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { edgeFunctionError } from "@/lib/edge-function-error";

type Mode = "subscribe" | "unsubscribe";
type State = "idle" | "working" | "done" | "error";

const TOPICS = [
  "News & announcements",
  "Website updates and changelog",
  "Ticket replies",
  "Application results",
];

const COPY = {
  subscribe: {
    eyebrow: "Email",
    title: "Subscribe",
    description: "Get Warden Network news, updates and replies straight to your inbox.",
    action: "Subscribe to emails",
    done: "You're subscribed",
    doneText: "Emails will be sent to",
    Icon: Bell,
  },
  unsubscribe: {
    eyebrow: "Email",
    title: "Unsubscribe",
    description: "Stop Warden Network news and notification emails. Sign-in and security emails still arrive.",
    action: "Unsubscribe from emails",
    done: "You're unsubscribed",
    doneText: "We'll stop sending notification emails to",
    Icon: BellOff,
  },
} as const;

export default function EmailSubscription({ mode }: { mode: Mode }) {
  const { user, loading } = useAuth();
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState("");
  const copy = COPY[mode];
  const other = mode === "subscribe" ? "unsubscribe" : "subscribe";

  useEffect(() => {
    setState("idle");
    setError("");
  }, [mode]);

  const run = async () => {
    if (!user) return;
    setState("working");
    setError("");
    try {
      if (mode === "subscribe") {
        const { data, error } = await supabase.functions.invoke("handle-email-subscribe", { body: {} });
        if (error) throw new Error(await edgeFunctionError(error, "Could not subscribe"));
        if (!data?.success) throw new Error(data?.error ?? "Could not subscribe");
      } else {
        const { data: row, error: readErr } = await supabase
          .from("profiles_private")
          .select("preferences")
          .eq("user_id", user.id)
          .maybeSingle();
        if (readErr) throw readErr;
        const prefs = {
          ...((row?.preferences as Record<string, unknown> | null) ?? {}),
          email_subscribed: false,
          notify_news: false,
          notify_updates: false,
          notify_tickets: false,
          notify_applications: false,
        };
        const { error: saveErr } = await supabase
          .from("profiles_private")
          .update({ preferences: prefs })
          .eq("user_id", user.id);
        if (saveErr) throw saveErr;
      }
      setState("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setState("error");
    }
  };

  const Icon = copy.Icon;

  return (
    <div className="min-h-screen flex flex-col">
      <SEO title={`${copy.title} — Warden Network`} description={copy.description} path={`/${mode}`} />
      <PageHeader eyebrow={copy.eyebrow} title={copy.title} description={copy.description} />
      <main className="container max-w-[1400px] flex-1 py-12">
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <section className="rounded-2xl border border-border/60 bg-card/60 p-8">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Icon className="h-7 w-7" />
            </div>

            {loading ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading…
              </div>
            ) : !user ? (
              <div className="space-y-4">
                <h2 className="font-display text-3xl">Sign in first</h2>
                <p className="text-muted-foreground">
                  Sign in to change the emails your account receives.
                  {mode === "unsubscribe" && " You can also use the unsubscribe link at the bottom of any of our emails — no sign-in needed."}
                </p>
                <Button asChild><Link to="/auth">Sign in</Link></Button>
              </div>
            ) : state === "done" ? (
              <div className="space-y-4">
                <h2 className="flex items-center gap-2 font-display text-3xl">
                  <CheckCircle2 className="h-7 w-7 text-primary" /> {copy.done}
                </h2>
                <p className="text-muted-foreground">
                  {copy.doneText} <strong className="text-foreground">{user.email}</strong>.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild><Link to="/profile">Fine-tune in Profile</Link></Button>
                  <Button variant="outline" asChild><Link to="/">Back home</Link></Button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <h2 className="font-display text-3xl">{copy.action}</h2>
                <p className="text-muted-foreground">
                  This applies to <strong className="text-foreground">{user.email}</strong>.
                </p>
                {state === "error" && (
                  <p className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
                  </p>
                )}
                <Button
                  size="lg"
                  variant={mode === "unsubscribe" ? "destructive" : "default"}
                  onClick={run}
                  disabled={state === "working"}
                >
                  {state === "working" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {copy.action}
                </Button>
              </div>
            )}
          </section>

          <aside className="space-y-6 rounded-2xl border border-border/60 bg-card/40 p-8">
            <div>
              <h3 className="mb-3 flex items-center gap-2 font-semibold">
                <Mail className="h-4 w-4 text-accent" /> What this covers
              </h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {TOPICS.map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-sm text-muted-foreground">
              Want only some of these? Pick each one in{" "}
              <Link to="/profile" className="text-primary underline-offset-4 hover:underline">Profile</Link>.
              On Discord, use <code>/{mode}</code> with WardenBot.
            </p>
            <p className="text-sm text-muted-foreground">
              Changed your mind?{" "}
              <Link to={`/${other}`} className="text-primary underline-offset-4 hover:underline">
                {other === "subscribe" ? "Subscribe again" : "Unsubscribe instead"}
              </Link>
            </p>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
