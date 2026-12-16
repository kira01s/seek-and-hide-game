import type { Metadata } from "next";
import Link from "next/link";
import EnterLink from "@/components/landing/EnterLink";
import Logo from "@/components/landing/Logo";
import { getT } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

// pagina care nu exista: ca un raport de disparitie
export default async function NotFound() {
  const t = await getT();
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center gap-8 overflow-hidden bg-background px-6 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,179,71,0.1),transparent_55%)]" />
      <Link href="/" aria-label={t({ en: "Back to home page", ro: "Seek & Hide — acasă" })} className="relative text-sm">
        <Logo />
      </Link>
      <p className="relative font-mono text-[11px] uppercase tracking-[0.45em] text-red-500/80">{t({ en: "Error 404 · Missing page", ro: "Eroare 404 · Pagină dispărută" })}</p>
      <h1 className="relative font-display text-5xl font-semibold uppercase leading-none tracking-[0.03em] text-bone sm:text-7xl">
        {t({ en: "This page was never found.", ro: "Pagina asta n-a mai fost găsită." })}
      </h1>
      <p className="relative max-w-md text-lg leading-relaxed text-white/55">
        {t({ en: "It was here a moment ago. Then the lights flickered. The case remains open.", ro: "Era aici acum o clipă. Apoi s-a stins lumina. Cazul rămâne deschis." })}
      </p>
      <div className="relative flex flex-wrap justify-center gap-4">
        <EnterLink href="/">{t({ en: "Go back home", ro: "Înapoi acasă" })}</EnterLink>
        <EnterLink variant="ghost">{t({ en: "Start hiding", ro: "Ascunde-te" })}</EnterLink>
      </div>
    </main>
  );
}
