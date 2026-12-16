// filmul salvarii: cand ajunge politia, runda se termina cu un film scurt, jucat chiar in casa in care erai,
// din locurile in care erau toti in clipa aia. Politistii intra pe usa din fata, Paznicul aude sirenele si dispare
// pe a doua iesire, un politist te gaseste, casa e cautata si e goala. Iesi afara, te uiti inapoi: o clipa, o lumina.
// Apoi dosarul politiei: suspectul nu a fost gasit. Cazul ramane deschis, si povestea merge mai departe.
import type { T } from "@/lib/i18n";
import type { Actor, Facade, Shot, V3 } from "../film";
import type { FilmYou } from "../chapterFilms";
import { lookFor, renderHider, type RenderLook } from "../character/look";
import { clearLine, collide, entryPoint, level, planPath, roomAt, spotById } from "../level/level";
import { chapterFor } from "../story";
import { extrasFor } from "./maps";
import { caseNumber, placeWords, townOf, type PoliceTier } from "./police";

type P2 = [number, number];

// usa de la intrare, pe fiecare harta: toate sunt in spatele startului, spre +z; cine intra merge spre -z
// frame: e o usa adevarata (in curte si in padure politistii vin dintre copaci, din intuneric)
const ENTRY: Record<string, { z: number; width?: number; frame: boolean }> = {
  casa: { z: 6.43, width: 1.05, frame: true },
  scoala: { z: -0.16, width: 1.6, frame: true },
  restaurant: { z: -0.16, width: 2, frame: true },
  acasa: { z: 9.4, frame: false },
  padure: { z: 3.4, frame: false },
};

// cel care numara: al patrulea din grup. A gasit felinarul in timp ce ii cauta pe ceilalti, a inceput sa se poarte ciudat,
// apoi a disparut; de atunci, cineva cu felinarul ii vaneaza. Asta afla politia din apel (cu impostor: chiar impostorul)
const COUNTING: Record<string, string> = { casa: "Eddie", scoala: "Josh", padure: "Brandon", restaurant: "Derek", acasa: "Ava" };

// uniforma: geaca bleumarin, pantaloni inchisi, bocanci
function officer(seed: string, body: "male" | "female"): RenderLook {
  const base = lookFor(seed);
  const look = renderHider({
    ...base,
    body,
    hair: body === "male" ? "buzzed" : "buzzedfemale",
    beard: false,
    topStyle: "jacket",
    top: "#1c2740",
    bottomStyle: "cargo",
    bottom: "#161d2c",
    shoeStyle: "boots",
    shoes: "#111111",
    build: "normal",
    under: "none",
    wear: 0,
    preset: null,
    bot: undefined,
  });
  return { ...look, police: true };
}

const dist = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const yaw = (from: P2, to: P2) => Math.atan2(to[0] - from[0], to[1] - from[1]);
const v3 = (p: P2, y = 0): V3 => [p[0], y, p[1]];
const mix = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// camera ar sta in ceva la inaltimea ochilor? si obiectele prin care se poate trece (coroana unui copac, o planta,
// ceva agatat) conteaza: altfel tot cadrul e o frunza sau o scoarta, de aproape
function inProp(c: P2, eye = 1.6, pad = 0.45) {
  return level.map.props.some((p) => {
    const bottom = p.shape === "model" ? p.at[1] : p.at[1] - p.size[1] / 2;
    const top = bottom + p.size[1];
    if (top < eye - 0.5 || bottom > eye + 0.3) return false;
    const r = p.rot ?? 0;
    const dx = c[0] - p.at[0];
    const dz = c[1] - p.at[2];
    const lx = dx * Math.cos(r) - dz * Math.sin(r);
    const lz = dx * Math.sin(r) + dz * Math.cos(r);
    return Math.abs(lx) < p.size[0] / 2 + pad && Math.abs(lz) < p.size[2] / 2 + pad;
  });
}

// camera se apropie putin de `t` in timpul cadrului; daca ar intra intr-un obiect, sta pe loc
function dolly(cam: P2, t: P2, k: number): P2 {
  const to = mix(cam, t, k);
  return inProp(to, 1.6, 0.2) ? cam : to;
}

