import { useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Snowflake, Sparkles } from "lucide-react";

// Deterministic positions avoid jumping flakes on unrelated page updates.
const flakes = Array.from({ length: 32 }, (_, i) => ({
  left: `${(i * 37 + 7) % 100}%`,
  duration: `${12 + (i % 9)}s`,
  delay: `${-(i * 1.7)}s`,
  size: `${9 + (i % 4) * 4}px`,
  drift: `${(i % 2 ? 1 : -1) * (24 + (i % 5) * 12)}px`,
}));

export function ChristmasDecorations() {
  const [snowEnabled, setSnowEnabled] = useState(true);
  return (
    <>
      <section aria-label="Christmas greeting" className="christmas-greeting mx-4 mb-2 mt-16 flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 md:mx-6 md:mt-4">
        <div className="flex items-center gap-3">
          <Sparkles className="christmas-star h-6 w-6 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-lg font-bold tracking-wide">Merry xmas!</p>
            <p className="text-sm text-muted-foreground">From all of us at Warden Network</p>
          </div>
        </div>
        <button type="button" aria-pressed={snowEnabled} onClick={() => setSnowEnabled(!snowEnabled)} className="christmas-snow-toggle flex min-h-10 items-center gap-2 rounded-lg border border-border bg-background/80 px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Snowflake className="h-4 w-4" aria-hidden="true" />
          {snowEnabled ? "Hide snow" : "Show snow"}
        </button>
      </section>
      {snowEnabled && createPortal(
        <div className="christmas-snow" aria-hidden="true" data-testid="christmas-snow">
          {flakes.map((flake, i) => (
            <span key={i} className="christmas-flake" style={{ left: flake.left, width: flake.size, height: flake.size, animationDuration: flake.duration, animationDelay: flake.delay, "--snow-drift": flake.drift } as CSSProperties}>
              <Snowflake className="h-full w-full" strokeWidth={1.4} />
            </span>
          ))}
        </div>, document.body,
      )}
    </>
  );
}