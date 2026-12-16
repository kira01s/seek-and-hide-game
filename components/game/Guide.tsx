"use client";
// prima ta runda intr-un rol: pasii unul cate unul, apoi te lasa in pace (o singura data, ramane tinut minte in browser, pentru fiecare cont)
// fiecare pas se termina cand faci ce cere (sau dupa o vreme); dupa final sau Skip nu mai apare
import { useEffect, useRef, useState } from "react";
import type { Phase } from "./ui";
import { myKey } from "@/lib/auth/keys";

export type GuideStep<S> = { text: () => string; done: (s: S, secs: number) => boolean };

export default function Guide<S extends { phase: Phase; paused: boolean }>({ id, steps, read, phase }: { id: string; steps: GuideStep<S>[]; read: () => S; phase: Phase }) {
  const [step, setStep] = useState<number | null>(null);
  const since = useRef(0);
  const finish = () => {
    try {
      window.localStorage.setItem(myKey(id), "1");
    } catch {}
    setStep(null);
  };

  useEffect(() => {
    try {
      if (window.localStorage.getItem(myKey(id))) return;
    } catch {
      return;
    }
    const start = window.setTimeout(() => setStep(0), 0);
    return () => window.clearTimeout(start);
  }, [id]);

  useEffect(() => {
    if (step === null) return;
    since.current = performance.now();
    const timer = window.setInterval(() => {
      const s = read();
      if (s.phase === "won" || s.phase === "lost") return finish();
      if (s.paused || s.phase === "ready") return;
      if (steps[step].done(s, (performance.now() - since.current) / 1000)) {
        if (step + 1 >= steps.length) finish();
        else setStep(step + 1);
      }
    }, 300);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  if (step === null || (phase !== "prep" && phase !== "playing")) return null;
  return (
    <div className="pointer-events-auto absolute left-1/2 top-24 z-20 w-[min(92vw,30rem)] -translate-x-1/2 lg:left-auto lg:right-5 lg:top-28 lg:w-[22rem] lg:translate-x-0 border border-white/20 bg-black/75 p-4 font-mono backdrop-blur-sm">
      <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.25em]">
        <span className="text-red-500/90">
          Tutorial · {step + 1}/{steps.length}
        </span>
        <button type="button" onClick={finish} className="text-white/45 hover:text-white">
          Skip
        </button>
      </div>
      <p className="text-sm leading-relaxed text-white/90">{steps[step].text()}</p>
    </div>
  );
}
