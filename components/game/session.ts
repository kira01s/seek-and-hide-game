import { createClient } from "@/lib/supabase/client";
import { readSupabaseEnv } from "@/lib/supabase/env";

export type StartedSession =
  | { status: "guest" }
  | { status: "error" }
  | { status: "ok"; id: string; startedAt: number; clockAt: number };

// fara cont nu se salveaza nimic; cu cont, fiecare runda devine un rand in game_sessions,
// legat de capitolul locatiei (slug-ul capitolului = id-ul locatiei)
export async function startSession(role: "seek" | "hide", location: string): Promise<StartedSession> {
  if (!readSupabaseEnv()) return { status: "guest" };
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "guest" };

  const { data: chapter } = await supabase.from("chapters").select("id").eq("slug", location).maybeSingle();
  const { data, error } = await supabase
    .from("game_sessions")
    .insert({ user_id: user.id, role, chapter_id: chapter?.id ?? null })
    .select("id, started_at")
    .single();
  if (error || !data) return { status: "error" };

  return { status: "ok", id: data.id, startedAt: Date.parse(data.started_at), clockAt: performance.now() };
}

export async function endSession(
  session: StartedSession,
  outcome: "won" | "lost" | "abandoned",
  batteryLeft: number,
): Promise<boolean> {
  if (session.status !== "ok") return false;
  const supabase = createClient();

  // ora de final pleaca de la ora serverului + cat a durat runda, ca un ceas gresit pe calculator
  // sa nu incalce regula ended_at >= started_at
  const endedAt = new Date(session.startedAt + (performance.now() - session.clockAt)).toISOString();

  const { error } = await supabase
    .from("game_sessions")
    .update({ outcome, battery_left: Math.round(batteryLeft), ended_at: endedAt })
    .eq("id", session.id);
  return !error;
}
