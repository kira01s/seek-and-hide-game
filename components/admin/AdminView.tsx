"use client";
// pagina ta de control: erorile din browserele jucatorilor si cat de bine merge jocul la ei
// datele vin din functii Supabase care verifica intai ca esti in tabelul admins (altfel nu primesti nimic)
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { currentAccount } from "@/lib/auth/account";

type ErrorRow = { message: string; location: string | null; path: string | null; version: string | null; hits: number; last_seen: string; stack: string | null; agent: string | null };
type PerfRow = { map: string | null; mode: string | null; quality: string | null; rounds: number; fps_median: number; fps_p10: number; slow_permille: number; worst_p90: number };
type GpuRow = { gpu: string; rounds: number; fps_median: number; slow_permille: number };
type Data = { errors: ErrorRow[]; perf: PerfRow[]; gpus: GpuRow[] };
type State = { status: "loading" } | { status: "guest" } | { status: "denied" } | { status: "off" } | { status: "ok"; data: Data };

const DAYS = [1, 7, 30];
const n = (v: number, d = 0) => (Number.isFinite(v) ? v.toFixed(d) : "–");
const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

export default function AdminView() {
  const [days, setDays] = useState(7);
  const [state, setState] = useState<State>({ status: "loading" });
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      if (!readSupabaseEnv()) return live && setState({ status: "off" });
      if (!(await currentAccount())) return live && setState({ status: "guest" });
      const supabase = createClient();
      const { data: admin, error } = await supabase.rpc("is_admin");
      if (error) return live && setState({ status: "off" });
      if (!admin) return live && setState({ status: "denied" });
      const [errors, perf, gpus] = await Promise.all([
        supabase.rpc("admin_errors", { p_days: days }),
        supabase.rpc("admin_perf", { p_days: days }),
        supabase.rpc("admin_gpus", { p_days: Math.max(days, 30) }),
      ]);
      if (!live) return;
      setState({ status: "ok", data: { errors: (errors.data ?? []) as ErrorRow[], perf: (perf.data ?? []) as PerfRow[], gpus: (gpus.data ?? []) as GpuRow[] } });
    })();
    return () => {
      live = false;
    };
  }, [days]);

  if (state.status === "loading") return <p className="font-mono text-xs text-white/40">…</p>;
  if (state.status === "guest")
    return (
      <p>
        <Link href="/login">Log in</Link> with an admin account.
      </p>
    );
  if (state.status === "denied") return <p>This account isn&apos;t an admin. Add its id to the <code>admins</code> table in Supabase.</p>;
  if (state.status === "off") return <p>Not available. Run the migration <code>20261206000100_client_perf_admin.sql</code> in Supabase first.</p>;

  const { errors, perf, gpus } = state.data;
  const chip = (on: boolean) =>
    `border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.2em] transition ${on ? "border-red-600 bg-red-950/40 text-white" : "border-white/15 text-white/55 hover:border-white/40"}`;
  const th = "pb-2 pr-4 text-left font-normal text-[10px] uppercase tracking-[0.2em] text-white/40";
  const td = "py-2 pr-4 align-top";

  return (
    <div className="space-y-12">
      <div className="flex gap-2">
        {DAYS.map((d) => (
          <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={chip(days === d)}>
            {d === 1 ? "Last 24 h" : `Last ${d} days`}
          </button>
        ))}
      </div>

      <section className="space-y-4">
        <h2>Errors · {errors.reduce((a, e) => a + Number(e.hits), 0)}</h2>
        {errors.length === 0 ? (
          <p className="text-sm text-white/50">No errors. 🎉</p>
        ) : (
          <ul className="divide-y divide-white/10 border-y border-white/10 font-mono text-xs">
            {errors.map((e) => (
              <li key={e.message} className="py-3">
                <button type="button" onClick={() => setOpen(open === e.message ? null : e.message)} className="flex w-full items-baseline gap-4 text-left">
                  <span className="w-10 shrink-0 tabular-nums text-red-400">×{e.hits}</span>
                  <span className="min-w-0 flex-1 break-words text-white/85">{e.message}</span>
                  <span className="shrink-0 text-white/35">{ago(e.last_seen)}</span>
                </button>
                {open === e.message && (
                  <div className="mt-3 space-y-2 pl-14 text-[11px] text-white/50">
                    <p>
                      {e.location} · {e.path} · v{e.version}
                    </p>
                    <p className="break-words">{e.agent}</p>
                    {e.stack && <pre className="max-h-64 overflow-auto whitespace-pre-wrap bg-white/5 p-3 text-white/60">{e.stack}</pre>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <h2>Performance · {perf.reduce((a, p) => a + Number(p.rounds), 0)} rounds</h2>
        <p className="text-sm text-white/50">Median fps, the slowest 10% of rounds (p10), stutters per 1000 frames, and the worst frame in 9 of 10 rounds.</p>
        {perf.length === 0 ? (
          <p className="text-sm text-white/50">No rounds measured yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-xs text-white/75">
              <thead>
                <tr>
                  <th className={th}>Location</th>
                  <th className={th}>Role</th>
                  <th className={th}>Quality</th>
                  <th className={th}>Rounds</th>
                  <th className={th}>Fps</th>
                  <th className={th}>p10</th>
                  <th className={th}>Stutter ‰</th>
                  <th className={th}>Worst ms</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {perf.map((p) => (
                  <tr key={`${p.map}-${p.mode}-${p.quality}`}>
                    <td className={td}>{p.map}</td>
                    <td className={td}>{p.mode}</td>
                    <td className={td}>{p.quality}</td>
                    <td className={td}>{p.rounds}</td>
                    <td className={`${td} ${p.fps_median < 30 ? "text-red-400" : ""}`}>{n(p.fps_median)}</td>
                    <td className={`${td} ${p.fps_p10 < 20 ? "text-red-400" : ""}`}>{n(p.fps_p10)}</td>
                    <td className={td}>{n(p.slow_permille)}</td>
                    <td className={td}>{n(p.worst_p90)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2>Slowest graphics cards</h2>
        {gpus.length === 0 ? (
          <p className="text-sm text-white/50">Not enough rounds yet (at least 2 per card, last 30 days).</p>
        ) : (
          <ul className="divide-y divide-white/10 border-y border-white/10 font-mono text-xs">
            {gpus.map((g) => (
              <li key={g.gpu} className="flex items-baseline gap-4 py-2">
                <span className={`w-14 shrink-0 tabular-nums ${g.fps_median < 30 ? "text-red-400" : "text-white/75"}`}>{n(g.fps_median)} fps</span>
                <span className="min-w-0 flex-1 break-words text-white/70">{g.gpu}</span>
                <span className="shrink-0 text-white/35">
                  {g.rounds} rounds · {n(g.slow_permille)}‰
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
