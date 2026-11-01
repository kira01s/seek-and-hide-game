// mobila si decor care se repeta intre locatii, din cutii, cilindri si conuri
import type { Prop } from "../types";

const WOOD = "#3a2a1d";

// un copac: trunchi prin care nu treci si coroana din doua conuri
export function tree(x: number, z: number, scale = 1, solid = true): Prop[] {
  const h = 3.4 * scale;
  return [
    { shape: "cyl", at: [x, h / 2, z], size: [0.38 * scale, h, 0.38 * scale], color: "#2b2119", solid, rough: 1 },
    { shape: "cone", at: [x, h + 0.9 * scale, z], size: [2.6 * scale, 2.6 * scale, 2.6 * scale], color: "#16211a", rough: 1 },
    { shape: "cone", at: [x, h + 2.1 * scale, z], size: [1.8 * scale, 2 * scale, 1.8 * scale], color: "#1a281e", rough: 1 },
  ];
}

export function rock(x: number, z: number, s = 1): Prop {
  return { shape: "sphere", at: [x, 0.25 * s, z], size: [1.1 * s, 0.6 * s, 0.9 * s], color: "#3a3a36", solid: s > 0.6, rough: 1 };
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
  return [{ shape: "box", at: [x, 0.76, z], size: [w, 0.05, d], rot, color, solid: true }, ...legs];
}

// o banca de scoala cu scaun
export function desk(x: number, z: number): Prop[] {
  return [
    ...table(x, z, 0, 1.0, 0.5, "#4a3b2a"),
    { shape: "box", at: [x, 0.45, z + 0.55], size: [0.42, 0.04, 0.4], color: "#2c2a28" },
    { shape: "box", at: [x, 0.7, z + 0.75], size: [0.42, 0.45, 0.04], color: "#2c2a28" },
  ];
}

export function chair(x: number, z: number, rot = 0, fallen = false): Prop[] {
  if (fallen)
    return [
      { shape: "box", at: [x, 0.22, z], size: [0.45, 0.05, 0.45], rot, tilt: [0, Math.PI / 2], color: WOOD, solid: true },
    ];
  return [
    { shape: "box", at: [x, 0.45, z], size: [0.45, 0.05, 0.45], rot, color: WOOD, solid: true },
    { shape: "box", at: [x - Math.sin(rot) * 0.2, 0.75, z - Math.cos(rot) * 0.2], size: [0.45, 0.6, 0.04], rot, color: WOOD },
  ];
}

// fereastra cu luna: un dreptunghi care lumineaza singur, pe un perete
export function moonWindow(x: number, y: number, z: number, rot: number, w = 1.1, h = 1.3): Prop[] {
  return [{ shape: "box", at: [x, y, z], size: [w, h, 0.02], rot, color: "#5f7fb8", glow: true }];
}

export function counter(x: number, z: number, w: number, d: number, rot = 0): Prop[] {
  return [
    { shape: "box", at: [x, 0.45, z], size: [w, 0.9, d], rot, color: "#2e2b27", solid: true },
    { shape: "box", at: [x, 0.92, z], size: [w + 0.04, 0.04, d + 0.04], rot, color: "#55524c", metal: 0.3, rough: 0.4 },
  ];
}
