// locatia in care se joaca acum: ascunzatorile, peretii, drumurile
// un singur joc pe pagina, deci ajunge o stare comuna, schimbata de loadMap inainte sa porneasca scena
import { KIND } from "./kinds";
import { MAPS, mapById } from "./maps";
import type { MatKey } from "./materials";
import type { GameMap, Prop, Room, Side, Spot } from "./types";

// prietenii care se ascund: fiecare loc are grupul lui (casa e in 1987, acasa e in noaptea asta)
const GROUPS: Record<string, string[]> = {
  casa: ["Danny", "Lucy", "Tommy"],
  scoala: ["Kevin", "Sarah", "Ben"],
  padure: ["Chris", "Megan", "Tyler"],
  restaurant: ["Linda", "Marcus", "Rosie"],
  acasa: ["Maya", "Lily", "Nora"],
};
// in pielea cui esti cand te ascunzi: unul dintre primii doi din grupul locului, ales la intamplare o data pe pagina
// (in film si in joc e acelasi). Al treilea ramane mereu prieten (Tommy, Ben, Tyler, Rosie, Nora: povestea are nevoie de ei).
// Cu cont, are infatisarea personajului tau si numele "You"
const kids = new Map<string, string>();
export function yourKid(map = level.map.id) {
  let kid = kids.get(map);
  if (!kid) {
    const group = GROUPS[map] ?? GROUPS.acasa;
    kid = group[Math.floor(Math.random() * 2)];
    kids.set(map, kid);
  }
  return kid;
}
// cand cauti: toti trei se ascund; cand te ascunzi: ceilalti doi (fara cel in pielea caruia esti)
export function botNames(role: "hide" | "seek" = "seek") {
  const group = GROUPS[level.map.id] ?? GROUPS.acasa;
  if (role === "seek") return group;
  return group.filter((n) => n !== yourKid());
}
export const SEEKER_NAME = "Jake";

// grosimea peretilor
export const WALL = 0.2;
const DOOR = 1.2;

// o cutie din plan (vazuta de sus), rotita cu rot, pentru coliziune si linia de vedere
export type Box = { x: number; z: number; hx: number; hz: number; rot: number };
// un perete de desenat
export type WallPiece = {
  at: [number, number, number];
  size: [number, number, number];
  color: string;
  visible: boolean;
  mat?: MatKey;
};
// plinta de jos si tocul usilor: doar de privit, nu au coliziune
export type Trim = { at: [number, number, number]; size: [number, number, number] };

export const SPOTS: Spot[] = [];

export const level = {
  map: MAPS[0] as GameMap,
  walls: [] as WallPiece[],
  trims: [] as Trim[],
  // tot ce nu poti traversa: pereti, mobila, ascunzatori
  obstacles: [] as Box[],
  // doar peretii si mobila mare: prin ele nu vezi si nu treci
  blockers: [] as Box[],
  bounds: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
  // vecinii fiecarui punct de drum
  links: [] as number[][],
  // usa camerei Paznicului: inchisa, opreste si pasii si privirea
  door: null as Door | null,
  // usile obisnuite dintre camere: le inchizi si le deschizi tu, el le deschide cand trece
  roomDoors: [] as RoomDoor[],
};

// open: cat e de deschisa acum (0..1), target: spre ce merge; swing: in ce parte se deschide; byYou: ai inchis-o tu
export type RoomDoor = { id: number; x: number; z: number; rot: number; width: number; box: Box; open: number; target: number; swing: 1 | -1; byYou: boolean };
const shutDoors = () => level.roomDoors.filter((d) => d.open < 0.5);

