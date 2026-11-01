import type { GameMap, Prop } from "../types";
import { chair, counter, table } from "./props";

// un carlig cu ceva atarnat, in camera frigorifica
const hanging = (x: number, z: number): Prop[] => [
  { shape: "cyl", at: [x, 2.35, z], size: [0.02, 0.5, 0.02], color: "#555" },
  { shape: "sphere", at: [x, 1.75, z], size: [0.4, 0.9, 0.3], color: "#5a2b2b", rough: 0.7 },
];

export const restaurant: GameMap = {
  id: "restaurant",
  name: "Restaurantul",
  tagline: "Închis de ani buni. Mesele sunt încă puse.",
  features: ["Sala de mese", "Bucătărie", "Camera frigorifică", "Garderobă", "Fețe de masă lungi"],
  theme: { background: "#030202", fog: [3, 22], ambient: 0.03, ambientPrep: 0.35 },
  rooms: [
    { id: "sala", name: "în sala de mese", rect: [-7, -10, 7, 0], doors: [{ side: "n", at: -1 }], floor: "#2b211b", wall: "#3a2a26" },
    {
      id: "bucatarie",
      name: "în bucătărie",
      rect: [-7, -17, 3, -10],
      skip: ["s"],
      doors: [{ side: "e", at: -15 }],
      floor: "#262624",
      wall: "#33322f",
    },
    { id: "frigorifica", name: "în camera frigorifică", rect: [3, -17, 7, -10], skip: ["s", "w"], floor: "#23292b", wall: "#2a3236", height: 2.6 },
  ],
  props: [
    // usa de sticla de la intrare si firma
    { shape: "box", at: [0, 1.1, -0.12], size: [2, 2.2, 0.04], color: "#0d1418", metal: 0.6, rough: 0.1 },
    { shape: "box", at: [3.2, 2.1, -0.14], size: [1.1, 0.3, 0.04], color: "#d4283a", glow: true },
    // mese fara fata de masa, cu scaune
    ...table(0, -4.8, 0, 1.2, 0.8),
    ...chair(-0.9, -4.8, Math.PI / 2),
    ...chair(0.9, -4.8, -Math.PI / 2),
    ...table(0, -8.2, 0, 1.2, 0.8),
    ...chair(0, -7.3, Math.PI),
    ...chair(-4.5, -4.6, 0, true),
    ...chair(6, -8, 0.4),
    // barul
    ...counter(4.6, -0.75, 3.2, 0.6),
    // bucatarie: insula, aragazul, hota
    ...counter(-2, -13.5, 3, 1.1),
    ...counter(1.3, -16.6, 2.2, 0.6),
    { shape: "box", at: [1.3, 2.3, -16.6], size: [1.6, 0.5, 0.7], color: "#4b4b47", metal: 0.6, rough: 0.4 },
    { shape: "cyl", at: [-2.5, 1.05, -13.4], size: [0.35, 0.25, 0.35], color: "#6a6a66", metal: 0.7 },
    // camera frigorifica: rafturi si ce atarna
    { shape: "box", at: [6.65, 1, -14.5], size: [0.5, 2, 2.4], color: "#3d4447", solid: true, metal: 0.5 },
    ...hanging(4.6, -13.6),
    ...hanging(5.3, -14.2),
    ...hanging(4.4, -15),
  ],
  lights: [
    { at: [3.2, 1.9, -0.6], color: "#ff3346", intensity: 1.6, distance: 5, decay: 1.6 },
    { at: [5, 2.4, -13.5], color: "#8fc8ff", intensity: 2.5, distance: 6, decay: 1.6, flicker: true },
    { at: [1.3, 1.6, -16.2], color: "#3d6dff", intensity: 0.7, distance: 2.5, decay: 1.6 },
  ],
  spots: [
    { id: "masa-1", kind: "table", label: "sub masa de la geam", name: "Masa de la geam", at: [-4.5, -3], rot: 0, hint: "Fața de masă albă, până la podea." },
    { id: "masa-2", kind: "table", label: "sub masa de lângă bar", name: "Masa de lângă bar", at: [4.5, -3.2], rot: 0, hint: "Lângă bar. Cine trece, se uită și sub ea." },
    { id: "masa-3", kind: "table", label: "sub masa din colț", name: "Masa din colț", at: [-4.5, -7], rot: 0, hint: "În colțul întunecat al sălii." },
    { id: "masa-4", kind: "table", label: "sub masa rezervată", name: "Masa rezervată", at: [4.5, -7], rot: 0, hint: "Încă are biletul „Rezervat”." },
    { id: "perdea-sala", kind: "curtain", label: "după draperia de catifea", name: "Draperia de catifea", at: [6.55, -5], rot: -Math.PI / 2, hint: "Catifea roșie, grea. Absoarbe sunetul." },
    { id: "garderoba", kind: "wardrobe", label: "în garderobă", name: "Garderoba", at: [-6.57, -1], rot: Math.PI / 2, hint: "Paltoane uitate de clienți. Unul e al tău acum." },
    { id: "scaune", kind: "sheet", label: "sub husa de pe scaunele stivuite", name: "Scaunele acoperite", at: [-6.2, -9.3], rot: 0.4, hint: "Stivuite și acoperite. Te strângi printre ele." },
    { id: "dulap-oale", kind: "cabinet", label: "în dulapul cu oale", name: "Dulapul cu oale", at: [-5.6, -16.58], rot: 0, hint: "Cratițe peste tot. Nu te lovi de ele." },
    { id: "dulap-vase", kind: "cabinet", label: "în dulapul cu vase", name: "Dulapul cu vase", at: [-4.5, -16.58], rot: 0, hint: "Farfurii fragile. Respiră încet." },
    { id: "vestiar", kind: "locker", label: "în vestiarul bucătarilor", name: "Vestiarul", at: [2.65, -11], rot: -Math.PI / 2, hint: "Șorțuri și uniforme. Miroase a ulei vechi." },
    { id: "saci", kind: "sheet", label: "printre sacii de făină", name: "Sacii de făină", at: [-6.3, -10.9], rot: Math.PI * 0.9, hint: "Sub o pânză, printre saci. Făina te albește." },
    { id: "prelata", kind: "sheet", label: "sub prelata din camera frigorifică", name: "Prelata", at: [5.6, -16.3], rot: 0, hint: "E frig. Respirația ți se vede." },
    { id: "lada-frig", kind: "chest", label: "în lada frigorifică", name: "Lada frigorifică", at: [6.4, -11], rot: -Math.PI / 2, hint: "Oprită de mult. Totuși, rece." },
    { id: "carcasa", kind: "mannequin", label: "printre ce atârnă în camera frigorifică", name: "Printre cârlige", at: [4, -11.2], rot: Math.PI * 0.9, hint: "Stai în picioare printre lucruri atârnate. Nu te uita la ele." },
  ],
  pickups: [
    { id: "fata-de-masa", kind: "blanket", at: [2.2, -9.2] },
    { id: "cutie-bucatarie", kind: "box", at: [0.8, -11.4] },
    { id: "cutie-sala", kind: "box", at: [6, -9.3] },
  ],
  nodes: [
    [0, -1.6], [-2.3, -1.8], [2.3, -2], [-2.3, -5], [2.3, -5.4], [-2.3, -8.5], [2.3, -8.6], [-1, -9.3],
    [-1, -11], [-4.5, -11.8], [1.1, -12.4], [0.3, -14.8], [-5, -14.8], [1.9, -15], [4.1, -14.6], [5.2, -12], [4.2, -16],
  ],
  start: [0, -2.2],
  countYaw: Math.PI,
  seekerStart: [0.5, -0.8],
};
