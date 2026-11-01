// locatia in care se joaca acum: ascunzatorile, peretii, drumurile
// un singur joc pe pagina, deci ajunge o stare comuna, schimbata de loadMap inainte sa porneasca scena
import { KIND } from "./kinds";
import { MAPS, mapById } from "./maps";
import type { GameMap, Prop, Room, Side, Spot } from "./types";

export const BOT_NAMES = ["Umbra", "Bufnița", "Cucuveaua"];
export const SEEKER_NAME = "Paznicul";

// grosimea peretilor
export const WALL = 0.2;
const DOOR = 1.2;

// o cutie din plan (vazuta de sus), rotita cu rot, pentru coliziune si linia de vedere
export type Box = { x: number; z: number; hx: number; hz: number; rot: number };
// un perete de desenat
export type WallPiece = { at: [number, number, number]; size: [number, number, number]; color: string; visible: boolean };

export const SPOTS: Spot[] = [];

export const level = {
  map: MAPS[0] as GameMap,
  walls: [] as WallPiece[],
  // tot ce nu poti traversa: pereti, mobila, ascunzatori
  obstacles: [] as Box[],
  // doar peretii si mobila mare: prin ele nu vezi si nu treci
  blockers: [] as Box[],
  bounds: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
  // vecinii fiecarui punct de drum
  links: [] as number[][],
};

export function spotById(id: string) {
  return SPOTS.find((s) => s.id === id)!;
}

// punctul ascunzatorii in lume, dintr-un punct local
export function toWorld(spot: Spot, [lx, ly, lz]: [number, number, number]): [number, number, number] {
  const r = spot.rotationY;
  const [x, , z] = spot.position;
  return [x + lx * Math.cos(r) + lz * Math.sin(r), ly, z - lx * Math.sin(r) + lz * Math.cos(r)];
}

// punctul din fata ascunzatorii: de aici intri si aici iesi
export function entryPoint(spot: Spot): [number, number] {
  const [ex, ez] = KIND[spot.kind].entry;
  const [x, , z] = toWorld(spot, [ex, 0, ez]);
  return [x, z];
}

function footprint(x: number, z: number, w: number, d: number, rot: number): Box {
  return { x, z, hx: w / 2, hz: d / 2, rot };
}

// un punct din lume, in coordonatele cutiei
function local(b: Box, x: number, z: number): [number, number] {
  const dx = x - b.x;
  const dz = z - b.z;
  const c = Math.cos(b.rot);
  const s = Math.sin(b.rot);
  return [dx * c - dz * s, dx * s + dz * c];
}
function world(b: Box, lx: number, lz: number): [number, number] {
  const c = Math.cos(b.rot);
  const s = Math.sin(b.rot);
  return [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
}

function propBox(p: Prop): Box {
  return footprint(p.at[0], p.at[2], p.size[0], p.size[2], p.rot ?? 0);
}

function spotBox(spot: Spot): Box {
  const { size, position } = KIND[spot.kind].hitbox;
  const [x, , z] = toWorld(spot, [position[0], 0, position[2]]);
  return footprint(x, z, size[0], size[2], spot.rotationY);
}

// peretii unei camere, cu golurile usilor si bucata de deasupra fiecarei usi
function roomWalls(room: Room): WallPiece[] {
  const [x0, z0, x1, z1] = room.rect;
  const h = room.height ?? (room.outdoor ? 1.6 : 3);
  const color = room.wall ?? "#2b2622";
  const visible = !room.invisibleWalls;
  const out: WallPiece[] = [];
  const sides: Side[] = ["n", "s", "w", "e"];
  for (const side of sides) {
    if (room.skip?.includes(side)) continue;
    const alongX = side === "n" || side === "s";
    const fixed = side === "n" ? z0 : side === "s" ? z1 : side === "w" ? x0 : x1;
    const from = (alongX ? x0 : z0) - WALL / 2;
    const to = (alongX ? x1 : z1) + WALL / 2;
    const doors = (room.doors ?? [])
      .filter((d) => d.side === side)
      .map((d) => [d.at - (d.width ?? DOOR) / 2, d.at + (d.width ?? DOOR) / 2] as const)
      .sort((a, b) => a[0] - b[0]);
    let cursor = from;
    const piece = (a: number, b: number, y0: number, y1: number) => {
      const mid = (a + b) / 2;
      const len = b - a;
      out.push({
        at: alongX ? [mid, (y0 + y1) / 2, fixed] : [fixed, (y0 + y1) / 2, mid],
        size: alongX ? [len, y1 - y0, WALL] : [WALL, y1 - y0, len],
        color,
        visible,
      });
    };
    for (const [a, b] of doors) {
      if (a > cursor) piece(cursor, a, 0, h);
      // deasupra usii, inauntru
      if (!room.outdoor && h > 2.2) piece(a, b, 2.2, h);
      cursor = b;
    }
    if (to > cursor) piece(cursor, to, 0, h);
  }
  return out;
}

// segmentul a-b trece prin cutie (marita cu pad)?
function hits(box: Box, wax: number, waz: number, wbx: number, wbz: number, pad: number) {
  const [ax, az] = local(box, wax, waz);
  const [bx, bz] = local(box, wbx, wbz);
  const dx = bx - ax;
  const dz = bz - az;
  let t0 = 0;
  let t1 = 1;
  for (const [p, d, min, max] of [
    [ax, dx, -box.hx - pad, box.hx + pad],
    [az, dz, -box.hz - pad, box.hz + pad],
  ]) {
    if (Math.abs(d) < 1e-9) {
      if (p < min || p > max) return false;
      continue;
    }
    let ta = (min - p) / d;
    let tb = (max - p) / d;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t0 > t1) return false;
  }
  return true;
}

