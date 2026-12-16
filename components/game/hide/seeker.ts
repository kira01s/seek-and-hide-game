// Paznicul din Hide: constantele (cat de repede merge, cat aude, cat tine runda), cum arata, regulile dificultatii
// si functiile mici de care are nevoie bucla jocului (ascunzatoarea din fata ta, cea mai apropiata libera...)
import * as THREE from "three";
import { DEFAULT_LOOK, renderSeeker } from "../character/look";
import { fxOf } from "../level/fx";
import { items } from "../level/items";
import { isWater } from "../level/kinds";
import { SPOTS, entryPoint, spotById } from "../level/level";
import type { Spot } from "../level/types";
import { player } from "../player";
import { DIFFICULTY, type Settings } from "./rules";

// Paznicul cand nu-l joci tu: masca de hochei, haina lunga, ochi rosii
export const SEEKER_LOOK = renderSeeker(DEFAULT_LOOK.seeker);

// cat tine lanterna Paznicului, in secunde
export const DURATION = 100;
// cat numara Paznicul cu fata la usa: atat ai ca sa te ascunzi
export const PREP = 20;

export const SPEED = 1.15;
// cat se uita la fiecare ascunzatoare cand se opreste
export const LOOK_TIME = 1.2;
// cat dureaza o verificare: se uita, deschide, inchide la loc
export const CHECK_OPEN = 0.8;
export const CHECK_DONE = 2.2;
// cat de departe aude o usa de dulap, un capac, apa
export const HEARING = 7;
// cat de aproape trebuie sa fii de o ascunzatoare ca sa intri
export const ENTER_RANGE = 1.3;
// cat de repede te observa daca te prinde lumina la vedere (pe secunda, de aproape)
export const SEEN_RATE = 2.4;
// cat de departe se uita la ascunzatori cand se opreste
export const SWEEP_RANGE = 6;
// cat de des se muta un bot dintr-o ascunzatoare in alta fara motiv (secunde, aleator intre):
// rar, un om ascuns sta pe loc cat poate
export const RELOCATE: [number, number] = [45, 80];
// cand a deschis ceva langa el: se muta imediat ce Paznicul se indeparteaza
export const SPOOKED: [number, number] = [2, 5];
// inapoi in apa doar dupa ce ti-ai tras sufletul
export const WATER_REENTRY = 0.5;
// viteza Paznicului: linistit, cand cauta ceva, cand vaneaza, cand se retrage
export const PACE = { calm: 0.95, search: 1.15, hunt: 1.9, retreat: 1.3 };
// cat tine o vanatoare, si cat sta linistit dupa
export const HUNT_TIME = 11;
export const HUNT_REST = 35;
// cat sta retras cand presiunea a fost prea mare
export const RETREAT_TIME = 14;
// cat timp ai ca sa-l salvezi pe cel prins, inainte sa dispara
export const CAPTIVE_TIME = 30;
// vederea de noapte a camerei tale: cate secunde tine bateria ei
export const NIGHT_TIME = 60;
// cat stai prins in capcana pentru urs
export const TRAP_HOLD = 3;
// cat dureaza sa te tarasti prin ventilatie
export const CRAWL_TIME = 1.6;
// cat dureaza sa deschizi a doua iesire
export const ALT_TIME = 4;
// cate pastile sunt pe harta
export const PILLS = 2;

export type Mode = "walk" | "sweep" | "check" | "listen";

export type Seeker = {
  x: number;
  z: number;
  mode: Mode;
  // pe unde merge, si ce verifica cand ajunge
  path: [number, number][];
  goal: string | null;
  queue: string[];
  timer: number;
  checking: string | null;
  // ce a auzit; verifica dupa ce termina ce face acum
  heard: string[];
  // de unde a auzit pasi
  heardAt: [number, number] | null;
  stepAt: number;
  // cand a trecut ultima data pe la fiecare punct de drum
  visited: number[];
  // cand s-a dus ultima data dupa o umbra
  chasedAt: number;
  // de ce merge: plimbare prin casa, sau dupa ceva anume (zgomot, urme, Directorul)
  purpose: "patrol" | "investigate";
  // cand s-a luat ultima data dupa niste urme
  followAt: number;
};

// dificultatea si modificatorii, intr-o forma usor de citit in bucla jocului
export const rulesCache = new WeakMap<Settings, ReturnType<typeof makeRules>>();
export const makeRules = (st: Settings) => ({ ...DIFFICULTY[st.difficulty], mods: new Set(st.modifiers) });
export function rulesFor(st: Settings) {
  let r = rulesCache.get(st);
  if (!r) rulesCache.set(st, (r = makeRules(st)));
  return r;
}

export const anchor = new THREE.Vector3();
export const you = new THREE.Vector3();
export const bot = new THREE.Vector3();
export const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);

export function spotAnchor(id: string) {
  const s = spotById(id);
  return anchor.set(s.position[0], s.anchorY, s.position[2]);
}

// cea mai apropiata ascunzatoare in fata careia stai
export function spotNearYou() {
  let best: { id: string; d: number } | null = null;
  for (const spot of SPOTS) {
    const [ex, ez] = entryPoint(spot);
    const d = Math.hypot(ex - player.x, ez - player.z);
    if (d < ENTER_RANGE && (!best || d < best.d)) best = { id: spot.id, d };
  }
  return best?.id ?? null;
}

// modul "5 nopti": ascunzatorile batute in cuie in noaptea asta
export const lockedSpots = new Set<string>();

// cea mai apropiata ascunzatoare libera de un punct
export function nearestFree(taken: Set<string | null>, x: number, z: number, maxHop = Infinity, dry = false): Spot | null {
  let best: Spot | null = null;
  let bestD = maxHop;
  for (const s of SPOTS) {
    if (taken.has(s.id) || lockedSpots.has(s.id) || fxOf(s.id).openTarget !== 0 || (dry && isWater(s.kind))) continue;
    const d = Math.hypot(s.position[0] - x, s.position[2] - z);
    if (d < bestD) [best, bestD] = [s, d];
  }
  return best;
}

// un drum care trece prin preajma lui (sau pe unde il vede): un bot cu cap nu o ia pe acolo
export function routeNear(path: [number, number][], x: number, z: number, sx: number, sz: number, room = 4.5) {
  return [[x, z] as [number, number], ...path].some(([px, pz]) => Math.hypot(px - sx, pz - sz) < room);
}

// de aproape te vede bine; din capat abia te ghiceste
export const reachAt = (distance: number) => THREE.MathUtils.clamp(1 - (distance - 4) / 10, 0.1, 1);

// ce ai in mana
export function held() {
  for (const it of items.values()) if (it.held) return it;
  return null;
}
