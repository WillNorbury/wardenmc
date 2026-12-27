import { useEffect } from "react";
import { APPEALS_URL } from "@/lib/appeals";

/** Keeps the old /ban-appeals and /appeal addresses (used in past emails) working. */
export default function AppealsRedirect() {
  useEffect(() => {
    window.location.replace(APPEALS_URL);
  }, []);
  return (
    <main className="flex-1 p-12 pt-24 text-center">
      <p className="text-muted-foreground">Taking you to ban appeals…</p>
      <a href={APPEALS_URL} className="mt-3 inline-block text-primary underline">
        Continue to appeals.warden.rip
      </a>
    </main>
  );
}
