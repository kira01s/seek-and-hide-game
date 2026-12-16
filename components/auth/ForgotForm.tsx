"use client";
import { useActionState } from "react";
import { requestReset } from "@/app/(auth)/actions";
import Field from "./Field";
import { useT } from "@/lib/i18n/client";
import { FormError, SubmitButton } from "./FormStatus";

export default function ForgotForm() {
  const [state, action, pending] = useActionState(requestReset, undefined);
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
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} />
      <FormError state={state} />
      <SubmitButton pending={pending} label={t({ en: "Send the link", ro: "Trimite linkul" })} pendingLabel={t({ en: "Sending…", ro: "Se trimite…" })} />
    </form>
  );
}
