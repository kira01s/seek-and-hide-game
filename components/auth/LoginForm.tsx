"use client";
import { useActionState } from "react";
import { login } from "@/app/(auth)/actions";
import Field from "./Field";
import { FormError, SubmitButton } from "./FormStatus";

export default function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);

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
      <Field label="Parolă" name="password" type="password" autoComplete="current-password" required />
      <FormError state={state} />
      <SubmitButton pending={pending} label="Intră" pendingLabel="Se verifică…" />
    </form>
  );
}