// ferestrele de pe fatada: de o parte si de alta a usii, doar unde chiar e perete (o camera care atinge fatada)
// cladirea vazuta de pe strada: fata ei pe toata latimea casei (camerele din spate sunt mai inauntru, dar de afara
// se vede un singur perete), usa de la intrare si ferestrele la cate 3,2 m de ea, felul cladirii (pe harta)
const FACADE: Record<string, { kind: Facade["kind"]; name?: string }> = {
  casa: { kind: "abandoned" },
  acasa: { kind: "home" },
  scoala: { kind: "school", name: "Maple Grove" },
  restaurant: { kind: "diner", name: "Rosie's" },
};

function facadeOf(doorX: number, doorW: number): Facade | undefined {
  const style = FACADE[level.map.id];
  if (!style) return undefined;
  const rooms = level.map.rooms.filter((r) => !r.outdoor);
  const z = Math.max(...rooms.map((r) => r.rect[3]));
  const front = rooms.filter((r) => Math.abs(r.rect[3] - z) < 0.05);
  const x0 = Math.min(...rooms.map((r) => r.rect[0])) - 0.1;
  const x1 = Math.max(...rooms.map((r) => r.rect[2])) + 0.1;
  const h = Math.max(...front.map((r) => r.height ?? 3));
  const shop = style.kind === "diner";
  const step = shop ? 2.9 : 3.2;
  const windows: number[] = [];
  for (const side of [-1, 1])
    for (let x = doorX + side * (shop ? doorW / 2 + 1.75 : step); x > x0 + (shop ? 1.4 : 1) && x < x1 - (shop ? 1.4 : 1); x += side * step) windows.push(x);
  return { ...style, z, x0, x1, h, door: { x: doorX, width: doorW, open: true }, windows: windows.sort((a, b) => a - b) };
}

// un punct la `d` metri de `t`, pe drumul spre `toward`, de unde `t` inca se vede (aici sta camera, de aici vine cineva)
function backOff(t: P2, toward: P2, d: number): P2 {
  let [x, z] = t;
  let left = d;
  let best: P2 = t;
  for (const [px, pz] of planPath(t[0], t[1], toward[0], toward[1])) {
    const seg = Math.hypot(px - x, pz - z) || 1;
    let step = Math.min(seg, left);
    // cat se poate pe bucata asta, fara sa se ascunda dupa un perete
    while (step > 0.2 && !clearLine(t[0], t[1], x + ((px - x) / seg) * step, z + ((pz - z) / seg) * step, 0.25)) step *= 0.6;
    if (step <= 0.2) break;
    x += ((px - x) / seg) * step;
    z += ((pz - z) / seg) * step;
    best = [x, z];
    left -= step;
    if (left <= 0.05 || step < Math.min(seg, left + step) - 0.01) break;
  }
  return best;
}

// unde sta camera ca sa-l vada pe `t`: pe un cerc in jurul lui, cat mai aproape de `want` metri, intr-o camera a hartii,
// nu in mobila si nu lipita de perete; `also`: sa se vada si punctul asta (unde pleaca); `side`: cineva vine dinspre
// punctul asta, deci camera sta mai degraba intr-o parte (altfel il vedem doar din spate, acoperindu-l pe `t`)
function camSpot(t: P2, want: number, also: P2 | null = null, side: P2 | null = null): P2 {
  let best: P2 | null = null;
  let score = -Infinity;
  for (const r of [want, want * 0.8, want * 1.2, want * 0.6, want * 0.45]) {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const c: P2 = [t[0] + Math.sin(a) * r, t[1] + Math.cos(a) * r];
      if (!roomAt(c[0], c[1])) continue;
      if (!clearLine(t[0], t[1], c[0], c[1], 0.3)) continue;
      const [cx, cz] = collide(c[0], c[1], 0.4);
      if (Math.hypot(cx - c[0], cz - c[1]) > 0.01) continue;
      if (inProp(c)) continue;
      let sc = -Math.abs(r - want) * 1.5;
      if (also) sc += clearLine(also[0], also[1], c[0], c[1], 0.3) ? 2 : -2;
      // cine vine nu trece pe langa camera (altfel i se vede doar fata, cat tot ecranul)
      if (side && dist(c, side) < 1.6) continue;
      if (side) {
        const ax = side[0] - t[0];
        const az = side[1] - t[1];
        const bx = c[0] - t[0];
        const bz = c[1] - t[1];
        const cos = (ax * bx + az * bz) / ((Math.hypot(ax, az) || 1) * (Math.hypot(bx, bz) || 1));
        // cel mai bine din lateral, putin dinspre el (ii vedem fata cand vine); niciodata din spatele lui
        sc += 1.6 * (1 - Math.abs(cos - 0.15));
      }
      if (sc > score) {
        score = sc;
        best = c;
      }
    }
    if (best && score > -1) break;
  }
  if (best) return best;
  // loc stramt (un colt intre copaci): oriunde in apropiere, de unde inca se vede, dar tot nu intr-un obiect
  for (const r of [1.6, 2.2, 3, 4, 5, 1.1]) {
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      const c: P2 = [t[0] + Math.sin(a) * r, t[1] + Math.cos(a) * r];
      if (roomAt(c[0], c[1]) && !inProp(c, 1.6, 0.2) && clearLine(t[0], t[1], c[0], c[1], 0.08)) return c;
    }
  }
  return backOff(t, [level.map.start[0], level.map.start[1]], want);
}

