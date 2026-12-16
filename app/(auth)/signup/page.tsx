import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import FileLabel from "@/components/landing/FileLabel";
import SignupForm from "@/components/auth/SignupForm";
import { getT } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const t = await getT();
  return (
    <>
      <header className="space-y-4">
        <FileLabel>{t({ en: "New player", ro: "Dosar nou" })}</FileLabel>
        <h1 className="font-display text-5xl font-semibold uppercase tracking-tight text-bone">{t({ en: "Sign up", ro: "Creează cont" })}</h1>
        <p className="font-mono text-sm text-white/60">
          {t({
            en: "You need one to play. It's free, and your rounds, story and character are yours alone, on any device.",
            ro: "Ai nevoie de el ca să joci. E gratuit, iar rundele, povestea și personajul sunt doar ale tale, pe orice dispozitiv.",
          })}
        </p>
      </header>

      {/* ?next= se citeste la request; fara el, formularul e shell-ul static */}
      <Suspense fallback={<SignupForm />}>
        <SignupWithParams searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SignupWithParams({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  const { next } = await searchParams;
  const t = await getT();
  const target = typeof next === "string" ? next : undefined;
  return (
    <div className="space-y-6">
      <SignupForm next={target} />
      <p className="font-mono text-xs tracking-[0.15em] text-white/50">
        {t({ en: "Already have an account?", ro: "Ai deja cont?" })}{" "}
        <Link href={target ? `/login?next=${encodeURIComponent(target)}` : "/login"} className="text-white/80 underline underline-offset-4 hover:text-white">
          {t({ en: "Log in", ro: "Login" })}
        </Link>
      </p>
    </div>
  );
}
