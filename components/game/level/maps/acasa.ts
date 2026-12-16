import type { GameMap, Prop } from "../types";
import { counter, model, moonWindow } from "./props";

// o casa normala, cu curte si piscina; doar ca e noapte si cineva te cauta
export const acasa: GameMap = {
  id: "acasa",
  name: { en: "Home", ro: "Acasă" },
  tagline: { en: "A house with a pool out back. The power is out for good.", ro: "O casă cu piscină în curte. Luminile s-au stins de tot." },
  features: [{ en: "Backyard with pool", ro: "Curte cu piscină" }, { en: "Living room", ro: "Sufragerie" }, { en: "Kitchen", ro: "Bucătărie" }, { en: "Bedroom", ro: "Dormitor" }, { en: "Bathroom", ro: "Baie" }],
  theme: {
    background: "#03050a",
    fog: [4, 26],
    ambient: 0.1,
    ambientPrep: 1.04,
    moon: { color: "#8fa7d6", intensity: 0.22 },
    trim: "#d9d4ca",
  },
  rooms: [
    {
      id: "sufragerie", floorMat: "parquet", floor: "#cab8a6", wallMat: "plaster", wall: "#c1bab0",
      name: { en: "in the living room", ro: "în sufragerie" },
      rect: [-6, -6, 1, 0],
      doors: [
        { side: "e", at: -2.5 },
        { side: "n", at: -4.5 },
        { side: "s", at: -3 },
      ],
    },
    {
      id: "bucatarie", floorMat: "tilesFloor", floor: "#c8c4bd", wallMat: "plaster", wall: "#c9c4ba",
      name: { en: "in the kitchen", ro: "în bucătărie" },
      rect: [1, -6, 6, 0],
      skip: ["w"],
      doors: [
        { side: "n", at: 3 },
        { side: "s", at: 4 },
      ],
    },
    { id: "dormitor", floorMat: "parquet", floor: "#baaa9b", wallMat: "plaster", wall: "#b1adbb", name: { en: "in the bedroom", ro: "în dormitor" }, rect: [-6, -11, 0, -6], skip: ["s"], doors: [{ side: "w", at: -7, width: 1 }] },
    { id: "birou", floorMat: "parquet", floor: "#a89887", wallMat: "plaster", wall: "#a7a39c", name: { en: "in the spare room", ro: "în camera de oaspeți" }, rect: [-9.6, -10, -6, -6], skip: ["e"] },
    { id: "baie", floorMat: "tilesFloor", floor: "#d4d7d4", wallMat: "tiles", wall: "#cdd6d6", name: { en: "in the bathroom", ro: "în baie" }, rect: [0, -11, 6, -6], skip: ["s", "w"] },
    {
      id: "curte", floorMat: "grass", floor: "#a5b89c", wallMat: "planks", wall: "#978c7f",
      name: { en: "in the backyard", ro: "în curte" },
      rect: [-6, 0, 6, 10],
      skip: ["n"],
      outdoor: true,
      height: 1.8,
    },
  ],
  props: [
    // sufragerie: canapea, masuta, lampi, tablouri, o planta
    model("sofa", -4.6, -0.45, Math.PI, { solid: true }),
    model("coffeeTable", -4.7, -1.75, 0, { solid: true, scale: 0.8 }),
    model("books", -4.9, -1.75, 0.3, { y: 0.42 }),
    model("ceilingLamp", -4.6, -1.75, 0, { y: 1.83, blocks: false }),
    model("ceilingLamp", -1.8, -5.3, 0, { y: 1.83, blocks: false }),
    model("frameWide", -1.8, -5.88, 0, { y: 1.75 }),
    model("frame", 0.88, -4.6, -Math.PI / 2, { y: 1.6 }),
    model("plant", -5.5, -5.55, 0.6, { solid: true }),
    ...moonWindow(-0.6, 1.6, -0.12, 0, 1.2, 1.2),
    // bucatarie: frigider, blat
    { shape: "box", at: [1.45, 0.9, -0.45], size: [0.7, 1.8, 0.7], color: "#8a8a86", solid: true, metal: 0.3, rough: 0.35 },
    ...counter(1.75, -5.6, 1.2, 0.6),
    model("stove", 4.1, -5.62, 0, { solid: true }),
    model("pot", 4.02, -5.6, 0.4, { y: 0.86 }),
    model("pan", 1.5, -5.55, 1.2, { y: 0.94 }),
    model("ceilingLamp", 3.3, -3, 0, { y: 1.83, blocks: false }),
    // dormitor: noptiere, fotoliu, poza deasupra patului
    model("nightstand", -4.15, -10.65, 0, { solid: true }),
    model("nightstand", -1.85, -10.65, 0, { solid: true }),
    model("books", -1.95, -10.6, 0.2, { y: 0.7 }),
    model("frame", -3, -10.88, 0, { y: 1.8 }),
    model("modernChair", -0.62, -10.45, -Math.PI * 0.78, { solid: true }),
    // camera de oaspeti: cutii din mutare, un scaun in fata monitorului, noptiera
    model("diningChair", -8.55, -8.6, -Math.PI / 2, { solid: true }),
    model("box", -9.15, -6.55, 0.2, { solid: true }),
    model("box", -9.17, -6.57, -0.2, { y: 0.35 }),
    model("box", -8.5, -6.5, 0.6, { solid: true }),
    model("nightstand", -7.3, -9.7, 0, { solid: true }),
    model("ceilingLamp", -7.8, -8, 0, { y: 1.83, blocks: false }),
    // baie: chiuveta si oglinda
    { shape: "box", at: [3.2, 0.8, -10.6], size: [0.6, 0.15, 0.5], color: "#6e6a62" },
    model("mirror", 3.2, -10.88, 0, { y: 1.6 }),
    // curte: sezlong, gratar, masa de terasa, jardiniere
    // sezlongul: rama de lemn, saltea, spatar ridicat (inainte era o cutie alba, care in film parea un bloc)
    { shape: "box", at: [2.8, 0.2, 4.6], size: [0.66, 0.08, 1.5], rot: 0.15, color: "#6b5440", mat: "wood" },
    { shape: "box", at: [2.8, 0.28, 4.62], size: [0.6, 0.08, 1.42], rot: 0.15, color: "#8a8f86", rough: 0.95 },
    { shape: "box", at: [2.68, 0.52, 3.74], size: [0.6, 0.6, 0.07], rot: 0.15, tilt: [-0.9, 0], color: "#5d625c", rough: 0.95 },
    // fatada dinspre curte: lambriu inchis, ca la casele de aici; pe dinauntru peretii raman deschisi
    // (cu tencuiala alba si pe afara, noaptea, casa arata ca un decor de carton). Golurile: usile din spate
    ...[
      [-6.1, -3.7],
      [-2.3, 3.3],
      [4.7, 6.1],
    ].map(([a, b]): Prop => ({ shape: "box", at: [(a + b) / 2, 1.5, 0.125], size: [b - a, 3, 0.04], color: "#4a5158", mat: "planks" })),
    ...[-3, 4].map((x): Prop => ({ shape: "box", at: [x, 2.65, 0.125], size: [1.4, 0.7, 0.04], color: "#4a5158", mat: "planks" })),
    // ferestrele dinspre curte, in care se oglindeste luna
    ...moonWindow(-0.6, 1.6, 0.16, 0, 1.2, 1.2),
    ...moonWindow(2.2, 1.6, 0.16, 0, 1.1, 1.1),
    { shape: "cyl", at: [-4.6, 0.45, 1.5], size: [0.6, 0.9, 0.6], color: "#151515", solid: true, metal: 0.5 },
    model("patioSet", 1.9, 8.9, Math.PI / 2, { solid: true }),
    model("planter", -1.5, 9.65, Math.PI, { solid: true }),
    model("planter", -5.65, 5, Math.PI / 2, { solid: true }),
    model("plant", 2.8, 0.45, 0.3, { solid: true, scale: 0.8 }),
    model("gnome", 3.6, 9.5, Math.PI + 0.4),
  ],
  lights: [
    // lumina din piscina, inca aprinsa
    { at: [-2.5, 0.7, 4.5], color: "#3fb6c9", intensity: 3, distance: 5, decay: 1.6 },
    { at: [-0.6, 1.8, -1], color: "#6d8cc7", intensity: 2, distance: 6, decay: 1.6 },
    { at: [-7.8, 2.3, -8], color: "#9fb4d8", intensity: 0.9, distance: 5, decay: 1.6, flicker: true },
  ],
  spots: [
    { id: "piscina", kind: "pool", label: { en: "in the pool, underwater", ro: "în piscină, sub apă" }, name: { en: "The pool", ro: "Piscina" }, at: [-2.5, 4.5], rot: 0, hint: { en: "Cold, deep water. You can only hold your breath for a few seconds.", ro: "Apa e rece și adâncă. Ai aer pentru câteva secunde." } },
    { id: "tufis-gard", kind: "bush", label: { en: "in the bush by the fence", ro: "în tufișul de lângă gard" }, name: { en: "The bush by the fence", ro: "Tufișul de lângă gard" }, at: [4.9, 8.9], rot: Math.PI, hint: { en: "Thick leaves, but they rustle every time you move.", ro: "Frunze dese, dar foșnesc la orice mișcare." } },
    { id: "tufis-colt", kind: "bush", label: { en: "in the corner bush", ro: "în tufișul din colț" }, name: { en: "The corner bush", ro: "Tufișul din colț" }, at: [-5, 8.8], rot: Math.PI, hint: { en: "In the corner of the yard, far from the house.", ro: "În colțul curții, departe de casă." } },
    { id: "magazie", kind: "wardrobe", label: { en: "in the tool shed", ro: "în magazia de unelte" }, name: { en: "The tool shed", ro: "Magazia de unelte" }, at: [5.55, 2], rot: -Math.PI / 2, hint: { en: "It smells of gasoline. The door doesn't close all the way.", ro: "Miroase a benzină. Ușa nu se închide bine." } },
    { id: "perdea-sufragerie", kind: "curtain", label: { en: "behind the living room drapes", ro: "după draperia din sufragerie" }, name: { en: "The drapes", ro: "Draperia" }, at: [-5.55, -3], rot: Math.PI / 2, hint: { en: "Long and heavy, but your feet still show.", ro: "Grea și lungă. Picioarele tot se văd." } },
    { id: "masa-sufragerie", kind: "table", label: { en: "under the dining table", ro: "sub masa din sufragerie" }, name: { en: "The dining table", ro: "Masa din sufragerie" }, at: [-1.8, -5.3], rot: 0, hint: { en: "The tablecloth hangs all the way to the floor.", ro: "Fața de masă ajunge până jos." } },
    { id: "fotoliu", kind: "sheet", label: { en: "under the sheet on the armchair", ro: "sub cearșaful de pe fotoliu" }, name: { en: "The covered armchair", ro: "Fotoliul acoperit" }, at: [-0.1, -0.6], rot: Math.PI * 0.85, hint: { en: "The furniture's been under sheets since they left. You're not furniture.", ro: "Mobila e acoperită de când au plecat. Tu nu ești mobilă." } },
    { id: "dulap-bucatarie", kind: "cabinet", label: { en: "in the cabinet under the counter", ro: "în dulapul de sub blat" }, name: { en: "The cabinet under the counter", ro: "Dulapul de sub blat" }, at: [5, -5.58], rot: 0, hint: { en: "Cramped. The pots clank if you move.", ro: "Strâmt. Oalele se lovesc dacă te miști." } },
    { id: "camara", kind: "wardrobe", label: { en: "in the pantry", ro: "în cămară" }, name: { en: "The pantry", ro: "Cămara" }, at: [5.57, -2.6], rot: -Math.PI / 2, hint: { en: "Shelves full of jars. If even one falls, you're done.", ro: "Rafturi cu borcane. Unul singur dacă pică, ai pierdut." } },
    { id: "pat", kind: "bed", label: { en: "under the bed", ro: "sub pat" }, name: { en: "Under the bed", ro: "Sub pat" }, at: [-3, -9.85], rot: 0, hint: { en: "A classic. And he knows it.", ro: "Clasic. Și el știe asta." } },
    { id: "dulap-dormitor", kind: "wardrobe", label: { en: "in the wardrobe", ro: "în șifonier" }, name: { en: "The wardrobe", ro: "Șifonierul" }, at: [-0.43, -8.5], rot: -Math.PI / 2, hint: { en: "Clothes on hangers. They'll hide you, as long as he doesn't open the door.", ro: "Haine pe umerașe. Te ascund, dacă nu deschide ușa." } },
    { id: "perdea-dormitor", kind: "curtain", label: { en: "behind the bedroom curtain", ro: "după perdeaua din dormitor" }, name: { en: "The bedroom curtain", ro: "Perdeaua din dormitor" }, at: [-5.5, -8.6], rot: Math.PI / 2, hint: { en: "Moonlight shines through it.", ro: "Lumina lunii bate prin ea." } },
    { id: "cada", kind: "bath", label: { en: "in the tub, underwater", ro: "în cadă, sub apă" }, name: { en: "The bathtub", ro: "Cada" }, at: [5.45, -9.2], rot: Math.PI, hint: { en: "Still full of yesterday's water. You won't last long.", ro: "Plină cu apă de ieri. Nu stai mult." } },
    { id: "perdea-dus", kind: "curtain", label: { en: "behind the shower curtain", ro: "după perdeaua de duș" }, name: { en: "The shower curtain", ro: "Perdeaua de duș" }, at: [1.6, -10.5], rot: 0, hint: { en: "Thin plastic that clings to your skin.", ro: "Plastic subțire. Se lipește de tine." } },
    { id: "dulap-baie", kind: "cabinet", label: { en: "in the bathroom cabinet", ro: "în dulăpiorul din baie" }, name: { en: "The bathroom cabinet", ro: "Dulăpiorul din baie" }, at: [0.45, -7.6], rot: Math.PI / 2, hint: { en: "Squeezed in with the towels and the detergent.", ro: "Printre prosoape și detergenți." } },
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
    [-7.8, -7],
  ],
  office: {
    room: "birou",
    door: { at: [-6, -7], rot: Math.PI / 2, width: 1 },
    monitor: { at: [-9.15, -8.6], rot: Math.PI / 2 },
    intro: { en: "The spare room. It's always been locked. There's a monitor in here, and it's showing your house.", ro: "Camera de oaspeți. A fost mereu încuiată. Înăuntru e un monitor, și arată casa ta." },
  },
  start: [0, 8.8],
  countYaw: Math.PI,
  seekerStart: [0, 9.5],
};
