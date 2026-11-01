"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { StoreApi, UseBoundStore } from "zustand";
import { endSession, startSession, type StartedSession } from "./session";
import { level, spotById } from "./level/level";
import { isTouch, requestLock, touchInput } from "./player";

export type Phase = "ready" | "prep" | "playing" | "won" | "lost";

export type Player = { name: string; you?: boolean; spot: string | null; caught: boolean };
export type FeedItem = { id: number; text: string; tone: "caught" | "miss" | "move" | "danger" };
export type Announcement = { id: number; title: string; sub: string };

let nextId = 1;
export const uid = () => nextId++;

// ultimele evenimente sus, maxim 5
export function pushFeed(feed: FeedItem[], text: string, tone: FeedItem["tone"]) {
  return [{ id: uid(), text, tone }, ...feed].slice(0, 5);
}

const button =
  "inline-flex items-center justify-center gap-3 whitespace-nowrap px-6 py-4 font-mono text-xs font-bold uppercase tracking-[0.3em] transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600";
export const primary = `${button} bg-bone text-black hover:bg-red-600 hover:text-white`;
export const ghost = `${button} border border-white/30 text-white/85 hover:border-white hover:text-white`;

export function Panel({ children, late = false }: { children: React.ReactNode; late?: boolean }) {
  return (
    <div className={`${late ? "appear-late " : ""}absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-black/70 px-4 py-20 backdrop-blur-[2px]`}>
      <div className="w-full max-w-md space-y-8 border border-white/10 bg-[#0b0b0b]/95 p-7 sm:p-10">{children}</div>
    </div>
  );
}

export function PanelHeading({ label, title, tone = "red" }: { label: string; title: string; tone?: "red" | "beam" }) {
  return (
    <div className="space-y-4">
      <p className={`font-mono text-xs uppercase tracking-[0.35em] ${tone === "red" ? "text-red-500/80" : "text-beam/80"}`}>
        {label}
      </p>
      <h1 className="font-display text-4xl font-semibold uppercase tracking-[0.03em] text-bone">{title}</h1>
    </div>
  );
}

// ca in Among Us: o banda pe tot ecranul cand cineva e prins
export function Banner({ announcement }: { announcement: Announcement | null }) {
  if (!announcement) return null;
  return (
    <div
      key={announcement.id}
      role="status"
      className="banner pointer-events-none absolute inset-x-0 top-1/2 z-20 -translate-y-1/2 border-y border-red-600/40 bg-black/85 py-8 text-center"
    >
      <p className="font-display text-3xl font-semibold uppercase tracking-[0.06em] text-bone sm:text-5xl">
        {announcement.title}
      </p>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.3em] text-white/55">{announcement.sub}</p>
    </div>
  );
}

const TONES: Record<FeedItem["tone"], string> = {
  caught: "text-red-400",
  miss: "text-white/45",
  move: "text-beam/70",
  danger: "text-red-500",
};

export function Feed({ items }: { items: FeedItem[] }) {
  return (
    <ul aria-live="polite" className="space-y-1.5 text-right normal-case tracking-[0.08em]">
      {items.map((item, i) => (
        <li key={item.id} className={`${TONES[item.tone]} transition-opacity`} style={{ opacity: 1 - i * 0.17 }}>
          {item.text}
        </li>
      ))}
    </ul>
  );
}

