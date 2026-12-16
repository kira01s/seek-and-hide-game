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

type PlayerRow = { id: string; username: string | null; created_at: string; rounds: number; best: number | null; last_played: string | null; banned: boolean; reason: string | null; admin: boolean };
type AdminScore = { id: number; name: string; map: string; mode: string; difficulty: string; score: number; grade: string; won: boolean; daily: string | null; created_at: string };

const DAYS = [1, 7, 30];
const field = "border border-white/20 bg-black/50 px-3 py-2 font-mono text-xs text-white placeholder:text-white/30 focus:border-white/50 focus:outline-none";
const small = "border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] transition disabled:opacity-40";
// mesajul de eroare de la Supabase, ca sa stii de ce n-a mers (de exemplu: un admin nu poate fi banat)
const why = (e: { message?: string } | null) => (e ? e.message ?? "failed" : null);
const n = (v: number, d = 0) => (Number.isFinite(v) ? v.toFixed(d) : "–");
const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

// jucatorii: cauti dupa nume; ban cu motiv (nu mai joaca, nu mai trimite scoruri, dispare din clasament) si unban
function Players() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<PlayerRow[] | null | undefined>(undefined);
  const [reason, setReason] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    void createClient()
      .rpc("admin_players", { p_search: query || null })
      .then(({ data, error: e }) => live && setRows(e ? null : ((data ?? []) as PlayerRow[])));
    return () => {
      live = false;
    };
  }, [query, tick]);

  const act = async (p: PlayerRow) => {
    setBusy(p.id);
    setError(null);
    const supabase = createClient();
    const { error: e } = p.banned ? await supabase.rpc("admin_unban", { p_user: p.id }) : await supabase.rpc("admin_ban", { p_user: p.id, p_reason: reason[p.id] ?? "" });
    setBusy(null);
    setError(why(e));
    setTick((x) => x + 1);
  };

  return (
    <section className="space-y-4">
      <h2>Players</h2>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(search.trim());
        }}
      >
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name" aria-label="Search players by name" className={`${field} flex-1`} />
        <button type="submit" className={`${small} border-white/25 text-white/75 hover:border-white/60`}>
          Search
        </button>
      </form>
      {error && <p className="font-mono text-xs text-red-400">{error}</p>}
      {rows === undefined ? (
        <p className="font-mono text-xs text-white/40">…</p>
      ) : rows === null ? (
        <p className="text-sm text-white/50">
          Not available. Run the migration <code>20261216000000_history_bans.sql</code> in Supabase first.
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-white/50">No players found.</p>
      ) : (
        <ul className="divide-y divide-white/10 border-y border-white/10 font-mono text-xs">
          {rows.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <span className={`min-w-0 flex-1 truncate text-sm normal-case ${p.banned ? "text-red-400 line-through" : "text-white/85"}`}>
                {p.username ?? "(no name)"}
                {p.admin && <span className="ml-2 text-[10px] uppercase tracking-[0.2em] text-[#ffb347]">admin</span>}
              </span>
              <span className="shrink-0 text-white/40">
                {p.rounds} rounds{p.best !== null ? ` · best ${p.best}` : ""}
                {p.last_played ? ` · ${ago(p.last_played)}` : ""}
              </span>
              {p.banned ? (
                <>
                  <span className="basis-full text-[11px] text-red-400/80 sm:basis-auto">Banned{p.reason ? `: ${p.reason}` : ""}</span>
                  <button type="button" onClick={() => act(p)} disabled={busy === p.id} className={`${small} border-white/25 text-white/75 hover:border-white/60`}>
                    Unban
                  </button>
                </>
              ) : (
                !p.admin && (
                  <>
                    <input
                      value={reason[p.id] ?? ""}
                      onChange={(e) => setReason((r) => ({ ...r, [p.id]: e.target.value }))}
                      placeholder="Reason"
                      maxLength={200}
                      aria-label={`Reason for banning ${p.username ?? "this player"}`}
                      className={`${field} w-40 py-1`}
                    />
                    <button type="button" onClick={() => act(p)} disabled={busy === p.id} className={`${small} border-red-600/60 text-red-400 hover:bg-red-950/40`}>
                      Ban
                    </button>
                  </>
                )
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ultimele runde trimise: una cu un scor imposibil sau un nume urat se poate scoate din clasament
function RecentScores() {
  const [rows, setRows] = useState<AdminScore[] | null | undefined>(undefined);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    void createClient()
      .rpc("admin_scores", { p_limit: 50 })
      .then(({ data, error: e }) => live && setRows(e ? null : ((data ?? []) as AdminScore[])));
    return () => {
      live = false;
    };
  }, [tick]);

  const remove = async (s: AdminScore) => {
    if (!window.confirm(`Remove ${s.name}'s score of ${s.score} on ${s.map}? This can't be undone.`)) return;
    setBusy(s.id);
    const { error: e } = await createClient().rpc("admin_delete_score", { p_id: s.id });
    setBusy(null);
    setError(why(e));
    setTick((x) => x + 1);
  };

  return (
    <section className="space-y-4">
      <h2>Latest scores</h2>
      {error && <p className="font-mono text-xs text-red-400">{error}</p>}
      {rows === undefined ? (
        <p className="font-mono text-xs text-white/40">…</p>
      ) : rows === null ? (
        <p className="text-sm text-white/50">
          Not available. Run the migration <code>20261216000000_history_bans.sql</code> in Supabase first.
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-white/50">No scores yet.</p>
      ) : (
        <ul className="divide-y divide-white/10 border-y border-white/10 font-mono text-xs">
          {rows.map((s) => (
            <li key={s.id} className="flex items-baseline gap-4 py-2 text-white/70">
              <span className="w-24 shrink-0 text-white/35">{ago(s.created_at)}</span>
              <span className="min-w-0 flex-1 truncate normal-case">
                {s.name}
                <span className="ml-2 text-white/35">
                  {s.map} · {s.mode} · {s.difficulty}
                  {s.daily ? " · daily" : ""}
                </span>
              </span>
              <span className="shrink-0 tabular-nums">
                {s.score} {s.grade}
              </span>
              <button type="button" onClick={() => remove(s)} disabled={busy === s.id} className={`${small} shrink-0 border-white/20 text-white/55 hover:border-red-600 hover:text-red-400`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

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
      <Players />
      <RecentScores />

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
