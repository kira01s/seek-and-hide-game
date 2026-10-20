import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import FileLabel from "@/components/landing/FileLabel";
import { createClient } from "@/lib/supabase/server";
import { logout } from "../actions";

export const metadata: Metadata = { title: "Contul tău · SEEK & HIDE" };

export default function AccountPage() {
  return (
    <>
      <header className="space-y-4">
        <FileLabel>Dosar personal</FileLabel>
        <h1 className="font-mono text-4xl font-black text-[#ece8de]">Contul tău</h1>
        <p className="font-mono text-sm text-white/60">De acum, tot ce faci rămâne aici.</p>
      </header>

      {/* sesiunea se citeste la request: doar partea asta asteapta, antetul e static */}
      <Suspense fallback={<p className="font-mono text-sm text-white/40">Se deschide dosarul…</p>}>
        <AccountDetails />
      </Suspense>
    </>
  );
}

async function AccountDetails() {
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
    { label: "Nume de cod", value: profile?.username ?? "—" },
    { label: "Email", value: user.email ?? "—" },
    {
      label: "Cont creat pe",
      value: profile?.created_at
        ? new Date(profile.created_at).toLocaleDateString("ro-RO", { dateStyle: "long" })
        : "—",
    },
  ];

  return (
    <>
      <dl className="divide-y divide-white/10 border-y border-white/10 font-mono text-sm">
        {fields.map((field) => (
          <div key={field.label} className="grid grid-cols-[9rem_1fr] gap-4 py-3">
            <dt className="text-xs uppercase tracking-[0.2em] text-white/40">{field.label}</dt>
            <dd className="break-all text-white/80">{field.value}</dd>
          </div>
        ))}
      </dl>

      <form action={logout}>
        <button
          type="submit"
          className="font-mono text-xs uppercase tracking-[0.3em] text-white/60 underline-offset-4 transition hover:text-red-500 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600"
        >
          Ieși din cont
        </button>
      </form>
    </>
  );
}
