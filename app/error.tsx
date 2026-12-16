"use client";
// ceva a crapat intr-o pagina: un mesaj calm, un buton de reincercare, si eroarea trimisa ca s-o reparam
import { useEffect } from "react";
import Link from "next/link";
import { reportError } from "@/lib/report/errors";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportError(error, "page"), [error]);
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background px-6 text-center">
      <p className="font-mono text-[11px] uppercase tracking-[0.45em] text-red-500/80">Something went wrong</p>
      <h1 className="font-display text-4xl font-semibold uppercase tracking-[0.03em] text-bone sm:text-6xl">The lights went out.</h1>
      <p className="max-w-md leading-relaxed text-white/55">This one&apos;s on us. We&apos;ve been told about it. Try again, or head back home.</p>
      <div className="flex flex-wrap justify-center gap-3 font-mono text-xs uppercase tracking-[0.2em]">
        <button type="button" onClick={reset} className="bg-bone px-5 py-3 font-bold text-black hover:bg-red-600 hover:text-white">
          Try again
        </button>
        <Link href="/" className="border border-white/25 px-5 py-3 text-white/80 hover:border-white/60">
          Back home
        </Link>
      </div>
    </main>
  );
}
