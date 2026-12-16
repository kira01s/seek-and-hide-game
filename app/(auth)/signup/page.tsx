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
            en: "You can play without one. An account is free and keeps your rounds, story and character safe on any device.",
            ro: "Poți juca și fără cont. Contul e gratuit și îți păstrează rundele, povestea și personajul pe orice dispozitiv.",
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
