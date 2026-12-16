import type { GameMap, Prop } from "../types";
import { counter, model, moonWindow } from "./props";

const METAL = "#a0b0a8";
// dulapuri de pe coridor care nu se deschid: doar ca sa nu stii care e care
const locked = (x: number, z: number, rot: number): Prop => ({
  shape: "box",
  at: [x, 0.97, z],
  size: [0.6, 1.95, 0.5],
  rot,
  color: METAL,
  solid: true,
  mat: "metal",
});

export const scoala: GameMap = {
  id: "scoala",
  name: { en: "The School", ro: "Școala" },
  tagline: { en: "The school after dark. The hallway lights won't stop flickering.", ro: "Școala, noaptea. Neonul de pe coridor nu se mai oprește din pâlpâit." },
  features: [{ en: "Locker hallway", ro: "Coridor cu dulapuri" }, { en: "Classroom", ro: "Clasă" }, { en: "Science lab", ro: "Laborator" }, { en: "Restrooms", ro: "Toalete" }, { en: "Gym storage", ro: "Magazia sălii de sport" }],
  theme: { background: "#020303", fog: [3, 22], ambient: 0.088, ambientPrep: 0.91, trim: "#5c625e" },
  rooms: [
    {
      id: "coridor", floorMat: "tilesFloor", floor: "#b8b8b1", wallMat: "plaster", wall: "#b1bdb1",
      name: { en: "in the hallway", ro: "pe coridor" },
      rect: [-2, -20, 2, 0],
      doors: [
        { side: "w", at: -5 },
        { side: "w", at: -14 },
        { side: "e", at: -4 },
        { side: "e", at: -15 },
      ],
    },
    { id: "clasa", floorMat: "parquet", floor: "#ad9e90", wallMat: "plaster", wall: "#bfbdad", name: { en: "in the fifth-grade classroom", ro: "în clasa a V-a B" }, rect: [-10, -9, -2, -1], skip: ["e"] },
    { id: "laborator", floorMat: "tilesFloor", floor: "#b8bdbd", wallMat: "plaster", wall: "#b4bfbf", name: { en: "in the science lab", ro: "în laborator" }, rect: [-10, -19, -2, -9], skip: ["e", "s"] },
    { id: "toalete", floorMat: "tiles", floor: "#c2c8c6", wallMat: "tiles", wall: "#c2c8c6", name: { en: "in the restrooms", ro: "la toalete" }, rect: [2, -8, 8, -1], skip: ["w"], doors: [{ side: "n", at: 6.4, width: 1.1 }] },
    { id: "birou", floorMat: "concrete", floor: "#a19d96", wallMat: "plasterDirty", wall: "#9a978c", name: { en: "in the custodian's office", ro: "în biroul îngrijitorului" }, rect: [2, -12, 8, -8], skip: ["n", "s", "w"], height: 2.8 },
    { id: "magazie", floorMat: "concrete", floor: "#adaaa6", wallMat: "plasterDirty", wall: "#a29e94", name: { en: "in the gym storage room", ro: "în magazia sălii de sport" }, rect: [2, -20, 8, -12], skip: ["w"], height: 2.8 },
  ],
  props: [
    // usa de la intrare si semnul EXIT. Usa intra 2 cm in perete (fata lui e la -0.1): altfel spatele ei
    // cadea fix in planul peretelui si palpaia
    { shape: "box", at: [0, 1.05, -0.12], size: [1.6, 2.1, 0.08], color: "#1b1d1c", metal: 0.3 },
    { shape: "box", at: [0, 2.45, -0.14], size: [0.5, 0.18, 0.04], color: "#2bd46a", glow: true },
    locked(1.65, -8.6, -Math.PI / 2),
    locked(1.65, -11.4, -Math.PI / 2),
    locked(-1.65, -1.5, Math.PI / 2),
    locked(-1.65, -18.2, Math.PI / 2),
    // coridor: neoane, stingator, cos de gunoi, semnul de podea uda, ceasul
    ...[-2, -5, -8, -15, -18].map((z) => model("fluorescent", 0, z, Math.PI / 2, { y: 3, blocks: false })),
    model("extinguisher", -1.82, -9.6, Math.PI / 2, { solid: true }),
    model("trashCan", -1.6, -11.2, Math.PI / 2, { solid: true }),
    model("wetFloor", 1, -6.8, 0.5, { solid: true }),
    model("wallClock", 0, -19.88, 0, { y: 2.4 }),
    // clasa: banci cu scaune, tabla, biblioteca, ceasul
    ...[[-7.3, -6.3], [-5, -6.3], [-7.3, -4.3], [-5, -4.3]].flatMap(([x, z]) => [
      model("schoolDesk", x, z, 0, { solid: true }),
      model("schoolChair", x, z + 0.55, Math.PI, { solid: true }),
    ]),
    { shape: "box", at: [-6, 1.5, -8.88], size: [2.6, 1.1, 0.04], color: "#1d2a22" },
    model("bookshelf", -2.4, -7.9, -Math.PI / 2, { solid: true }),
    model("wallClock", -6, -8.88, 0, { y: 2.45 }),
    model("fluorescent", -6, -6, 0, { y: 3, blocks: false }),
    model("fluorescent", -6, -3.5, 0, { y: 3, blocks: false }),
    ...moonWindow(-9.88, 1.7, -6.5, Math.PI / 2),
    // laborator: masa din mijloc, borcane
    ...counter(-6.5, -13.5, 3, 0.9),
    { shape: "cyl", at: [-7.6, 1.08, -13.5], size: [0.16, 0.28, 0.16], color: "#4f7d63", glow: true },
    model("chemistry", -6.4, -13.5, 0, { y: 0.94 }),
    model("microscope", -5.3, -13.4, -0.5, { y: 0.94 }),
    model("displayShelves", -2.35, -11.2, Math.PI / 2, { solid: true }),
    model("fluorescent", -6, -11.5, 0, { y: 3, blocks: false }),
    model("fluorescent", -6, -16, 0, { y: 3, blocks: false }),
    ...moonWindow(-9.88, 1.7, -15.5, Math.PI / 2),
    // toalete: chiuvete si oglinda
    { shape: "box", at: [2.35, 0.82, -6.4], size: [0.5, 0.14, 0.55], color: "#6e6a62" },
    { shape: "box", at: [2.35, 0.82, -7.2], size: [0.5, 0.14, 0.55], color: "#6e6a62" },
    model("mirror", 2.12, -6.4, Math.PI / 2, { y: 1.65 }),
    model("mirror", 2.12, -7.2, Math.PI / 2, { y: 1.65 }),
    model("wetFloor", 3.2, -1.6, -0.4, { solid: true }),
    model("fluorescent", 5, -4.5, 0, { y: 3, blocks: false }),
    // magazie: saltele, capra
    { shape: "box", at: [6.5, 0.3, -16.5], size: [1.2, 0.6, 2], color: "#4a5f86", solid: true, mat: "fabric" },
    { shape: "box", at: [3.4, 0.55, -16.8], size: [0.5, 1.1, 1.4], color: "#4a3a28", solid: true },
    model("shelves", 7.65, -16.2, -Math.PI / 2, { solid: true }),
    model("ball", 7.6, -16.4, 0.4, { y: 0.98 }),
    model("ball", 5.2, -19.2, 1.1),
    model("crate", 2.5, -12.5, 0.3, { solid: true }),
    model("crate", 2.52, -12.48, -0.2, { y: 0.26 }),
    // biroul ingrijitorului: scaunul, raftul cu detergenti, galeata
    model("diningChair", 3.05, -10, -Math.PI / 2, { solid: true, tint: "#8a8a80" }),
    model("shelves", 7.65, -10.4, -Math.PI / 2, { solid: true }),
    model("trashCan", 7.45, -8.65, 0, { solid: true }),
    model("wetFloor", 4.2, -11.6, 0.5),
    model("bulb", 5, -10, 0, { y: 2.8 }),
    model("bulb", 5, -16, 0, { y: 2.8 }),
  ],
  lights: [
    // neonul stricat de pe coridor
    { at: [0, 2.9, -12], color: "#cfe0ff", intensity: 4, distance: 7, decay: 1.6, flicker: true },
    { at: [0, 2.3, -0.6], color: "#2bd46a", intensity: 1.5, distance: 4, decay: 1.6 },
    { at: [-9, 1.8, -6.5], color: "#6d8cc7", intensity: 2.5, distance: 6, decay: 1.6 },
    { at: [-9, 1.8, -15.5], color: "#6d8cc7", intensity: 2.5, distance: 6, decay: 1.6 },
    { at: [-6.5, 1.3, -13.5], color: "#4f9d73", intensity: 0.8, distance: 2.5, decay: 1.6 },
    { at: [5, 2.3, -10], color: "#cfd9c0", intensity: 1.1, distance: 5, decay: 1.6, flicker: true },
  ],
  spots: [
    { id: "dulap-1", kind: "locker", label: { en: "in locker 14 in the hallway", ro: "în dulapul 14 de pe coridor" }, name: { en: "Locker 14", ro: "Dulapul 14" }, at: [1.65, -9.3], rot: -Math.PI / 2, hint: { en: "The vents line up with your eyes.", ro: "Fantele de aerisire sunt la nivelul ochilor." } },
    { id: "dulap-2", kind: "locker", label: { en: "in locker 15 in the hallway", ro: "în dulapul 15 de pe coridor" }, name: { en: "Locker 15", ro: "Dulapul 15" }, at: [1.65, -10], rot: -Math.PI / 2, hint: { en: "Right next to the others. They all look the same.", ro: "Lângă celelalte. Toate arată la fel." } },
    { id: "dulap-3", kind: "locker", label: { en: "in locker 16 in the hallway", ro: "în dulapul 16 de pe coridor" }, name: { en: "Locker 16", ro: "Dulapul 16" }, at: [1.65, -10.7], rot: -Math.PI / 2, hint: { en: "The metal door squeaks.", ro: "Ușa scârțâie metalic." } },
    { id: "dulap-4", kind: "locker", label: { en: "in the locker by the entrance", ro: "în dulapul de lângă intrare" }, name: { en: "The locker by the entrance", ro: "Dulapul de lângă intrare" }, at: [-1.65, -2.2], rot: Math.PI / 2, hint: { en: "The first one anyone sees when they come in.", ro: "Primul pe care îl vede cine intră." } },
    { id: "dulap-5", kind: "locker", label: { en: "in the locker at the end of the hallway", ro: "în dulapul din capătul coridorului" }, name: { en: "The end locker", ro: "Dulapul din capăt" }, at: [-1.65, -17.5], rot: Math.PI / 2, hint: { en: "All the way down, under the flickering light.", ro: "Departe, sub neonul care pâlpâie." } },
    { id: "catedra", kind: "table", label: { en: "under the teacher's desk", ro: "sub catedră" }, name: { en: "The teacher's desk", ro: "Catedra" }, at: [-6, -8.4], rot: 0, hint: { en: "The front panel reaches the floor. The back is wide open.", ro: "Catedra are față până jos. Doar în față." } },
    { id: "perdea-clasa", kind: "curtain", label: { en: "behind the classroom curtain", ro: "după perdeaua din clasă" }, name: { en: "The classroom curtain", ro: "Perdeaua din clasă" }, at: [-9.55, -5], rot: Math.PI / 2, hint: { en: "Heavy, dusty school curtains.", ro: "Perdele groase, de la școală. Prăfuite." } },
    { id: "dulap-clasa", kind: "wardrobe", label: { en: "in the classroom cupboard", ro: "în dulapul clasei" }, name: { en: "The classroom cupboard", ro: "Dulapul clasei" }, at: [-9.57, -1.8], rot: Math.PI / 2, hint: { en: "Full of maps and old notebooks.", ro: "Cu hărți și caiete vechi." } },
    { id: "banc-lab", kind: "table", label: { en: "under the lab table", ro: "sub masa din laborator" }, name: { en: "The lab table", ro: "Masa din laborator" }, at: [-6, -18.4], rot: 0, hint: { en: "Draped in a cloth. Underneath, darkness.", ro: "Acoperită cu o pânză. Sub ea, întuneric." } },
    { id: "dulap-lab", kind: "cabinet", label: { en: "in the chemicals cabinet", ro: "în dulapul cu reactivi" }, name: { en: "The chemicals cabinet", ro: "Dulapul cu reactivi" }, at: [-9.58, -12.5], rot: Math.PI / 2, hint: { en: "It reeks of formaldehyde. Take shallow breaths.", ro: "Miroase a formol. Respiră puțin." } },
    { id: "schelet", kind: "mannequin", label: { en: "next to the lab skeleton", ro: "lângă scheletul din laborator" }, name: { en: "The skeleton", ro: "Scheletul" }, at: [-3, -18.3], rot: -0.6, hint: { en: "Crouch behind the skeleton. At least it doesn't have to breathe.", ro: "Ghemuiește-te în spatele scheletului. El oricum nu respiră." } },
    { id: "aparat", kind: "sheet", label: { en: "under the cover on the lab machine", ro: "sub husa aparatului din laborator" }, name: { en: "The covered machine", ro: "Aparatul acoperit" }, at: [-9.2, -17.9], rot: 0.5, hint: { en: "An old machine under a dust cover. Or is it?", ro: "Un aparat vechi sub husă. Sau tu." } },
    { id: "cabina-1", kind: "stall", label: { en: "in the first restroom stall", ro: "în prima cabină de la toalete" }, name: { en: "The first stall", ro: "Prima cabină" }, at: [7.3, -2.2], rot: -Math.PI / 2, hint: { en: "The door stops above the floor. Keep your feet up.", ro: "Ușa nu ajunge până jos. Ridică picioarele." } },
    { id: "cabina-2", kind: "stall", label: { en: "in the second restroom stall", ro: "în a doua cabină de la toalete" }, name: { en: "The second stall", ro: "A doua cabină" }, at: [7.3, -3.3], rot: -Math.PI / 2, hint: { en: "The middle one. He checks them one by one.", ro: "La mijloc. Le verifică pe rând." } },
    { id: "cabina-3", kind: "stall", label: { en: "in the last restroom stall", ro: "în ultima cabină de la toalete" }, name: { en: "The last stall", ro: "Ultima cabină" }, at: [7.3, -4.4], rot: -Math.PI / 2, hint: { en: "The last stall. Everyone checks it first.", ro: "Ultima. Unde se uită toată lumea prima dată." } },
    { id: "lada-mingi", kind: "chest", label: { en: "in the ball crate", ro: "în lada cu mingi" }, name: { en: "The ball crate", ro: "Lada cu mingi" }, at: [7.45, -19], rot: -Math.PI / 2, hint: { en: "You bury yourself under deflated balls.", ro: "Te îngropi printre mingi dezumflate." } },
    { id: "saltele", kind: "sheet", label: { en: "under the tarp over the mats", ro: "sub prelata de pe saltele" }, name: { en: "The covered mats", ro: "Saltelele acoperite" }, at: [4.3, -19.3], rot: 0, hint: { en: "Gym mats under a tarp. Room for one.", ro: "Saltele de gimnastică sub o prelată." } },
    { id: "dulap-sala", kind: "locker", label: { en: "in the gym teacher's locker", ro: "în dulapul profesorului de sport" }, name: { en: "The teacher's locker", ro: "Dulapul profesorului" }, at: [7.65, -13.2], rot: -Math.PI / 2, hint: { en: "The whistle still hangs on its hook.", ro: "Cu fluierul încă în cui." } },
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
    [6.4, -6.8], [6.4, -10.2],
  ],
  office: {
    room: "birou",
    door: { at: [6.4, -8], rot: 0, width: 1.1 },
    monitor: { at: [2.45, -10], rot: Math.PI / 2 },
    intro: { en: "The custodian's office, behind the restrooms. His monitor is still on.", ro: "Biroul îngrijitorului, în spatele toaletelor. Monitorul lui e încă pornit." },
  },
  start: [0, -3],
  countYaw: Math.PI,
  seekerStart: [0, -1.2],
};
