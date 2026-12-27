import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Film, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Footer from "@/components/site/Footer";

const CLIP_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Static /clip-share/<id>.html files are published with the site and carry the
// Discord preview. This route covers clips whose static file is not published
// yet, so a copied share link still reaches the clips viewer instead of
// dead-ending.
export default function ClipShare() {
  const { clipId = "" } = useParams();
  const navigate = useNavigate();
  const id = clipId.replace(/\.html$/i, "");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!CLIP_ID.test(id)) {
      setError("This clip link is not valid.");
      return;
    }
    // The share address is what people post; visitors land in the clips viewer
    // where the clip plays with comments and likes.
    navigate(`/clips?clip=${id}`, { replace: true });
  }, [id, navigate]);

  return (
    <div className="flex min-h-screen flex-col">
      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 pt-20 pb-16 sm:px-6 md:pt-10">
        <header className="mb-6 flex items-center gap-3">
          <Film className="h-6 w-6 text-primary" />
          <h1 className="font-sans text-2xl font-semibold tracking-tight">Community clip</h1>
        </header>
        {error ? (
          <div role="alert" className="py-10">
            <p className="text-destructive">{error}</p>
            <Button className="mt-4" variant="outline" asChild>
              <Link to="/clips">Browse community clips</Link>
            </Button>
          </div>
        ) : (
          <div className="py-16 text-center" role="status">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-primary" />
            <p className="mt-3 text-muted-foreground">Opening the clip…</p>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
