import type { GameMap } from "../types";
import { model, moonWindow } from "./props";

// holul de la inceput, acum cu camerele din spatele usilor
export const casa: GameMap = {
  id: "casa",
  name: { en: "The Abandoned House", ro: "Casa abandonată" },
  tagline: { en: "The house at the end of the street. Empty, or so everyone says.", ro: "Casa de la capătul străzii. E goală, așa spun toți." },
  features: [{ en: "Long hallway", ro: "Hol lung" }, { en: "Bedroom", ro: "Dormitor" }, { en: "Bathroom with tub", ro: "Baie cu cadă" }, { en: "Storage room", ro: "Debara" }, { en: "Mannequins", ro: "Manechine" }],
  theme: { background: "#020202", fog: [3, 24], ambient: 0.075, ambientPrep: 0.91, trim: "#3a2a1e" },
  rooms: [
    {
      id: "hol", floorMat: "woodOld", floor: "#afa395", wallMat: "plasterDirty", wall: "#ada394",
      name: { en: "in the hallway", ro: "pe hol" },
      rect: [-2.5, -13, 2.5, 6.6],
      doors: [
        { side: "w", at: -6 },
        { side: "e", at: -2.5 },
        { side: "e", at: -10.5 },
        { side: "w", at: 2.7, width: 1.1 },
      ],
      height: 3.2,
    },
    { id: "dormitor", floorMat: "woodOld", floor: "#a2978c", wallMat: "plasterDirty", wall: "#9a97a1", name: { en: "in the bedroom", ro: "în dormitor" }, rect: [2.5, -5.5, 7.5, 0.5], skip: ["w"] },
    { id: "baie", floorMat: "tiles", floor: "#afb2ad", wallMat: "tiles", wall: "#a3aeaa", name: { en: "in the bathroom", ro: "în baie" }, rect: [-7, -8.5, -2.5, -3.5], skip: ["e"] },
    { id: "birou", floorMat: "woodOld", floor: "#9a8f84", wallMat: "plasterDirty", wall: "#8f877c", name: { en: "in the watchman's room", ro: "în camera paznicului" }, rect: [-6.5, -1, -2.5, 3.6], skip: ["e"], height: 2.8 },
    { id: "debara", floorMat: "planks", floor: "#9a9086", wallMat: "planks", wall: "#8e867e", name: { en: "in the storage room", ro: "în debara" }, rect: [2.5, -13, 6.5, -8], skip: ["w"], height: 2.6 },
  ],
  props: [
    // usa de la intrare, inchisa: intra 2 cm in perete (fata peretelui e la 6.5), altfel spatele ei cadea
    // fix in planul peretelui si cele doua suprafete palpaiau
    { shape: "box", at: [0, 1.05, 6.47], size: [1.05, 2.1, 0.1], color: "#5a4030", mat: "wood" },
    // hol: comoda cu oglinda, ceasul cu pendul oprit, balansoarul de la intrare
    model("commode", 2.1, -5.6, -Math.PI / 2, { solid: true, tint: "#9a8f80" }),
    model("mirror", 2.38, -5.6, -Math.PI / 2, { y: 1.85, tilt: [0, 0.06] }),
    model("clock", -2.17, 1.2, Math.PI / 2, { solid: true, tint: "#8a8070" }),
    model("rockingChair", -1.6, 4.1, Math.PI / 2 + 0.5, { solid: true, tint: "#8a7a68" }),
    model("frame", -2.38, -1.4, Math.PI / 2, { y: 1.65, tilt: [0, -0.05], tint: "#7a7066" }),
    model("frameWide", 2.38, 3, -Math.PI / 2, { y: 1.7, tint: "#7a7066" }),
    model("suitcase", 2.25, 3.4, -Math.PI / 2, { solid: true, tint: "#8a8070" }),
    model("box", 2.05, 5.6, 0.3, { solid: true }),
    model("box", 2.1, 5.62, -0.2, { y: 0.35 }),
    model("trashBag", -1.95, 5.8, 0.8),
    model("wheelchair", -1.85, -7.9, Math.PI / 2 + 0.35, { solid: true }),
    model("books", 1.6, -5.0, 0.4, { tilt: [0, Math.PI / 2] }),
    // becuri goale, atarnate de tavan
    model("bulb", 0, 0.5, 0, { y: 3.2 }),
    model("bulb", 0, -4.5, 0, { y: 3.2 }),
    model("bulb", 0, -10, 0, { y: 3.2 }),
    model("bulb", 5, -2.5, 0, { y: 3 }),
    // dormitor: noptiera cu lampa si o poza deasupra patului
    model("nightstand", 4.35, -5.15, 0, { solid: true, tint: "#9a8f80" }),
    model("oilLamp", 4.35, -5.1, 0.4, { y: 0.7 }),
    model("frame", 5.8, -5.38, 0, { y: 1.8, tint: "#7a7066" }),
    model("box", 7.05, 0.1, 0.2, { solid: true }),
    // debara: lazi si cutii stivuite
    model("woodCrate", 3.1, -8.45, 0, { solid: true }),
    model("box", 3.05, -8.45, 0.25, { y: 0.34 }),
    // langa usa, nu in spatele felinarului (in film ii iesea din varf)
    model("trashBag", 6.0, -8.6, 0.3),
    ...moonWindow(0, 1.7, -12.88, 0),
    ...moonWindow(7.38, 1.6, -2.6, Math.PI / 2, 1.2, 1.2),
    // camera paznicului: patul de campanie, scaunul din fata monitorului, becul
    { shape: "box", at: [-5.95, 0.2, 2.5], size: [0.8, 0.4, 1.8], color: "#3b3a33", solid: true, metal: 0.4 },
    { shape: "box", at: [-5.95, 0.45, 2.5], size: [0.74, 0.1, 1.74], color: "#6f6a5c" },
    { shape: "box", at: [-5.95, 0.51, 2.95], size: [0.76, 0.05, 0.8], color: "#4a3d33" },
    model("diningChair", -5.4, 0.4, -Math.PI / 2, { solid: true, tint: "#8a7a68" }),
    model("bulb", -4.5, 1.3, 0, { y: 2.8 }),
    model("box", -3.0, -0.55, 0.2, { solid: true }),
    // baie: chiuveta si oglinda
    { shape: "box", at: [-6.6, 0.8, -4.3], size: [0.5, 0.15, 0.6], color: "#6e6a62" },
    { shape: "box", at: [-6.88, 1.6, -4.3], size: [0.03, 0.7, 0.5], color: "#1f2a2c", metal: 0.8, rough: 0.15 },
  ],
  lights: [
    { at: [0, 1.8, -12], color: "#6d8cc7", intensity: 6, distance: 14, decay: 1.6 },
    { at: [6.6, 1.8, -2.6], color: "#6d8cc7", intensity: 3, distance: 7, decay: 1.6 },
    { at: [-4.5, 2.3, 1.3], color: "#d9a560", intensity: 1.3, distance: 5.5, decay: 1.6, flicker: true },
  ],
  spots: [
    { id: "cearsaf-intrare", kind: "sheet", label: { en: "under the sheet by the entrance", ro: "sub cearșaful de la intrare" }, name: { en: "The sheet by the entrance", ro: "Cearșaful de la intrare" }, at: [1.7, -0.6], rot: -0.3, hint: { en: "Close to the door. Too close.", ro: "Aproape de ușă. Prea aproape." } },
    { id: "dulap", kind: "wardrobe", label: { en: "in the hallway closet", ro: "în dulapul de pe hol" }, name: { en: "The hallway closet", ro: "Dulapul de pe hol" }, at: [-2.07, -3.2], rot: Math.PI / 2, hint: { en: "No one can see you. But everyone checks the closet.", ro: "Nu te vede nimeni. Dar toată lumea verifică dulapul." } },
    { id: "manechin-hol", kind: "mannequin", label: { en: "among the mannequins in the hallway", ro: "printre manechine, pe hol" }, name: { en: "The hallway mannequin", ro: "Manechinul de pe hol" }, at: [-1.9, -9.8], rot: Math.PI / 2.6, hint: { en: "Crouch behind it and don't breathe. He rarely checks here, but his light can still catch you.", ro: "Ghemuiește-te în spatele lui și nu respira. Rar se uită aici, dar lumina lui tot te poate prinde." } },
    { id: "perdea", kind: "curtain", label: { en: "behind the hallway curtain", ro: "după perdeaua de pe hol" }, name: { en: "The hallway curtain", ro: "Perdeaua de pe hol" }, at: [2.2, -8.2], rot: -Math.PI / 2, hint: { en: "The curtain hides everything but your feet.", ro: "Perdeaua acoperă tot. În afară de picioare." } },
    { id: "cearsaf-capat", kind: "sheet", label: { en: "under the sheet at the end of the hall", ro: "sub cearșaful din capăt" }, name: { en: "The sheet at the end of the hall", ro: "Cearșaful din capăt" }, at: [-1.6, -11.4], rot: 0.4, hint: { en: "Just some covered furniture. Or so it seems.", ro: "Doar o mobilă acoperită. Sau așa pare." } },
    { id: "lada", kind: "chest", label: { en: "in the hallway chest", ro: "în lada de pe hol" }, name: { en: "The hallway chest", ro: "Lada de pe hol" }, at: [1.6, -12.3], rot: -0.2, hint: { en: "Cramped but safe. Until someone opens it.", ro: "Strâmt și sigur. Până o deschide cineva." } },
    { id: "pat", kind: "bed", label: { en: "under the bed", ro: "sub pat" }, name: { en: "Under the bed", ro: "Sub pat" }, at: [5.8, -4.35], rot: 0, hint: { en: "Dust and darkness. The bedspread hangs to the floor.", ro: "Praf și întuneric. Cuvertura atinge podeaua." } },
    { id: "dulap-dormitor", kind: "wardrobe", label: { en: "in the bedroom wardrobe", ro: "în șifonierul din dormitor" }, name: { en: "The wardrobe", ro: "Șifonierul" }, at: [7.07, -1.2], rot: -Math.PI / 2, hint: { en: "Old clothes that smell of mothballs.", ro: "Haine vechi care miros a naftalină." } },
    { id: "manechin-dormitor", kind: "mannequin", label: { en: "next to the dressmaker's mannequin", ro: "lângă manechinul croitoresei" }, name: { en: "The dressmaker's mannequin", ro: "Manechinul croitoresei" }, at: [3.3, 0], rot: Math.PI * 0.85, hint: { en: "Behind a mannequin in an unfinished dress. Keep your head down.", ro: "În spatele unui manechin cu o rochie neterminată. Ține capul jos." } },
    { id: "cada", kind: "bath", label: { en: "in the tub, underwater", ro: "în cadă, sub apă" }, name: { en: "The bathtub", ro: "Cada" }, at: [-6.45, -6], rot: 0, hint: { en: "The water is black, but you can't stay under for long.", ro: "Apa e neagră. Dar nu poți sta mult sub ea." } },
    { id: "perdea-dus", kind: "curtain", label: { en: "behind the shower curtain", ro: "după perdeaua de duș" }, name: { en: "The shower curtain", ro: "Perdeaua de duș" }, at: [-4.2, -8.0], rot: 0, hint: { en: "Covered in mold. It moves with every breath you take.", ro: "Mucegăită. Se mișcă la orice respirație." } },
    { id: "dulap-baie", kind: "cabinet", label: { en: "in the cabinet under the sink", ro: "în dulăpiorul de sub chiuvetă" }, name: { en: "The bathroom cabinet", ro: "Dulăpiorul din baie" }, at: [-3.2, -4.0], rot: Math.PI, hint: { en: "You curl up as tight as you can. The pipes drip.", ro: "Te strângi tot. Țevile picură." } },
    { id: "lada-debara", kind: "chest", label: { en: "in the storage room chest", ro: "în lada din debara" }, name: { en: "The storage room chest", ro: "Lada din debara" }, at: [5.9, -12.45], rot: 0, hint: { en: "The farthest hiding spot in the house.", ro: "Cea mai adâncă ascunzătoare din casă." } },
    { id: "cearsaf-debara", kind: "sheet", label: { en: "under the sheet in the storage room", ro: "sub cearșaful din debara" }, name: { en: "The storage room sheet", ro: "Cearșaful din debara" }, at: [5.95, -8.7], rot: Math.PI, hint: { en: "Right by the door. Whoever comes in walks right past you.", ro: "Lângă ușă. Cine intră, trece pe lângă tine." } },
    { id: "manechin-debara", kind: "mannequin", label: { en: "among the mannequins in the storage room", ro: "printre manechinele din debara" }, name: { en: "The storage room mannequin", ro: "Manechinul din debara" }, at: [3.2, -12.4], rot: 0.3, hint: { en: "Behind the mannequins in the dark corner. Their eyes are glass. Yours aren't.", ro: "În spatele manechinelor, în colțul întunecat. Ochii lor sunt de sticlă. Ai tăi nu." } },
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
    [-1, 2.7], [-4.2, 2.7],
  ],
  office: {
    room: "birou",
    door: { at: [-2.5, 2.7], rot: Math.PI / 2, width: 1.1 },
    monitor: { at: [-6.05, 0.4], rot: Math.PI / 2 },
    intro: { en: "Walter's room. A cot, a chair, and a monitor that's still on.", ro: "Camera lui Walter. Un pat de campanie, un scaun și un monitor încă pornit." },
  },
  start: [0, 4.5],
  countYaw: Math.PI,
  seekerStart: [-0.3, 6],
};
