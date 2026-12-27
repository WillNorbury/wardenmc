import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Film, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Footer from "@/components/site/Footer";
import ClipPlayer from "@/components/site/ClipPlayer";
import { supabase } from "@/integrations/supabase/client";

const CLIP_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Clip = { id: string; title: string; description: string | null; created_at: string; url: string };

// Static /clip-share/<id>.html files are published with the site and carry the
// Discord preview. This page covers clips whose static file is not published
// yet, so a copied share link still plays the clip instead of dead-ending.
export default function ClipShare() {
  const { clipId = "" } = useParams();
  const id = clipId.replace(/\.html$/i, "");
  const [clip, setClip] = useState<Clip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      setClip(null);
      if (!CLIP_ID.test(id)) {
        setError("This clip link is not valid.");
        setLoading(false);
        return;
      }
      try {
        const { data, error: clipError } = await supabase
          .from("community_clips")
          .select("id, title, description, created_at")
          .eq("id", id)
          .maybeSingle();
        if (clipError) throw clipError;
        if (!data) {
          setError("This clip is no longer available.");
          return;
        }
        const { data: links, error: linkError } = await supabase.functions.invoke("clip-playback-urls", {
          body: { clip_ids: [data.id] },
        });
        if (linkError) throw linkError;
        const url = (links?.urls as Record<string, string> | undefined)?.[data.id];
        if (!url) {
          setError("This clip is no longer available.");
          return;
        }
        if (!cancelled) setClip({ ...data, url });
      } catch {
        if (!cancelled) setError("This clip could not load. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <div className="flex min-h-screen flex-col">
      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 pt-20 pb-16 sm:px-6 md:pt-10">
        <header className="mb-6 flex items-center gap-3">
          <Film className="h-6 w-6 text-primary" />
          <h1 className="font-sans text-2xl font-semibold tracking-tight">Community clip</h1>
        </header>
        {loading ? (
          <div className="py-16 text-center" role="status">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-primary" />
            <p className="mt-3 text-muted-foreground">Loading clip…</p>
          </div>
        ) : error ? (
          <div role="alert" className="py-10">
            <p className="text-destructive">{error}</p>
            <Button className="mt-4" variant="outline" asChild>
              <Link to="/clips">Browse community clips</Link>
            </Button>
          </div>
        ) : clip ? (
          <>
            <ClipPlayer key={clip.id} src={clip.url} title={clip.title} autoPlay />
            <h2 className="mt-4 break-words font-sans text-xl font-semibold leading-tight tracking-normal">
              {clip.title}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {new Date(clip.created_at).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
            </p>
            {clip.description && (
              <div className="mt-4 rounded-xl bg-muted p-4">
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{clip.description}</p>
              </div>
            )}
            <Button className="mt-5" variant="secondary" asChild>
              <Link to={`/clips?clip=${clip.id}`}>Watch with comments and likes</Link>
            </Button>
          </>
        ) : null}
      </main>
      <Footer />
    </div>
  );
}
