import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import FileLabel from "@/components/landing/FileLabel";
import LoginForm from "@/components/auth/LoginForm";
import { getT } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = await getT();
  return (
    <>
      <header className="space-y-4">
        <FileLabel>{t({ en: "Welcome back", ro: "Identificare" })}</FileLabel>
        <h1 className="font-display text-5xl font-semibold uppercase tracking-tight text-bone">{t({ en: "Log in", ro: "Login" })}</h1>
        <p className="font-mono text-sm text-white/60">{t({ en: "Log in to pick up where you left off.", ro: "Arată-ne cine ești." })}</p>
      </header>

      {/* ?next= si ?error= se citesc la request; formularul fara ele e shell-ul static */}
      <Suspense fallback={<LoginForm />}>
        <LoginWithParams searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function LoginWithParams({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next, error } = await searchParams;
  const t = await getT();
  const target = typeof next === "string" ? next : undefined;

  return (
    <div className="space-y-6">
      {error === "confirmare" && (
        <p role="alert" className="border-l-2 border-red-600 pl-3 font-mono text-sm text-red-400">
          {t({ en: "That confirmation link is invalid or has expired.", ro: "Linkul de confirmare a expirat sau nu e valid." })}
        </p>
      )}
      <LoginForm next={target} />
      <Link href="/forgot" className="block w-fit font-mono text-xs tracking-[0.15em] text-white/50 underline-offset-4 hover:text-white hover:underline">
        {t({ en: "Forgot your password?", ro: "Ți-ai uitat parola?" })}
      </Link>
      <p className="font-mono text-xs tracking-[0.15em] text-white/50">
        {t({ en: "Don't have an account?", ro: "N-ai cont?" })}{" "}
        <Link href={target ? `/signup?next=${encodeURIComponent(target)}` : "/signup"} className="text-white/80 underline underline-offset-4 hover:text-white">
          {t({ en: "Sign up", ro: "Creează cont" })}
        </Link>
      </p>
    </div>
  );
}
