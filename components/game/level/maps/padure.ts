import type { GameMap, Prop } from "../types";
import type { ModelKey } from "../models";
import { model, rock, tree } from "./props";

// copacii de pe margine: un zid de trunchiuri, ca sa nu se vada unde se termina padurea
const edge: Prop[] = [
  ...[-22, -18, -14, -10, -6, -2, 2].flatMap((z, i) => [...tree(-13.4, z + (i % 2), 1.1, false), ...tree(13.4, z - (i % 2), 1.05, false)]),
  ...[-12, -8, -4, 0, 4, 8, 12].flatMap((x, i) => tree(x + (i % 2) * 0.8, -23.4, 1.15, false)),
  ...tree(-9, 3.4, 1, false),
  ...tree(8.5, 3.5, 1.1, false),
];

// copacii din mijloc, printre care umbli
const inner: Prop[] = [
  [-6, 0.6, 0.9], [6, 0.4, 1], [-11, -1, 1.1], [11, -2, 1], [-12, -8, 1.2], [12, -10, 1], [-4, -13, 1.1],
  [5, -11.5, 0.9], [-8.6, -11, 1], [9.5, -11.5, 1.2], [-2.5, -21.5, 1], [7.5, -21.6, 1.1], [-7.5, -22, 1],
  [1.5, -14.2, 0.9], [-1.5, -7, 1], [7.5, -3.2, 0.9], [-12.5, -12.5, 1], [3.2, -17.5, 1],
].flatMap(([x, z, s]) => tree(x, z, s));

