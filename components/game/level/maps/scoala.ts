import type { GameMap, Prop } from "../types";
import { counter, desk, moonWindow } from "./props";

const METAL = "#3d4644";
// dulapuri de pe coridor care nu se deschid: doar ca sa nu stii care e care
const locked = (x: number, z: number, rot: number): Prop => ({
  shape: "box",
  at: [x, 0.97, z],
  size: [0.6, 1.95, 0.5],
  rot,
  color: METAL,
  solid: true,
  metal: 0.5,
  rough: 0.5,
});

export const scoala: GameMap = {
  id: "scoala",
  name: "Școala",
  tagline: "Școala, noaptea. Neonul de pe coridor nu se mai oprește din pâlpâit.",
  features: ["Coridor cu dulapuri", "Clasă", "Laborator", "Toalete", "Magazia sălii de sport"],
  theme: { background: "#020303", fog: [3, 22], ambient: 0.035, ambientPrep: 0.35 },
  rooms: [
    {
      id: "coridor",
      name: "pe coridor",
      rect: [-2, -20, 2, 0],
      doors: [
        { side: "w", at: -5 },
        { side: "w", at: -14 },
        { side: "e", at: -4 },
        { side: "e", at: -15 },
      ],
      floor: "#23251f",
      wall: "#2c302c",
    },
    { id: "clasa", name: "în clasa a V-a B", rect: [-10, -9, -2, -1], skip: ["e"], floor: "#2a2118", wall: "#2f332c" },
    { id: "laborator", name: "în laborator", rect: [-10, -19, -2, -9], skip: ["e", "s"], floor: "#242624", wall: "#2c3230" },
    { id: "toalete", name: "la toalete", rect: [2, -8, 8, -1], skip: ["w"], floor: "#2b2d2d", wall: "#33393a" },
    { id: "magazie", name: "în magazia sălii de sport", rect: [2, -20, 8, -12], skip: ["w"], floor: "#2a2219", wall: "#2e2a24", height: 2.8 },
  ],
  props: [
    // usa de la intrare si semnul EXIT
    { shape: "box", at: [0, 1.05, -0.12], size: [1.6, 2.1, 0.04], color: "#1b1d1c", metal: 0.3 },
    { shape: "box", at: [0, 2.45, -0.14], size: [0.5, 0.18, 0.04], color: "#2bd46a", glow: true },
    locked(1.65, -8.6, -Math.PI / 2),
    locked(1.65, -11.4, -Math.PI / 2),
    locked(-1.65, -1.5, Math.PI / 2),
    locked(-1.65, -18.2, Math.PI / 2),
    // clasa: banci, tabla
    ...desk(-7.3, -6.3),
    ...desk(-5, -6.3),
    ...desk(-7.3, -4.3),
    ...desk(-5, -4.3),
    { shape: "box", at: [-6, 1.5, -8.88], size: [2.6, 1.1, 0.04], color: "#1d2a22" },
    ...moonWindow(-9.88, 1.7, -6.5, Math.PI / 2),
    // laborator: masa din mijloc, borcane
    ...counter(-6.5, -13.5, 3, 0.9),
    { shape: "cyl", at: [-6.9, 1.08, -13.5], size: [0.16, 0.28, 0.16], color: "#4f7d63", glow: true },
    { shape: "cyl", at: [-6.1, 1.06, -13.4], size: [0.12, 0.24, 0.12], color: "#7a5a2c" },
    ...moonWindow(-9.88, 1.7, -15.5, Math.PI / 2),
    // toalete: chiuvete si oglinda
    { shape: "box", at: [2.35, 0.82, -6.4], size: [0.5, 0.14, 0.55], color: "#6e6a62" },
    { shape: "box", at: [2.35, 0.82, -7.2], size: [0.5, 0.14, 0.55], color: "#6e6a62" },
    { shape: "box", at: [2.12, 1.6, -6.8], size: [0.03, 0.8, 1.4], color: "#1f2a2c", metal: 0.8, rough: 0.15 },
    // magazie: saltele, capra
    { shape: "box", at: [6.5, 0.3, -16.5], size: [1.2, 0.6, 2], color: "#27344a", solid: true },
    { shape: "box", at: [3.4, 0.55, -16.8], size: [0.5, 1.1, 1.4], color: "#4a3a28", solid: true },
  ],
  lights: [
    // neonul stricat de pe coridor
    { at: [0, 2.9, -12], color: "#cfe0ff", intensity: 4, distance: 7, decay: 1.6, flicker: true },
    { at: [0, 2.3, -0.6], color: "#2bd46a", intensity: 1.5, distance: 4, decay: 1.6 },
    { at: [-9, 1.8, -6.5], color: "#6d8cc7", intensity: 2.5, distance: 6, decay: 1.6 },
    { at: [-9, 1.8, -15.5], color: "#6d8cc7", intensity: 2.5, distance: 6, decay: 1.6 },
    { at: [-6.5, 1.3, -13.5], color: "#4f9d73", intensity: 0.8, distance: 2.5, decay: 1.6 },
  ],
  spots: [
    { id: "dulap-1", kind: "locker", label: "în dulapul 14 de pe coridor", name: "Dulapul 14", at: [1.65, -9.3], rot: -Math.PI / 2, hint: "Fantele de aerisire sunt la nivelul ochilor." },
    { id: "dulap-2", kind: "locker", label: "în dulapul 15 de pe coridor", name: "Dulapul 15", at: [1.65, -10], rot: -Math.PI / 2, hint: "Lângă celelalte. Toate arată la fel." },
    { id: "dulap-3", kind: "locker", label: "în dulapul 16 de pe coridor", name: "Dulapul 16", at: [1.65, -10.7], rot: -Math.PI / 2, hint: "Ușa scârțâie metalic." },
    { id: "dulap-4", kind: "locker", label: "în dulapul de lângă intrare", name: "Dulapul de lângă intrare", at: [-1.65, -2.2], rot: Math.PI / 2, hint: "Primul pe care îl vede cine intră." },
    { id: "dulap-5", kind: "locker", label: "în dulapul din capătul coridorului", name: "Dulapul din capăt", at: [-1.65, -17.5], rot: Math.PI / 2, hint: "Departe, sub neonul care pâlpâie." },
    { id: "catedra", kind: "table", label: "sub catedră", name: "Catedra", at: [-6, -8.4], rot: 0, hint: "Catedra are față până jos. Doar în față." },
    { id: "perdea-clasa", kind: "curtain", label: "după perdeaua din clasă", name: "Perdeaua din clasă", at: [-9.55, -5], rot: Math.PI / 2, hint: "Perdele groase, de la școală. Prăfuite." },
    { id: "dulap-clasa", kind: "wardrobe", label: "în dulapul clasei", name: "Dulapul clasei", at: [-9.57, -1.8], rot: Math.PI / 2, hint: "Cu hărți și caiete vechi." },
    { id: "banc-lab", kind: "table", label: "sub masa din laborator", name: "Masa din laborator", at: [-6, -18.4], rot: 0, hint: "Acoperită cu o pânză. Sub ea, întuneric." },
    { id: "dulap-lab", kind: "cabinet", label: "în dulapul cu reactivi", name: "Dulapul cu reactivi", at: [-9.58, -12.5], rot: Math.PI / 2, hint: "Miroase a formol. Respiră puțin." },
    { id: "schelet", kind: "mannequin", label: "lângă scheletul din laborator", name: "Scheletul", at: [-3, -18.3], rot: -0.6, hint: "Stai nemișcat lângă schelet. El oricum nu respiră." },
    { id: "aparat", kind: "sheet", label: "sub husa aparatului din laborator", name: "Aparatul acoperit", at: [-9.2, -17.9], rot: 0.5, hint: "Un aparat vechi sub husă. Sau tu." },
    { id: "cabina-1", kind: "stall", label: "în prima cabină de la toalete", name: "Prima cabină", at: [7.3, -2.2], rot: -Math.PI / 2, hint: "Ușa nu ajunge până jos. Ridică picioarele." },
    { id: "cabina-2", kind: "stall", label: "în a doua cabină de la toalete", name: "A doua cabină", at: [7.3, -3.3], rot: -Math.PI / 2, hint: "La mijloc. Le verifică pe rând." },
    { id: "cabina-3", kind: "stall", label: "în ultima cabină de la toalete", name: "Ultima cabină", at: [7.3, -4.4], rot: -Math.PI / 2, hint: "Ultima. Unde se uită toată lumea prima dată." },
    { id: "lada-mingi", kind: "chest", label: "în lada cu mingi", name: "Lada cu mingi", at: [7.45, -19], rot: -Math.PI / 2, hint: "Te îngropi printre mingi dezumflate." },
    { id: "saltele", kind: "sheet", label: "sub prelata de pe saltele", name: "Saltelele acoperite", at: [4.3, -19.3], rot: 0, hint: "Saltele de gimnastică sub o prelată." },
    { id: "dulap-sala", kind: "locker", label: "în dulapul profesorului de sport", name: "Dulapul profesorului", at: [7.65, -13.2], rot: -Math.PI / 2, hint: "Cu fluierul încă în cui." },
  ],
  pickups: [
    { id: "cutie-magazie", kind: "box", at: [4, -14] },
    { id: "halat", kind: "blanket", at: [-4, -10.5] },
    { id: "cutie-coridor", kind: "box", at: [-1.1, -19.3] },
  ],
  nodes: [
    [0, -2.5], [0, -5], [0, -9.5], [0, -14.5], [0, -19],
    [-3.2, -5], [-6.15, -7.35], [-3.2, -7.3], [-3.2, -2.5], [-8.6, -3.2], [-8.6, -6],
    [-3.2, -14], [-6, -16.6], [-8.7, -15.5], [-3.5, -11], [-8.5, -10.5],
    [3.2, -4], [5.5, -3.3], [4.5, -6.5],
    [3.2, -15], [5, -17.6], [6, -13.6],
  ],
  start: [0, -3],
  countYaw: Math.PI,
  seekerStart: [0, -1.2],
};
