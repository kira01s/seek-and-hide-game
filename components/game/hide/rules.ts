// cum vrei sa fie runda: dificultatea, modificatorii (ca variatorii din Outlast Trials) si modul "5 nopti" (ca la Granny)
// alegerea ramane in browser pana o schimbi
import type { T } from "@/lib/i18n";
import { myKey } from "@/lib/auth/keys";

export type Difficulty = "practice" | "easy" | "normal" | "nightmare";
export type Modifier = "noNight" | "doubleTraps" | "fastSeeker" | "noRings" | "noTracker";

// impostor: unul dintre prietenii tai e de fapt Paznicul, deghizat (ca la Secret Neighbor)
export type Settings = { difficulty: Difficulty; modifiers: Modifier[]; nights: boolean; impostor: boolean };

export const DIFFICULTY: Record<
  Difficulty,
  { name: T; text: T; seeker: boolean; pace: number; seen: number; hunt: number; fuses: number; traps: number; psychosis: number; xp: number }
> = {
  practice: { name: { en: "Practice", ro: "Practică" }, text: { en: "No Watchman. Learn the layout, the hiding spots and where everything is.", ro: "Fără Paznic. Înveți harta, ascunzătorile și unde stau lucrurile." }, seeker: false, pace: 1, seen: 0, hunt: 0, fuses: 2, traps: 0, psychosis: 0, xp: 0 },
  easy: { name: { en: "Easy", ro: "Ușor" }, text: { en: "He's slower and has a harder time spotting you. Only 2 fuses needed.", ro: "Merge mai încet, te vede mai greu. Ajung 2 siguranțe." }, seeker: true, pace: 0.85, seen: 0.7, hunt: 0.5, fuses: 2, traps: 1, psychosis: 0.6, xp: 0.7 },
  normal: { name: { en: "Normal", ro: "Normal" }, text: { en: "The game as it was meant to be played.", ro: "Cum a fost gândit jocul." }, seeker: true, pace: 1, seen: 1, hunt: 1, fuses: 3, traps: 2, psychosis: 1, xp: 1 },
  nightmare: { name: { en: "Nightmare", ro: "Coșmar" }, text: { en: "Faster and sharper, and he hunts more often. 4 fuses and more traps.", ro: "Mai rapid, mai atent, vânează des. 4 siguranțe, mai multe capcane." }, seeker: true, pace: 1.2, seen: 1.4, hunt: 1.6, fuses: 4, traps: 3, psychosis: 1.5, xp: 1.6 },
};

export const MODIFIERS: Record<Modifier, { name: T; text: T; xp: number }> = {
  noNight: { name: { en: "No night vision", ro: "Fără vedere de noapte" }, text: { en: "Your camcorder has no night vision.", ro: "Camera nu are infraroșu." }, xp: 0.15 },
  doubleTraps: { name: { en: "Double traps", ro: "Capcane duble" }, text: { en: "Bear traps in every location, and twice as many in the woods.", ro: "Capcane pentru urs peste tot, și de două ori mai multe în pădure." }, xp: 0.15 },
  fastSeeker: { name: { en: "Relentless Watchman", ro: "Paznic grăbit" }, text: { en: "He moves 20% faster.", ro: "Merge cu 20% mai repede." }, xp: 0.2 },
  noRings: { name: { en: "No rings", ro: "Fără cercuri" }, text: { en: "Hiding spots aren't marked with rings.", ro: "Nu se mai văd cercurile din fața ascunzătorilor." }, xp: 0.1 },
  noTracker: { name: { en: "No tracker", ro: "Fără detector" }, text: { en: "You don't get the motion tracker.", ro: "Nu ai detectorul de mișcare." }, xp: 0.1 },
};

// cate nopti ai in modul "5 nopti"
export const NIGHTS = 5;
// de cate ori te poate prinde in toate cele 5 nopti (o prindere = reiei noaptea)
export const NIGHT_LIVES = 3;
// cel mai mult siguranțe pe o harta (Coșmar)
export const MAX_FUSES = 4;

const KEY = "seek-and-hide:hide-settings";
export const DEFAULT_SETTINGS: Settings = { difficulty: "normal", modifiers: [], nights: false, impostor: false };

export function loadSettings(): Settings {
  try {
    const raw = JSON.parse(window.localStorage.getItem(myKey(KEY)) ?? "null") as Partial<Settings> | null;
    if (!raw) return DEFAULT_SETTINGS;
    return {
      difficulty: raw.difficulty && raw.difficulty in DIFFICULTY ? raw.difficulty : "normal",
      modifiers: (raw.modifiers ?? []).filter((m): m is Modifier => m in MODIFIERS),
      nights: Boolean(raw.nights),
      impostor: Boolean(raw.impostor),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings) {
  try {
    window.localStorage.setItem(myKey(KEY), JSON.stringify(s));
  } catch {}
}

// cata experienta in plus pentru o runda mai grea
export function xpFactor(s: Settings) {
  return DIFFICULTY[s.difficulty].xp * (1 + s.modifiers.reduce((a, m) => a + MODIFIERS[m].xp, 0) + (s.impostor ? 0.25 : 0));
}

// nota de la final, ca la Outlast Trials: din punctaj, si daca ai scapat sau ai rezistat
export type Grade = "A" | "B" | "C" | "D" | "E" | "F";
export function gradeFor(total: number, won: boolean, escaped: boolean): Grade {
  const t = total + (escaped ? 1500 : won ? 800 : 0);
  return t >= 7000 ? "A" : t >= 5200 ? "B" : t >= 3600 ? "C" : t >= 2200 ? "D" : t >= 1000 ? "E" : "F";
}

// culoarea notei de la final
export const GRADE_TONE: Record<Grade, string> = {
  A: "text-[#ffb347]",
  B: "text-bone",
  C: "text-bone",
  D: "text-white/60",
  E: "text-white/50",
  F: "text-red-500",
};
