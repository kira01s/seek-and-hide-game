import type { GameMap, Prop } from "../types";
import { rock, tree } from "./props";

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
  name: "Pădurea",
  tagline: "O poiană, o cabană și o mașină cu farurile încă aprinse.",
  features: ["Copaci", "Tufișuri", "Bușteni scorburoși", "Cabana pădurarului", "Foc de tabără"],
  theme: {
    background: "#02040a",
    fog: [2.5, 20],
    ambient: 0.05,
    ambientPrep: 0.45,
    moon: { color: "#7d93c8", intensity: 0.3 },
  },
  rooms: [
    { id: "padure", name: "în pădure", rect: [-14, -24, 14, 4], outdoor: true, invisibleWalls: true, floor: "#141a12" },
    {
      id: "cabana",
      name: "în cabană",
      rect: [-12, -20, -5, -14],
      doors: [{ side: "e", at: -17 }],
      height: 2.6,
      floor: "#2a2016",
      wall: "#3b2c1e",
    },
  ],
  props: [
    ...edge,
    ...inner,
    rock(-4, -16, 0.9),
    rock(11.6, -15.5, 1.2),
    rock(-10, -6.5, 0.7),
    rock(6.5, -7.5, 0.5),
    // focul de tabara: pietre si jar
    ...Array.from({ length: 7 }, (_, i): Prop => {
      const a = (i / 7) * Math.PI * 2;
      return { shape: "sphere", at: [3 + Math.cos(a) * 0.55, 0.1, -9 + Math.sin(a) * 0.55], size: [0.25, 0.2, 0.25], color: "#3a3833" };
    }),
    { shape: "sphere", at: [3, 0.06, -9], size: [0.7, 0.12, 0.7], color: "#ff5a1f", glow: true },
    { shape: "box", at: [3, 0.12, -9], size: [0.9, 0.08, 0.1], rot: 0.6, color: "#1b120c" },
    { shape: "box", at: [3, 0.14, -9], size: [0.9, 0.08, 0.1], rot: -0.7, color: "#1b120c" },
    // masina cu care ati venit
    { shape: "box", at: [0, 0.6, 3.2], size: [4.2, 0.8, 1.8], color: "#1a1c22", solid: true, metal: 0.6, rough: 0.35 },
    { shape: "box", at: [-0.3, 1.25, 3.2], size: [2.2, 0.6, 1.6], color: "#14161b", metal: 0.6, rough: 0.2 },
    { shape: "sphere", at: [2.12, 0.65, 2.65], size: [0.18, 0.12, 0.05], color: "#fff4cf", glow: true },
    { shape: "sphere", at: [2.12, 0.65, 3.75], size: [0.18, 0.12, 0.05], color: "#fff4cf", glow: true },
    // acoperisul cabanei
    { shape: "box", at: [-8.5, 2.75, -17], size: [7.6, 0.2, 6.6], color: "#24190f" },
  ],
  lights: [
    { at: [3, 0.6, -9], color: "#ff7a2a", intensity: 4, distance: 8, decay: 1.7, flicker: true },
    { at: [3.4, 0.7, 3.2], color: "#fff0c0", intensity: 3, distance: 7, decay: 1.6 },
    { at: [-8.5, 2, -17], color: "#c88a4a", intensity: 0.6, distance: 5, decay: 1.6 },
  ],
  spots: [
    { id: "arbore-mare", kind: "tree", label: "după stejarul cel mare", name: "Stejarul cel mare", at: [2.5, -5], rot: 0, hint: "Trunchi gros. Dar dacă dă ocol, te vede." },
    { id: "arbore-stramb", kind: "tree", label: "după copacul strâmb", name: "Copacul strâmb", at: [-5, -8], rot: 0.3, hint: "Stai lipit de scoarță și urmărește-i lanterna." },
    { id: "arbore-departe", kind: "tree", label: "după copacul din spatele focului", name: "Copacul din spatele focului", at: [7, -14], rot: -0.4, hint: "Focul te luminează pe jumătate." },
    { id: "arbore-cabana", kind: "tree", label: "după copacul de lângă cabană", name: "Copacul de lângă cabană", at: [-1.2, -18], rot: 0, hint: "Între cabană și pădure." },
    { id: "tufis-1", kind: "bush", label: "în tufișul de lângă mașină", name: "Tufișul de lângă mașină", at: [-3, -2.5], rot: 0.2, hint: "Primul tufiș. Primul loc în care caută." },
    { id: "tufis-2", kind: "bush", label: "în tufișul de mure", name: "Tufișul de mure", at: [9, -6], rot: -0.8, hint: "Spini. Nu te mișca." },
    { id: "tufis-3", kind: "bush", label: "în tufișul de lângă pârâu", name: "Tufișul din fund", at: [4.5, -20], rot: 0.3, hint: "Departe, la marginea pădurii." },
    { id: "bustean-1", kind: "log", label: "în trunchiul scorburos", name: "Trunchiul scorburos", at: [-8.5, -4.5], rot: 1.2, hint: "Gol pe dinăuntru. Te vede doar dacă se uită în el." },
    { id: "bustean-2", kind: "log", label: "în bușteanul căzut", name: "Bușteanul căzut", at: [10.5, -19], rot: -0.6, hint: "Mușchi și furnici. Intri cu capul înainte." },
    { id: "pat-cabana", kind: "bed", label: "sub patul din cabană", name: "Patul pădurarului", at: [-10.8, -18.85], rot: 0, hint: "Un pat de fier, ruginit. Arcurile scârțâie." },
    { id: "dulap-cabana", kind: "wardrobe", label: "în dulapul din cabană", name: "Dulapul pădurarului", at: [-7.2, -19.57], rot: 0, hint: "Cu o pușcă veche înăuntru. Descărcată, sperăm." },
    { id: "lada-cabana", kind: "chest", label: "în lada din cabană", name: "Lada pădurarului", at: [-11.55, -15.2], rot: Math.PI / 2, hint: "Lemn gros. Nu se aude nimic din ea." },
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
  ],
  start: [0, 1.5],
  countYaw: Math.PI,
  seekerStart: [0.4, 2.1],
};
