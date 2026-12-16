import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import FileLabel from "@/components/landing/FileLabel";
import { createClient } from "@/lib/supabase/server";
import { logout } from "../actions";
import Link from "next/link";
import DeleteAccount from "@/components/auth/DeleteAccount";
import UsernameForm from "@/components/auth/UsernameForm";
import { getLocale, getT } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const t = await getT();
  return (
    <>
      <header className="space-y-4">
        <FileLabel>{t({ en: "Account", ro: "Dosar personal" })}</FileLabel>
        <h1 className="font-display text-5xl font-semibold uppercase tracking-tight text-bone">
          {t({ en: "Your profile", ro: "Contul tău" })}
        </h1>
        <p className="font-mono text-sm text-white/60">
          {t({
            en: "Your rounds, progress and case file are saved here.",
            ro: "De acum, tot ce faci rămâne aici.",
          })}
        </p>
      </header>

      {/* sesiunea se citeste la request: doar partea asta asteapta, antetul e static */}
      <Suspense fallback={<p className="font-mono text-sm text-white/40">…</p>}>
        <AccountDetails />
      </Suspense>
    </>
  );
}

async function AccountDetails() {
  // datele contului sunt ale fiecarei cereri: fara asta, Next incearca sa prerandeze partea asta
  // si se opreste la Date.now() din clientul Supabase (verifica daca sesiunea a expirat)
  await connection();
  const t = await getT();
  const locale = await getLocale();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/cont");

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, created_at")
    .eq("id", user.id)
    .single();

  const fields = [
    { label: "Email", value: user.email ?? "—" },
    {
      label: t({ en: "Member since", ro: "Cont creat pe" }),
      value: profile?.created_at
        ? new Date(profile.created_at).toLocaleDateString(
            locale === "ro" ? "ro-RO" : "en-US",
            { dateStyle: "long" },
          )
        : "—",
    },
  ];

  return (
    <>
      <UsernameForm current={profile?.username ?? null} />
      <dl className="divide-y divide-white/10 border-y border-white/10 font-mono text-sm">
        {fields.map((field) => (
          <div
            key={field.label}
            className="grid grid-cols-[9rem_1fr] gap-4 py-3"
          >
            <dt className="text-xs uppercase tracking-[0.2em] text-white/40">
              {field.label}
            </dt>
            <dd className="break-all text-white/80">{field.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap gap-4 font-mono text-xs uppercase tracking-[0.25em]">
        <Link
          href="/play"
          className="bg-bone px-4 py-2.5 font-bold text-black transition hover:bg-white"
        >
          {t({ en: "Play", ro: "Joacă" })} →
        </Link>
        <Link
          href="/dosar"
          className="border border-[#ffb347]/50 px-4 py-2.5 text-[#ffb347] transition hover:bg-[#ffb347]/10"
        >
          {t({ en: "Case file", ro: "Dosarul" })} →
        </Link>
        <Link
          href="/personaj"
          className="border border-white/20 px-4 py-2.5 text-white/70 transition hover:border-white/50"
        >
          {t({ en: "Customize character", ro: "Personajul meu" })} →
        </Link>
        <Link
          href="/history"
          className="border border-white/20 px-4 py-2.5 text-white/70 transition hover:border-white/50"
        >
          {t({ en: "Match history", ro: "Istoricul rundelor" })} →
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <Link
          href="/reset"
          className="font-mono text-xs uppercase tracking-[0.3em] text-white/60 underline-offset-4 transition hover:text-white hover:underline"
        >
          {t({ en: "Change password", ro: "Schimbă parola" })}
        </Link>
        <form action={logout}>
          <button
            type="submit"
            className="font-mono text-xs uppercase tracking-[0.3em] text-white/60 underline-offset-4 transition hover:text-red-500 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600"
          >
            {t({ en: "Log out", ro: "Ieși din cont" })}
          </button>
        </form>
      </div>

      <DeleteAccount />
    </>
  );
}
