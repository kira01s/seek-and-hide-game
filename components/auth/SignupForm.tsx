"use client";
import { useActionState } from "react";
import { signup } from "@/app/(auth)/actions";
import Field from "./Field";
import { FormError, SubmitButton } from "./FormStatus";

export default function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);

  if (state?.message) {
    return (
      <p role="status" className="border border-white/15 p-6 font-mono text-sm leading-relaxed text-white/80">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="space-y-6">
      <Field
        label="Nume de cod"
        name="username"
        autoComplete="username"
        required
        minLength={3}
        maxLength={24}
        pattern="[A-Za-z0-9_]+"
        title="Litere, cifre și _"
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
        label="Parolă (cel puțin 8 caractere)"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
      />
      <FormError state={state} />
      <SubmitButton pending={pending} label="Deschide dosarul" pendingLabel="Se creează contul…" />
    </form>
  );
}
