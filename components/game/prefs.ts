// setarile tale (ca in orice joc pe PC): mouse, camera, sunet, grafica, taste, accesibilitate
// raman in browser; se aplica pe loc, fara sa repornesti runda
import { create } from "zustand";

export type Quality = "low" | "medium" | "high";
// actiunile pe care le poti muta pe alte taste
export type Action = "forward" | "back" | "left" | "right" | "run" | "crouch" | "interact" | "cover" | "drop" | "breath" | "leanLeft" | "leanRight" | "throw" | "tracker";

export type Prefs = {
  sensitivity: number; // 0.2..3
  invertY: boolean;
  fov: number; // 50..95
  master: number; // 0..1
  music: number;
  sfx: number;
  voice: number;
  quality: Quality;
  keys: Record<Action, string>;
  captions: boolean;
  colorblind: boolean;
  reduceFlicker: boolean;
  // cuvintele strigate in microfon le aude si el
  speech: boolean;
};

export const DEFAULT_KEYS: Record<Action, string> = {
  forward: "KeyW",
  back: "KeyS",
  left: "KeyA",
  right: "KeyD",
  run: "ShiftLeft",
  crouch: "KeyC",
  interact: "KeyE",
  cover: "KeyQ",
  drop: "KeyG",
  breath: "Space",
  leanLeft: "KeyZ",
  leanRight: "KeyX",
  throw: "KeyV",
  tracker: "KeyR",
};

export const ACTION_NAMES: Record<Action, string> = {
  forward: "Move forward",
  back: "Move back",
  left: "Move left",
  right: "Move right",
  run: "Sprint",
  crouch: "Crouch",
  interact: "Interact",
  cover: "Hide under object",
  drop: "Drop item",
  breath: "Hold breath",
  leanLeft: "Lean left",
  leanRight: "Lean right",
  throw: "Throw",
  tracker: "Motion tracker",
};

export const DEFAULT_PREFS: Prefs = {
  sensitivity: 1,
  invertY: false,
  fov: 62,
  master: 0.9,
  music: 0.8,
  sfx: 1,
  voice: 1,
  quality: "high",
  keys: DEFAULT_KEYS,
  captions: false,
  colorblind: false,
  reduceFlicker: false,
  speech: true,
};

const KEY = "seek-and-hide:prefs";

function load(): Prefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Partial<Prefs> | null;
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...raw, keys: { ...DEFAULT_KEYS, ...(raw.keys ?? {}) } };
  } catch {
    return DEFAULT_PREFS;
  }
}

type Store = { prefs: Prefs; loaded: boolean; set: (p: Partial<Prefs>) => void; init: () => void; reset: () => void };

export const usePrefs = create<Store>((set, get) => ({
  prefs: DEFAULT_PREFS,
  loaded: false,
  init: () => {
    if (!get().loaded) set({ prefs: load(), loaded: true });
  },
  set: (p) => {
    const prefs = { ...get().prefs, ...p };
    try {
      window.localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch {}
    set({ prefs });
  },
  reset: () => get().set({ ...DEFAULT_PREFS, keys: DEFAULT_KEYS }),
}));

// calitatea graficii -> umbre si rezolutie pentru <Canvas>
export function useQuality() {
  const q = usePrefs((s) => s.prefs.quality);
  // "percentage": umbrele moi (implicite) nu mai exista in three si ar fi inlocuite oricum, cu un avertisment
  return { shadows: q !== "low" ? ("percentage" as const) : false, dpr: (q === "low" ? [0.6, 0.85] : q === "medium" ? [1, 1] : [1, 1.5]) as [number, number] };
}

// citit din bucle (fara re-render)
export const prefs = () => usePrefs.getState().prefs;

// numele tastei, pentru meniu si pentru indicatii ("KeyE" -> "E")
export function keyLabel(code: string) {
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  const names: Record<string, string> = { ShiftLeft: "Shift", ShiftRight: "R-Shift", ControlLeft: "Ctrl", AltLeft: "Alt", Space: "Space", Tab: "Tab", CapsLock: "Caps" };
  return names[code] ?? code.replace("Arrow", "↑").replace("Numpad", "Num ");
}
