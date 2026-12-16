// mobila si decor care se repeta intre locatii: modele realiste (public/models) si forme simple
import type { ModelKey } from "../models";
import type { Prop } from "../types";

// cutia fiecarui model, in metri (latime, inaltime, adancime), cu fata spre +z
const SIZE: Partial<Record<ModelKey, [number, number, number]>> = {
  barStool: [0.48, 0.75, 0.48],
  barrel: [0.74, 0.87, 0.76],
  bookshelf: [1.38, 2.06, 0.58],
  boulder: [1.27, 1, 1.83],
  box: [0.38, 0.35, 0.52],
  clock: [0.62, 2.19, 0.43],
  coffeeTable: [1.54, 0.53, 0.98],
  commode: [1.2, 1.21, 0.58],
  deadTrunk: [3.05, 0.29, 0.28],
  diningChair: [0.44, 0.97, 0.58],
  displayShelves: [0.38, 1.56, 1.08],
  extinguisher: [0.28, 0.66, 0.36],
  fir: [0.9, 1.3, 0.9],
  firePit: [1.45, 0.38, 1.43],
  modernChair: [0.82, 1.02, 0.99],
  nightstand: [0.56, 0.7, 0.42],
  patioSet: [0.75, 0.86, 1.72],
  planter: [0.92, 0.42, 0.42],
  plant: [0.7, 0.84, 0.66],
  register: [0.61, 0.62, 0.62],
  rockingChair: [0.7, 1.1, 0.83],
  roundTable: [1.4, 1, 1.4],
  schoolChair: [0.56, 1, 0.68],
  schoolDesk: [0.72, 0.88, 0.55],
  shelves: [1.1, 2.14, 0.5],
  sofa: [1.57, 0.8, 0.66],
  stove: [0.5, 0.86, 0.65],
  stump: [1.42, 0.57, 1.59],
  suitcase: [1.6, 0.57, 0.24],
  trashBag: [0.53, 0.57, 0.46],
  trashCan: [0.56, 0.91, 0.56],
  wetFloor: [0.3, 0.63, 0.36],
  wheelchair: [0.82, 1.1, 1.09],
  woodCrate: [0.82, 0.34, 0.41],
};

type ModelOptions = Omit<Partial<Prop>, "at" | "shape" | "model"> & { y?: number };

// un model realist asezat pe podea (sau la inaltimea y); rot = incotro priveste fata lui
export function model(key: ModelKey, x: number, z: number, rot = 0, o: ModelOptions = {}): Prop {
  const s = o.scale ?? 1;
  const [w, h, d] = SIZE[key] ?? [0.4, 0.4, 0.4];
  const { y = 0, ...rest } = o;
  return { shape: "model", model: key, at: [x, y, z], size: [w * s, h * s, d * s], rot, ...rest };
}

// nuanta peste textura de lemn
const WOOD = "#7a5a40";

// un brad: trunchi prin care nu treci, iar coroana e un brad adevarat (model), ridicat cat sa se vada trunchiul
export function tree(x: number, z: number, scale = 1, solid = true): Prop[] {
  const h = 3.4 * scale;
  // fiecare brad e putin altfel rotit, ca sa nu para copiati
  const turn = ((x * 7.13 + z * 3.71) % (Math.PI * 2)) + Math.PI;
  return [
    { shape: "cyl", at: [x, h / 2, z], size: [0.34 * scale, h, 0.34 * scale], color: "#6e6254", solid, mat: "bark" },
    { ...model("fir", x, z, turn, { y: 1.1 * scale, scale: 4.6 * scale, blocks: false }) },
  ];
}

// un bolovan cu muschi
export function rock(x: number, z: number, s = 1): Prop {
  const turn = (x * 5.3 + z * 2.9) % (Math.PI * 2);
  return model("boulder", x, z, turn, { scale: 0.75 * s, solid: s > 0.6, y: -0.05 });
}

