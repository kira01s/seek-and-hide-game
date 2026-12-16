import type { GameMap, Prop } from "../types";
import { counter, model } from "./props";

// un carlig cu ceva atarnat, in camera frigorifica
const hanging = (x: number, z: number): Prop[] => [
  { shape: "cyl", at: [x, 2.35, z], size: [0.02, 0.5, 0.02], color: "#555" },
  { shape: "sphere", at: [x, 1.7, z], size: [0.36, 1.0, 0.28], color: "#7a4a42", mat: "fabric" },
];

export const restaurant: GameMap = {
  id: "restaurant",
  name: { en: "The Diner", ro: "Restaurantul" },
  tagline: { en: "Closed for years. The tables are still set.", ro: "Închis de ani buni. Mesele sunt încă puse." },
  features: [{ en: "Dining room", ro: "Sala de mese" }, { en: "Kitchen", ro: "Bucătărie" }, { en: "Walk-in cooler", ro: "Camera frigorifică" }, { en: "Coat check", ro: "Garderobă" }, { en: "Long tablecloths", ro: "Fețe de masă lungi" }],
  theme: { background: "#030202", fog: [3, 22], ambient: 0.075, ambientPrep: 0.91, trim: "#3a2618" },
  rooms: [
    { id: "sala", floorMat: "parquet", floor: "#ad9788", wallMat: "plaster", wall: "#af8c86", name: { en: "in the dining room", ro: "în sala de mese" }, rect: [-7, -10, 7, 0], doors: [{ side: "n", at: -1 }] },
    {
      id: "bucatarie", floorMat: "tilesFloor", floor: "#bfbfbb", wallMat: "tiles", wall: "#c8cbc9",
      name: { en: "in the kitchen", ro: "în bucătărie" },
      rect: [-7, -17, 3, -10],
      skip: ["s"],
      doors: [
        { side: "e", at: -15 },
        { side: "w", at: -15.6, width: 1 },
      ],
    },
    { id: "birou", floorMat: "tilesFloor", floor: "#a8a49c", wallMat: "plaster", wall: "#a89a8c", name: { en: "in Rosie's office", ro: "în biroul lui Rosie" }, rect: [-10.6, -17, -7, -13], skip: ["e"], height: 2.7 },
    { id: "frigorifica", floorMat: "concrete", floor: "#a5adb1", wallMat: "plaster", wall: "#afbdc2", name: { en: "in the walk-in cooler", ro: "în camera frigorifică" }, rect: [3, -17, 7, -10], skip: ["s", "w"], height: 2.6 },
  ],
  props: [
    // usa de sticla de la intrare si firma
    { shape: "box", at: [0, 1.1, -0.12], size: [2, 2.2, 0.04], color: "#0d1418", metal: 0.6, rough: 0.1 },
    { shape: "box", at: [3.2, 2.1, -0.14], size: [1.1, 0.3, 0.04], color: "#d4283a", glow: true },
    // mese rotunde fara fata de masa, cu scaune; unul e rasturnat
    model("roundTable", 0, -4.8, 0, { solid: true, scale: 0.78 }),
    model("diningChair", -0.85, -4.8, Math.PI / 2, { solid: true }),
    model("diningChair", 0.85, -4.8, -Math.PI / 2, { solid: true }),
    model("roundTable", 0, -8.2, 0, { solid: true, scale: 0.78 }),
    model("diningChair", 0, -7.35, Math.PI, { solid: true }),
    model("diningChair", -4.5, -4.6, 0.6, { tilt: [0, Math.PI / 2], y: 0.22 }),
    model("diningChair", 6, -8, 0.4, { solid: true }),
    // candelabre deasupra meselor, tablouri, plante la intrare
    ...[[-4.5, -7.2], [-4.5, -3], [4.5, -7.2], [4.5, -2.7], [0, -6.5]].map(([x, z]) => model("chandelier", x, z, 0, { y: 3, blocks: false })),
    model("frameWide", -6.88, -5, Math.PI / 2, { y: 1.7 }),
    model("frame", 6.88, -8.5, -Math.PI / 2, { y: 1.7 }),
    model("plant", -1.6, -0.45, 0.4, { solid: true }),
    model("plant", 2.2, -0.45, -0.6, { solid: true }),
    // barul: casa de marcat, sticle, scaune inalte
    ...counter(4.6, -0.75, 3.2, 0.6),
    model("register", 3.6, -0.75, Math.PI, { y: 0.94 }),
    model("bottles", 5.2, -0.8, Math.PI, { y: 0.94 }),
    model("barStool", 3.4, -1.45, 0, { solid: true }),
    model("barStool", 5.9, -1.45, 0.3, { solid: true }),
    // bucatarie: insula, aragazul, hota
    ...counter(-2, -13.5, 3, 1.1),
    ...counter(1.3, -16.6, 2.2, 0.6),
    { shape: "box", at: [1.3, 2.3, -16.6], size: [1.6, 0.5, 0.7], color: "#4b4b47", metal: 0.6, rough: 0.4 },
    model("pot", -2.5, -13.4, 0.3, { y: 0.94 }),
    model("pan", -1.4, -13.6, 2.2, { y: 0.94 }),
    model("pot", 1.0, -16.6, -0.4, { y: 0.94 }),
    model("hangingLamp", -2.8, -13.5, 0, { y: 3, blocks: false }),
    model("hangingLamp", -1.2, -13.5, 0, { y: 3, blocks: false }),
    model("shelves", -6.65, -14.3, Math.PI / 2, { solid: true }),
    model("crate", -6.6, -12.3, 0.2, { solid: true }),
    model("crate", -6.58, -12.32, -0.15, { y: 0.26 }),
    model("barrel", 2.45, -12.3, 0.5, { solid: true }),
    // camera frigorifica: rafturi si ce atarna
    // biroul lui Rosie: scaunul, fisetul, calendarul, ceasul
    model("diningChair", -9.55, -14.2, -Math.PI / 2, { solid: true }),
    { shape: "box", at: [-8, 0.65, -13.4], size: [0.5, 1.3, 0.5], color: "#5d6460", solid: true, metal: 0.4, mat: "metal" },
    model("frame", -8.8, -16.88, 0, { y: 1.6 }),
    model("wallClock", -9.6, -13.12, Math.PI, { y: 2 }),
    model("shelves", 6.65, -14.5, -Math.PI / 2, { solid: true }),
    model("box", 6.65, -14.1, -Math.PI / 2, { y: 0.02 }),
    model("box", 6.62, -14.9, -Math.PI / 2 + 0.2, { y: 0.02 }),
    ...hanging(4.6, -13.6),
    ...hanging(5.3, -14.2),
    ...hanging(4.4, -15),
  ],
  lights: [
    { at: [-8.8, 2.2, -15], color: "#e0c890", intensity: 1.1, distance: 5, decay: 1.6, flicker: true },
    { at: [3.2, 1.9, -0.6], color: "#ff3346", intensity: 1.6, distance: 5, decay: 1.6 },
    { at: [5, 2.4, -13.5], color: "#8fc8ff", intensity: 2.5, distance: 6, decay: 1.6, flicker: true },
    { at: [1.3, 1.6, -16.2], color: "#3d6dff", intensity: 0.7, distance: 2.5, decay: 1.6 },
  ],
  spots: [
    { id: "masa-1", kind: "table", label: { en: "under the window table", ro: "sub masa de la geam" }, name: { en: "The window table", ro: "Masa de la geam" }, at: [-4.5, -3], rot: 0, hint: { en: "A white tablecloth that reaches the floor.", ro: "Fața de masă albă, până la podea." } },
    { id: "masa-2", kind: "table", label: { en: "under the table by the bar", ro: "sub masa de lângă bar" }, name: { en: "The table by the bar", ro: "Masa de lângă bar" }, at: [4.5, -3.2], rot: 0, hint: { en: "Right by the bar. Anyone walking past will check under it.", ro: "Lângă bar. Cine trece, se uită și sub ea." } },
    { id: "masa-3", kind: "table", label: { en: "under the corner table", ro: "sub masa din colț" }, name: { en: "The corner table", ro: "Masa din colț" }, at: [-4.5, -7], rot: 0, hint: { en: "Tucked in the darkest corner of the room.", ro: "În colțul întunecat al sălii." } },
    { id: "masa-4", kind: "table", label: { en: "under the reserved table", ro: "sub masa rezervată" }, name: { en: "The reserved table", ro: "Masa rezervată" }, at: [4.5, -7], rot: 0, hint: { en: "The \"Reserved\" card is still on it.", ro: "Încă are biletul „Rezervat”." } },
    { id: "perdea-sala", kind: "curtain", label: { en: "behind the velvet drapes", ro: "după draperia de catifea" }, name: { en: "The velvet drapes", ro: "Draperia de catifea" }, at: [6.55, -5], rot: -Math.PI / 2, hint: { en: "Heavy red velvet. It swallows sound.", ro: "Catifea roșie, grea. Absoarbe sunetul." } },
    { id: "garderoba", kind: "wardrobe", label: { en: "in the coat check", ro: "în garderobă" }, name: { en: "The coat check", ro: "Garderoba" }, at: [-6.57, -1], rot: Math.PI / 2, hint: { en: "Coats customers never came back for. One of them is yours now.", ro: "Paltoane uitate de clienți. Unul e al tău acum." } },
    { id: "scaune", kind: "sheet", label: { en: "under the sheet over the stacked chairs", ro: "sub husa de pe scaunele stivuite" }, name: { en: "The covered chairs", ro: "Scaunele acoperite" }, at: [-6.2, -9.3], rot: 0.4, hint: { en: "Stacked and covered. You squeeze in among them.", ro: "Stivuite și acoperite. Te strângi printre ele." } },
    { id: "dulap-oale", kind: "cabinet", label: { en: "in the pot cupboard", ro: "în dulapul cu oale" }, name: { en: "The pot cupboard", ro: "Dulapul cu oale" }, at: [-5.6, -16.58], rot: 0, hint: { en: "Pots and pans everywhere. Don't knock any over.", ro: "Cratițe peste tot. Nu te lovi de ele." } },
    { id: "dulap-vase", kind: "cabinet", label: { en: "in the dish cupboard", ro: "în dulapul cu vase" }, name: { en: "The dish cupboard", ro: "Dulapul cu vase" }, at: [-4.5, -16.58], rot: 0, hint: { en: "Stacks of fragile plates. Breathe slowly.", ro: "Farfurii fragile. Respiră încet." } },
    { id: "vestiar", kind: "locker", label: { en: "in the kitchen staff locker", ro: "în vestiarul bucătarilor" }, name: { en: "The locker", ro: "Vestiarul" }, at: [2.65, -11], rot: -Math.PI / 2, hint: { en: "Aprons and uniforms. It smells of old grease.", ro: "Șorțuri și uniforme. Miroase a ulei vechi." } },
    { id: "saci", kind: "sheet", label: { en: "among the flour sacks", ro: "printre sacii de făină" }, name: { en: "The flour sacks", ro: "Sacii de făină" }, at: [-6.3, -10.9], rot: Math.PI * 0.9, hint: { en: "Under a sheet, among the sacks. The flour turns you white.", ro: "Sub o pânză, printre saci. Făina te albește." } },
    { id: "prelata", kind: "sheet", label: { en: "under the tarp in the walk-in cooler", ro: "sub prelata din camera frigorifică" }, name: { en: "The tarp", ro: "Prelata" }, at: [5.6, -16.3], rot: 0, hint: { en: "It's freezing. You can see your breath.", ro: "E frig. Respirația ți se vede." } },
    { id: "lada-frig", kind: "chest", label: { en: "in the chest freezer", ro: "în lada frigorifică" }, name: { en: "The chest freezer", ro: "Lada frigorifică" }, at: [6.4, -11], rot: -Math.PI / 2, hint: { en: "Unplugged years ago. Still cold.", ro: "Oprită de mult. Totuși, rece." } },
    { id: "carcasa", kind: "mannequin", label: { en: "among the things hanging in the cooler", ro: "printre ce atârnă în camera frigorifică" }, name: { en: "Among the hooks", ro: "Printre cârlige" }, at: [4, -11.2], rot: Math.PI * 0.9, hint: { en: "Crouch behind what's hanging from the hooks. Don't look up.", ro: "Ghemuiește-te în spatele lucrurilor atârnate. Nu te uita în sus." } },
  ],
  pickups: [
    { id: "fata-de-masa", kind: "blanket", at: [2.2, -9.2] },
    { id: "cutie-bucatarie", kind: "box", at: [0.8, -11.4] },
    { id: "cutie-sala", kind: "box", at: [6, -9.3] },
  ],
  nodes: [
    [0, -1.6], [-2.3, -1.8], [2.3, -2], [-2.3, -5], [2.3, -5.4], [-2.3, -8.5], [2.3, -8.6], [-1, -9.3],
    [-1, -11], [-4.5, -11.8], [1.1, -12.4], [0.3, -14.8], [-5, -14.8], [1.9, -15], [4.1, -14.6], [5.2, -12], [4.2, -16],
    [-5.8, -15.6], [-8.8, -15.6],
  ],
  office: {
    room: "birou",
    door: { at: [-7, -15.6], rot: Math.PI / 2, width: 1 },
    monitor: { at: [-10.15, -14.2], rot: Math.PI / 2 },
    intro: { en: "Rosie's office. She kept the camera monitor right on her desk.", ro: "Biroul lui Rosie. Monitorul camerelor stătea chiar pe biroul ei." },
  },
  start: [0, -2.2],
  countYaw: Math.PI,
  seekerStart: [0.5, -0.8],
};