// open: cat e de deschisa (0..1); locked: inca n-a fortat-o nimeni; wants: Paznicul (care are cheia) sau cineva care trece e langa ea
export type Door = { x: number; z: number; rot: number; width: number; box: Box; open: number; locked: boolean; wants: boolean };
const doorShut = () => level.door && level.door.open < 0.6;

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
function roomWalls(room: Room, trims: Trim[] = []): WallPiece[] {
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
    // unde latura vecina e sarita, peretele de acolo e al camerei alaturate: ne oprim la fata lui,
    // altfel capatul nostru cade fix in planul lui si cele doua fete palpaie cand se misca camera
    const open = (s: Side) => room.skip?.includes(s);
    const from = (alongX ? x0 : z0) + (open(alongX ? "w" : "n") ? WALL / 2 : -WALL / 2);
    const to = (alongX ? x1 : z1) + (open(alongX ? "e" : "s") ? -WALL / 2 : WALL / 2);
    const doors = (room.doors ?? [])
      .filter((d) => d.side === side)
      .map((d) => [d.at - (d.width ?? DOOR) / 2, d.at + (d.width ?? DOOR) / 2] as const)
      .sort((a, b) => a[0] - b[0]);
    let cursor = from;
    const indoor = !room.outdoor && visible;
    const box = (along: number, y: number, len: number, height: number, depth: number) =>
      trims.push({
        at: alongX ? [along, y, fixed] : [fixed, y, along],
        size: alongX ? [len, height, depth] : [depth, height, len],
      });
    const piece = (a: number, b: number, y0: number, y1: number) => {
      const mid = (a + b) / 2;
      const len = b - a;
      // plinta, pe ambele fete ale peretelui
      if (indoor && y0 === 0) box(mid, 0.06, len, 0.12, WALL + 0.04);
      out.push({
        at: alongX ? [mid, (y0 + y1) / 2, fixed] : [fixed, (y0 + y1) / 2, mid],
        size: alongX ? [len, y1 - y0, WALL] : [WALL, y1 - y0, len],
        color,
        visible,
        mat: room.wallMat,
      });
    };
    for (const [a, b] of doors) {
      if (a > cursor) piece(cursor, a, 0, h);
      // deasupra usii, inauntru
      if (!room.outdoor && h > 2.2) piece(a, b, 2.2, h);
      // tocul usii: doi stalpi si o bucata deasupra. Ies cu 0.5 cm in gol (si grinda cu 0.5 cm in jos): cu fata
      // fix pe muchia peretelui, tocul si tencuiala erau in acelasi plan si se bateau, un triunghi deschis la
      // culoare care crestea si se micsora pe marginea usii cand se misca privirea
      if (indoor && h > 2.2) {
        box(a - 0.035, 1.1, 0.08, 2.2, WALL + 0.06);
        box(b + 0.035, 1.1, 0.08, 2.2, WALL + 0.06);
        box((a + b) / 2, 2.235, b - a + 0.16, 0.08, WALL + 0.06);
      }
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
  return (
    !level.blockers.some((b) => hits(b, ax, az, bx, bz, pad)) &&
    !(doorShut() && hits(level.door!.box, ax, az, bx, bz, pad)) &&
    !level.roomDoors.some((d) => d.open < 0.5 && hits(d.box, ax, az, bx, bz, pad))
  );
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

  const trims: Trim[] = [];
  level.walls = map.rooms.flatMap((r) => roomWalls(r, trims));
  level.trims = trims;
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

  // drumurile: doua puncte sunt legate daca se vad si nu-s prea departe (prin usa Paznicului se trece: el are cheia)
  level.door = null;
  level.links = map.nodes.map(([ax, az], i) =>
    map.nodes
      .map((n, j) => j)
      .filter((j) => {
        if (j === i) return false;
        const [bx, bz] = map.nodes[j];
        return Math.hypot(bx - ax, bz - az) < 9 && clearLine(ax, az, bx, bz, 0.25);
      }),
  );
  level.roomDoors = buildDoors(map);
  const office = map.office?.door;
  level.door = office
    ? { x: office.at[0], z: office.at[1], rot: office.rot, width: office.width, box: footprint(office.at[0], office.at[1], office.width, 0.12, office.rot), open: 0, locked: true, wants: false }
    : null;
  return map;
}

// intre a si b e usa lui, inchisa?
export function behindDoor(ax: number, az: number, bx: number, bz: number) {
  return Boolean(doorShut() && hits(level.door!.box, ax, az, bx, bz, 0));
}

// usa se incuie la loc la fiecare runda
export function resetDoor() {
  if (!level.door) return;
  level.door.open = 0;
  level.door.locked = true;
  level.door.wants = false;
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
  const shut = shutDoors();
  const boxes = doorShut() || shut.length ? [...level.obstacles, ...(doorShut() ? [level.door!.box] : []), ...shut.map((d) => d.box)] : level.obstacles;
  for (let pass = 0; pass < 2; pass++) {
    for (const b of boxes) {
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

// usa se deschide in camera mai mica (din hol in dormitor, din camera in debara), nu in hol, unde ar sta in drum;
// deschisa, canatul merge spre -swing * (sin rot, cos rot). Fara camera pe o parte: pe rand, una intr-o parte, una in cealalta
function swingInto(map: GameMap, x: number, z: number, rot: number, i: number): 1 | -1 {
  const nx = Math.sin(rot);
  const nz = Math.cos(rot);
  const area = (px: number, pz: number) => {
    const r = map.rooms.find((q) => !q.outdoor && px > q.rect[0] && px < q.rect[2] && pz > q.rect[1] && pz < q.rect[3]);
    return r ? (r.rect[2] - r.rect[0]) * (r.rect[3] - r.rect[1]) : 0;
  };
  const ahead = area(x + nx * 0.5, z + nz * 0.5);
  const behind = area(x - nx * 0.5, z - nz * 0.5);
  if (!ahead || !behind || ahead === behind) return i % 2 ? 1 : -1;
  return ahead < behind ? -1 : 1;
}

// usile dintre camere: din golurile cu toc ale camerelor de inauntru (nu usa de la intrare, nu usa lui)
function buildDoors(map: GameMap): RoomDoor[] {
  const out: RoomDoor[] = [];
  const [sx, sz] = map.start;
  const office = map.office?.door.at;
  for (const room of map.rooms) {
    const h = room.height ?? (room.outdoor ? 1.6 : 3);
    if (room.outdoor || room.invisibleWalls || h <= 2.2) continue;
    const [x0, z0, x1, z1] = room.rect;
    for (const d of room.doors ?? []) {
      const width = d.width ?? DOOR;
      if (width > 1.3 || room.skip?.includes(d.side)) continue;
      const alongX = d.side === "n" || d.side === "s";
      const fixed = d.side === "n" ? z0 : d.side === "s" ? z1 : d.side === "w" ? x0 : x1;
      const x = alongX ? d.at : fixed;
      const z = alongX ? fixed : d.at;
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 0.5)) continue;
      if (office && Math.hypot(office[0] - x, office[1] - z) < 0.8) continue;
      if (Math.hypot(sx - x, sz - z) < 2.2) continue;
      const rot = alongX ? 0 : Math.PI / 2;
      out.push({ id: out.length, x, z, rot, width, box: footprint(x, z, width, 0.12, rot), open: 1, target: 1, swing: swingInto(map, x, z, rot, out.length), byYou: false });
    }
  }
  return out;
}

// usa cea mai apropiata de tine, daca esti langa una
export function doorNear(x: number, z: number, r = 1.3) {
  let best: RoomDoor | null = null;
  let gap = r;
  for (const d of level.roomDoors) {
    const g = Math.hypot(d.x - x, d.z - z);
    if (g < gap) [best, gap] = [d, g];
  }
  return best;
}

// la inceputul rundei: cateva usi sunt inchise sau intredeschise
export function resetRoomDoors(shutShare = 0.3) {
  for (const d of level.roomDoors) {
    // inchisa sau deschisa de tot: o usa intredeschisa statea in drum (treceai prin ea) si parea ca nu-si gaseste locul
    d.target = d.open = Math.random() < shutShare ? 0 : 1;
    d.byYou = false;
  }
}

// cine trece pe langa o usa inchisa o deschide; intoarce usile deschise acum de "who"
export function updateDoors(dt: number, movers: { x: number; z: number; who: string }[]) {
  const opened: { door: RoomDoor; who: string }[] = [];
  for (const d of level.roomDoors) {
    if (d.target < 0.5) {
      const m = movers.find((p) => Math.hypot(p.x - d.x, p.z - d.z) < 1.15);
      if (m) {
        d.target = 1;
        opened.push({ door: d, who: m.who });
      }
    }
    d.open += (d.target - d.open) * Math.min(1, dt * (d.target > d.open ? 3.5 : 5));
    if (Math.abs(d.target - d.open) < 0.002) d.open = d.target;
  }
  return opened;
}
