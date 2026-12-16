"use client";
// clasamentul si provocarea zilei: cardul din meniu, nota din briefing, punctajul trimis la final, tabelul
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import type { T } from "@/lib/i18n";
import { postScore, topScores, type Board, type Posted, type ScoreRow } from "@/lib/scores";
import { MAPS } from "./level/maps";
import { MODIFIERS } from "./hide/rules";
import { activeDaily, dailyFor, dailyHref, today, type Daily } from "./daily";

export const mapName = (id: string): T => MAPS.find((m) => m.id === id)?.name ?? { en: id, ro: id };
export const ROLE: Record<"hide" | "seek", T> = { hide: { en: "Hide", ro: "Te ascunzi" }, seek: { en: "Watchman", ro: "Paznic" } };
export const DIFF: Record<string, T> = { easy: { en: "Easy", ro: "Ușor" }, normal: { en: "Normal", ro: "Normal" }, nightmare: { en: "Nightmare", ro: "Coșmar" } };

// ce cere provocarea, intr-un rand
export function dailyLine(d: Daily, t: ReturnType<typeof useT>) {
  return [t(mapName(d.map)), t(ROLE[d.role]), t(DIFF[d.difficulty]), d.modifier ? t(MODIFIERS[d.modifier].name) : null].filter(Boolean).join(" · ");
}

// in meniu: provocarea de azi, cu linkul ei si primii trei
export function DailyCard() {
  const t = useT();
  // ziua se afla doar in browser (altfel ar diferi intre server si client in jurul miezului noptii)
  const [daily, setDaily] = useState<Daily | null>(null);
  const [top, setTop] = useState<ScoreRow[] | null>(null);
  useEffect(() => {
    const d = dailyFor();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDaily(d);
    void topScores({ daily: d.day }, 3).then(setTop);
  }, []);
  if (!daily) return null;
  return (
    <div className="flex flex-col gap-4 border border-[#ffb347]/40 bg-black/70 p-5 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#ffb347]">{t({ en: "Daily challenge", ro: "Provocarea zilei" })} · {daily.day}</p>
        <p className="font-display text-xl uppercase tracking-[0.04em] text-bone">{dailyLine(daily, t)}</p>
        <p className="text-xs text-white/50">
          {top && top.length
            ? top.map((r, i) => `${i + 1}. ${r.name} ${r.score}`).join("   ")
            : t({ en: "Same place, role and rules for everyone today. Log in to get on the board.", ro: "Același loc, rol și reguli pentru toată lumea azi. Intră în cont ca să apari în clasament." })}
        </p>
      </div>
      <div className="flex shrink-0 gap-3">
        <Link href="/leaderboard" className="border border-white/25 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.25em] text-white/70 hover:border-white hover:text-white">
          {t({ en: "Leaderboard", ro: "Clasament" })}
        </Link>
        <Link href={dailyHref(daily)} className="bg-bone px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.25em] text-black hover:bg-red-600 hover:text-white">
          {t({ en: "Play", ro: "Joacă" })} →
        </Link>
      </div>
    </div>
  );
}

// in briefing, in locul setarilor: provocarea are regulile ei
export function DailyNote({ daily }: { daily: Daily }) {
  const t = useT();
  return (
    <div className="space-y-1 border border-[#ffb347]/40 bg-[#ffb347]/5 p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#ffb347]">{t({ en: "Daily challenge", ro: "Provocarea zilei" })} · {daily.day}</p>
      <p className="text-sm text-white/75">{dailyLine(daily, t)}</p>
      <p className="text-xs text-white/45">
        {t({ en: "The rules are fixed today, the same for everyone. Play as many times as you like: your best score counts.", ro: "Regulile sunt fixe azi, la fel pentru toți. Joacă de câte ori vrei: contează cel mai bun punctaj." })}
      </p>
    </div>
  );
}

