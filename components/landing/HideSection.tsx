"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useInView } from "motion/react";
import RoleBrief from "./RoleBrief";

const DURATION = 60;

const facts = [
  { label: "Echipament", value: "Niciunul." },
  { label: "Avantaj", value: "Cunoști casa. Celălalt nu." },
  { label: "Regulă", value: "Nu te mișca atunci când trece lumina." },
  { label: "Notă", value: "Cât ține bateria lui, atât ai de rezistat." },
];

function formatTime(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function messageFor(seconds: number) {
  if (seconds > 30) return "Lumina e încă departe. Respiră încet.";
  if (seconds >= 10) return "Pași pe hol. Se apropie.";
  return "E în cameră. Nu te mișca.";
}

export default function HideSection() {
  const panel = useRef<HTMLDivElement>(null);
  const inView = useInView(panel, { once: true, amount: 0.6 });
  const [remaining, setRemaining] = useState(DURATION);

  // pornește când panoul ajunge pe ecran; timpul se calculează din momentul de start, ca să nu derive
  useEffect(() => {
    if (!inView) return;
    const start = Date.now();
    const id = setInterval(() => {
      const left = Math.max(0, DURATION - Math.floor((Date.now() - start) / 1000));
      setRemaining(left);
      if (left === 0) clearInterval(id);
    }, 250);
    return () => clearInterval(id);
  }, [inView]);

  const found = remaining === 0;

  return (
    <RoleBrief
      code="Dosar 02 / Hide"
      title="Hide"
      lead="Tu te ascunzi. Întunericul e singurul tău aliat. Lumina trece pe lângă tine, iar tu îți ții respirația."
      facts={facts}
      accent="red"
      reverse
      alarm={found}
    >
      <div
        ref={panel}
        className="relative overflow-hidden border border-white/10 bg-[#0b0b0b] p-8 group-data-[alarm]:border-white/40 group-data-[alarm]:bg-black/25 sm:p-10"
      >
        <div className="space-y-10">
          <div className="flex items-baseline justify-between font-mono text-[11px] uppercase tracking-[0.25em] text-white/45 group-data-[alarm]:text-white/70">
            <span>Timp rămas</span>
            <span className="flex items-center gap-2 text-red-500 group-data-[alarm]:text-white">
              <span className="rec-dot h-1.5 w-1.5 rounded-full bg-current" />
              {found ? "Găsit" : "Ascuns"}
            </span>
          </div>

          <p
            role="timer"
            aria-label={`Timp rămas: ${formatTime(remaining)}`}
            className={`font-display text-8xl font-semibold leading-none tabular-nums sm:text-9xl ${
              remaining < 10 && !found ? "text-red-500" : "text-bone"
            }`}
          >
            {formatTime(remaining)}
          </p>

          {/* bara care se goleste */}
          <div aria-hidden className="h-1.5 bg-white/10">
            <div
              className="h-full bg-red-600 shadow-[0_0_14px_#dc2626] transition-[width] duration-1000 ease-linear group-data-[alarm]:bg-white"
              style={{ width: `${(remaining / DURATION) * 100}%` }}
            />
          </div>
        </div>

        <div className="mt-8 space-y-6 border-t border-white/10 pt-6 group-data-[alarm]:border-white/30">
          <p aria-live="polite" className="text-lg leading-relaxed text-white/85 group-data-[alarm]:text-white">
            {found ? "Te-au găsit. Fără cont, nimic din ce ai făcut nu rămâne." : messageFor(remaining)}
          </p>

          {found && (
            <div className="flex flex-wrap items-center gap-4 font-mono">
              <Link
                href="/signup"
                className="bg-bone px-6 py-3 text-xs font-bold uppercase tracking-[0.3em] text-red-900 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Creează cont
              </Link>
              <Link
                href="/login"
                className="border border-white/70 px-6 py-3 text-xs uppercase tracking-[0.3em] text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Login
              </Link>
              <Link
                href="/play?mod=guest"
                className="basis-full text-xs tracking-[0.15em] text-white/70 underline-offset-4 transition hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Continuă ca guest · fără salvare
              </Link>
            </div>
          )}
        </div>
      </div>
    </RoleBrief>
  );
}
