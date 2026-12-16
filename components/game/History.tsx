"use client";
// istoricul rundelor tale: cand, unde, in ce rol, cum s-a terminat; sus, pe scurt, cate ai jucat si cate ai castigat
import { useEffect, useState } from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import { myHistory, type HistoryRow } from "@/lib/scores";
import { DIFF, ROLE, mapName } from "./Leaderboard";

const PAGE = 30;
type State = { status: "loading" } | { status: "guest" } | { status: "off" } | { status: "ok"; rows: HistoryRow[]; more: boolean; loadingMore: boolean };

export function HistoryView() {
  const t = useT();
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let live = true;
    void myHistory(null, PAGE).then((h) => {
      if (!live) return;
      if (h.status !== "ok") return setState({ status: h.status });
      setState({ status: "ok", rows: h.rows, more: h.rows.length === PAGE, loadingMore: false });
    });
    return () => {
      live = false;
    };
  }, []);

  if (state.status === "loading") return <p className="font-mono text-xs text-white/40">…</p>;
  if (state.status === "guest")
    return (
      <p>
        {t({ en: "Your rounds are saved to your account.", ro: "Rundele tale se salvează în cont." })}{" "}
        <Link href="/login?next=/history" className="underline hover:text-white">
          {t({ en: "Log in", ro: "Intră în cont" })}
        </Link>
      </p>
    );
  if (state.status === "off") return <p>{t({ en: "Your match history isn't available right now.", ro: "Istoricul nu e disponibil acum." })}</p>;

  const { rows } = state;
  if (rows.length === 0)
    return (
      <p>
        {t({ en: "No rounds yet. Every round you finish while logged in shows up here.", ro: "Nicio rundă încă. Fiecare rundă terminată cât ești în cont apare aici." })}{" "}
        <Link href="/play" className="underline hover:text-white">
          {t({ en: "Play", ro: "Joacă" })} →
        </Link>
      </p>
    );

  const loadMore = async () => {
    setState({ ...state, loadingMore: true });
    const h = await myHistory(rows[rows.length - 1].created_at, PAGE);
    if (h.status !== "ok") return setState({ ...state, more: false, loadingMore: false });
    setState({ status: "ok", rows: [...rows, ...h.rows], more: h.rows.length === PAGE, loadingMore: false });
  };

  const won = rows.filter((r) => r.won).length;
  const best = Math.max(...rows.map((r) => r.score));
  const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const stat = (label: string, value: string) => (
    <div className="border border-white/10 px-4 py-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/40">{label}</p>
      <p className="mt-1 font-display text-2xl text-bone tabular-nums">{value}</p>
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-3 gap-3">
        {stat(t({ en: "Rounds", ro: "Runde" }), `${rows.length}${state.more ? "+" : ""}`)}
        {stat(t({ en: "Won", ro: "Câștigate" }), `${Math.round((won / rows.length) * 100)}%`)}
        {stat(t({ en: "Best score", ro: "Cel mai bun" }), String(best))}
      </div>
      <ol className="divide-y divide-white/10 border-y border-white/10 font-mono text-xs">
        {rows.map((r, i) => (
          <li key={`${r.created_at}-${i}`} className="grid grid-cols-[6.5rem_1fr_auto_auto] items-baseline gap-4 py-3 text-white/70">
            <span className="text-white/40">{when(r.created_at)}</span>
            <span className="truncate text-sm normal-case">
              {t(mapName(r.map))}
              <span className="ml-3 text-[10px] uppercase tracking-[0.2em] text-white/35">
                {t(ROLE[r.mode])} · {t(DIFF[r.difficulty] ?? { en: r.difficulty, ro: r.difficulty })}
                {r.daily ? ` · ${t({ en: "daily", ro: "provocare" })}` : ""}
              </span>
            </span>
            <span className={r.won ? "text-emerald-400/80" : "text-red-400/80"}>
              {r.won ? t({ en: "Won", ro: "Câștigat" }) : t({ en: "Lost", ro: "Pierdut" })} · {r.grade}
            </span>
            <span className="tabular-nums">{r.score}</span>
          </li>
        ))}
      </ol>
      {state.more && (
        <button type="button" onClick={loadMore} disabled={state.loadingMore} className="border border-white/20 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.25em] text-white/70 hover:border-white/50 disabled:opacity-40">
          {state.loadingMore ? "…" : t({ en: "Older rounds", ro: "Runde mai vechi" })}
        </button>
      )}
      <p className="text-xs text-white/40">
        {t({ en: "Stats above count the rounds loaded on this page.", ro: "Cifrele de sus numără rundele încărcate pe pagină." })}{" "}
        <Link href="/leaderboard" className="underline hover:text-white">
          {t({ en: "Leaderboard", ro: "Clasament" })}
        </Link>
      </p>
    </div>
  );
}
