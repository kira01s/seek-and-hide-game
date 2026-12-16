// tastele mutate din setari si controllerul: totul ajunge in joc ca tastele obisnuite,
// asa ca restul codului (care asculta "KeyE", "Space"...) nu trebuie sa stie nimic
import { DEFAULT_KEYS, prefs, usePrefs, type Action } from "./prefs";

// tasta apasata -> tasta pe care o asteapta jocul; null = tasta veche, mutata in alta parte, nu mai face nimic
let remap = new Map<string, string | null>();

function rebuild() {
  const keys = prefs().keys;
  const next = new Map<string, string | null>();
  for (const a of Object.keys(DEFAULT_KEYS) as Action[]) {
    if (keys[a] === DEFAULT_KEYS[a]) continue;
    if (!next.has(DEFAULT_KEYS[a])) next.set(DEFAULT_KEYS[a], null);
  }
  for (const a of Object.keys(DEFAULT_KEYS) as Action[]) if (keys[a] !== DEFAULT_KEYS[a]) next.set(keys[a], DEFAULT_KEYS[a]);
  remap = next;
}

function fire(type: "keydown" | "keyup", code: string, repeat = false) {
  window.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true, repeat }));
}

let installed = false;
export function installInput() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  usePrefs.getState().init();
  rebuild();
  usePrefs.subscribe(rebuild);
  const translate = (e: KeyboardEvent) => {
    if (!e.isTrusted || !remap.has(e.code)) return;
    // in campurile de text (numele, chatul) tastele raman ce sunt
    const el = e.target as HTMLElement | null;
    if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    const to = remap.get(e.code);
    if (to) fire(e.type as "keydown" | "keyup", to, e.repeat);
  };
  window.addEventListener("keydown", translate, true);
  window.addEventListener("keyup", translate, true);
}

// ---- controller (Xbox / PlayStation, prin Gamepad API) ----
// butoanele standard -> tastele jocului
const BUTTONS: Record<number, string> = {
  0: "KeyE", // A / X: foloseste, ascunde-te, usa
  1: "KeyC", // B / O: ghemuit
  2: "KeyQ", // X / patrat: sub obiect
  3: "KeyG", // Y / triunghi: lasa jos
  4: "KeyZ", // LB: apleaca-te stanga
  5: "KeyX", // RB: apleaca-te dreapta
  6: "ShiftLeft", // LT: fugi / privesti prin crapatura
  7: "Space", // RT: tine-ti respiratia
  9: "Enter", // Start: sunt gata
  8: "KeyH", // Select: asculta lanterna
  11: "KeyR", // R3: detectorul
  12: "KeyN", // sus: vedere de noapte
  13: "KeyV", // jos: arunca sticla
  14: "KeyT", // stanga: deghizare
  15: "KeyF", // dreapta: pastila
};
const pressed = new Set<number>();
export const pad = { connected: false, forward: 0, strafe: 0, lookX: 0, lookY: 0 };
const dead = (v: number) => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82);

export function pollGamepad() {
  if (typeof navigator === "undefined" || !navigator.getGamepads) return pad;
  const gp = [...navigator.getGamepads()].find((g) => g && g.connected);
  pad.connected = Boolean(gp);
  if (!gp) {
    pad.forward = pad.strafe = pad.lookX = pad.lookY = 0;
    for (const b of pressed) fire("keyup", BUTTONS[b]);
    pressed.clear();
    return pad;
  }
  pad.strafe = dead(gp.axes[0] ?? 0);
  pad.forward = -dead(gp.axes[1] ?? 0);
  pad.lookX = dead(gp.axes[2] ?? 0);
  pad.lookY = dead(gp.axes[3] ?? 0);
  gp.buttons.forEach((b, i) => {
    const code = BUTTONS[i];
    if (!code) return;
    const down = b.pressed || b.value > 0.5;
    if (down && !pressed.has(i)) {
      pressed.add(i);
      fire("keydown", code);
    } else if (!down && pressed.has(i)) {
      pressed.delete(i);
      fire("keyup", code);
    }
  });
  return pad;
}
