// paginile simple (confidentialitate, termeni, credite, noutati): acelasi cadru, text lizibil
import Link from "next/link";
import Logo from "@/components/landing/Logo";
import { APP_VERSION } from "@/lib/site";

export default function DocPage({ kicker, title, updated, children }: { kicker: string; title: string; updated?: string; children: React.ReactNode }) {
  return (
    <main className="min-h-svh bg-background px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/" aria-label="Back to home page" className="text-sm">
          <Logo />
        </Link>
        <p className="mt-14 font-mono text-[11px] uppercase tracking-[0.4em] text-red-500/80">{kicker}</p>
        <h1 className="mt-3 font-display text-4xl font-semibold uppercase tracking-[0.03em] text-bone sm:text-5xl">{title}</h1>
        {updated && <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-white/35">Last updated {updated}</p>}
        <div className="doc mt-10 space-y-5 leading-relaxed text-white/70">{children}</div>
        <p className="mt-16 border-t border-white/10 pt-6 font-mono text-[11px] uppercase tracking-[0.25em] text-white/30">
          Seek &amp; Hide · v{APP_VERSION} ·{" "}
          <Link href="/" className="hover:text-white">
            Home
          </Link>
        </p>
      </div>
    </main>
  );
}
