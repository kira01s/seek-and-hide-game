"use client";
import { useActionState } from "react";
import { updatePassword } from "@/app/(auth)/actions";
import Field from "./Field";
import { useT } from "@/lib/i18n/client";
import { FormError, SubmitButton } from "./FormStatus";

export default function ResetForm() {
  const [state, action, pending] = useActionState(updatePassword, undefined);
  const t = useT();

  return (
    <form action={action} className="space-y-6">
      <Field
        label={t({ en: "New password (at least 8 characters)", ro: "Parola nouă (cel puțin 8 caractere)" })}
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
      />
      <Field
        label={t({ en: "Repeat the new password", ro: "Repetă parola nouă" })}
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
      />
      <FormError state={state} />
      <SubmitButton pending={pending} label={t({ en: "Save the new password", ro: "Salvează parola" })} pendingLabel={t({ en: "Saving…", ro: "Se salvează…" })} />
    </form>
  );
}
