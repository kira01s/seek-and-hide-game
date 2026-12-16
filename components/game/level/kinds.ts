import type { T } from "@/lib/i18n";
import { clank, creak, rustle, splash } from "../audio";
import type { SpotKind } from "./types";

type KindSpec = {
  // zona de click si de coliziune (invizibila), in coordonatele ascunzatorii; fata e spre +z
  hitbox: { size: [number, number, number]; position: [number, number, number] };
  // in Hide: de unde vezi cand esti ascuns
  view: [number, number, number];
  // punctul din fata, de unde intri si unde iesi
  entry: [number, number];
  anchorY: number;
  risk: number;
  exposure: number;
  // sub apa: cate secunde tii fara aer
  air?: number;
  // din ce parte trebuie sa vina lumina ca sa vezi ce e acolo
  // front: in deschizatura (busteanul); around: pe dupa el (copacul)
  litFrom?: "front" | "around";
  // ce se aude cand intra sau iese cineva
  sound: "creak" | "rustle" | "splash" | "metal";
  // ce gasesti cand verifici si e gol
  empty: T;
};

export const KIND: Record<SpotKind, KindSpec> = {
  mannequin: {
    hitbox: { size: [0.95, 1.9, 0.8], position: [0.1, 0.95, -0.08] },
    view: [0.3, 0.9, -0.12],
    entry: [0, 0.85],
    anchorY: 1.4,
    risk: 0,
    exposure: 1.4,
    sound: "creak",
    empty: { en: "just a mannequin", ro: "doar un manechin" },
  },
  wardrobe: {
    hitbox: { size: [1.15, 2.15, 0.65], position: [0, 1.07, 0] },
    view: [0, 1.55, 0.08],
    entry: [0, 0.85],
    anchorY: 1.2,
    risk: 0.45,
    exposure: 0.3,
    sound: "creak",
    empty: { en: "empty", ro: "gol" },
  },
  curtain: {
    hitbox: { size: [1.5, 2.5, 0.75], position: [0, 1.3, 0.1] },
    view: [0.55, 1.55, 0.15],
    entry: [0, 0.95],
    anchorY: 1.2,
    risk: 0.2,
    exposure: 0.9,
    sound: "rustle",
    empty: { en: "just the curtain", ro: "doar perdeaua" },
  },
  bath: {
    hitbox: { size: [0.9, 0.65, 1.75], position: [0, 0.32, 0] },
    view: [0, 0.4, -0.5],
    entry: [0.85, 0],
    anchorY: 0.5,
    risk: 0.15,
    exposure: 0.5,
    air: 14,
    sound: "splash",
    empty: { en: "just black water", ro: "doar apă neagră" },
  },
  chest: {
    hitbox: { size: [1.1, 0.7, 0.7], position: [0, 0.35, 0] },
    view: [0, 0.58, 0.15],
    entry: [0, 0.9],
    anchorY: 0.4,
    risk: 0.35,
    exposure: 0.3,
    sound: "creak",
    empty: { en: "empty", ro: "goală" },
  },
  sheet: {
    hitbox: { size: [1.15, 1.05, 0.9], position: [0, 0.52, 0] },
    view: [0, 0.6, 0],
    entry: [0, 0.9],
    anchorY: 0.6,
    risk: 0.2,
    exposure: 0.8,
    sound: "rustle",
    empty: { en: "just an old armchair", ro: "doar un fotoliu vechi" },
  },
  pool: {
    hitbox: { size: [4.1, 0.95, 2.5], position: [0, 0.47, 0] },
    view: [0, 0.5, 0.3],
    entry: [0, 1.6],
    anchorY: 0.75,
    risk: 0.25,
    exposure: 0.45,
    air: 9,
    sound: "splash",
    empty: { en: "just water", ro: "doar apă" },
  },
  bush: {
    hitbox: { size: [1.5, 1.3, 1.3], position: [0, 0.65, 0] },
    view: [0, 0.8, 0.15],
    entry: [0, 1.15],
    anchorY: 0.7,
    risk: 0.3,
    exposure: 0.7,
    sound: "rustle",
    empty: { en: "just leaves", ro: "doar frunze" },
  },
  tree: {
    hitbox: { size: [0.8, 3, 1.3], position: [0, 1.5, -0.3] },
    view: [0.32, 1.6, -0.7],
    entry: [0, 0.8],
    anchorY: 1.3,
    risk: 0,
    exposure: 1.2,
    litFrom: "around",
    sound: "rustle",
    empty: { en: "nobody behind it", ro: "nimeni în spatele lui" },
  },
  log: {
    hitbox: { size: [0.95, 0.9, 2.5], position: [0, 0.45, 0] },
    view: [0, 0.4, 0.75],
    entry: [0, 1.7],
    anchorY: 0.4,
    risk: 0.3,
    exposure: 0.6,
    litFrom: "front",
    sound: "rustle",
    empty: { en: "empty, just moss inside", ro: "gol, doar mușchi" },
  },
  locker: {
    hitbox: { size: [0.6, 1.95, 0.5], position: [0, 0.97, 0] },
    view: [0, 1.6, 0.1],
    entry: [0, 0.8],
    anchorY: 1.3,
    risk: 0.4,
    exposure: 0.35,
    sound: "metal",
    empty: { en: "empty", ro: "gol" },
  },
  table: {
    hitbox: { size: [1.7, 0.85, 1.0], position: [0, 0.42, 0] },
    view: [0, 0.32, 0.25],
    entry: [0, 0.95],
    anchorY: 0.35,
    risk: 0.3,
    exposure: 0.55,
    sound: "rustle",
    empty: { en: "nothing under there", ro: "nimic sub masă" },
  },
  bed: {
    hitbox: { size: [1.5, 0.75, 2.1], position: [0, 0.37, 0] },
    view: [0.2, 0.15, 0.72],
    entry: [0, 1.45],
    anchorY: 0.25,
    risk: 0.4,
    exposure: 0.45,
    sound: "creak",
    empty: { en: "nothing but dust", ro: "doar praf sub pat" },
  },
  cabinet: {
    hitbox: { size: [1.05, 0.9, 0.62], position: [0, 0.45, 0] },
    view: [0, 0.5, 0.12],
    entry: [0, 0.85],
    anchorY: 0.45,
    risk: 0.35,
    exposure: 0.3,
    sound: "creak",
    empty: { en: "just pots and pans", ro: "doar oale" },
  },
  stall: {
    hitbox: { size: [1.0, 2.0, 1.25], position: [0, 1, 0] },
    view: [0, 1.55, 0],
    entry: [0, 1.05],
    anchorY: 1,
    risk: 0.5,
    exposure: 0.6,
    sound: "metal",
    empty: { en: "empty", ro: "goală" },
  },
};

export const isWater = (kind: SpotKind) => KIND[kind].air !== undefined;

// sunetul ascunzatorii cand intra sau iese cineva
export function spotSound(kind: SpotKind, x: number, z: number, loud = 0.5) {
  const sound = KIND[kind].sound;
  if (sound === "rustle") rustle(x, z, loud);
  else if (sound === "splash") splash(x, z, loud);
  else if (sound === "metal") clank(x, z, loud);
  else creak(x, z, loud);
}
