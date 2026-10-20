import type { AuthState } from "@/app/(auth)/actions";

export function SubmitButton({ pending, label, pendingLabel }: { pending: boolean; label: string; pendingLabel: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full border border-white/60 px-6 py-3 font-mono text-sm uppercase tracking-[0.35em] text-white/90 transition hover:border-red-600 hover:bg-red-600/10 hover:text-red-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600 disabled:cursor-wait disabled:opacity-50"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

export function FormError({ state }: { state: AuthState }) {
  if (!state?.error) return null;
  return (
    <p role="alert" className="border-l-2 border-red-600 pl-3 font-mono text-sm text-red-400">
      {state.error}
    </p>
  );
}
