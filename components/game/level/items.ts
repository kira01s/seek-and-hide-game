// lucrurile de pe jos (cutii, paturi, crengi): unde sunt si daca le-a luat cineva
// scrise din bucla jocului si din taste, citite de scena in useFrame
import { level } from "./level";
import type { ItemKind } from "./types";

export type ItemState = { id: string; kind: ItemKind; x: number; z: number; yaw: number; held: boolean };

export const items = new Map<string, ItemState>();

export function resetItems() {
  items.clear();
  for (const p of level.map.pickups) items.set(p.id, { id: p.id, kind: p.kind, x: p.at[0], z: p.at[1], yaw: 0, held: false });
}

export const ITEM_NAME: Record<ItemKind, { name: string; with: string }> = {
  box: { name: "cutia", with: "sub cutie" },
  blanket: { name: "pătura", with: "sub pătură" },
  branches: { name: "crengile", with: "sub crengi" },
};

// ce e de luat langa tine
export function itemNear(x: number, z: number, range = 1.1) {
  let best: ItemState | null = null;
  let bestD = range;
  for (const it of items.values()) {
    if (it.held) continue;
    const d = Math.hypot(it.x - x, it.z - z);
    if (d < bestD) [best, bestD] = [it, d];
  }
  return best;
}
