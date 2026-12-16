"use client";
// numele de cod, din pagina contului: apare in clasament, in dosare, pe afisele cu disparuti si in camerele cu prietenii
import { useActionState } from "react";
import { setUsername } from "@/app/(auth)/actions";
import { useT } from "@/lib/i18n/client";

export default function UsernameForm({ current }: { current: string | null }) {
  const [state, action, pending] = useActionState(setUsername, undefined);
  const t = useT();
  return (
    <form action={action} className="space-y-3">
      <label htmlFor="username" className="block font-mono text-xs uppercase tracking-[0.2em] text-white/40">
        {t({ en: "Username", ro: "Nume de cod" })}
      </label>
      {!current && !state?.message && (
        <p className="text-sm text-[#ffb347]">
          {t({ en: "You don't have a username yet. Pick one: it's how you show up on the leaderboard and to your friends.", ro: "Încă nu ai un nume de cod. Alege unul: așa apari în clasament și la prieteni." })}
        </p>
      )}
      <div className="flex gap-2">
        <input
          id="username"
          name="username"
          autoComplete="username"
          required
          minLength={3}
          maxLength={24}
          pattern="[A-Za-z0-9_]+"
          title={t({ en: "Letters, numbers and underscores", ro: "Litere, cifre și _" })}
          defaultValue={state?.fields?.username ?? current ?? ""}
          className="min-w-0 flex-1 border border-white/20 bg-white/[0.03] px-4 py-2.5 font-mono text-sm text-white outline-none transition placeholder:text-white/25 focus:border-red-600"
        />
        <button
          type="submit"
          disabled={pending}
          className="border border-white/60 px-5 font-mono text-xs uppercase tracking-[0.25em] text-white/90 transition hover:border-red-600 hover:text-red-500 disabled:cursor-wait disabled:opacity-50"
        >
          {pending ? "…" : t({ en: "Save", ro: "Salvează" })}
        </button>
      </div>
      {state?.error && (
        <p role="alert" className="border-l-2 border-red-600 pl-3 font-mono text-sm text-red-400">
          {state.error}
        </p>
      )}
      {state?.message && (
        <p role="status" className="font-mono text-xs text-emerald-400/80">
          {state.message}
        </p>
      )}
      <p className="text-xs text-white/35">{t({ en: "3 to 24 characters: letters, numbers or underscores.", ro: "Între 3 și 24 de caractere: litere, cifre sau _." })}</p>
    </form>
  );
}
