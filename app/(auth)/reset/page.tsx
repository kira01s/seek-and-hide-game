import type { Metadata } from "next";
import Link from "next/link";
import FileLabel from "@/components/landing/FileLabel";
import ResetForm from "@/components/auth/ResetForm";
import { getT } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Choose a new password" };

// aici ajungi din linkul de resetare din email (prin /auth/confirm, care deschide sesiunea)
export default async function ResetPage() {
  const t = await getT();
  return (
    <>
      <header className="space-y-4">
        <FileLabel>{t({ en: "New password", ro: "Parolă nouă" })}</FileLabel>
        <h1 className="font-display text-5xl font-semibold uppercase tracking-tight text-bone">{t({ en: "Choose a new password", ro: "Alege o parolă nouă" })}</h1>
        <p className="font-mono text-sm text-white/60">{t({ en: "Then you go straight back to the game.", ro: "Apoi te întorci direct în joc." })}</p>
      </header>
      <div className="space-y-6">
        <ResetForm />
        <p className="font-mono text-xs tracking-[0.15em] text-white/50">
          {t({ en: "Link expired?", ro: "A expirat linkul?" })}{" "}
          <Link href="/forgot" className="text-white/80 underline underline-offset-4 hover:text-white">
            {t({ en: "Send a new one", ro: "Trimite altul" })}
          </Link>
        </p>
      </div>
    </>
  );
}
