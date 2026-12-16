"use client";
import { useActionState, useState } from "react";
import { deleteAccount } from "@/app/(auth)/actions";
import Field from "./Field";
import { useT } from "@/lib/i18n/client";
import { FormError, SubmitButton } from "./FormStatus";

// ascuns pana il ceri: stergerea nu se mai poate anula
export default function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(deleteAccount, undefined);
  const t = useT();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="font-mono text-xs uppercase tracking-[0.3em] text-white/35 underline-offset-4 transition hover:text-red-500 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600"
      >
        {t({ en: "Delete account", ro: "Șterge contul" })}
      </button>
    );
  }

  return (
    <form action={action} className="space-y-4 border border-red-600/40 p-5">
      <p className="font-mono text-sm leading-relaxed text-white/70">
        {t({
          en: "This erases your profile, progress, case file and character for good. It can't be undone.",
          ro: "Se șterg definitiv profilul, progresul, dosarul și personajul. Nu se mai poate anula.",
        })}
      </p>
      <Field label={t({ en: "Type DELETE to confirm", ro: "Scrie DELETE ca să confirmi" })} name="confirm" autoComplete="off" required />
      <FormError state={state} />
      <SubmitButton pending={pending} label={t({ en: "Delete my account", ro: "Șterge-mi contul" })} pendingLabel={t({ en: "Deleting…", ro: "Se șterge…" })} />
      <button type="button" onClick={() => setOpen(false)} className="font-mono text-xs uppercase tracking-[0.25em] text-white/50 hover:text-white">
        {t({ en: "Cancel", ro: "Renunță" })}
      </button>
    </form>
  );
}
