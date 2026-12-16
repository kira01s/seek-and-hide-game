"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import type { T } from "@/lib/i18n";
import type { StoreApi, UseBoundStore } from "zustand";
import { endSession, startSession, type StartedSession } from "./session";
import { level, spotById } from "./level/level";
import { isTouch, requestLock, touchInput } from "./player";
import SettingsPanel from "./SettingsPanel";

export type Phase = "ready" | "prep" | "playing" | "won" | "lost";

// captive: prins, dar inchis inca in cusca Paznicului; il mai poti salva
// impostor: pare unul de-al vostru, dar el e Paznicul (modul "vecinul secret")
export type Player = { name: string; you?: boolean; spot: string | null; caught: boolean; captive?: boolean; impostor?: boolean };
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
  // butonul de start are autoFocus si e jos: browserul ar derula pana la el; incepem mereu de sus
  // (efectul parintelui ruleaza dupa focusul copiilor)
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = 0;
  }, []);
  return (
    // m-auto, nu items-center: cand panoul e mai inalt decat ecranul, centrarea flex taie partea de sus
    <div ref={box} className={`${late ? "appear-late " : ""}absolute inset-0 z-30 flex overflow-y-auto bg-black/70 px-4 py-20 backdrop-blur-[2px]`}>
      <div className="m-auto w-full max-w-md space-y-8 border border-white/10 bg-[#0b0b0b]/95 p-7 sm:p-10">{children}</div>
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

// ultimele 3 mesaje; acelasi mesaj de mai multe ori la rand apare o data, cu "×2"
export function Feed({ items }: { items: FeedItem[] }) {
  const rows: { item: FeedItem; n: number }[] = [];
  for (const item of items) {
    const last = rows[rows.length - 1];
    if (last && last.item.text === item.text) last.n++;
    else rows.push({ item, n: 1 });
  }
  return (
    <ul aria-live="polite" className="space-y-1.5 text-right normal-case tracking-[0.08em]">
      {rows.slice(0, 3).map(({ item, n }, i) => (
        <li key={item.id} className={`${TONES[item.tone]} transition-opacity`} style={{ opacity: 1 - i * 0.25 }}>
          {item.text}
          {n > 1 && <span className="text-white/35"> ×{n}</span>}
        </li>
      ))}
    </ul>
  );
}

export function BatteryMeter({ value, label = "Battery" }: { value: number; label?: string }) {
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
  const t = useT();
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
              {p.you ? t({ en: "YOU", ro: "TU" }) : p.name.slice(0, 1)}
            </span>
            <span className={p.caught ? "text-white/45 line-through" : "text-white/85"}>{p.you ? t({ en: "You", ro: "Tu" }) : p.name}</span>
          </span>
          <span className={`text-right ${p.caught ? "text-red-400" : "text-beam/80"}`}>
            {p.you
              ? p.caught
                ? t({ en: "found", ro: "te-a găsit" })
                : t({ en: "got away", ro: "ai scăpat" })
              : p.impostor
                ? t({ en: "was the Watchman", ro: "era Paznicul" })
              : p.captive
                ? t({ en: "in the cage", ro: "închisă în cușcă" })
                : p.caught
                  ? t({ en: "caught", ro: "prinsă" })
                  : t({ en: "got away", ro: "scăpată" })}
            {p.spot && <span className="block text-white/40">{t(spotById(p.spot).label)}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

export type SaveState = "idle" | "saving" | "saved" | "guest" | "error";

export function SaveNote({ save }: { save: SaveState }) {
  const t = useT();
  if (save === "saving") return <p className="text-white/45">{t({ en: "Saving…", ro: "Se salvează în dosar…" })}</p>;
  if (save === "saved") return <p className="text-beam/80">{t({ en: "Round saved to your case file.", ro: "Runda e salvată în dosarul tău." })}</p>;
  if (save === "error") return <p className="text-red-400">{t({ en: "The round couldn't be saved.", ro: "Runda nu s-a putut salva." })}</p>;
  // fara cont (sau cu sesiunea expirata in timpul rundei): runda nu se pastreaza in dosar
  if (save === "guest")
    return (
      <p className="text-white/45">
        {t({ en: "You're not logged in, so this round wasn't saved to a case file.", ro: "Nu ești logat, așa că runda nu s-a salvat în dosar." })}{" "}
        <Link href="/signup?next=%2Fplay" className="text-white/80 underline underline-offset-4 hover:text-white">
          {t({ en: "Sign up free", ro: "Fă-ți cont gratuit" })}
        </Link>{" "}
        {t({ en: "or", ro: "sau" })}{" "}
        <Link href="/login?next=%2Fplay" className="text-white/80 underline underline-offset-4 hover:text-white">
          {t({ en: "log in", ro: "intră în cont" })}
        </Link>
      </p>
    );
  return null;
}

// share la rezultat: pe telefon deschide meniul de share, pe calculator copiaza textul cu link-ul
function ShareResult({ text }: { text: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: "SEEK & HIDE", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // share anulat de jucator sau clipboard blocat: nu e nimic de facut
    }
  };
  return (
    <button type="button" onClick={share} className={`${ghost} w-full`}>
      {copied ? t({ en: "Copied. Send it to a friend", ro: "Copiat. Trimite-l unui prieten" }) : t({ en: "Share your result", ro: "Trimite rezultatul" })}
    </button>
  );
}

export function EndActions({ onRestart, share }: { onRestart: () => void; share?: string }) {
  const t = useT();
  const loc = level.map.id;
  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={onRestart} autoFocus className={`${primary} w-full`}>
        {t({ en: "Play again", ro: "Încă o rundă" })}
      </button>
      {/* doua pe rand: textul se poate rupe pe doua randuri, nu iese din panou */}
      <div className="grid grid-cols-2 gap-3">
        <Link href={`/play?loc=${loc}`} className={`${ghost} min-w-0 px-2! text-center whitespace-normal! tracking-[0.2em]!`}>
          {t({ en: "Switch roles", ro: "Alt rol" })}
        </Link>
        <Link href="/play" className={`${ghost} min-w-0 px-2! text-center whitespace-normal! tracking-[0.2em]!`}>
          {t({ en: "Change location", ro: "Altă locație" })}
        </Link>
      </div>
      {share && <ShareResult text={share} />}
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

// a pornit deja runda asta (ai prins macar o data mouse-ul in ea)? La "Play again" si "Restart round" scena se
// construieste din nou, iar mouse-ul nu se poate prinde in ea fara inca un click: pana atunci nu e pauza, e startul
export function useRoundStarted(round: number, live: boolean) {
  const [started, setStarted] = useState(-1);
  if (live && started !== round) setStarted(round);
  return started === round || live;
}

// fresh: runda inca n-a pornit (vezi useRoundStarted): doar "Click to start", fara meniul de pauza
export function PauseOverlay({ onResume, onRestart, hint, fresh = false }: { onResume: () => void; onRestart?: () => void; hint: string; fresh?: boolean }) {
  const t = useT();
  const [settings, setSettings] = useState(false);
  // iesirea din runda se confirma: progresul rundei se pierde
  const [leaving, setLeaving] = useState(false);
  if (settings) return <SettingsPanel onClose={() => setSettings(false)} />;
  if (fresh)
    return (
      <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/40 font-mono uppercase text-white/80">
        <button type="button" onClick={onResume} autoFocus className="absolute inset-0" aria-label={t({ en: "Click to start", ro: "Click ca să începi" })} />
        <span className="pointer-events-none relative text-xs tracking-[0.35em] text-red-500/80">{t(level.map.name)}</span>
        <span className="pointer-events-none relative font-display text-3xl tracking-[0.05em] text-bone">{t({ en: "Click to start", ro: "Click ca să începi" })}</span>
        <span className="pointer-events-none relative max-w-md px-6 text-center text-[11px] normal-case tracking-[0.1em] text-white/50">{hint}</span>
      </div>
    );
  const item = "relative w-56 border border-white/25 px-5 py-2.5 text-[11px] tracking-[0.25em] text-white/80 hover:border-white/60 hover:text-white";
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/60 font-mono uppercase text-white/80 backdrop-blur-[2px]">
      <button type="button" onClick={onResume} className="absolute inset-0" aria-label={t({ en: "Resume", ro: "Continuă" })} />
      <span className="pointer-events-none relative text-xs tracking-[0.35em] text-red-500/80">{t(level.map.name)}</span>
      <span className="pointer-events-none relative font-display text-3xl tracking-[0.05em] text-bone">{t({ en: "Paused", ro: "Pauză" })}</span>
      <div className="relative flex flex-col items-center gap-2">
        <button type="button" onClick={onResume} className={`${item} border-white/60 bg-white/10 text-white`}>
          {t({ en: "Resume", ro: "Continuă" })}
        </button>
        {onRestart && (
          <button type="button" onClick={onRestart} className={item}>
            {t({ en: "Restart round", ro: "Ia runda de la capăt" })}
          </button>
        )}
        <button type="button" onClick={() => setSettings(true)} className={item}>
          {t({ en: "Settings", ro: "Setări" })}
        </button>
        {leaving ? (
          <div className="flex w-56 gap-2">
            <Link href="/play" className={`${item} w-auto flex-1 border-red-600 text-center text-red-400`}>
              {t({ en: "Quit", ro: "Ieși" })}
            </Link>
            <button type="button" onClick={() => setLeaving(false)} className={`${item} w-auto flex-1`}>
              {t({ en: "Stay", ro: "Rămân" })}
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setLeaving(true)} className={item}>
            {t({ en: "Quit to menu", ro: "Ieși în meniu" })}
          </button>
        )}
      </div>
      <span className="pointer-events-none relative max-w-md px-6 text-center text-[11px] normal-case tracking-[0.1em] text-white/50">{hint}</span>
    </div>
  );
}

// pe telefon: patru sageti pentru mers; privirea se misca tragand cu degetul pe ecran
export function MovePad() {
  const t = useT();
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
    <div className="absolute bottom-5 left-5 z-10 grid grid-cols-3 gap-1 [@media(pointer:fine)]:hidden">
      <span />
      <button type="button" aria-label={t({ en: "Forward", ro: "Înainte" })} className={pad} {...hold(1, 0)}>↑</button>
      <span />
      <button type="button" aria-label={t({ en: "Left", ro: "Stânga" })} className={pad} {...hold(0, -1)}>←</button>
      <button type="button" aria-label={t({ en: "Back", ro: "Înapoi" })} className={pad} {...hold(-1, 0)}>↓</button>
      <button type="button" aria-label={t({ en: "Right", ro: "Dreapta" })} className={pad} {...hold(0, 1)}>→</button>
    </div>
  );
}

