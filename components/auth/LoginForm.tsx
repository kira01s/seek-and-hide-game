"use client";
import { useActionState } from "react";
import { login } from "@/app/(auth)/actions";
import Field from "./Field";
import { useT } from "@/lib/i18n/client";
import { FormError, SubmitButton } from "./FormStatus";

export default function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  const t = useT();

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.fields?.email}
      />
      <Field label={t({ en: "Password", ro: "Parolă" })} name="password" type="password" autoComplete="current-password" required />
      <FormError state={state} />
      <SubmitButton pending={pending} label={t({ en: "Log in", ro: "Intră" })} pendingLabel={t({ en: "Checking…", ro: "Se verifică…" })} />
    </form>
  );
}