// un punct la `r` metri de `t`, cam in unghi drept fata de camera (de acolo vine cineva, si se vede din profil)
function sideOf(t: P2, cam: P2, r: number): P2 | null {
  const ax = cam[0] - t[0];
  const az = cam[1] - t[1];
  const len = Math.hypot(ax, az) || 1;
  let best: P2 | null = null;
  let score = -Infinity;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const p: P2 = [t[0] + Math.sin(a) * r, t[1] + Math.cos(a) * r];
    if (!roomAt(p[0], p[1]) || !clearLine(t[0], t[1], p[0], p[1], 0.3) || !clearLine(cam[0], cam[1], p[0], p[1], 0.2)) continue;
    const [cx, cz] = collide(p[0], p[1], 0.3);
    if (Math.hypot(cx - p[0], cz - p[1]) > 0.01) continue;
    const cos = (ax * Math.sin(a) + az * Math.cos(a)) / len;
    // in lateral, putin spre camera (sa i se vada fata, nu ceafa)
    const sc = -Math.abs(cos - 0.25);
    if (sc > score) {
      score = sc;
      best = p;
    }
  }
  return best;
}

export type RescueInput = {
  rescue: { watchman: P2; you: P2; spot: string | null; phone: P2 | null; taken: boolean };
  you: FilmYou;
  saved: number;
  missing: number;
  tier: PoliceTier;
  // de cate ori te-a mai scos politia pana acum (fara noaptea asta), si de cate ori de aici
  before: number;
  beforeHere: number;
  impostor: string | null;
};