// se poate merge drept de la a la b, fara sa treci prin pereti sau mobila?
export function clearLine(ax: number, az: number, bx: number, bz: number, pad = 0.12) {
  return !level.blockers.some((b) => hits(b, ax, az, bx, bz, pad));
}

export function loadMap(id: string) {
  const map = mapById(id);
  if (level.map === map && SPOTS.length) return map;
  level.map = map;

  const [sx, sz] = map.start;
  SPOTS.length = 0;
  const spots = map.spots.map<Spot>((d) => ({
    id: d.id,
    kind: d.kind,
    label: d.label,
    name: d.name,
    position: [d.at[0], 0, d.at[1]],
    rotationY: d.rot,
    rank: 0,
    anchorY: KIND[d.kind].anchorY,
    risk: d.risk ?? KIND[d.kind].risk,
    exposure: d.exposure ?? KIND[d.kind].exposure,
    hint: d.hint,
  }));
  // cu cat e mai departe de intrare, cu atat e mai "adanc" in casa
  spots
    .slice()
    .sort((a, b) => Math.hypot(a.position[0] - sx, a.position[2] - sz) - Math.hypot(b.position[0] - sx, b.position[2] - sz))
    .forEach((s, i) => (s.rank = i));
  SPOTS.push(...spots);

  level.walls = map.rooms.flatMap(roomWalls);
  const wallBoxes = level.walls.filter((w) => w.at[1] - w.size[1] / 2 < 1).map((w) => footprint(w.at[0], w.at[2], w.size[0], w.size[2], 0));
  const solid = map.props.filter((p) => p.solid).map(propBox);
  level.blockers = [...wallBoxes, ...solid, ...SPOTS.map(spotBox)];
  level.obstacles = level.blockers;
  level.bounds = {
    minX: Math.min(...map.rooms.map((r) => r.rect[0])),
    maxX: Math.max(...map.rooms.map((r) => r.rect[2])),
    minZ: Math.min(...map.rooms.map((r) => r.rect[1])),
    maxZ: Math.max(...map.rooms.map((r) => r.rect[3])),
  };

  // drumurile: doua puncte sunt legate daca se vad si nu-s prea departe
  level.links = map.nodes.map(([ax, az], i) =>
    map.nodes
      .map((n, j) => j)
      .filter((j) => {
        if (j === i) return false;
        const [bx, bz] = map.nodes[j];
        return Math.hypot(bx - ax, bz - az) < 9 && clearLine(ax, az, bx, bz, 0.25);
      }),
  );
  return map;
}

// cel mai apropiat punct de drum la care ajungi in linie dreapta
function nearestNode(x: number, z: number) {
  const nodes = level.map.nodes;
  const order = nodes.map((_, i) => i).sort((a, b) => dist2(nodes[a], x, z) - dist2(nodes[b], x, z));
  return order.find((i) => clearLine(x, z, nodes[i][0], nodes[i][1], 0.05)) ?? order[0];
}
const dist2 = ([nx, nz]: [number, number], x: number, z: number) => (nx - x) ** 2 + (nz - z) ** 2;

