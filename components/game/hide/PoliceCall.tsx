"use client";
// convorbirea cu politia, dupa ce s-a facut legatura: cateva replici scurte, ca pe ecranul unui telefon vechi,
// apoi dispare (ramane doar numaratoarea din coltul ecranului). Merge dupa numaratoarea politiei, deci sta pe pauza
import { useEffect, useMemo, useRef } from "react";
import { useT } from "@/lib/i18n/client";
import { phoneVoice } from "../audio";
import { level } from "../level/level";
import { callScript } from "./police";
import { useHideStore } from "./store";

export default function PoliceCall() {
  const t = useT();
  const call = useHideStore((s) => s.policeCall);
  const phase = useHideStore((s) => s.phase);
  const police = useHideStore((s) => s.police);
  const tier = useHideStore((s) => s.policeTier);
  const total = useHideStore((s) => s.policeTotal);
  // ce se spune depinde de dosarul tau: prima data, a doua oara la aceeasi adresa, detectiva
  const { lines: LINES, end: END } = useMemo(() => callScript(tier, total, level.map.id), [tier, total]);
  // cate secunde au trecut de cand a raspuns dispeceratul
  const since = call !== null && police >= 0 ? total - police : -1;
  const shown = since < 0 || since >= END ? 0 : LINES.filter((l) => l.at <= since).length;
  const voiced = useRef(0);

  // vocea din receptor, la fiecare replica noua a dispeceratului
  useEffect(() => {
    if (shown === 0) {
      voiced.current = 0;
      return;
    }
    for (let i = voiced.current; i < shown; i++) {
      const line = LINES[i];
      if (line.who !== "you") phoneVoice(Math.min(3, 1 + line.text.en.length / 30));
    }
    voiced.current = shown;
  }, [shown, LINES]);

  if (!shown || phase !== "playing") return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-24 z-30 w-[min(92vw,26rem)] -translate-x-1/2" aria-live="polite">
      <div className="rounded-xl border border-sky-300/30 bg-black/80 px-4 py-3 shadow-[0_10px_40px_rgba(0,0,0,0.6)] backdrop-blur-sm">
        <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-red-500" />
          {tier === "detective" ? t({ en: "On the line · Det. Alvarez", ro: "În apel · det. Alvarez" }) : t({ en: "On the line · police", ro: "În apel · poliția" })}
        </p>
        <div className="flex flex-col gap-1.5">
          {LINES.slice(0, shown).map((line, i) => (
            <p key={i} className={`intro-sub text-sm leading-snug ${line.who !== "you" ? "text-sky-100" : "text-right italic text-white/80"}`}>
              {line.who === "dispatch" && <span className="mr-1 font-bold text-sky-300">{t({ en: "Dispatcher:", ro: "Dispecer:" })}</span>}
              {line.who === "detective" && <span className="mr-1 font-bold text-amber-300">{t({ en: "Alvarez:", ro: "Alvarez:" })}</span>}
              {t(line.text)}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