export const padure: GameMap = {
  id: "padure",
  name: { en: "The Woods", ro: "Pădurea" },
  tagline: { en: "A clearing, a cabin and a car with its headlights still on.", ro: "O poiană, o cabană și o mașină cu farurile încă aprinse." },
  features: [{ en: "Trees", ro: "Copaci" }, { en: "Bushes", ro: "Tufișuri" }, { en: "Hollow logs", ro: "Bușteni scorburoși" }, { en: "Ranger's cabin", ro: "Cabana pădurarului" }, { en: "Campfire", ro: "Foc de tabără" }],
  theme: {
    background: "#02040a",
    fog: [2.5, 20],
    ambient: 0.125,
    ambientPrep: 1.17,
    moon: { color: "#7d93c8", intensity: 0.3 },
  },
  rooms: [
    { id: "padure", floorMat: "forest", floor: "#a4ad98", name: { en: "in the woods", ro: "în pădure" }, rect: [-14, -24, 14, 4], outdoor: true, invisibleWalls: true },
    {
      id: "cabana", floorMat: "woodOld", floor: "#a29385", wallMat: "planks", wall: "#a49485",
      name: { en: "in the cabin", ro: "în cabană" },
      rect: [-12, -20, -5, -14],
      doors: [
        { side: "e", at: -17 },
        { side: "n", at: -9.2, width: 1 },
      ],
      height: 2.6,
    },
    // pivnita din spatele cabanei, sapata in deal: intri doar prin cabana
    { id: "pivnita", floorMat: "planks", floor: "#6e6253", wallMat: "planks", wall: "#6a5d4e", name: { en: "in the root cellar", ro: "în pivniță" }, rect: [-11.4, -22.8, -8.2, -20], skip: ["s"], height: 2.2 },
  ],
  props: [
    ...edge,
    ...inner,
    rock(-3.1, -14.4, 0.9),
    rock(11.6, -15.5, 1.2),
    rock(-10, -6.5, 0.7),
    rock(6.5, -7.5, 0.5),
    // focul de tabara: vatra de piatra si jar
    model("firePit", 3, -9, 0.3, { scale: 0.62, blocks: false }),
    // cioturi si un trunchi cazut
    model("stump", 9.6, 0.9, 0.4, { scale: 0.7, solid: true }),
    model("stump", -4, -20.6, 2.1, { scale: 0.6, solid: true }),
    model("deadTrunk", -7.5, -8.8, 0.3, { solid: true }),
    { shape: "sphere", at: [3, 0.06, -9], size: [0.7, 0.12, 0.7], color: "#ff5a1f", glow: true },
    { shape: "box", at: [3, 0.12, -9], size: [0.9, 0.08, 0.1], rot: 0.6, color: "#1b120c" },
    { shape: "box", at: [3, 0.14, -9], size: [0.9, 0.08, 0.1], rot: -0.7, color: "#1b120c" },
    // masina cu care ati venit
    { shape: "box", at: [0, 0.6, 3.2], size: [4.2, 0.8, 1.8], color: "#1a1c22", solid: true, metal: 0.6, rough: 0.35 },
    { shape: "box", at: [-0.3, 1.25, 3.2], size: [2.2, 0.6, 1.6], color: "#14161b", metal: 0.6, rough: 0.2 },
    { shape: "sphere", at: [2.12, 0.65, 2.65], size: [0.18, 0.12, 0.05], color: "#fff4cf", glow: true },
    { shape: "sphere", at: [2.12, 0.65, 3.75], size: [0.18, 0.12, 0.05], color: "#fff4cf", glow: true },
    // pivnita: scaunul, raftul cu borcane, butoiul; pietre si pamant peste ea, ca sa nu se vada din padure
    model("diningChair", -10.35, -21.4, -Math.PI / 2, { solid: true, tint: "#7a6a58" }),
    model("shelves", -8.55, -21.6, -Math.PI / 2, { solid: true, tint: "#8a7a60" }),
    model("barrel", -10.9, -22.25, 0, { solid: true, scale: 0.7 }),
    rock(-12.25, -21.5, 0.85),
    rock(-9.8, -23.55, 0.9),
    { shape: "box", at: [-9.8, 2.3, -21.4], size: [3.6, 0.2, 3.2], color: "#2a2318" },
    // acoperisul cabanei
    { shape: "box", at: [-8.5, 2.75, -17], size: [7.6, 0.2, 6.6], color: "#24190f" },
  ],
  lights: [
    { at: [3, 0.6, -9], color: "#ff7a2a", intensity: 4, distance: 8, decay: 1.7, flicker: true },
    { at: [3.4, 0.7, 3.2], color: "#fff0c0", intensity: 3, distance: 7, decay: 1.6 },
    { at: [-8.5, 2, -17], color: "#c88a4a", intensity: 0.6, distance: 5, decay: 1.6 },
    { at: [-9.8, 1.8, -21.4], color: "#c88a4a", intensity: 0.9, distance: 4, decay: 1.6, flicker: true },
  ],
  spots: [
    { id: "arbore-mare", kind: "tree", label: { en: "behind the big oak", ro: "după stejarul cel mare" }, name: { en: "The big oak", ro: "Stejarul cel mare" }, at: [2.5, -5], rot: 0, hint: { en: "A thick trunk. But if he circles around it, he'll see you.", ro: "Trunchi gros. Dar dacă dă ocol, te vede." } },
    { id: "arbore-stramb", kind: "tree", label: { en: "behind the crooked tree", ro: "după copacul strâmb" }, name: { en: "The crooked tree", ro: "Copacul strâmb" }, at: [-5, -8], rot: 0.3, hint: { en: "Press against the bark and keep track of his light.", ro: "Stai lipit de scoarță și urmărește-i lanterna." } },
    { id: "arbore-departe", kind: "tree", label: { en: "behind the tree past the fire", ro: "după copacul din spatele focului" }, name: { en: "The tree past the fire", ro: "Copacul din spatele focului" }, at: [7, -14], rot: -0.4, hint: { en: "The fire lights up half your body.", ro: "Focul te luminează pe jumătate." } },
    { id: "arbore-cabana", kind: "tree", label: { en: "behind the tree by the cabin", ro: "după copacul de lângă cabană" }, name: { en: "The tree by the cabin", ro: "Copacul de lângă cabană" }, at: [-1.2, -18], rot: 0, hint: { en: "Between the cabin and the woods.", ro: "Între cabană și pădure." } },
    { id: "tufis-1", kind: "bush", label: { en: "in the bush by the car", ro: "în tufișul de lângă mașină" }, name: { en: "The bush by the car", ro: "Tufișul de lângă mașină" }, at: [-3, -2.5], rot: 0.2, hint: { en: "The first bush, and the first place he'll look.", ro: "Primul tufiș. Primul loc în care caută." } },
    { id: "tufis-2", kind: "bush", label: { en: "in the blackberry bush", ro: "în tufișul de mure" }, name: { en: "The blackberry bush", ro: "Tufișul de mure" }, at: [9, -6], rot: -0.8, hint: { en: "Thorns. Don't move.", ro: "Spini. Nu te mișca." } },
    { id: "tufis-3", kind: "bush", label: { en: "in the bush by the creek", ro: "în tufișul de lângă pârâu" }, name: { en: "The far bush", ro: "Tufișul din fund" }, at: [4.5, -20], rot: 0.3, hint: { en: "Way out at the edge of the woods.", ro: "Departe, la marginea pădurii." } },
    { id: "bustean-1", kind: "log", label: { en: "in the hollow trunk", ro: "în trunchiul scorburos" }, name: { en: "The hollow trunk", ro: "Trunchiul scorburos" }, at: [-8.5, -4.5], rot: 1.2, hint: { en: "Hollow inside. He'll only see you if he looks in.", ro: "Gol pe dinăuntru. Te vede doar dacă se uită în el." } },
    { id: "bustean-2", kind: "log", label: { en: "in the fallen log", ro: "în bușteanul căzut" }, name: { en: "The fallen log", ro: "Bușteanul căzut" }, at: [10.5, -19], rot: -0.6, hint: { en: "Moss and ants. You crawl in head first.", ro: "Mușchi și furnici. Intri cu capul înainte." } },
    { id: "pat-cabana", kind: "bed", label: { en: "under the cabin bed", ro: "sub patul din cabană" }, name: { en: "The ranger's bed", ro: "Patul pădurarului" }, at: [-10.8, -18.85], rot: 0, hint: { en: "A rusty iron bed. The springs squeak.", ro: "Un pat de fier, ruginit. Arcurile scârțâie." } },
    { id: "dulap-cabana", kind: "wardrobe", label: { en: "in the cabin closet", ro: "în dulapul din cabană" }, name: { en: "The ranger's closet", ro: "Dulapul pădurarului" }, at: [-7.2, -19.57], rot: 0, hint: { en: "There's an old rifle inside. Unloaded, hopefully.", ro: "Cu o pușcă veche înăuntru. Descărcată, sperăm." } },
    { id: "lada-cabana", kind: "chest", label: { en: "in the cabin chest", ro: "în lada din cabană" }, name: { en: "The ranger's chest", ro: "Lada pădurarului" }, at: [-11.55, -15.2], rot: Math.PI / 2, hint: { en: "Thick wood. No sound gets out.", ro: "Lemn gros. Nu se aude nimic din ea." } },
  ],
  pickups: [
    { id: "crengi-1", kind: "branches", at: [0.5, -10] },
    { id: "crengi-2", kind: "branches", at: [6, -1.5] },
    { id: "patura-cabana", kind: "blanket", at: [-8, -15.4] },
  ],
  nodes: [
    [0, 1.2], [3.5, -1.5], [-3.5, 0.5], [0.5, -4], [-6.5, -2.5], [5, -6.5], [-2.5, -10], [0.5, -11.5],
    [-6.5, -12], [8, -8.5], [10, -14], [6, -17], [1, -19], [-3.5, -17], [-6.3, -17], [-9, -16.6], [-8.2, -18.5],
    [9.5, -16.5], [-10.5, -3.5], [-3, -5],
    [-9.2, -18.9], [-9.6, -21.4],
  ],
  office: {
    room: "pivnita",
    door: { at: [-9.2, -20], rot: 0, width: 1 },
    monitor: { at: [-10.95, -21.4], rot: Math.PI / 2 },
    intro: { en: "A root cellar dug into the hill behind the cabin. Someone has been living down here.", ro: "O pivniță săpată în deal, în spatele cabanei. Cineva a locuit aici." },
  },
  start: [0, 1.5],
  countYaw: Math.PI,
  seekerStart: [0.4, 2.1],
};

