// cum arata o locatie: camere cu pereti si usi, mobila, lumini, ascunzatori si lucruri de luat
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
  name: string;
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
  floor?: string;
  wall?: string;
};

export type Prop = {
  shape: "box" | "cyl" | "cone" | "sphere";
  // centrul obiectului
  at: [number, number, number];
  // [latime, inaltime, adancime]; la cilindru, con si sfera latimea e diametrul
  size: [number, number, number];
  rot?: number;
  // inclinat (un copac cazut, un scaun rasturnat)
  tilt?: [number, number];
  color: string;
  // nu treci prin el
  solid?: boolean;
  // lumineaza singur (un semn EXIT, jarul, fereastra cu luna)
  glow?: boolean;
  rough?: number;
  metal?: number;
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
  label: string;
  name: string;
  at: [number, number];
  // 0 = fata ascunzatorii spre +z
  rot: number;
  hint: string;
  risk?: number;
  exposure?: number;
};

export type Spot = {
  id: string;
  kind: SpotKind;
  label: string;
  name: string;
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
  hint: string;
};

// lucruri pe care le poti lua si sub care te poti acoperi
export type ItemKind = "box" | "blanket" | "branches";
export type PickupDef = { id: string; kind: ItemKind; at: [number, number] };

export type GameMap = {
  id: string;
  name: string;
  // o fraza, pe cardul de alegere
  tagline: string;
  // ce o face diferita, pe card
  features: string[];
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
  seekerStart: [number, number];
  theme: {
    background: string;
    fog: [number, number];
    // cat se vede cand nu e nicio lanterna; la pregatire e mai luminat, ca sa gasesti ascunzatorile
    ambient: number;
    ambientPrep: number;
    // luna, afara
    moon?: { color: string; intensity: number };
  };
};