// ---- starea fiecarui jucator, in coltul de jos (ca la Dead by Daylight) ----
export type Status = "hidden" | "open" | "captive" | "caught" | "safe" | "unknown";

const STATUS_NAME: Record<Status, T> = {
  hidden: { en: "hidden", ro: "ascuns" },
  open: { en: "in the open", ro: "la vedere" },
  captive: { en: "in the cage", ro: "în cușcă" },
  caught: { en: "caught", ro: "prins" },
  safe: { en: "got away", ro: "a scăpat" },
  unknown: { en: "somewhere in the dark", ro: "ascuns undeva" },
};

function StatusIcon({ status }: { status: Status }) {
  const common = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2 } as const;
  if (status === "hidden")
    return (
      <svg {...common} aria-hidden>
        <path d="M3 12c2.5 3 5.5 4.5 9 4.5s6.5-1.5 9-4.5" />
        <path d="M7 15.5 5.5 18M12 16.5V19M17 15.5l1.5 2.5" />
      </svg>
    );
  if (status === "open")
    return (
      <svg {...common} aria-hidden>
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
        <circle cx="12" cy="12" r="2.5" />
      </svg>
    );
  if (status === "captive")
    return (
      <svg {...common} aria-hidden>
        <rect x="4" y="9" width="7" height="5" rx="2.5" />
        <rect x="13" y="10" width="7" height="5" rx="2.5" />
        <path d="M12 3v4M12 17v4" />
      </svg>
    );
  if (status === "caught")
    return (
      <svg {...common} aria-hidden>
        <path d="M12 3a7 7 0 0 0-4 12.7V19h8v-3.3A7 7 0 0 0 12 3Z" />
        <circle cx="9.5" cy="11" r="1.3" fill="currentColor" />
        <circle cx="14.5" cy="11" r="1.3" fill="currentColor" />
      </svg>
    );
  if (status === "safe")
    return (
      <svg {...common} aria-hidden>
        <path d="M5 12.5 10 17l9-10" />
      </svg>
    );
  return (
    <svg {...common} aria-hidden>
      <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14" />
      <circle cx="12" cy="17.5" r="0.8" fill="currentColor" />
    </svg>
  );
}