export function rescueFilm({ rescue, you, saved, missing, tier, before, beforeHere, impostor }: RescueInput): Shot[] {
  const map = level.map;
  const entry = ENTRY[map.id] ?? ENTRY.casa;
  const sx = map.start[0];
  const Z = entry.z;
  const door: P2 = [sx, Z - 0.8];
  const town = townOf(map.id);
  const place = chapterFor(map.id).place;
  // in casa din 1987 erau copii; in rest, adolescenti cat un adult
  const scale = map.id === "casa" ? 0.82 : 1;
  const COP = officer("Officer Hale", "male");
  const COP2 = officer("Officer Reyes", "female");
  const youActor = { name: you.name, look: you.hider ? undefined : you.kid, render: you.hider, scale };
  const watchman: Partial<Actor> = impostor ? { name: impostor, look: impostor } : { name: "Watchman" };
  const it = impostor ?? COUNTING[map.id] ?? COUNTING.casa;
  const doorway = { doorway: v3([sx, Z]), doorWidth: entry.width, doorFrame: entry.frame, siren: true };
  // putin departe de pereti: lipit de unul (Paznicul langa cada, iesirea chiar in usa), nicio linie nu pleaca de acolo
  // "curata", si camera ramanea chiar in capul lui
  const pushOff = ([x, z]: P2): P2 => collide(x, z, 0.45);
  const alt = pushOff(extrasFor(map.id).alt.at);
  const W = pushOff(rescue.watchman);
  const words = placeWords(map.id);
  // "{locul}, [restul]": din doua bucati, in ambele limbi
  const join = (a: T, en: string, ro: string): T => ({ en: `${a.en}${en}`, ro: `${a.ro}${ro}` });

  // unde esti tu: in fata ascunzatorii (dinauntru nu te-ar vedea nimeni), sau unde stateai
  // (ascuns, corpul tau din joc e mutat departe, in afara hartii: conteaza doar ascunzatoarea)
  let Y: P2 = rescue.you;
  // punctul de intrare al ascunzatorii (cat de departe depinde de ce e: un tufis e mai lat decat un dulap)
  if (rescue.spot) {
    const [ex, ez] = entryPoint(spotById(rescue.spot));
    const [fx, fz] = collide(ex, ez, 0.35);
    Y = [fx, fz];
  }
  if (!roomAt(Y[0], Y[1])) Y = [sx, Z - 2.5];

  // 0. afara: masina politiei trage in fata casei, cu girofarul aprins; doi politisti coboara si merg spre usa.
  // Strada e paralela cu fatada, cativa metri dupa ce se termina harta; masina vine din dreapta, pe banda dinspre casa
  const kicker: T = { en: `${place} · the same night`, ro: `${place} · aceeași noapte` };
  const road = level.bounds.maxZ + 7;
  const lane = road - 1.7;
  const carAt = sx + 2.6;
  const DOORS = 3.7;
  const unit = 10 + (caseNumber(map.id).charCodeAt(4) % 20);
  // usile din dreapta masinii dau spre casa: de acolo coboara, apoi traverseaza trotuarul pana la usa
  const hale: P2 = [carAt - 0.5, lane - 1.25];
  const reyes: P2 = [carAt + 0.6, lane - 1.25];
  const haleTo: P2 = [sx - 0.25, Z + 0.9];
  const reyesTo: P2 = [sx + 0.45, Z + 1.7];
  const atDoor: T = entry.frame
    ? { en: "Front door's wide open.", ro: "Ușa de la intrare e larg deschisă." }
    : map.id === "padure"
      ? { en: "The trail's empty. They're somewhere in the trees.", ro: "Poteca e goală. Sunt undeva printre copaci." }
      : { en: "The gate's open.", ro: "Poarta e deschisă." };
  const dispatch: T =
    tier === "detective"
      ? { en: `Unit ${unit}, Detective Alvarez is right behind you. Do not lose him.`, ro: `Unitatea ${unit}, detectiva Alvarez e chiar în spatele vostru. Nu-l pierdeți.` }
      : tier === "doubt"
        ? { en: `Unit ${unit}, same address as last time. Check everything.`, ro: `Unitatea ${unit}, aceeași adresă ca data trecută. Verificați tot.` }
        : { en: `Unit ${unit}, a kid called from inside. They were playing hide-and-seek.`, ro: `Unitatea ${unit}, a sunat un copil dinăuntru. Se jucau de-a v-ați ascunselea.` };
  const arrival: Shot = {
    map: map.id,
    dur: 11.5,
    kicker,
    noZoom: true,
    street: { from: level.bounds.maxZ + 0.02, z: road, x: sx, facade: facadeOf(sx, entry.width ?? 1.05), trail: map.id === "padure" ? townOf(map.id) : undefined },
    car: { from: [sx + 30, 0, lane], to: [carAt, 0, lane], rot: -Math.PI / 2, arrive: 3.2, doors: DOORS, aim: [sx, 1.2, Z], label: `${town.toUpperCase()} PD · ${unit}` },
    // de peste drum, jos: masina trage in fata, casa in spate
    fill: 6,
    // acasa, casa e in fundul curtii, dupa zid: camera putin mai sus, sa se vada peste el
    cam:
      map.id === "acasa"
        ? { from: [sx - 3.6, 2.5, road + 2.4], to: [sx - 3.1, 2.6, road + 1.9], look: [sx + 7, 1.0, lane], lookTo: [sx + 0.6, 1.7, Z - 3] }
        : { from: [sx - 3.6, 1.25, road + 2.4], to: [sx - 3.1, 1.3, road + 1.9], look: [sx + 7, 0.8, lane], lookTo: [sx + 0.8, 1.2, Z + 0.5] },
    actors: [
      { name: "Officer", render: COP, torch: true, beam: true, from: v3(hale), to: v3(haleTo), rotY: yaw(hale, haleTo), action: "walk", pace: 0.75, at: DOORS + 0.4, moveAt: DOORS + 0.9 },
      { name: "Officer 2", render: COP2, torch: true, beam: true, from: v3(reyes), to: v3(reyesTo), rotY: yaw(reyes, reyesTo), action: "walk", pace: 0.75, at: DOORS + 0.7, moveAt: DOORS + 1.3 },
    ],
    cues: [
      { at: 0, sound: "siren" },
      { at: 0, sound: "car" },
      { at: DOORS + 0.4, sound: "slam" },
      { at: DOORS + 0.8, sound: "slam" },
    ],
    subs: [
      { who: "Radio", text: dispatch, at: 0.4, to: 3.4 },
      {
        who: "Radio",
        text: { en: `The friend who was counting, ${it}, found an old lantern and started acting strange.`, ro: `Prietenul care număra, ${it}, a găsit un felinar vechi și a început să se poarte ciudat.` },
        at: 3.6,
        to: 6.6,
      },
      { who: "Officer 2", text: { en: `And now nobody can find ${it}.`, ro: `Și acum nimeni nu-l mai găsește pe ${it}.` }, at: 6.8, to: 8.8 },
      { who: "Officer", text: join(atDoor, " Flashlights.", " Lanternele."), at: 9.0, to: 11.3 },
    ],
  };

  // 1. sirenele, usa, lanternele politistilor
  const entering: Shot = {
    map: map.id,
    dur: 7,
    ...doorway,
    // prea tarziu (fara sosirea de afara): de aici incepe filmul
    kicker: rescue.taken ? kicker : undefined,
    fill: entry.frame ? 8 : 2.5,
    cam: { from: [sx + 0.8, 1.55, Z - 4.8], to: [sx + 0.4, 1.5, Z - 3.9], look: [sx, 1.3, Z], lookTo: [sx, 1.2, Z - 1.2] },
    actors: [
      { name: "Officer", render: COP, torch: true, from: [sx - 0.2, 0, Z + (entry.frame ? 1.1 : 0)], to: [sx - 0.4, 0, Z - 2.6], rotY: Math.PI, action: "walk", pace: 0.75 },
      { name: "Officer 2", render: COP2, torch: true, from: [sx + 0.35, 0, Z + (entry.frame ? 2.1 : 1)], to: [sx + 0.6, 0, Z - 1.6], rotY: Math.PI, action: "walk", pace: 0.75 },
    ],
    cues: [
      { at: 0, sound: "siren" },
      { at: 0.4, sound: "creak" },
    ],
    subs: [
      { who: "Officer", text: { en: `Police! ${town} PD!`, ro: `Poliția! Poliția ${town}!` }, at: 1.3, to: 3.5 },
      { who: "Officer", text: { en: "If you can hear us, make some noise!", ro: "Dacă ne auziți, faceți zgomot!" }, at: 3.8, to: 6.7 },
    ],
  };

  // 2. in fundul casei, el aude si el sirenele: se intoarce si pleaca spre a doua iesire; lumina se stinge
  // (daca drumul spre iesire trece imediat dupa un colt, se stinge pe loc)
  const gone = backOff(W, alt, 2.6);
  const camW = camSpot(W, 3, gone);
  const leaving: Shot = {
    map: map.id,
    dur: 7.5,
    dim: 0.75,
    cam: { from: v3(camW, 1.6), to: v3(dolly(camW, W, 0.15), 1.55), look: v3(W, 1.35), lookTo: v3(mix(W, gone, 0.5), 1.3) },
    actors: [{ ...watchman, from: v3(W), to: v3(gone), rotY: yaw(W, gone), action: dist(W, gone) > 0.3 ? "walk" : "idle", pace: 0.8, lantern: !impostor, until: 6.1 }],
    cues: [{ at: 0.6, sound: "whisper" }],
    subs: [
      { text: join(words.back, ", [someone else] heard the sirens too.", ", [altcineva] a auzit și el sirenele."), at: 0.4, to: 3.6 },
      { text: { en: "It didn't run. It just [walked into the dark].", ro: "N-a fugit. [A intrat în întuneric], pur și simplu." }, at: 3.9, to: 7.2 },
    ],
  };

  // 3. un politist te gaseste
  // intai camera, apoi politistul vine dintr-o parte (il vedem din profil, nu din spate si nu cu fata in obiectiv)
  const camY = camSpot(Y, 2.4);
  const from = sideOf(Y, camY, 1.9) ?? backOff(Y, door, 2);
  const stop = mix(Y, from, Math.min(0.9, 0.85 / Math.max(0.01, dist(Y, from))));
  const found: Shot = {
    map: map.id,
    dur: 9.5,
    fill: 14,
    cam: { from: v3(camY, 1.45), to: v3(dolly(camY, Y, 0.12), 1.4), look: v3(Y, 0.9) },
    actors: [
      { ...youActor, from: v3(Y), rotY: yaw(Y, from), action: "crouch" },
      { name: "Officer", render: COP, torch: true, from: v3(from), to: v3(stop), rotY: yaw(from, Y), action: dist(from, stop) > 0.3 ? "walk" : "idle", pace: 0.55 },
    ],
    cues: [{ at: 0.3, sound: "heartbeat" }],
    subs: [
      { who: "Officer", text: { en: "Hey. Hey, it's okay. You're safe now.", ro: "Hei. Hei, e în regulă. Acum ești în siguranță." }, at: 1.1, to: 3.5 },
      { who: you.name, text: { en: `${it} picked up that lantern… and it wasn't ${it} anymore.`, ro: `${it} a luat felinarul ăla… și nu mai era ${it}.` }, at: 3.7, to: 6.9 },
      { who: "Officer", text: { en: `We'll find ${it}. Come on, stay behind me.`, ro: `Îl găsim și pe ${it}. Hai, stai în spatele meu.` }, at: 7.1, to: 9.4 },
    ],
  };

  // 4. cauta casa: la a doua iesire nu e nimeni
  const A: P2 = alt;
  const copFrom = backOff(A, door, 2.3);
  const copTo = backOff(A, door, 0.7);
  const camA = camSpot(A, 3, copFrom, copFrom);
  const radio: T =
    tier === "detective"
      ? join({ en: "Detective, ", ro: "Doamna detectiv, " }, `${words.clear.en}. Same as the other towns.`, `${words.clear.ro}. Ca în celelalte orașe.`)
      : join({ en: "Dispatch, ", ro: "Dispecerat, " }, `${words.clear.en}. No suspect on scene.`, `${words.clear.ro}. Niciun suspect.`);
  const search: Shot = {
    map: map.id,
    dur: 8,
    dim: 0.9,
    cam: { from: v3(camA, 1.6), to: v3(dolly(camA, A, 0.1), 1.55), look: v3(A, 1.1) },
    actors: [{ name: "Officer 2", render: COP2, torch: true, from: v3(copFrom), to: v3(copTo), rotY: yaw(copFrom, A), action: "walk", pace: 0.6 }],
    cues: [{ at: 4.1, sound: "radio" }],
    subs: [
      { who: "Officer 2", text: { en: "Nobody back here!", ro: "Aici nu e nimeni!" }, at: 0.8, to: 2.3 },
      ...(saved > 0
        ? [{ who: "Officer 2", text: { en: saved === 1 ? "Found another kid. Scared, but okay." : `Found ${saved} more. Scared, but okay.`, ro: saved === 1 ? "Am mai găsit un copil. Speriat, dar teafăr." : `Am mai găsit ${saved}. Speriați, dar teferi.` }, at: 2.5, to: 4 }]
        : []),
      { who: "Radio", text: radio, at: 4.2, to: 7.7 },
    ],
  };

  // 3'. prea tarziu: te prinsese deja. Politistul ajunge la telefonul de unde ai sunat; receptorul inca atarna
  const taken = rescue.taken;
  const P = pushOff(rescue.phone ?? Y);
  const camP = camSpot(P, 2.4);
  const fromP = sideOf(P, camP, 1.9) ?? backOff(P, door, 2);
  const stopP = mix(P, fromP, Math.min(0.9, 0.7 / Math.max(0.01, dist(P, fromP))));
  const phone: Shot = {
    map: map.id,
    dur: 9.5,
    fill: 14,
    cam: { from: v3(camP, 1.5), to: v3(dolly(camP, P, 0.12), 1.45), look: v3(P, 1) },
    actors: [{ name: "Officer", render: COP, torch: true, from: v3(fromP), to: v3(stopP), rotY: yaw(fromP, P), action: dist(fromP, stopP) > 0.3 ? "walk" : "idle", pace: 0.55 }],
    cues: [{ at: 5.6, sound: "radio" }],
    subs: [
      { who: "Officer", text: { en: "Here's the phone. The receiver's still off the hook.", ro: "Aici e telefonul. Receptorul încă atârnă." }, at: 0.8, to: 3.4 },
      { who: "Officer", text: { en: "Hello? It's the police. You can come out now.", ro: "Alo? E poliția. Poți să ieși acum." }, at: 3.6, to: 5.6 },
      { who: "Radio", text: { en: "Dispatch, the caller isn't here. Nobody answers.", ro: "Dispecerat, apelantul nu e aici. Nu răspunde nimeni." }, at: 5.8, to: 9.2 },
    ],
  };

  // 5. te scot afara, in lumina girofarului
  const out: Shot = {
    map: map.id,
    dur: 7.5,
    ...doorway,
    fill: entry.frame ? 8 : 2.5,
    cam: { from: [sx - 0.9, 1.5, Z - 6.4], to: [sx - 0.6, 1.5, Z - 5.6], look: [sx, 1.2, Z - 1], lookTo: [sx, 1.3, Z] },
    actors: [
      { ...youActor, from: v3([sx + 0.25, Z - 3.2]), to: v3([sx + 0.2, Z + (entry.frame ? 0.9 : 0.3)]), rotY: 0, action: "walk", pace: 0.5 },
      { name: "Officer", render: COP, torch: true, from: v3([sx - 0.3, Z - 4.2]), to: v3([sx - 0.25, Z - 0.4]), rotY: 0, action: "walk", pace: 0.5 },
    ],
    subs: [
      { text: { en: "They walked you out into [the red and blue].", ro: "Te-au scos afară, în [lumina roșie și albastră]." }, at: 0.5, to: 3.6 },
      { text: join(words.door, ", you looked back. [Once.]", ", te-ai uitat înapoi. [O singură dată.]"), at: 4, to: 7.3 },
    ],
  };

  // 6. inapoi, in fundul casei: cel mai departe punct care se vede din usa
  // (nu chiar in prag: langa usa e tabloul de sigurante, ar intra in cadru; nici prea departe, s-ar pierde in ceata)
  const eye: P2 = [sx, Z - 1.6];
  let far: P2 = [sx, Z - 5];
  for (const target of [W, alt]) {
    for (const p of planPath(eye[0], eye[1], target[0], target[1])) {
      const q = dist(eye, p) > 8 ? mix(eye, p, 8 / dist(eye, p)) : p;
      if (clearLine(eye[0], eye[1], q[0], q[1], 0.3) && dist(eye, q) > dist(eye, far)) far = q;
    }
  }
  if (!clearLine(eye[0], eye[1], far[0], far[1], 0.3)) far = [sx, Z - 4];
  const back: Shot = {
    map: map.id,
    dur: 7,
    dim: 0.45,
    fill: 2,
    cam: { from: v3(eye, 1.5), to: v3(mix(eye, far, 0.06), 1.5), look: v3(far, 1.2) },
    actors: [{ ...watchman, from: v3(far), rotY: yaw(far, eye), action: "idle", lantern: !impostor, at: 2.4, until: 4.3 }],
    cues: [{ at: 2.4, sound: "sting" }],
    subs: [
      { text: join(words.deep, ", for one second, [a light].", ", pentru o secundă, [o lumină]."), at: 0.5, to: 4.2 },
      taken
        ? { text: { en: "Officer Reyes looked again. [Nothing.]", ro: "Agenta Reyes s-a uitat din nou. [Nimic.]" }, at: 4.5, to: 6.8 }
        : { text: { en: "Nobody else saw it.", ro: "N-a mai văzut-o nimeni." }, at: 4.5, to: 6.8 },
    ],
  };

  // 7. dosarul politiei: suspectul n-a fost gasit, cazul ramane deschis
  const lines: T[] = [
    taken
      ? { en: "Caller: a minor. Not found at the scene.", ro: "Apelant: minor. Negăsit la fața locului." }
      : { en: "Caller: a minor, hiding inside. Rescued.", ro: "Apelant: minor, ascuns în clădire. Salvat." },
    saved > 0
      ? { en: `Also found: ${saved} more, unharmed.`, ro: `Găsiți în plus: încă ${saved}, nevătămați.` }
      : { en: "Also found: nobody else.", ro: "Găsiți în plus: nimeni altcineva." },
    taken
      ? { en: `Still missing: the caller${missing > 0 ? ` and ${missing} more` : ""}. Search continues.`, ro: `Încă dispăruți: apelantul${missing > 0 ? ` și încă ${missing}` : ""}. Căutările continuă.` }
      : missing > 0
      ? { en: `Still missing: ${missing}. Search continues.`, ro: `Încă dispăruți: ${missing}. Căutările continuă.` }
      : { en: "Still missing: everyone on the old list.", ro: "Încă dispăruți: toți cei de pe lista veche." },
    { en: `Also missing: ${it}, who was counting. Friends say: "acting strange".`, ro: `Dispărut și: ${it}, cel care număra. Prietenii spun: „se purta ciudat”.` },
    { en: "Last seen carrying an old brass lantern. Not located.", ro: "Văzut ultima dată cu un felinar vechi de alamă. Negăsit." },
    tier === "detective"
      ? { en: "Assigned: Det. R. Alvarez (all five towns).", ro: "Preluat de: det. R. Alvarez (toate cele cinci orașe)." }
      : beforeHere > 0
        ? { en: `Prior calls from this address: ${beforeHere}.`, ro: `Apeluri anterioare de la adresa asta: ${beforeHere}.` }
        : before > 0
          ? { en: `Similar reports, other towns: ${before}.`, ro: `Rapoarte asemănătoare, alte orașe: ${before}.` }
          : { en: "Similar reports: see archive, 1987 onward.", ro: "Rapoarte asemănătoare: vezi arhiva, din 1987." },
    { en: "Status: OPEN", ro: "Status: DESCHIS" },
  ];
  const file: Shot = {
    map: map.id,
    dur: 10,
    dim: 0.4,
    fill: 2,
    kicker: { en: `${town} Police Department · Case #${caseNumber(map.id)}`, ro: `Poliția ${town} · dosarul #${caseNumber(map.id)}` },
    cam: { from: v3(eye, 1.5), to: v3(eye, 1.5), look: v3(far, 1.2) },
    paper: { at: 0.3, title: { en: `${town} PD · Incident report`, ro: `Poliția ${town} · raport` }, lines },
    sound: "heartbeat",
    subs: [
      taken
        ? { text: { en: "They saved the ones who were still hiding. [Not the one who called.]", ro: "I-au salvat pe cei care încă se ascundeau. [Nu și pe cel care a sunat.]" }, at: 6, to: 10 }
        : { text: { en: `${it} is still out there. [And the lantern remembers who called.]`, ro: `${it} e încă acolo, afară. [Iar felinarul ține minte cine a sunat.]` }, at: 6, to: 10 },
    ],
  };

  // prea tarziu: nimeni nu te scoate afara; in locul tau, telefonul
  return taken ? [entering, leaving, phone, search, back, file] : [arrival, entering, leaving, found, search, out, back, file];
}

