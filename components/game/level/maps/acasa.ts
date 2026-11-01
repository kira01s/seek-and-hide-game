import type { GameMap } from "../types";
import { counter, moonWindow, table } from "./props";

// o casa normala, cu curte si piscina; doar ca e noapte si cineva te cauta
export const acasa: GameMap = {
  id: "acasa",
  name: "Acasă",
  tagline: "O casă cu piscină în curte. Luminile s-au stins de tot.",
  features: ["Curte cu piscină", "Sufragerie", "Bucătărie", "Dormitor", "Baie"],
  theme: {
    background: "#03050a",
    fog: [4, 26],
    ambient: 0.04,
    ambientPrep: 0.4,
    moon: { color: "#8fa7d6", intensity: 0.35 },
  },
  rooms: [
    {
      id: "sufragerie",
      name: "în sufragerie",
      rect: [-6, -6, 1, 0],
      doors: [
        { side: "e", at: -2.5 },
        { side: "n", at: -4.5 },
        { side: "s", at: -3 },
      ],
      floor: "#2a2119",
      wall: "#34302b",
    },
    {
      id: "bucatarie",
      name: "în bucătărie",
      rect: [1, -6, 6, 0],
      skip: ["w"],
      doors: [
        { side: "n", at: 3 },
        { side: "s", at: 4 },
      ],
      floor: "#2d2c2a",
      wall: "#3a3833",
    },
    { id: "dormitor", name: "în dormitor", rect: [-6, -11, 0, -6], skip: ["s"], floor: "#261d16", wall: "#2f2a33" },
    { id: "baie", name: "în baie", rect: [0, -11, 6, -6], skip: ["s", "w"], floor: "#2a2d2d", wall: "#2c3434" },
    {
      id: "curte",
      name: "în curte",
      rect: [-6, 0, 6, 10],
      skip: ["n"],
      outdoor: true,
      height: 1.8,
      floor: "#151d16",
      wall: "#2a241d",
    },
  ],
  props: [
    // sufragerie: canapea si masuta
    { shape: "box", at: [-4.6, 0.4, -0.5], size: [1.9, 0.8, 0.8], color: "#3b2c2c", solid: true },
    { shape: "box", at: [-4.6, 0.75, -0.15], size: [1.9, 0.5, 0.2], color: "#3b2c2c" },
    { shape: "box", at: [-4.6, 0.25, -1.7], size: [0.9, 0.5, 0.5], color: "#2a1f17", solid: true },
    ...moonWindow(-0.6, 1.6, -0.12, 0, 1.2, 1.2),
    // bucatarie: frigider, blat
    { shape: "box", at: [1.45, 0.9, -0.45], size: [0.7, 1.8, 0.7], color: "#8a8a86", solid: true, metal: 0.3, rough: 0.35 },
    ...counter(1.75, -5.6, 1.2, 0.6),
    // dormitor: noptiera
    { shape: "box", at: [-4.2, 0.3, -10.6], size: [0.5, 0.6, 0.45], color: "#2a1f17", solid: true },
    // baie: chiuveta
    { shape: "box", at: [3.2, 0.8, -10.6], size: [0.6, 0.15, 0.5], color: "#6e6a62" },
    // curte: sezlong, gratar, gard viu
    { shape: "box", at: [2.8, 0.25, 4.5], size: [0.7, 0.3, 1.8], rot: 0.15, color: "#e8e2d4", rough: 0.9 },
    { shape: "cyl", at: [-4.6, 0.45, 1.5], size: [0.6, 0.9, 0.6], color: "#151515", solid: true, metal: 0.5 },
    ...table(1.5, 8.6, 0, 1.0, 1.0, "#545049"),
  ],
  lights: [
    // lumina din piscina, inca aprinsa
    { at: [-2.5, 0.7, 4.5], color: "#3fb6c9", intensity: 3, distance: 5, decay: 1.6 },
    { at: [-0.6, 1.8, -1], color: "#6d8cc7", intensity: 2, distance: 6, decay: 1.6 },
  ],
  spots: [
    { id: "piscina", kind: "pool", label: "în piscină, sub apă", name: "Piscina", at: [-2.5, 4.5], rot: 0, hint: "Apa e rece și adâncă. Ai aer pentru câteva secunde." },
    { id: "tufis-gard", kind: "bush", label: "în tufișul de lângă gard", name: "Tufișul de lângă gard", at: [4.9, 8.9], rot: Math.PI, hint: "Frunze dese, dar foșnesc la orice mișcare." },
    { id: "tufis-colt", kind: "bush", label: "în tufișul din colț", name: "Tufișul din colț", at: [-5, 8.8], rot: Math.PI, hint: "În colțul curții, departe de casă." },
    { id: "magazie", kind: "wardrobe", label: "în magazia de unelte", name: "Magazia de unelte", at: [5.55, 2], rot: -Math.PI / 2, hint: "Miroase a benzină. Ușa nu se închide bine." },
    { id: "perdea-sufragerie", kind: "curtain", label: "după draperia din sufragerie", name: "Draperia", at: [-5.55, -3], rot: Math.PI / 2, hint: "Grea și lungă. Picioarele tot se văd." },
    { id: "masa-sufragerie", kind: "table", label: "sub masa din sufragerie", name: "Masa din sufragerie", at: [-1.8, -5.3], rot: 0, hint: "Fața de masă ajunge până jos." },
    { id: "fotoliu", kind: "sheet", label: "sub cearșaful de pe fotoliu", name: "Fotoliul acoperit", at: [-0.1, -0.6], rot: Math.PI * 0.85, hint: "Mobila e acoperită de când au plecat. Tu nu ești mobilă." },
    { id: "dulap-bucatarie", kind: "cabinet", label: "în dulapul de sub blat", name: "Dulapul de sub blat", at: [5, -5.58], rot: 0, hint: "Strâmt. Oalele se lovesc dacă te miști." },
    { id: "camara", kind: "wardrobe", label: "în cămară", name: "Cămara", at: [5.57, -2.6], rot: -Math.PI / 2, hint: "Rafturi cu borcane. Unul singur dacă pică, ai pierdut." },
    { id: "pat", kind: "bed", label: "sub pat", name: "Sub pat", at: [-3, -9.85], rot: 0, hint: "Clasic. Și el știe asta." },
    { id: "dulap-dormitor", kind: "wardrobe", label: "în șifonier", name: "Șifonierul", at: [-0.43, -8.5], rot: -Math.PI / 2, hint: "Haine pe umerașe. Te ascund, dacă nu deschide ușa." },
    { id: "perdea-dormitor", kind: "curtain", label: "după perdeaua din dormitor", name: "Perdeaua din dormitor", at: [-5.5, -8.6], rot: Math.PI / 2, hint: "Lumina lunii bate prin ea." },
    { id: "cada", kind: "bath", label: "în cadă, sub apă", name: "Cada", at: [5.45, -9.2], rot: Math.PI, hint: "Plină cu apă de ieri. Nu stai mult." },
    { id: "perdea-dus", kind: "curtain", label: "după perdeaua de duș", name: "Perdeaua de duș", at: [1.6, -10.5], rot: 0, hint: "Plastic subțire. Se lipește de tine." },
    { id: "dulap-baie", kind: "cabinet", label: "în dulăpiorul din baie", name: "Dulăpiorul din baie", at: [0.45, -7.6], rot: Math.PI / 2, hint: "Printre prosoape și detergenți." },
  ],
  pickups: [
    { id: "prosop", kind: "blanket", at: [1.6, 6.6] },
    { id: "cutie-bucatarie", kind: "box", at: [2.6, -1.2] },
    { id: "patura", kind: "blanket", at: [-1.6, -6.9] },
  ],
  nodes: [
    [0, 8.5], [2.5, 6.4], [1.6, 1.6], [-3, 1.6], [4, 1.4], [-3, 7.8], [4.2, 4.5],
    [-3, -1.2], [-3, -3], [-0.3, -2.5], [-4.5, -4.8], [-2, -4.2],
    [1.8, -2.5], [3, -4.5], [4, -1.3], [3.3, -3],
    [-4.5, -7.2], [-2, -7.5], [-4.6, -9.6],
    [3, -7.2], [3.4, -9.2], [1.8, -8.6],
  ],
  start: [0, 8.8],
  countYaw: Math.PI,
  seekerStart: [0, 9.5],
};
