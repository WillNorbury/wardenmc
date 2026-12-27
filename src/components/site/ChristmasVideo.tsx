import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ChristmasVideo({ src, title = "Christmas video", errorMessage = "The Christmas video could not load. Merry xmas!" }: { src: string; title?: string; errorMessage?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      if (preference.matches) video.current?.pause();
      else video.current?.play().catch(() => {});
    };
    apply();
    preference.addEventListener("change", apply);
    return () => preference.removeEventListener("change", apply);
  }, [src]);
  return (
    <section aria-label={title} className="container mt-8 max-w-[1400px]">
      <div className="relative mx-auto max-w-3xl overflow-hidden rounded-2xl border border-border bg-card">
        {failed ? <p role="alert" className="p-6 text-center text-muted-foreground">{errorMessage}</p> : (
          <>
            <video ref={video} src={src} aria-label={`Warden Network ${title}`} muted loop playsInline preload="metadata" className="aspect-video w-full object-cover" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setFailed(true)} />
            <Button variant="secondary" size="sm" className="absolute bottom-3 right-3" onClick={() => {
              if (playing) video.current?.pause();
              else video.current?.play().catch(() => {});
            }} aria-label={`${playing ? "Pause" : "Play"} ${title}`}>
              {playing ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
              {playing ? "Pause" : "Play"}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}