// raspandite printre copaci: ferigi, crengi uscate, tufe si brazi mici. Nu pe ascunzatori, nu pe poteci,
// nu in cabana; mereu aceleasi locuri (pseudo-aleator, cu samanta)
function scatter(key: ModelKey, count: number, seed: number, scale: [number, number], gap: number): Prop[] {
  let r = seed;
  const rand = () => ((r = (r * 16807) % 2147483647) - 1) / 2147483646;
  const out: Prop[] = [];
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const x = -13 + rand() * 26;
    const z = -23 + rand() * 25.5;
    const free =
      padure.spots.every((s) => Math.hypot(s.at[0] - x, s.at[1] - z) > 1.6) &&
      padure.nodes.every(([nx, nz]) => Math.hypot(nx - x, nz - z) > gap) &&
      padure.pickups.every((p) => Math.hypot(p.at[0] - x, p.at[1] - z) > 1) &&
      !(x > -12.6 && x < -4.4 && z > -23.6 && z < -13.4) &&
      !(x > -2.6 && x < 2.6 && z > 1.8) &&
      Math.hypot(x - 3, z + 9) > 1.8 &&
      out.every((p) => Math.hypot(p.at[0] - x, p.at[2] - z) > 1.2);
    if (free) out.push(model(key, x, z, rand() * Math.PI * 2, { scale: scale[0] + rand() * (scale[1] - scale[0]), blocks: false }));
  }
  return out;
}

// padurea de dincolo de margine: brazi desi pana in ceata, ca sa nu se vada unde se termina
const far: Prop[] = [];
for (let i = 0; i < 64; i++) {
  const row = i % 2;
  const t = Math.floor(i / 2) / 31;
  // de jur imprejur, pe un dreptunghi tot mai larg
  const [x, z] =
    t < 0.25 ? [-18 + t * 4 * 36, -27.5 - row * 2.6]
    : t < 0.5 ? [17 + row * 2.6, -27 + (t - 0.25) * 4 * 34]
    : t < 0.75 ? [18 - (t - 0.5) * 4 * 36, 6.5 + row * 2.4]
    : [-17 - row * 2.6, 7 - (t - 0.75) * 4 * 34];
  const jx = Math.sin(i * 12.9898) * 0.9;
  const jz = Math.cos(i * 78.233) * 0.9;
  far.push(model("fir", x + jx, z + jz, i * 2.4, { scale: 5.4 + (i % 3) * 0.8, blocks: false }));
}

padure.props.push(
  ...far,
  ...scatter("fern", 26, 11, [0.9, 1.4], 0.7),
  ...scatter("branches", 12, 23, [0.9, 1.2], 0.3),
  ...scatter("shrub", 10, 37, [0.8, 1.1], 1.4),
  ...scatter("firSmall", 9, 51, [1.6, 2.4], 1.6),
);