// drumul de la a la b, pe la usi; ultimul punct e chiar b
export function planPath(ax: number, az: number, bx: number, bz: number): [number, number][] {
  if (clearLine(ax, az, bx, bz, 0.05)) return [[bx, bz]];
  const nodes = level.map.nodes;
  const from = nearestNode(ax, az);
  const to = nearestNode(bx, bz);
  // Dijkstra pe cateva zeci de puncte: simplu, fara coada de prioritati
  const cost = nodes.map(() => Infinity);
  const prev = nodes.map(() => -1);
  const done = nodes.map(() => false);
  cost[from] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < nodes.length; i++) if (!done[i] && cost[i] < Infinity && (u < 0 || cost[i] < cost[u])) u = i;
    if (u < 0 || u === to) break;
    done[u] = true;
    for (const v of level.links[u]) {
      const c = cost[u] + Math.hypot(nodes[v][0] - nodes[u][0], nodes[v][1] - nodes[u][1]);
      if (c < cost[v]) [cost[v], prev[v]] = [c, u];
    }
  }
  const path: [number, number][] = [[bx, bz]];
  if (cost[to] === Infinity) return path;
  for (let i = to; i >= 0; i = prev[i]) path.unshift([...nodes[i]]);
  return path;
}

// lungimea unui drum, ca sa stii cat de departe e de fapt ceva (nu prin pereti)
export function pathLength(x: number, z: number, path: [number, number][]) {
  let total = 0;
  for (const [px, pz] of path) {
    total += Math.hypot(px - x, pz - z);
    [x, z] = [px, pz];
  }
  return total;
}

// camera in care e un punct; cele mici au prioritate (cabana din padure)
export function roomAt(x: number, z: number) {
  let best: Room | null = null;
  for (const r of level.map.rooms) {
    const [x0, z0, x1, z1] = r.rect;
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    if (!best || area(r) < area(best)) best = r;
  }
  return best;
}
const area = (r: Room) => (r.rect[2] - r.rect[0]) * (r.rect[3] - r.rect[1]);

// te impinge afara din pereti si mobila pe drumul cel mai scurt
export function collide(x: number, z: number, radius: number): [number, number] {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of level.obstacles) {
      let [dx, dz] = local(b, x, z);
      const px = b.hx + radius - Math.abs(dx);
      const pz = b.hz + radius - Math.abs(dz);
      if (px <= 0 || pz <= 0) continue;
      if (px < pz) dx += Math.sign(dx || 1) * px;
      else dz += Math.sign(dz || 1) * pz;
      [x, z] = world(b, dx, dz);
    }
  }
  const { minX, maxX, minZ, maxZ } = level.bounds;
  return [Math.min(maxX - radius, Math.max(minX + radius, x)), Math.min(maxZ - radius, Math.max(minZ + radius, z))];
}

// verificare pentru cine construieste harti: ascunzatori la care nu ajunge nimeni, puncte izolate
export function checkMap() {
  const problems: string[] = [];
  const nodes = level.map.nodes;
  // toate punctele trebuie sa fie legate intre ele
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length) {
    for (const v of level.links[queue.shift()!]) {
      if (seen.has(v)) continue;
      seen.add(v);
      queue.push(v);
    }
  }
  nodes.forEach((n, i) => !seen.has(i) && problems.push(`punct izolat ${i} (${n})`));
  for (const s of SPOTS) {
    const [ex, ez] = entryPoint(s);
    if (!nodes.some(([nx, nz]) => clearLine(ex, ez, nx, nz, 0.05))) problems.push(`nu se ajunge la ${s.id}`);
    const [cx, cz] = collide(ex, ez, 0.3);
    if (Math.hypot(cx - ex, cz - ez) > 0.05) problems.push(`intrarea de la ${s.id} e intr-un obstacol`);
  }
  for (const p of level.map.pickups) {
    const [cx, cz] = collide(p.at[0], p.at[1], 0.3);
    if (Math.hypot(cx - p.at[0], cz - p.at[1]) > 0.05) problems.push(`${p.id} e intr-un obstacol`);
  }
  const [sx, sz] = collide(level.map.start[0], level.map.start[1], 0.3);
  if (Math.hypot(sx - level.map.start[0], sz - level.map.start[1]) > 0.05) problems.push("startul e intr-un obstacol");
  return problems;
}