// masa simpla, fara fata de masa (sub ea se vede tot)
export function table(x: number, z: number, rot = 0, w = 1.2, d = 0.8, color = WOOD): Prop[] {
  const legs: Prop[] = [-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) => {
      const lx = (sx * (w / 2 - 0.06));
      const lz = (sz * (d / 2 - 0.06));
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      return {
        shape: "box",
        at: [x + lx * c + lz * s, 0.37, z - lx * s + lz * c],
        size: [0.06, 0.74, 0.06],
        color,
      } satisfies Prop;
    }),
  );
  return [{ shape: "box", at: [x, 0.76, z], size: [w, 0.05, d], rot, color, solid: true, mat: "wood" }, ...legs];
}

// o banca de scoala cu scaun
export function desk(x: number, z: number): Prop[] {
  return [
    ...table(x, z, 0, 1.0, 0.5, "#9a8060"),
    { shape: "box", at: [x, 0.45, z + 0.55], size: [0.42, 0.04, 0.4], color: "#2c2a28" },
    { shape: "box", at: [x, 0.7, z + 0.75], size: [0.42, 0.45, 0.04], color: "#2c2a28" },
  ];
}

export function chair(x: number, z: number, rot = 0, fallen = false): Prop[] {
  if (fallen)
    return [
      { shape: "box", at: [x, 0.22, z], size: [0.45, 0.05, 0.45], rot, tilt: [0, Math.PI / 2], color: WOOD, solid: true, mat: "wood" },
    ];
  return [
    { shape: "box", at: [x, 0.45, z], size: [0.45, 0.05, 0.45], rot, color: WOOD, solid: true, mat: "wood" },
    { shape: "box", at: [x - Math.sin(rot) * 0.2, 0.75, z - Math.cos(rot) * 0.2], size: [0.45, 0.6, 0.04], rot, color: WOOD, mat: "wood" },
  ];
}

// fereastra cu luna: patru ochiuri de geam stins, rama de lemn, cruce si pervaz
// (un singur dreptunghi luminos arata ca un semn, nu ca o fereastra)
export function moonWindow(x: number, y: number, z: number, rot: number, w = 1.1, h = 1.3): Prop[] {
  // pozitie din coordonatele ferestrei (u: de-a lungul peretelui) in coordonatele hartii
  const at = (u: number, v: number): [number, number, number] => [x + u * Math.cos(rot), y + v, z - u * Math.sin(rot)];
  const frame = { color: "#2a2018", mat: "wood" as const, rot };
  const bar = 0.06;
  const pane = (u: number, v: number, tone: string): Prop => ({ shape: "box", at: at(u, v), size: [w / 2 - bar, h / 2 - bar, 0.02], rot, color: tone, glow: true });
  return [
    // geamul: sus mai rece si mai luminos (cerul), jos mai stins
    pane(-w / 4, h / 4, "#3b5378"),
    pane(w / 4, h / 4, "#344a6c"),
    pane(-w / 4, -h / 4, "#25344d"),
    pane(w / 4, -h / 4, "#2a3a55"),
    // rama
    { ...frame, shape: "box", at: at(0, h / 2), size: [w + bar * 2, bar, 0.1] },
    { ...frame, shape: "box", at: at(0, -h / 2), size: [w + bar * 2, bar, 0.1] },
    { ...frame, shape: "box", at: at(-w / 2, 0), size: [bar, h, 0.1] },
    { ...frame, shape: "box", at: at(w / 2, 0), size: [bar, h, 0.1] },
    // crucea din mijloc
    { ...frame, shape: "box", at: at(0, 0), size: [bar * 0.7, h, 0.07] },
    { ...frame, shape: "box", at: at(0, 0), size: [w, bar * 0.7, 0.07] },
    // pervazul
    { ...frame, shape: "box", at: at(0, -h / 2 - 0.05), size: [w + 0.2, 0.04, 0.24] },
  ];
}

export function counter(x: number, z: number, w: number, d: number, rot = 0): Prop[] {
  return [
    { shape: "box", at: [x, 0.45, z], size: [w, 0.9, d], rot, color: "#6b5a48", solid: true, mat: "wood" },
    { shape: "box", at: [x, 0.92, z], size: [w + 0.04, 0.04, d + 0.04], rot, color: "#55524c", metal: 0.3, rough: 0.4 },
  ];
}