// politistii (si girofarul), desenati o data pe ecranul de incarcare: daca vine politia, filmul nu sta pe loc
// cat se construiesc uniformele (vezi FilmPrewarm)
// tot ce apare in film, pregatit pe ecranul de incarcare: fara asta, Paznicul cu felinarul si personajul tau
// isi compilau shaderele abia cand apareau in cadru (8 secunde de imagine blocata, la mijlocul filmului)
export function rescueCast(you?: FilmYou): Shot {
  const map = level.map;
  const at: V3 = [map.start[0], 0, (ENTRY[map.id] ?? ENTRY.casa).z];
  return {
    map: map.id,
    dur: 1,
    doorway: at,
    siren: true,
    car: { from: at, to: at, rot: 0, arrive: 1, doors: 0, aim: at, label: `${townOf(map.id).toUpperCase()} PD` },
    cam: { from: at, to: at, look: at },
    actors: [
      { name: "Officer", render: officer("Officer Hale", "male"), torch: true, beam: true, from: at, rotY: 0, action: "walk" },
      { name: "Officer 2", render: officer("Officer Reyes", "female"), torch: true, beam: true, from: at, rotY: 0, action: "walk" },
      { name: "Watchman", from: at, rotY: 0, action: "walk", lantern: true },
      { name: "Watchman", from: at, rotY: 0, action: "idle", lantern: true },
      ...(you ? [{ name: you.name, look: you.hider ? undefined : you.kid, render: you.hider, from: at, rotY: 0, action: "crouch" as const }, { name: you.name, look: you.hider ? undefined : you.kid, render: you.hider, from: at, rotY: 0, action: "walk" as const }] : []),
    ],
    subs: [],
  };
}
