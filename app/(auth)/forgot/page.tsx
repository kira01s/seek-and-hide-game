import type { Metadata } from "next";
import Link from "next/link";
import FileLabel from "@/components/landing/FileLabel";
import ForgotForm from "@/components/auth/ForgotForm";
import { getT } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Forgot your password" };

export default async function ForgotPage() {
  const t = await getT();
  return (
    <>
      <header className="space-y-4">
        <FileLabel>{t({ en: "Locked out", ro: "Fără acces" })}</FileLabel>
        <h1 className="font-display text-5xl font-semibold uppercase tracking-tight text-bone">{t({ en: "Forgot your password?", ro: "Ți-ai uitat parola?" })}</h1>
        <p className="font-mono text-sm text-white/60">
          {t({ en: "Enter your email and we'll send you a link to choose a new one.", ro: "Scrie adresa de email și îți trimitem un link ca să alegi alta." })}
        </p>
      </header>
      <div className="space-y-6">
        <ForgotForm />
        <p className="font-mono text-xs tracking-[0.15em] text-white/50">
          {t({ en: "Remembered it?", ro: "Ți-ai amintit-o?" })}{" "}
          <Link href="/login" className="text-white/80 underline underline-offset-4 hover:text-white">
            {t({ en: "Log in", ro: "Intră" })}
          </Link>
        </p>
      </div>
    </>
  );
}