export function BatteryMeter({ value, label = "Baterie" }: { value: number; label?: string }) {
  const bars = Math.ceil(value / 25);
  const low = value <= 25;
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`flex items-center gap-3 ${low ? "text-red-500" : ""}`}
    >
      <span className="tabular-nums">{value}%</span>
      <span aria-hidden className="flex h-3.5 items-center gap-[3px] border border-current p-[2px]">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-full w-1.5 ${i < bars ? "bg-current" : "bg-transparent"}`} />
        ))}
      </span>
    </div>
  );
}

// lista de la final: cine a fost prins si unde stătea fiecare
export function Roster({ players }: { players: Player[] }) {
  return (
    <ul className="divide-y divide-white/10 border-y border-white/10 font-mono text-xs">
      {players.map((p) => (
        <li key={p.name} className="flex items-center justify-between gap-4 py-3">
          <span className="flex items-center gap-3">
            <span
              className={`flex h-7 w-7 items-center justify-center border text-[10px] ${
                p.caught ? "border-red-600/60 text-red-400" : "border-white/25 text-white/70"
              }`}
            >
              {p.you ? "TU" : p.name.slice(0, 1)}
            </span>
            <span className={p.caught ? "text-white/45 line-through" : "text-white/85"}>{p.name}</span>
          </span>
          <span className={`text-right ${p.caught ? "text-red-400" : "text-beam/80"}`}>
            {p.you ? (p.caught ? "te-a găsit" : "ai scăpat") : p.caught ? "prinsă" : "scăpată"}
            {p.spot && <span className="block text-white/40">{spotById(p.spot).label}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

export type SaveState = "idle" | "saving" | "saved" | "guest" | "error";

export function SaveNote({ save }: { save: SaveState }) {
  if (save === "saving") return <p className="text-white/45">Se salvează în dosar…</p>;
  if (save === "saved") return <p className="text-beam/80">Runda e salvată în dosarul tău.</p>;
  if (save === "error") return <p className="text-red-400">Runda nu s-a putut salva.</p>;
  if (save === "guest")
    return (
      <p className="text-white/45">
        Fără cont, nimic nu rămâne.{" "}
        <Link href="/signup" className="text-white/80 underline underline-offset-4 hover:text-white">
          Creează cont
        </Link>
      </p>
    );
  return null;
}

export function EndActions({ onRestart }: { onRestart: () => void }) {
  const loc = level.map.id;
  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={onRestart} autoFocus className={`${primary} w-full`}>
        Încă o rundă
      </button>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href={`/play?loc=${loc}`} className={`${ghost} flex-1`}>
          Alt rol
        </Link>
        <Link href="/play" className={`${ghost} flex-1`}>
          Altă locație
        </Link>
      </div>
    </div>
  );
}

type SessionStore = UseBoundStore<StoreApi<{ phase: Phase; battery: number; reset: () => void }>>;

// tine evidenta rundei in Supabase: o porneste la start, o inchide la final sau la iesirea din pagina
export function useSessionSync(role: "seek" | "hide", store: SessionStore) {
  const [save, setSave] = useState<SaveState>("idle");

  useEffect(() => {
    let pending: Promise<StartedSession> | null = null;
    // locatia tocmai s-a incarcat: runda pleaca de la intrarea ei
    store.getState().reset();

    const unsubscribe = store.subscribe((state, prev) => {
      if (state.phase === prev.phase) return;

      if (state.phase === "playing") {
        setSave("idle");
        pending = startSession(role, level.map.id);
        return;
      }
      if (state.phase !== "won" && state.phase !== "lost") return;

      const started = pending;
      const outcome = state.phase;
      pending = null;
      if (!started) return;

      setSave("saving");
      started.then(async (session) => {
        if (session.status === "guest") return setSave("guest");
        const ok = await endSession(session, outcome, state.battery);
        setSave(ok ? "saved" : "error");
      });
    });

    // iesirea din pagina in timpul rundei o marcheaza ca abandonata; la plecare, store-ul o ia de la capat
    return () => {
      unsubscribe();
      const started = pending;
      const { battery, reset } = store.getState();
      reset();
      started?.then((session) => endSession(session, "abandoned", battery));
    };
  }, [role, store]);

  return save;
}

// tastele tinute apasate (Space, Shift); se elibereaza si cand fereastra pierde focusul
export function useHeldKey(code: string, onChange: (held: boolean) => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const down = (e: KeyboardEvent) => {
      if (e.code !== code || e.repeat) return;
      e.preventDefault();
      onChange(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === code) onChange(false);
    };
    const blur = () => onChange(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [code, onChange, enabled]);
}

// prinde mouse-ul in scena (pe calculator), ca sa te poti uita in jur; trebuie chemat dintr-un click
export function lockPointer(root: React.RefObject<HTMLElement | null>) {
  if (isTouch()) return;
  requestLock(root.current?.querySelector("canvas"));
}

// punctul din mijloc, si ce poti face cu ce ai in fata
export function Crosshair({ prompt }: { prompt: string | null }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
      <span aria-hidden className="h-1 w-1 rounded-full bg-white/70" />
      {prompt && (
        <p className="absolute top-[54%] font-mono text-[11px] uppercase tracking-[0.25em] text-bone/85">{prompt}</p>
      )}
    </div>
  );
}

export function PauseOverlay({ onResume, hint }: { onResume: () => void; hint: string }) {
  return (
    <button
      type="button"
      onClick={onResume}
      className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/60 font-mono uppercase text-white/80 backdrop-blur-[2px]"
    >
      <span className="text-xs tracking-[0.35em] text-red-500/80">Pauză</span>
      <span className="font-display text-3xl tracking-[0.05em] text-bone">Click ca să continui</span>
      <span className="max-w-md px-6 text-[11px] normal-case tracking-[0.1em] text-white/50">{hint}</span>
    </button>
  );
}

// pe telefon: patru sageti pentru mers; privirea se misca tragand cu degetul pe ecran
export function MovePad() {
  const pad =
    "pointer-events-auto flex h-12 w-12 items-center justify-center border border-white/25 bg-black/40 text-white/80 backdrop-blur-sm active:border-beam active:text-beam";
  const hold = (forward: number, strafe: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.stopPropagation();
      touchInput.forward = forward;
      touchInput.strafe = strafe;
    },
    onPointerUp: () => Object.assign(touchInput, { forward: 0, strafe: 0 }),
    onPointerLeave: () => Object.assign(touchInput, { forward: 0, strafe: 0 }),
    onPointerCancel: () => Object.assign(touchInput, { forward: 0, strafe: 0 }),
  });
  return (
    <div className="absolute bottom-5 left-5 z-10 grid grid-cols-3 gap-1 md:hidden">
      <span />
      <button type="button" aria-label="Înainte" className={pad} {...hold(1, 0)}>↑</button>
      <span />
      <button type="button" aria-label="Stânga" className={pad} {...hold(0, -1)}>←</button>
      <button type="button" aria-label="Înapoi" className={pad} {...hold(-1, 0)}>↓</button>
      <button type="button" aria-label="Dreapta" className={pad} {...hold(0, 1)}>→</button>
    </div>
  );
}