// la final: punctajul pleaca in clasament (o data pe runda), si afli pe ce loc esti
export function ScorePost({ mode, map, difficulty, score, grade, won }: { mode: "hide" | "seek"; map: string; difficulty: string; score: number; grade: string; won: boolean }) {
  const t = useT();
  const [res, setRes] = useState<Posted | null>(null);
  const sent = useRef(false);
  const daily = activeDaily();
  const ranked = difficulty === "easy" || difficulty === "normal" || difficulty === "nightmare";
  useEffect(() => {
    if (sent.current || !ranked) return;
    sent.current = true;
    void postScore({ map, mode, difficulty: difficulty as "easy" | "normal" | "nightmare", score, grade, won, daily: daily?.day ?? null }).then(setRes);
  }, [map, mode, difficulty, score, grade, won, daily, ranked]);
  if (!ranked || !res || res.status === "off") return null;
  return (
    <p className="font-mono text-[11px] text-white/60">
      {res.status === "guest" ? (
        <>
          {t({ en: "Log in to put this score on the leaderboard.", ro: "Intră în cont ca punctajul să apară în clasament." })}{" "}
          <Link href="/login" className="underline hover:text-white">
            {t({ en: "Log in", ro: "Intră" })}
          </Link>
        </>
      ) : (
        <>
          <span className="text-[#ffb347]">#{res.rank}</span> {t({ en: `of ${res.players}`, ro: `din ${res.players}` })}{" "}
          {daily ? t({ en: "in today's challenge", ro: "în provocarea de azi" }) : t({ en: `on ${t(mapName(map))} as ${t(ROLE[mode]).toLowerCase()}`, ro: `în ${t(mapName(map))}, ${t(ROLE[mode]).toLowerCase()}` })}
          {" · "}
          {t({ en: `your best: ${res.best}`, ro: `cel mai bun al tău: ${res.best}` })} ·{" "}
          <Link href="/leaderboard" className="underline hover:text-white">
            {t({ en: "Leaderboard", ro: "Clasament" })}
          </Link>
        </>
      )}
    </p>
  );
}

// pagina clasamentului: provocarea de azi, sau pe loc si rol
export function LeaderboardView() {
  const t = useT();
  const [board, setBoard] = useState<Board | null>(null);
  const [rows, setRows] = useState<ScoreRow[] | null | undefined>(undefined);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBoard((b) => b ?? { daily: today() });
  }, []);
  useEffect(() => {
    if (!board) return;
    let live = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRows(undefined);
    void topScores(board, 50).then((r) => live && setRows(r));
    return () => {
      live = false;
    };
  }, [board]);
  const chip = (on: boolean) =>
    `border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.2em] transition ${on ? "border-red-600 bg-red-950/40 text-white" : "border-white/15 text-white/55 hover:border-white/40"}`;
  const daily = board?.daily ? dailyFor(board.daily) : null;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={Boolean(board?.daily)} onClick={() => setBoard({ daily: today() })} className={chip(Boolean(board?.daily))}>
          {t({ en: "Today's challenge", ro: "Provocarea de azi" })}
        </button>
        {MAPS.map((m) => (
          <button key={m.id} type="button" aria-pressed={board?.map === m.id} onClick={() => setBoard({ map: m.id, mode: board?.mode ?? "hide" })} className={chip(board?.map === m.id)}>
            {t(m.name)}
          </button>
        ))}
      </div>
      {board?.map && (
        <div className="flex gap-2">
          {(["hide", "seek"] as const).map((mode) => (
            <button key={mode} type="button" aria-pressed={board.mode === mode} onClick={() => setBoard({ ...board, mode })} className={chip(board.mode === mode)}>
              {t(ROLE[mode])}
            </button>
          ))}
        </div>
      )}
      {daily && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-[#ffb347]/40 p-4">
          <p className="text-sm text-white/75">{dailyLine(daily, t)}</p>
          <Link href={dailyHref(daily)} className="bg-bone px-4 py-2 font-mono !text-black !no-underline hover:!text-white text-[10px] uppercase tracking-[0.25em] text-black hover:bg-red-600 hover:text-white">
            {t({ en: "Play today's challenge", ro: "Joacă provocarea" })} →
          </Link>
        </div>
      )}
      {rows === undefined ? (
        <p className="font-mono text-xs text-white/40">…</p>
      ) : rows === null ? (
        <p className="text-sm text-white/50">{t({ en: "The leaderboard isn't available right now.", ro: "Clasamentul nu e disponibil acum." })}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-white/50">{t({ en: "No scores yet. Be the first.", ro: "Niciun punctaj încă. Fii primul." })}</p>
      ) : (
        <ol className="divide-y divide-white/10 border-y border-white/10 font-mono text-xs">
          {rows.map((r, i) => (
            <li key={`${r.name}-${i}`} className={`grid grid-cols-[2.5rem_1fr_auto_auto] items-baseline gap-4 py-3 ${i === 0 ? "text-[#ffb347]" : "text-white/70"}`}>
              <span className="tabular-nums text-white/40">{i + 1}</span>
              <span className="truncate normal-case text-sm">
                {r.name}
                <span className="ml-3 text-[10px] uppercase tracking-[0.2em] text-white/35">
                  {board?.daily ? "" : `${t(DIFF[r.difficulty] ?? { en: r.difficulty, ro: r.difficulty })} · `}
                  {r.won ? t({ en: "won", ro: "câștigat" }) : t({ en: "lost", ro: "pierdut" })}
                </span>
              </span>
              <span className="text-white/45">{r.grade}</span>
              <span className="tabular-nums">{r.score}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
