import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import FileLabel from "@/components/landing/FileLabel";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Login · SEEK & HIDE" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <header className="space-y-4">
        <FileLabel>Identificare</FileLabel>
        <h1 className="font-mono text-4xl font-black text-[#ece8de]">Login</h1>
        <p className="font-mono text-sm text-white/60">Arată-ne cine ești.</p>
      </header>

      {/* ?next= si ?error= se citesc la request; formularul fara ele e shell-ul static */}
      <Suspense fallback={<LoginForm />}>
        <LoginWithParams searchParams={searchParams} />
      </Suspense>

      <p className="font-mono text-xs tracking-[0.15em] text-white/50">
        N-ai cont?{" "}
        <Link href="/signup" className="text-white/80 underline underline-offset-4 hover:text-white">
          Creează cont
        </Link>
      </p>
    </>
  );
}

async function LoginWithParams({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next, error } = await searchParams;

  return (
    <div className="space-y-6">
      {error === "confirmare" && (
        <p role="alert" className="border-l-2 border-red-600 pl-3 font-mono text-sm text-red-400">
          Linkul de confirmare a expirat sau nu e valid.
        </p>
      )}
      <LoginForm next={typeof next === "string" ? next : undefined} />
    </div>
  );
}