const STATUS_TONE: Record<Status, string> = {
  hidden: "border-white/25 text-white/75",
  open: "border-beam/60 text-beam",
  captive: "border-red-600 text-red-400 animate-pulse",
  caught: "border-red-900 text-red-800",
  safe: "border-emerald-600/70 text-emerald-400",
  unknown: "border-white/15 text-white/45",
};

export function StatusHud({ rows }: { rows: { name: string; you?: boolean; status: Status; left?: number }[] }) {
  const t = useT();
  return (
    <ul className="pointer-events-none absolute bottom-24 left-5 z-10 space-y-1.5 font-mono text-[10px] uppercase tracking-[0.2em] sm:left-10 md:bottom-8">
      {rows.map((r) => (
        <li key={r.name} className="flex items-center gap-2.5">
          <span className={`relative flex h-7 w-7 items-center justify-center border bg-black/40 ${STATUS_TONE[r.status]}`}>
            <StatusIcon status={r.status} />
            {r.status === "captive" && r.left !== undefined && (
              // cat mai are pana dispare: bara care se goleste
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-red-600" style={{ width: `${Math.round((r.left / 30) * 100)}%` }} />
            )}
          </span>
          {/* un singur rand: numele, si starea doar cand nu e cea obisnuita (ascuns) */}
          <span className={r.status === "caught" ? "text-white/30 line-through" : "text-white/60"}>
            {r.you ? t({ en: "You", ro: "Tu" }) : r.name}
            {r.status !== "hidden" && r.status !== "unknown" && (
              <span className="text-[9px] tracking-[0.15em] text-white/40">
                {" "}· {t(STATUS_NAME[r.status])}
                {r.status === "captive" && r.left !== undefined ? ` · ${r.left}s` : ""}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

// ---- punctele de la final, pe categorii (ca la Dead by Daylight) ----
export function Scoreboard({ rows }: { rows: { label: string; value: number; hint: string }[] }) {
  const t = useT();
  const total = rows.reduce((a, r) => a + r.value, 0);
  const max = Math.max(1, ...rows.map((r) => r.value), 2000);
  return (
    <div className="space-y-3 border-y border-white/10 py-4 font-mono text-[11px]">
      {rows.map((r) => (
        <div key={r.label} className="space-y-1">
          <p className="flex justify-between uppercase tracking-[0.2em] text-white/60">
            <span>{r.label}</span>
            <span className="tabular-nums text-bone">{Math.round(r.value)}</span>
          </p>
          <div className="h-1 bg-white/10">
            <div className="h-full bg-red-600/80" style={{ width: `${Math.min(100, (r.value / max) * 100)}%` }} />
          </div>
          <p className="text-[10px] normal-case text-white/35">{r.hint}</p>
        </div>
      ))}
      <p className="flex justify-between pt-1 uppercase tracking-[0.25em] text-white/80">
        <span>{t({ en: "Total score", ro: "Puncte de groază" })}</span>
        <span className="tabular-nums text-beam">{Math.round(total)}</span>
      </p>
    </div>
  );
}

// ---- rama camerei video (ca la Outlast): colturi, ora inregistrarii, linii fine ----
export function CamFrame({ night = false }: { night?: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  const stamp = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");
  const corner = "absolute h-8 w-8 border-white/35";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[5]">
      {/* liniile ecranului */}
      <div className="absolute inset-0 opacity-[0.07] [background:repeating-linear-gradient(0deg,#fff_0_1px,transparent_1px_3px)]" />
      <div className={`${corner} left-4 top-4 border-l-2 border-t-2`} />
      <div className={`${corner} right-4 top-4 border-r-2 border-t-2`} />
      <div className={`${corner} bottom-4 left-4 border-b-2 border-l-2`} />
      <div className={`${corner} bottom-4 right-4 border-b-2 border-r-2`} />
      <p className="absolute bottom-6 right-8 hidden font-mono text-[10px] tracking-[0.25em] text-white/45 sm:block">
        {night ? "NIGHT · " : ""}
        {stamp}
      </p>
    </div>
  );
}
