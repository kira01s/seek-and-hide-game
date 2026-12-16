"use client";
// introducerea, ca un film: scene din joc cu camera care se apropie incet, subtitrari, bare de cinema si sunet;
// merge singura, cat sa poti citi fiecare scena. Click sau Space: pauza; Enter / sageti: scena urmatoare sau
// cea dinainte; Esc: sari peste tot
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useT } from "@/lib/i18n/client";
import type { T } from "@/lib/i18n";
import { ambience, heartbeat, sting, unlockAudio, whisper } from "./audio";
import type { IntroCard } from "./story";

// cat sta o scena pe ecran: timp de citit, dar nu mai putin de 4,5 s si nu mai mult de 14 s
const READ_MS_PER_CHAR = 50;
function lengthOf(card: IntroCard, t: (text: T) => string) {
  const chars = card.lines.reduce((n, line) => n + t(line).length, 0);
  return Math.min(14000, Math.max(4500, 2200 + chars * READ_MS_PER_CHAR));
}

const scenesOf = (card: IntroCard) => (card.scene ? (Array.isArray(card.scene) ? card.scene : [card.scene]) : []);

function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// sunetul cu care intra fiecare scena
function cue(card: IntroCard, last: boolean) {
  if (last) sting();
  else if (card.big) heartbeat();
  else if (card.voice) whisper(1, 4.5, 0.3);
}

