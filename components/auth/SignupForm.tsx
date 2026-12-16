"use client";
import { useActionState } from "react";
import Link from "next/link";
import { signup } from "@/app/(auth)/actions";
import Field from "./Field";
import { useT } from "@/lib/i18n/client";
import { FormError, SubmitButton } from "./FormStatus";

export default function SignupForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signup, undefined);
  const t = useT();

  if (state?.message) {
    return (
      <p role="status" className="border border-white/15 p-6 font-mono text-sm leading-relaxed text-white/80">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field
        label={t({ en: "Username", ro: "Nume de cod" })}
        name="username"
        autoComplete="username"
        required
        minLength={3}
        maxLength={24}
        pattern="[A-Za-z0-9_]+"
        title={t({ en: "Letters, numbers and underscores", ro: "Litere, cifre și _" })}
        defaultValue={state?.fields?.username}
      />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.fields?.email}
      />
      <Field
        label={t({ en: "Password (at least 8 characters)", ro: "Parolă (cel puțin 8 caractere)" })}
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
      />
      <FormError state={state} />
      <SubmitButton pending={pending} label={t({ en: "Create account", ro: "Deschide dosarul" })} pendingLabel={t({ en: "Creating your account…", ro: "Se creează contul…" })} />
      <p className="text-xs leading-relaxed text-white/45">
        {t({ en: "By creating an account, you agree to the ", ro: "Creând un cont, ești de acord cu " })}
        <Link href="/terms" className="underline underline-offset-2 hover:text-white">
          {t({ en: "Terms", ro: "Termenii" })}
        </Link>
        {t({ en: " and the ", ro: " și cu " })}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-white">
          {t({ en: "Privacy policy", ro: "Politica de confidențialitate" })}
        </Link>
        .
      </p>
    </form>
  );
}
