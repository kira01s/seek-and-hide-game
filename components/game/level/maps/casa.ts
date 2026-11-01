import type { GameMap } from "../types";
import { chair, moonWindow } from "./props";

// holul de la inceput, acum cu camerele din spatele usilor
export const casa: GameMap = {
  id: "casa",
  name: "Casa abandonată",
  tagline: "Casa de la capătul străzii. E goală, așa spun toți.",
  features: ["Hol lung", "Dormitor", "Baie cu cadă", "Debara", "Manechine"],
  theme: { background: "#020202", fog: [3, 24], ambient: 0.03, ambientPrep: 0.35 },
  rooms: [
    {
      id: "hol",
      name: "pe hol",
      rect: [-2.5, -13, 2.5, 6.6],
      doors: [
        { side: "w", at: -6 },
        { side: "e", at: -2.5 },
        { side: "e", at: -10.5 },
      ],
      height: 3.2,
      floor: "#1d1915",
    },
    { id: "dormitor", name: "în dormitor", rect: [2.5, -5.5, 7.5, 0.5], skip: ["w"], floor: "#221a14", wall: "#2f2722" },
    { id: "baie", name: "în baie", rect: [-7, -8.5, -2.5, -3.5], skip: ["e"], floor: "#24231f", wall: "#2c2b27" },
    { id: "debara", name: "în debara", rect: [2.5, -13, 6.5, -8], skip: ["w"], floor: "#1c1712", height: 2.6 },
  ],
  props: [
    // usa de la intrare, inchisa
    { shape: "box", at: [0, 1.05, 6.47], size: [1.05, 2.1, 0.06], color: "#241a12" },
    // comoda si rama strâmbă
    { shape: "box", at: [2.2, 0.45, -5.6], size: [0.5, 0.9, 1.3], color: "#2a1f17", solid: true },
    { shape: "box", at: [2.37, 1.75, -5.6], size: [0.04, 0.9, 0.7], tilt: [0.07, 0], color: "#4a3a2a" },
    ...chair(1.3, -3.9, 0.6, true),
    ...moonWindow(0, 1.7, -12.88, 0),
    ...moonWindow(7.38, 1.6, -2.6, Math.PI / 2, 1.2, 1.2),
    // baie: chiuveta si oglinda
    { shape: "box", at: [-6.6, 0.8, -4.3], size: [0.5, 0.15, 0.6], color: "#6e6a62" },
    { shape: "box", at: [-6.88, 1.6, -4.3], size: [0.03, 0.7, 0.5], color: "#1f2a2c", metal: 0.8, rough: 0.15 },
    // debara: cutii
    { shape: "box", at: [3.1, 0.3, -12.3], size: [0.6, 0.6, 0.6], rot: 0.3, color: "#4a3b28", solid: true },
    { shape: "box", at: [3.1, 0.85, -12.3], size: [0.45, 0.5, 0.45], rot: 0.1, color: "#54432d" },
  ],
  lights: [
    { at: [0, 1.8, -12], color: "#6d8cc7", intensity: 6, distance: 14, decay: 1.6 },
    { at: [6.6, 1.8, -2.6], color: "#6d8cc7", intensity: 3, distance: 7, decay: 1.6 },
  ],
  spots: [
    { id: "cearsaf-intrare", kind: "sheet", label: "sub cearșaful de la intrare", name: "Cearșaful de la intrare", at: [1.7, -0.6], rot: -0.3, hint: "Aproape de ușă. Prea aproape." },
    { id: "dulap", kind: "wardrobe", label: "în dulapul de pe hol", name: "Dulapul de pe hol", at: [-2.07, -3.2], rot: Math.PI / 2, hint: "Nu te vede nimeni. Dar toată lumea verifică dulapul." },
    { id: "manechin-hol", kind: "mannequin", label: "printre manechine, pe hol", name: "Manechinul de pe hol", at: [-1.9, -9.8], rot: Math.PI / 2.6, hint: "Stai în picioare și nu respiri. Nu te verifică, dar te vede ușor." },
    { id: "perdea", kind: "curtain", label: "după perdeaua de pe hol", name: "Perdeaua de pe hol", at: [2.2, -8.2], rot: -Math.PI / 2, hint: "Perdeaua acoperă tot. În afară de picioare." },
    { id: "cearsaf-capat", kind: "sheet", label: "sub cearșaful din capăt", name: "Cearșaful din capăt", at: [-1.6, -11.4], rot: 0.4, hint: "Doar o mobilă acoperită. Sau așa pare." },
    { id: "lada", kind: "chest", label: "în lada de pe hol", name: "Lada de pe hol", at: [1.6, -12.3], rot: -0.2, hint: "Strâmt și sigur. Până o deschide cineva." },
    { id: "pat", kind: "bed", label: "sub pat", name: "Sub pat", at: [5.8, -4.35], rot: 0, hint: "Praf și întuneric. Cuvertura atinge podeaua." },
    { id: "dulap-dormitor", kind: "wardrobe", label: "în șifonierul din dormitor", name: "Șifonierul", at: [7.07, -1.2], rot: -Math.PI / 2, hint: "Haine vechi care miros a naftalină." },
    { id: "manechin-dormitor", kind: "mannequin", label: "lângă manechinul croitoresei", name: "Manechinul croitoresei", at: [3.3, 0], rot: Math.PI * 0.85, hint: "Un manechin cu o rochie neterminată. Tu ești al doilea." },
    { id: "cada", kind: "bath", label: "în cadă, sub apă", name: "Cada", at: [-6.45, -6], rot: 0, hint: "Apa e neagră. Dar nu poți sta mult sub ea." },
    { id: "perdea-dus", kind: "curtain", label: "după perdeaua de duș", name: "Perdeaua de duș", at: [-4.2, -8.0], rot: 0, hint: "Mucegăită. Se mișcă la orice respirație." },
    { id: "dulap-baie", kind: "cabinet", label: "în dulăpiorul de sub chiuvetă", name: "Dulăpiorul din baie", at: [-3.2, -4.0], rot: Math.PI, hint: "Te strângi tot. Țevile picură." },
    { id: "lada-debara", kind: "chest", label: "în lada din debara", name: "Lada din debara", at: [5.9, -12.45], rot: 0, hint: "Cea mai adâncă ascunzătoare din casă." },
    { id: "cearsaf-debara", kind: "sheet", label: "sub cearșaful din debara", name: "Cearșaful din debara", at: [5.95, -8.7], rot: Math.PI, hint: "Lângă ușă. Cine intră, trece pe lângă tine." },
    { id: "manechin-debara", kind: "mannequin", label: "printre manechinele din debara", name: "Manechinul din debara", at: [3.2, -12.4], rot: 0.3, hint: "În colț, în întuneric. Ochii lor sunt de sticlă. Ai tăi nu." },
  ],
  pickups: [
    { id: "patura-dormitor", kind: "blanket", at: [4.2, -1.6] },
    { id: "cutie-debara", kind: "box", at: [3.7, -9.2] },
    { id: "cutie-hol", kind: "box", at: [-1.5, 2.6] },
  ],
  nodes: [
    [0, 5], [0, 2], [0, -2.5], [0, -6], [0, -8.8], [0, -11.5],
    [3.6, -2.5], [5, -1.4], [3.8, -4.6], [6.3, -2.6],
    [-3.6, -6], [-5, -6.6], [-4.4, -5.0],
    [3.6, -10.5], [4.8, -11.2], [4.4, -9.6],
  ],
  start: [0, 4.5],
  countYaw: Math.PI,
  seekerStart: [-0.3, 6],
};
