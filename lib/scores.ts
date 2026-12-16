// clasamentul din Supabase (tabelul scores, functiile leaderboard si my_rank)
// trimite doar cine e logat; daca tabelul nu exista inca (migratia nu e rulata) sau Supabase nu e configurat, totul raspunde "off"
import { createClient } from "@/lib/supabase/client";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { currentAccount } from "@/lib/auth/account";

export type ScoreRow = { name: string; map: string; mode: "hide" | "seek"; difficulty: string; score: number; grade: string; won: boolean; created_at: string };
export type Board = { daily?: string | null; map?: string | null; mode?: "hide" | "seek" | null };
export type Posted = { status: "posted"; rank: number; players: number; best: number } | { status: "guest" } | { status: "off" };

export async function postScore(row: { map: string; mode: "hide" | "seek"; difficulty: "easy" | "normal" | "nightmare"; score: number; grade: string; won: boolean; daily: string | null }): Promise<Posted> {
  if (!readSupabaseEnv()) return { status: "off" };
  const account = await currentAccount();
  if (!account) return { status: "guest" };
  try {
    const supabase = createClient();
    const { error } = await supabase.from("scores").insert({ ...row, score: Math.max(0, Math.min(30000, Math.round(row.score))), user_id: account });
    if (error) return { status: "off" };
    // locul tau: in provocarea zilei, sau pe locul si rolul asta
    const board = row.daily ? { p_daily: row.daily } : { p_map: row.map, p_mode: row.mode };
    const { data } = await supabase.rpc("my_rank", board);
    const r = Array.isArray(data) ? data[0] : null;
    if (!r) return { status: "off" };
    return { status: "posted", rank: Number(r.rank), players: Number(r.players), best: Number(r.score) };
  } catch {
    return { status: "off" };
  }
}

// cei mai buni (cate un rand de jucator); null: clasamentul nu e disponibil
export async function topScores(board: Board, limit = 20): Promise<ScoreRow[] | null> {
  if (!readSupabaseEnv()) return null;
  try {
    const { data, error } = await createClient().rpc("leaderboard", { p_daily: board.daily ?? null, p_map: board.map ?? null, p_mode: board.mode ?? null, p_limit: limit });
    if (error) return null;
    return (data ?? []) as ScoreRow[];
  } catch {
    return null;
  }
}
