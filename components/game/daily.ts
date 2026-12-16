// provocarea zilei: aceeasi pentru toata lumea, in aceeasi zi (UTC): locul, rolul, dificultatea si, cand te ascunzi, un modificator
// se joaca din linkul /play?loc=...&rol=...&daily=2026-12-06; cat e activa, setarile rundei nu se pot schimba
import { MAPS } from "./level/maps";
import type { Modifier } from "./hide/rules";

export type Daily = {
  day: string;
  map: string;
  role: "hide" | "seek";
  difficulty: "normal" | "nightmare";
  modifier: Modifier | null;
};

const MODS: Modifier[] = ["noNight", "doubleTraps", "fastSeeker", "noRings", "noTracker"];

// ziua de azi, in UTC ("2026-12-06")
export const today = (date = new Date()) => date.toISOString().slice(0, 10);

export function dailyFor(day = today()): Daily {
  let h = 2166136261;
  for (const c of `seek-and-hide:${day}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const next = () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h >>> 8;
  };
  const map = MAPS[next() % MAPS.length].id;
  const role = next() % 2 ? "seek" : "hide";
  const difficulty = next() % 3 === 0 ? "nightmare" : "normal";
  const modifier = role === "hide" ? MODS[next() % MODS.length] : null;
  return { day, map, role, difficulty, modifier };
}

export const dailyHref = (d: Daily) => `/play?loc=${d.map}&rol=${d.role}&daily=${d.day}`;

// provocarea pe care o joci acum (din link); null: o runda obisnuita
// o singura runda pe pagina, deci ajunge o variabila comuna, pusa de PlayRouter inainte sa porneasca jocul
let active: Daily | null = null;
export function setActiveDaily(day: string | null, map: string | null, role: string | null) {
  const d = day ? dailyFor(day) : null;
  // doar provocarea de azi, si doar pe locul si in rolul ei
  active = d && d.day === today() && d.map === map && d.role === role ? d : null;
}
export const activeDaily = () => active;

// setarile rundei de ascuns, pentru provocare
export const dailyHideSettings = (d: Daily) => ({ difficulty: d.difficulty, modifiers: d.modifier ? [d.modifier] : [], nights: false, impostor: false });