export default function StoryIntro({ cards, onDone, finalLabel }: { cards: IntroCard[]; onDone: () => void; finalLabel?: string }) {
  const t = useT();
  const lengths = useMemo(() => cards.map((c) => lengthOf(c, t)), [cards, t]);
  const starts = useMemo(() => lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0)), [lengths]);
  const total = starts[starts.length - 1] + lengths[lengths.length - 1];

  const [index, setIndex] = useState(0);
  const [frame, setFrame] = useState(0);
  const [paused, setPaused] = useState(false);
  // pozitia reala si timpul scurs in scena, tinute in ref-uri: bucla de animatie nu re-randeaza la fiecare cadru
  const at = useRef(0);
  const elapsed = useRef(0);
  const progress = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const done = useRef(false);

  const card = cards[index];
  const last = index === cards.length - 1;
  const scenes = scenesOf(card);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    ambience(false);
    onDone();
  }, [onDone]);

  const go = useCallback(
    (i: number) => {
      if (i >= cards.length) return finish();
      const target = Math.max(0, i);
      at.current = target;
      elapsed.current = 0;
      setIndex(target);
      setFrame(0);
      cue(cards[target], target === cards.length - 1);
    },
    [cards, finish],
  );

  // sunetul porneste o data cu filmul (intrarea in joc a venit dintr-un click, deci browserul il lasa)
  useEffect(() => {
    unlockAudio();
    cue(cards[0], cards.length === 1);
    return () => ambience(false);
    // doar la deschidere
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    ambience(!paused);
  }, [paused]);

  // imaginile se incarca de la inceput, ca scenele sa nu apara pe bucati
  useEffect(() => {
    for (const src of new Set(cards.flatMap(scenesOf))) new window.Image().src = src;
  }, [cards]);

  // ceasul filmului
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let before = performance.now();
    const tick = (now: number) => {
      elapsed.current += now - before;
      before = now;
      const i = at.current;
      const played = Math.min(total, starts[i] + elapsed.current);
      if (progress.current) progress.current.style.transform = `scaleX(${played / total})`;
      if (time.current) time.current.textContent = `${clock(played)} / ${clock(total)}`;
      const shots = scenesOf(cards[i]).length;
      if (shots > 1) setFrame(Math.min(shots - 1, Math.floor((elapsed.current / lengths[i]) * shots)));
      if (elapsed.current >= lengths[i]) return go(i + 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, index, cards, lengths, starts, total, go]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "Escape") return finish();
      if (e.code === "Space") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.code === "Enter" || e.code === "ArrowRight") {
        e.preventDefault();
        go(at.current + 1);
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        go(at.current - 1);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, finish]);

  // click pe bara de progres: sari la scena din locul ala
  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const target = ((e.clientX - rect.left) / rect.width) * total;
    const i = starts.findLastIndex((s) => s <= target);
    go(Math.max(0, i));
  };

  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const shot = scenes[Math.min(frame, scenes.length - 1)];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t({ en: "Story", ro: "Povestea" })}
      className={`fixed inset-0 z-50 cursor-pointer overflow-hidden bg-black text-center ${paused ? "intro-paused" : ""}`}
      onClick={() => setPaused((p) => !p)}
    >
      {/* scena: captura din joc, intunecata, cu camera care se apropie */}
      {shot ? (
        <div
          key={`${index}-${frame}`}
          aria-hidden
          className={`intro-scene absolute inset-0 ${index % 2 ? "drift-left" : "drift-right"}`}
          style={{ "--scene-ms": `${lengths[index] / Math.max(1, scenes.length) + 1600}ms` } as React.CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shot} alt="" className="h-full w-full object-cover" />
        </div>
      ) : (
        <div aria-hidden className="intro-glow pointer-events-none absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,179,71,0.16),transparent_65%)]" />
      )}
      {/* vigneta si umbra de jos, ca subtitrarea sa se citeasca peste orice scena */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.75)_100%)]" />
      {shot && <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/30" />}

      {/* barele de cinema */}
      <div className="intro-bar absolute inset-x-0 top-0 z-10 flex h-[11vh] min-h-14 origin-top items-center justify-between gap-6 bg-black px-5 sm:px-10">
        <p key={`k${index}`} className="intro-line min-w-0 truncate text-left font-mono text-[10px] uppercase tracking-[0.35em] text-[#ffb347]/80 sm:text-[11px]">
          {card.kicker ? t(card.kicker) : ""}
        </p>
        <button
          type="button"
          onClick={(e) => {
            stop(e);
            finish();
          }}
          className="shrink-0 font-mono text-[10px] uppercase tracking-[0.3em] text-white/45 transition hover:text-white sm:text-[11px]"
        >
          {t({ en: "Skip", ro: "Sari peste" })} · Esc
        </button>
      </div>

      {/* textul: in mijloc pentru regula, ca subtitrare jos pentru rest */}
      {/* textul mare (regula) in mijloc; restul ca subtitrare galbena jos, ca la filmul de la inceput */}
      <div
        key={index}
        className={`intro-card absolute inset-x-0 z-10 mx-auto space-y-3 px-6 ${
          card.big ? "top-1/2 max-w-4xl -translate-y-1/2" : "bottom-[calc(11vh+1.5rem)] max-w-3xl"
        }`}
      >
        {card.lines.map((line, i) =>
          card.big ? (
            <p
              key={line.en}
              style={{ animationDelay: `${0.4 + i * 0.9}s` }}
              className="intro-line font-display text-3xl font-semibold uppercase leading-tight tracking-[0.03em] text-[#ffd84d] [text-shadow:0_2px_16px_rgba(0,0,0,0.9)] sm:text-5xl"
            >
              {t(line)}
            </p>
          ) : (
            <p
              key={line.en}
              style={{ animationDelay: `${0.4 + i * 0.9}s` }}
              className={`intro-line text-lg font-semibold leading-[1.9] text-[#ffd84d] sm:text-2xl sm:leading-[1.8] ${card.voice ? "italic" : ""}`}
            >
              <span className="bg-black/75 px-3 py-1 [box-decoration-break:clone]">{t(line)}</span>
            </p>
          ),
        )}
      </div>

      {/* pauza */}
      {paused && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-black/50 text-3xl text-bone backdrop-blur-sm">▶</span>
        </div>
      )}

      {/* controalele, ca la un player video */}
      <div className="intro-bar absolute inset-x-0 bottom-0 z-10 flex h-[11vh] min-h-16 origin-bottom flex-col justify-center gap-3 bg-black px-5 sm:px-10" onClick={stop}>
        <div role="presentation" onClick={seek} className="group relative h-3 cursor-pointer py-1">
          <div className="h-full w-full bg-white/15" />
          <div ref={progress} className="absolute inset-x-0 top-1 h-1 origin-left bg-[#ffb347]" style={{ transform: "scaleX(0)" }} />
          {starts.slice(1).map((s) => (
            <span key={s} aria-hidden className="absolute top-1 h-1 w-px bg-black" style={{ left: `${(s / total) * 100}%` }} />
          ))}
        </div>
        <div className="flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.3em] text-white/50 sm:text-[11px]">
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setPaused((p) => !p)} className="w-16 text-left transition hover:text-white">
              {paused ? t({ en: "▶ Play", ro: "▶ Pornește" }) : t({ en: "❚❚ Pause", ro: "❚❚ Pauză" })}
            </button>
            <span ref={time} className="tabular-nums">
              0:00 / {clock(total)}
            </span>
          </div>
          <button type="button" onClick={() => (last ? finish() : go(at.current + 1))} className="transition hover:text-white">
            {last ? (finalLabel ?? t({ en: "Begin", ro: "Începe" })) : t({ en: "Next scene", ro: "Scena următoare" })} →
          </button>
        </div>
      </div>
    </div>
  );
}
