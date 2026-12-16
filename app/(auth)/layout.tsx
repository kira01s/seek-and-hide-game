import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-24">
      <div className="w-full max-w-md space-y-10">
        <Link
          href="/"
          className="block w-fit font-mono text-xs uppercase tracking-[0.35em] text-white/50 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600"
        >
          ← Seek &amp; Hide
        </Link>
        {children}
      </div>
    </main>
  );
}
