// personajele gata facute (modele 3D generate din imagini si animate in Mixamo), din public/characters/presets.
// Lista lor e in manifest.json; daca e goala sau lipseste, jocul foloseste personajele construite din cod.
import { create } from "zustand";
import { useGLTF } from "@react-three/drei";
import type { T } from "@/lib/i18n";
import type { Action } from "./Character";

export type Preset = {
  id: string;
  name: T;
  // cine poate fi: cel care se ascunde (si botii), Paznicul, sau oricare
  role: "hider" | "seeker" | "any";
  // fisierele, relativ la /characters/presets/
  model: string;
  // inaltimea in metri (modelele generate vin la orice scara)
  height: number;
  // "base": modelul are scheletul personajelor noastre (vezi app/unelte-rig) si foloseste animatiile jocului (anims.glb)
  rig?: "base";
  // cu cat apropie bratele de corp (radiani): animatiile sunt facute pentru corpul nostru lat, modelele slabe ar tine bratele departate
  armsIn?: number;
  // ce bot (dupa nume) poarta modelul, in joc si in filme; fara, il poti alege doar tu, in editor
  bot?: string;
  // cate o animatie pe fisier (asa le da Mixamo); cheile sunt actiunile din joc
  animations: Partial<Record<"idle" | "walk" | "run" | "crouch" | "crouchWalk" | "lying" | "dead" | "talk" | "torch" | "swim", string>>;
};

type State = { presets: Preset[]; ready: boolean; load: () => Promise<void> };

const BASE = "/characters/presets/";
export const presetUrl = (file: string) => BASE + file;

let loading: Promise<void> | null = null;
export const usePresets = create<State>((set) => ({
  presets: [],
  ready: false,
  load: () => {
    loading ??= fetch(BASE + "manifest.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : { presets: [] }))
      .then((m: { presets?: Preset[] }) => {
        const presets = Array.isArray(m.presets) ? m.presets : [];
        // modelele se incarca din timp: altfel, prima data cand apar (un bot, un cadru de film), scena ramane goala o clipa
        for (const p of presets) useGLTF.preload(presetUrl(p.model));
        set({ presets, ready: true });
      })
      .catch(() => set({ presets: [], ready: true }));
    return loading;
  },
}));

export const presetById = (id: string | null | undefined) => (id ? usePresets.getState().presets.find((p) => p.id === id) ?? null : null);

// botii: modelul care e legat de numele lui in manifest (fiecare model, un singur bot: altfel ar fi gemeni)
export function presetForBot(name: string): string | null {
  return usePresets.getState().presets.find((p) => p.role !== "seeker" && p.bot === name)?.id ?? null;
}

// Paznicul din filme si din joc, cand nu ti l-ai ales tu: primul model de Paznic, daca exista
export function defaultSeekerPreset(): string | null {
  return usePresets.getState().presets.find((p) => p.role === "seeker")?.id ?? null;
}

// ce animatie din fisierele modelului pentru fiecare actiune din joc; ce lipseste cade pe ceva apropiat
export const PRESET_CLIP: Record<Action, (keyof Preset["animations"])[]> = {
  idle: ["idle"],
  walk: ["walk", "idle"],
  jog: ["run", "walk"],
  sprint: ["run", "walk"],
  crouch: ["crouch", "idle"],
  crouchWalk: ["crouchWalk", "crouch", "walk"],
  torch: ["torch", "walk", "idle"],
  swim: ["swim", "idle"],
  lying: ["lying", "dead", "idle"],
  dead: ["dead", "lying", "idle"],
  hit: ["idle"],
  talk: ["talk", "idle"],
  dance: ["idle"],
  interact: ["idle"],
};
