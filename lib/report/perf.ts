// cat de bine merge jocul la jucatori: masoara cadrele cat se joaca runda si trimite, la final, cateva cifre in client_perf
// fara nimic despre cine esti: harta, rolul, calitatea graficii, fps, cadrele lente, numele placii video, latimea ecranului
import { useEffect } from "react";
import type { StoreApi, UseBoundStore } from "zustand";
import { createClient } from "@/lib/supabase/client";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { APP_VERSION } from "@/lib/site";

// un cadru peste atat e o sacadare pe care o simti
const SLOW_MS = 50;
// rundele mai scurte nu spun nimic
const MIN_SECONDS = 20;

let gpuName: string | null | undefined;
function gpu() {
  if (gpuName !== undefined) return gpuName;
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    gpuName = gl ? String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 120) : null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    gpuName = null;
  }
  return gpuName;
}

type RoundStore = UseBoundStore<StoreApi<{ phase: string; paused: boolean }>>;

export function usePerfSampler(mode: "hide" | "seek", map: string, quality: string, store: RoundStore) {
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let frames = 0;
    let slow = 0;
    let worst = 0;
    let time = 0;
    const reset = () => {
      frames = slow = worst = time = 0;
      last = 0;
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const s = store.getState();
      // pauza sau tab ascuns: nu se numara (si nici intervalul de dupa)
      if (s.paused || document.hidden || s.phase !== "playing") {
        last = 0;
        return;
      }
      if (last) {
        const dt = now - last;
        if (dt < 5000) {
          frames++;
          time += dt;
          if (dt > SLOW_MS) slow++;
          if (dt > worst) worst = dt;
        }
      }
      last = now;
    };
    const send = () => {
      if (!readSupabaseEnv() || time < MIN_SECONDS * 1000 || !frames) return;
      try {
        void createClient()
          .from("client_perf")
          .insert({
            map,
            mode,
            quality,
            fps: Math.round((frames / (time / 1000)) * 10) / 10,
            slow_permille: Math.round((slow / frames) * 1000),
            worst_ms: Math.round(worst),
            seconds: Math.round(time / 1000),
            gpu: gpu(),
            screen: window.innerWidth,
            touch: window.matchMedia("(pointer: coarse)").matches,
            version: APP_VERSION,
          })
          .then(() => {});
      } catch {}
    };
    const unsubscribe = store.subscribe((state, prev) => {
      if (state.phase === prev.phase) return;
      if (state.phase === "playing" && prev.phase !== "playing") {
        reset();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(tick);
      } else if (prev.phase === "playing") {
        cancelAnimationFrame(raf);
        if (state.phase === "won" || state.phase === "lost") send();
        reset();
      }
    });
    return () => {
      unsubscribe();
      cancelAnimationFrame(raf);
    };
  }, [mode, map, quality, store]);
}
