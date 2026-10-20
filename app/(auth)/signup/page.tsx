import type { Metadata } from "next";
import Link from "next/link";
import FileLabel from "@/components/landing/FileLabel";
import SignupForm from "@/components/auth/SignupForm";

export const metadata: Metadata = { title: "Creează cont · SEEK & HIDE" };

export default function SignupPage() {
  return (
    <>
      <header className="space-y-4">
        <FileLabel>Dosar nou</FileLabel>
        <h1 className="font-mono text-4xl font-black text-[#ece8de]">Creează cont</h1>
        <p className="font-mono text-sm text-white/60">Fără cont, nimic din ce faci nu rămâne.</p>
      </header>

      <SignupForm />

      <p className="font-mono text-xs tracking-[0.15em] text-white/50">
        Ai deja cont?{" "}
        <Link href="/login" className="text-white/80 underline underline-offset-4 hover:text-white">
          Login
        </Link>
      </p>
    </>
  );
}
