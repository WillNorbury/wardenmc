import { Link } from "react-router-dom";
import { ArrowRight, Gamepad2, Server } from "lucide-react";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { SEO } from "@/components/site/SEO";
import { Button } from "@/components/ui/button";
import { IpCopyButton, PageHero } from "@/components/site/ui-kit";
import { getGamemode } from "@/lib/network-servers";
import NotFound from "./NotFound";

const Gamemode = ({ slug }: { slug: string }) => {
  const mode = getGamemode(slug);
  if (!mode) return <NotFound />;
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEO title={`${mode.name} — Warden Network`} description={mode.tagline} path={`/${mode.slug}`} />
      <Navbar />
      <main className="flex-1 pt-24">
        <PageHero
          eyebrow={<><Gamepad2 className="h-3.5 w-3.5" /> {mode.name}</>}
          title="Play"
          highlight={mode.name}
          description={mode.about}
        >
          <div className="flex flex-wrap items-center gap-3">
            {mode.ip && <IpCopyButton ip={mode.ip} />}
            <Button asChild size="lg" variant="outline">
              <Link to="/connect"><Server className="h-4 w-4" /> Server addresses <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
        </PageHero>
      </main>
      <Footer />
    </div>
  );
};

export default Gamemode;
