// puterile Paznicului, cu timp de reincarcare (ca la Friday the 13th si Dead by Daylight)
import type { T } from "@/lib/i18n";

export type PowerId = "sense" | "stalk" | "warp";

export const POWERS: Record<PowerId, { key: string; code: string; name: T; text: T; cooldown: number; duration: number }> = {
  // pentru cateva secunde vezi cine tremura prin ascunzatorile din jur
  sense: {
    key: "Q",
    code: "KeyQ",
    name: { en: "Sense", ro: "Simț" },
    text: { en: "For 3 seconds, every hiding spot with someone in it nearby trembles.", ro: "Timp de 3 secunde, tremură toate ascunzătorile din jur în care e cineva." },
    cooldown: 25,
    duration: 3,
  },
  // nu te simt: nu se furiseaza spre tine si nu te pot atinge
  stalk: {
    key: "E",
    code: "KeyE",
    name: { en: "Stalk", ro: "Pândă" },
    text: { en: "For 6 seconds they can't sense you: no one creeps closer, and no one can touch you in the dark.", ro: "Timp de 6 secunde nu te simt: nimeni nu se furișează spre tine și nu te poate atinge pe întuneric." },
    cooldown: 30,
    duration: 6,
  },
  // apari in alta parte a casei
  warp: {
    key: "R",
    code: "KeyR",
    name: { en: "Warp", ro: "Salt" },
    text: { en: "Vanish and reappear somewhere else in the house.", ro: "Dispari și apari în altă parte a casei." },
    cooldown: 40,
    duration: 0,
  },
};
export const POWER_IDS = Object.keys(POWERS) as PowerId[];

// cate secunde mai sunt pana poti folosi fiecare putere (0: gata), si ce e pornit acum
export type PowerState = { sense: number; stalk: number; warp: number; sensing: boolean; stalking: boolean };
export const NO_POWERS: PowerState = { sense: 0, stalk: 0, warp: 0, sensing: false, stalking: false };
