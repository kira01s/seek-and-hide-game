// cum arata o locatie: camere cu pereti si usi, mobila, lumini, ascunzatori si lucruri de luat
import type { T } from "@/lib/i18n";
import type { MatKey } from "./materials";
import type { ModelKey } from "./models";
export type SpotKind =
  | "mannequin"
  | "wardrobe"
  | "curtain"
  | "bath"
  | "chest"
  | "sheet"
  | "pool"
  | "bush"
  | "tree"
  | "log"
  | "locker"
  | "table"
  | "bed"
  | "cabinet"
  | "stall";

// n = peretele din fund (z mic), s = cel dinspre intrare (z mare), w = stanga, e = dreapta
export type Side = "n" | "s" | "e" | "w";

export type Room = {
  id: string;
  // "în bucătărie": apare in HUD si in descrierea locatiei
  name: T;
  // [x0, z0, x1, z1], cu x0 < x1 si z0 < z1
  rect: [number, number, number, number];
  // golurile din pereti; "at" e pozitia centrului usii de-a lungul peretelui
  doors?: { side: Side; at: number; width?: number }[];
  // peretii pe care ii construieste camera vecina (ca sa nu fie doi pereti suprapusi)
  skip?: Side[];
  // afara: fara tavan; gard sau nimic in loc de pereti
  outdoor?: boolean;
  // peretii exista (nu treci prin ei) dar nu se vad: marginea padurii
  invisibleWalls?: boolean;
  height?: number;
  // culoarea, sau nuanta peste textura cand camera are material
  floor?: string;
  wall?: string;
  floorMat?: MatKey;
  wallMat?: MatKey;
};

export type Prop = {
  shape: "box" | "cyl" | "cone" | "sphere" | "model";
  // centrul obiectului; la modele, mijlocul bazei (pe podea)
  at: [number, number, number];
  // [latime, inaltime, adancime]; la cilindru, con si sfera latimea e diametrul; la modele, cutia lui (pentru coliziune si lumina)
  size: [number, number, number];
  // un model 3D realist din public/models, in loc de forma simpla
  model?: ModelKey;
  // marimea modelului (1 = cea reala)
  scale?: number;
  // nuanta peste culorile modelului (mobila mai veche, mai murdara)
  tint?: string;
  // false: lumina trece pe langa el (un obiect subtire, o planta)
  blocks?: boolean;
  rot?: number;
  // inclinat (un copac cazut, un scaun rasturnat)
  tilt?: [number, number];
  // la modele nu conteaza
  color?: string;
  // nu treci prin el
  solid?: boolean;
  // lumineaza singur (un semn EXIT, jarul, fereastra cu luna)
  glow?: boolean;
  rough?: number;
  metal?: number;
  // textura (lemn, scoarta, metal); color devine nuanta peste ea
  mat?: MatKey;
};

export type MapLight = {
  at: [number, number, number];
  color: string;
  intensity: number;
  distance: number;
  decay?: number;
  // palpaie (un neon stricat, focul)
  flicker?: boolean;
};

export type SpotDef = {
  id: string;
  kind: SpotKind;
  // "Umbra a fost prinsă {label}"
  label: T;
  name: T;
  at: [number, number];
  // 0 = fata ascunzatorii spre +z
  rot: number;
  hint: T;
  risk?: number;
  exposure?: number;
};

export type Spot = {
  id: string;
  kind: SpotKind;
  label: T;
  name: T;
  position: [number, number, number];
  rotationY: number;
  // 0 = cel mai aproape de intrare; botii pornesc din spate si se apropie
  rank: number;
  // inaltimea punctului care trebuie luminat ca sa vezi ce e acolo
  anchorY: number;
  // in Hide: cat de des verifica Paznicul ascunzatoarea din reflex
  risk: number;
  // in Hide: cat de repede te observa cand trece lumina peste tine
  exposure: number;
  hint: T;
};

// lucruri pe care le poti lua si sub care te poti acoperi
export type ItemKind = "box" | "blanket" | "branches";
export type PickupDef = { id: string; kind: ItemKind; at: [number, number] };

export type GameMap = {
  id: string;
  name: T;
  // o fraza, pe cardul de alegere
  tagline: T;
  // ce o face diferita, pe card
  features: T[];
  rooms: Room[];
  props: Prop[];
  lights: MapLight[];
  spots: SpotDef[];
  pickups: PickupDef[];
  // punctele pe unde umbla Paznicul si botii; legaturile se calculeaza singure (ce se vede intre ele)
  nodes: [number, number][];
  // de unde pornesti, si incotro te uiti cand numeri (spre usa de la intrare)
  start: [number, number];
  countYaw: number;
  // camera Paznicului: usa e incuiata (el are cheia), inauntru sunt monitorul camerelor si registrul lui
  office?: {
    room: string;
    // usa: mijlocul golului din perete; rot 0 = peretele merge pe x, PI/2 = pe z
    door: { at: [number, number]; rot: number; width: number };
    // masa cu monitorul si incotro se uita ecranul
    monitor: { at: [number, number]; rot: number };
    // ce scrie prima data cand intri
    intro: T;
  };
  seekerStart: [number, number];
  theme: {
    background: string;
    fog: [number, number];
    // cat se vede cand nu e nicio lanterna; la pregatire e mai luminat, ca sa gasesti ascunzatorile
    ambient: number;
    ambientPrep: number;
    // luna, afara
    moon?: { color: string; intensity: number };
    // culoarea plintei si a tocurilor (lemn inchis, vopsea alba)
    trim?: string;
  };
};
