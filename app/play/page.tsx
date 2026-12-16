import { Suspense } from "react";
import type { Metadata } from "next";
import PlayRouter from "@/components/game/PlayRouter";

export const metadata: Metadata = { title: "Play" };

export default function PlayPage() {
  return (
    <main className="relative h-svh w-full overflow-y-auto bg-black">
      {/* locatia si rolul vin din ?loc= si ?rol=, care se citesc doar in browser */}
      <Suspense
        fallback={
          <p className="flex h-full items-center justify-center font-mono text-xs uppercase tracking-[0.35em] text-white/40">
            …
          </p>
        }
      >
        <PlayRouter />
      </Suspense>
    </main>
  );
}
