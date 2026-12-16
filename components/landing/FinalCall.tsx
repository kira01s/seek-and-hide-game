"use client";
import { useRef } from "react";
import EnterLink from "./EnterLink";
import { useT } from "@/lib/i18n/client";

export default function FinalCall() {
  const section = useRef<HTMLElement>(null);
  const t = useT();

  // lumina urmeaza mouse-ul prin variabile CSS, fara re-render
  function move(e: React.PointerEvent<HTMLElement>) {
    const el = section.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--x", `${e.clientX - rect.left}px`);
    el.style.setProperty("--y", `${e.clientY - rect.top}px`);
  }

  return (
    <section
      ref={section}
      onPointerMove={move}
      className="relative overflow-hidden border-t border-white/10 px-6 py-36 [--x:50%] [--y:40%] sm:py-48"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_420px_at_var(--x)_var(--y),rgba(255,217,138,0.16),transparent_70%)]"
      />

      <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-8 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.45em] text-red-500/80">{t({ en: "Final warning", ro: "Ultimul avertisment" })}</p>
        <h2 className="font-display text-6xl font-bold uppercase leading-[0.95] tracking-[0.02em] text-bone sm:text-8xl">
          {t({ en: "The lantern is lit.", ro: "Lanterna e aprinsă." })}
        </h2>
        <p className="text-lg text-white/60">{t({ en: "He's already counting.", ro: "Bateria: 100%. Deocamdată." })}</p>
        <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
          <EnterLink>{t({ en: "Start hiding", ro: "Intră în casă" })}</EnterLink>
          <EnterLink href="/login?next=%2Fplay" variant="ghost">
            {t({ en: "I already have an account", ro: "Am deja cont" })}
          </EnterLink>
        </div>
      </div>
    </section>
  );
}
