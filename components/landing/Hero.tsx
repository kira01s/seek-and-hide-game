"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import EnterLink from "./EnterLink";
import { useT } from "@/lib/i18n/client";

// three.js e greu: scena se incarca separat, dupa ce textul e deja pe ecran
const Scene = dynamic(() => import("@/components/game/Scene"), { ssr: false });

function CameraCorners() {
  const base = "absolute h-8 w-8 border-white/50 sm:h-12 sm:w-12";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-4 bottom-4 top-24 sm:inset-x-8 sm:bottom-8 sm:top-24">
      <span className={`${base} left-0 top-0 border-l-2 border-t-2`} />
      <span className={`${base} right-0 top-0 border-r-2 border-t-2`} />
      <span className={`${base} bottom-0 left-0 border-b-2 border-l-2`} />
      <span className={`${base} bottom-0 right-0 border-b-2 border-r-2`} />
    </div>
  );
}

function formatTime(total: number) {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

// REC + cronometru jos-stanga, bateria care scade jos-dreapta
function CameraHud() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // 1% la fiecare 4 secunde, nu coboara sub 7%
  const battery = Math.max(7, 100 - Math.floor(seconds / 4));
  const bars = Math.ceil(battery / 25);
  const low = battery <= 25;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-8 bottom-8 flex items-end justify-between font-mono text-[11px] tracking-[0.25em] text-white/70 sm:inset-x-14 sm:bottom-14"
    >
      <div className="flex items-center gap-3">
        <span className="rec-dot h-2.5 w-2.5 rounded-full bg-red-600 shadow-[0_0_10px_#dc2626]" />
        <span className="text-red-500">REC</span>
        <span className="tabular-nums">{formatTime(seconds)}</span>
      </div>
      <div className={`flex items-center gap-3 ${low ? "text-red-500" : ""}`}>
        <span className="tabular-nums">{battery}%</span>
        <span className="flex h-3.5 items-center gap-[3px] border border-current p-[2px]">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-full w-1.5 ${i < bars ? "bg-current" : "bg-transparent"}`} />
          ))}
        </span>
      </div>
    </div>
  );
}

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const t = useT();

  return (
    <section ref={root} className="relative h-svh min-h-[640px] w-full overflow-hidden bg-black">
      {/* scena 3D cu lanterna, ca fundal */}
      <div className="absolute inset-0">
        <Scene eventSource={root} controls={false} />
      </div>
      {/* textul ramane lizibil peste lumina */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.55),transparent_65%)]" />

      <CameraCorners />
      <CameraHud />

      <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        <a
          href="#nou"
          className="pointer-events-auto mb-8 inline-flex items-center gap-3 border border-red-600/50 bg-black/40 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.25em] text-white/80 backdrop-blur-sm transition hover:border-red-500 hover:text-white sm:text-[11px]"
        >
          <span className="bg-red-600 px-1.5 py-0.5 font-bold text-white">{t({ en: "New", ro: "Nou" })}</span>
          {t({ en: "Play with your friends", ro: "Camera lui, poliția și trei Paznici" })}
          <span aria-hidden>→</span>
        </a>

        <p className="mb-6 font-mono text-[10px] uppercase tracking-[0.3em] text-beam/80 sm:text-[11px] sm:tracking-[0.45em]">
          {t({ en: "Hide-and-seek horror · 1 vs 3", ro: "V-ați ascunselea horror · 1 contra 3" })}<span className="hidden sm:inline"> · {t({ en: "Free in your browser", ro: "În browser" })}</span>
        </p>

        <h1
          data-text="SEEK & HIDE"
          className="glitch font-display text-[17vw] font-bold uppercase leading-[0.9] tracking-[0.04em] text-bone sm:text-8xl md:text-9xl lg:text-[10rem]"
        >
          SEEK &amp; HIDE
        </h1>

        <p className="mt-8 max-w-lg text-base leading-relaxed text-white/75 sm:text-lg">
          {t({
            en: "Five places where people went missing. One of you hunts with a lantern. The rest of you hide. If he finds you, you disappear.",
            ro: "Cinci locuri goale. Așa spun toți. Unul caută cu lanterna, trei se ascund. Și cineva ține minte unde te-ai ascuns data trecută.",
          })}
        </p>

        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
          <EnterLink>{t({ en: "Play free", ro: "Joacă gratuit" })}</EnterLink>
          <EnterLink href="#locatii" variant="ghost">
            {t({ en: "Explore the locations", ro: "Vezi locațiile" })}
          </EnterLink>
        </div>

        <p className="mt-8 hidden font-mono text-[10px] uppercase tracking-[0.35em] text-white/35 md:block">
          {t({ en: "No download · Move your mouse to shine the light", ro: "Fără instalare · Mișcă mouse-ul ca să luminezi" })}
        </p>
      </div>
    </section>
  );
}
