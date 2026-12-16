// incaltarile, ca obiecte 3D legate de osul piciorului: teniși de panza (ca Converse) si bocanci de piele (ca Dr. Martens)
// Pantoful e o singura suprafata neteda, "trasa" peste laba: din centimetru in centimetru, de la calcai la varf,
// o sectiune rotunjita cat laba de lata si de inalta (masurata pe model), plus grosimea materialului.
// Coordonatele pantofului: originea pe sol, sub glezna; +z inainte (spre varf), +x spre stanga personajului, +y in sus.
import * as THREE from "three";
import type { ShoeStyle } from "./look";

// laba, masurata in felii de 1 cm de-a lungul ei
const BIN = 0.01;
export type FootSize = {
  // cat iese laba in fata si in spatele gleznei; inaltimea gleznei fata de sol; raza gambei deasupra gleznei
  front: number;
  back: number;
  ankle: number;
  calf: number;
  // pe fiecare felie (de la -back spre front): marginea din stanga si din dreapta, si cat de sus ajunge laba
  left: number[];
  right: number[];
  top: number[];
};

export function measureFoot(body: THREE.SkinnedMesh, ankle: THREE.Vector3, forward: THREE.Vector3, ground: number): FootSize {
  const pos = body.geometry.getAttribute("position");
  // +x al pantofului: perpendicular pe directia varfului, spre stanga
  const side = new THREE.Vector3(forward.z, 0, -forward.x);
  const v = new THREE.Vector3();
  const ankleY = ankle.y - ground;
  const points: [number, number, number][] = [];
  let calf = 0.04;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    body.applyBoneTransform(i, v).applyMatrix4(body.matrixWorld);
    const dx = v.x - ankle.x;
    const dz = v.z - ankle.z;
    const along = dx * forward.x + dz * forward.z;
    const across = dx * side.x + dz * side.z;
    // doar laba asta: celalalt picior e la vreo 20 cm in lateral
    if (Math.abs(across) > 0.08 || along < -0.12 || along > 0.3) continue;
    const y = v.y - ground;
    if (y < ankleY + 0.015) points.push([along, across, y]);
    else if (y < ankleY + 0.13) calf = Math.max(calf, Math.hypot(along, across));
  }
  const back = Math.max(0.03, -Math.min(...points.map((p) => p[0])));
  const front = Math.max(0.1, Math.max(...points.map((p) => p[0])));
  const n = Math.ceil((front + back) / BIN) + 1;
  const left = new Array<number>(n).fill(0.04);
  const right = new Array<number>(n).fill(-0.04);
  const top = new Array<number>(n).fill(0.03);
  const seen = new Array<boolean>(n).fill(false);
  for (const [along, across, y] of points) {
    const k = Math.min(n - 1, Math.max(0, Math.round((along + back) / BIN)));
    if (!seen[k]) {
      left[k] = across;
      right[k] = across;
      top[k] = y;
      seen[k] = true;
    }
    left[k] = Math.max(left[k], across);
    right[k] = Math.min(right[k], across);
    top[k] = Math.max(top[k], y);
  }
  // feliile fara puncte iau valorile vecinului cel mai apropiat
  for (let k = 0; k < n; k++)
    if (!seen[k]) {
      let src = -1;
      for (let dist = 1; dist < n && src < 0; dist++) {
        if (k - dist >= 0 && seen[k - dist]) src = k - dist;
        else if (k + dist < n && seen[k + dist]) src = k + dist;
      }
      if (src >= 0) {
        left[k] = left[src];
        right[k] = right[src];
        top[k] = top[src];
      }
    }
  return { front, back, ankle: ankleY, calf, left, right, top };
}

type Design = {
  // grosimea materialului peste laba
  wall: number;
  // cat de "patrata" e sectiunea (2 = elipsa, mai mare = pereti mai drepti)
  square: number;
  // inaltimea gurii pantofului (pana unde urca la glezna)
  collar: number;
  // inaltimea botului (bocancii au varful bombat)
  toeBox: number;
  // cat de rotunjit e varful (din lungimea labei)
  toeRound: number;
};

// unde incepe panta din fata (gatul pantofului), de la glezna inainte
const throatOf = (f: FootSize) => f.front * 0.14;

// inaltimea partii de sus in dreptul lui z: in spate cat gura pantofului, apoi coboara lin spre bot (cat timp acopera laba)
// forma pantofului, neteda: din masuratori luam doar marimile mari (latimea maxima, mijlocul, cat de sus e laba),
// nu fiecare umflatura (degete, oase), altfel talpa si pantoful ies ondulate
const shapeCache = new WeakMap<FootSize, { half: number; center: number; tall: number; instep: number }>();
function shapeOf(f: FootSize) {
  let c = shapeCache.get(f);
  if (!c) {
    const half = Math.max(...f.left.map((l, i) => (l - f.right[i]) / 2));
    const center = f.left.reduce((sum, l, i) => sum + (l + f.right[i]) / 2, 0) / f.left.length;
    // inaltimea labei: in fata (degete) si pe la mijloc (rist)
    const n = f.top.length;
    const front = f.top.slice(Math.floor(n * 0.75));
    const mid = f.top.slice(Math.floor(n * 0.35), Math.floor(n * 0.75));
    c = { half, center, tall: Math.max(...front), instep: Math.max(...mid) };
    shapeCache.set(f, c);
  }
  return c;
}

function heightAt(f: FootSize, d: Design, z: number) {
  const throat = throatOf(f);
  const sh = shapeOf(f);
  // peste laba: de la rist (la gat) spre degete, o panta lina
  const t0 = Math.min(1, Math.max(0, (z - throat) / (f.front - throat)));
  const foot = THREE.MathUtils.lerp(sh.instep, sh.tall, t0) + d.wall * 1.3;
  if (z < throat) return Math.max(foot, d.collar);
  const t = Math.min(1, (z - throat) / (f.front * 0.62 - throat));
  // panta mai abrupta la inceput, apoi aproape dreapta pana la bot
  return Math.max(foot, THREE.MathUtils.lerp(d.collar, d.toeBox, 1 - (1 - t) ** 2));
}

// marginile pantofului (stanga, dreapta) in dreptul lui z, cu peretele si o margine in plus; rotunjite la calcai si la varf
function edgesAt(f: FootSize, d: Design, z: number, grow: number) {
  const heel = -f.back - d.wall - grow;
  const tip = f.front + d.wall + 0.003 + grow;
  const sh = shapeOf(f);
  // conturul unui pantof: calcaiul mai ingust, cel mai lat la degetul mare (cam la 70% din lungime)
  const t = Math.min(1, Math.max(0, (z - heel) / (tip - heel)));
  const width = t < 0.7 ? 0.74 + 0.26 * Math.sin((t / 0.7) * (Math.PI / 2)) : 1;
  const half = sh.half * width + d.wall + grow;
  const center = sh.center;
  let l = center + half;
  let r = center - half;
  let k = 1;
  const rh = 0.045;
  if (z < heel + rh) k = Math.sqrt(Math.max(0, 1 - ((heel + rh - z) / rh) ** 2));
  const rt = f.front * d.toeRound;
  if (z > tip - rt) k = Math.sqrt(Math.max(0, 1 - ((z - (tip - rt)) / rt) ** 2));
  l = center + (l - center) * k;
  r = center + (r - center) * k;
  return { l, r, center, k, heel, tip };
}

// suprafata pantofului: sectiuni de la calcai la varf; keep spune ce fete raman (dupa pozitie, inaltimea relativa, departarea de mijloc)
// opening: gura pantofului, in spatele lui zMax: se scot fetele de sus pe toata lungimea, intre aceleasi doua linii ale
// sectiunii (deci cu margine neteda, nu in trepte). Intoarce si conturul gurii, pentru bordura
function lastSurface(
  f: FootSize,
  d: Design,
  grow: number,
  material: THREE.Material,
  keep: (z: number, frac: number, x: number) => boolean,
  opening?: { zMax: number; frac: number },
) {
  const N = 56;
  const M = 30;
  const heel = -f.back - d.wall - grow;
  const tip = f.front + d.wall + 0.003 + grow;
  const positions: number[] = [];
  const meta: { z: number; frac: number; x: number }[] = [];
  for (let i = 0; i <= N; i++) {
    // mai multe sectiuni la capete, unde se rotunjeste
    const u = i / N;
    const z = heel + (tip - heel) * (0.5 - 0.5 * Math.cos(Math.PI * u));
    const e = edgesAt(f, d, z, grow);
    const halfW = Math.max(0.0005, (e.l - e.r) / 2);
    // varful coboara si el cand se rotunjeste, ca botul sa fie rotund si din lateral
    const h = (heightAt(f, d, z) + grow) * (0.4 + 0.6 * Math.sqrt(e.k));
    for (let j = 0; j <= M; j++) {
      const a = (Math.PI * j) / M;
      const c = Math.cos(a);
      const frac = Math.abs(Math.sin(a)) ** (2 / d.square);
      const x = e.center + halfW * Math.sign(c) * Math.abs(c) ** (2 / d.square);
      positions.push(x, h * frac, z);
      meta.push({ z, frac, x: x - e.center });
    }
  }
  const index: number[] = [];
  const row = M + 1;
  // linia de taiere in sectiune: unghiul la care inaltimea relativa trece de opening.frac
  const jCut = opening ? Math.round((Math.asin(opening.frac ** (d.square / 2)) / Math.PI) * M) : 0;
  let last = -1;
  if (opening) for (let i = 0; i <= N; i++) if (meta[i * row].z < opening.zMax) last = i;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const a = i * row + j;
      const b = meta[a + row + 1];
      if (opening && i < last && j >= jCut && j < M - jCut) continue;
      if (!keep((meta[a].z + b.z) / 2, (meta[a].frac + b.frac) / 2, (meta[a].x + b.x) / 2)) continue;
      index.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  // conturul gurii: marginea stanga spre fata, peste sectiunea din fata, marginea dreapta inapoi
  const rim: THREE.Vector3[] = [];
  const point = (i: number, j: number) => new THREE.Vector3(positions[(i * row + j) * 3], positions[(i * row + j) * 3 + 1], positions[(i * row + j) * 3 + 2]);
  if (opening && last > 0) {
    for (let i = last; i >= 1; i--) rim.push(point(i, jCut));
    for (let i = 1; i <= last; i++) rim.push(point(i, M - jCut));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return Object.assign(mesh, { rim });
}

// bordura captusita a gurii pantofului, peste marginea taiata
// (deschisa in fata, unde e limba)
function collarRim(rim: THREE.Vector3[], y: number, radius: number, material: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(rim.map((p) => p.clone().setY(p.y + y)), false, "centripetal");
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, rim.length * 3, radius, 8, false), material);
  mesh.castShadow = true;
  return mesh;
}

// conturul talpii: aceleasi margini ca pantoful, cu o buza in plus
function soleShape(f: FootSize, d: Design, lip: number) {
  const e0 = edgesAt(f, d, 0, lip);
  const steps = 48;
  const leftSide: THREE.Vector2[] = [];
  const rightSide: THREE.Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const z = e0.heel + (e0.tip - e0.heel) * (0.5 - 0.5 * Math.cos((Math.PI * i) / steps));
    const e = edgesAt(f, d, z, lip);
    leftSide.push(new THREE.Vector2(e.l, z));
    rightSide.push(new THREE.Vector2(e.r, z));
  }
  return new THREE.Shape([...leftSide, ...rightSide.reverse()]);
}

function slab(shape: THREE.Shape, height: number, material: THREE.Material) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 4 });
  // extrudarea merge pe z: o culcam ca sa urce pe y; forma are (x, z) in (x, y)
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, height, 0);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// un fir subtire pe marginea unui contur, la inaltimea y (dunga, cusatura)
function ring(shape: THREE.Shape, y: number, thickness: number, material: THREE.Material) {
  const points = shape.getSpacedPoints(120).map((p) => new THREE.Vector3(p.x, y, p.y));
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 180, thickness, 5, true), material);
}

// sireturile: bare in cruce pe panta din fata (de la gat spre bot), cu capse metalice de o parte si de alta
function laces(f: FootSize, d: Design, base: number, from: number, to: number, rows: number, lace: THREE.Material, eyelet: THREE.Material) {
  const g = new THREE.Group();
  for (let i = 0; i < rows; i++) {
    const z = THREE.MathUtils.lerp(from, to, i / (rows - 1));
    const e = edgesAt(f, d, z, 0);
    const half = (e.l - e.r) * 0.19;
    const y = base + heightAt(f, d, z);
    const slope = Math.atan2(heightAt(f, d, z + 0.01) - heightAt(f, d, z), 0.01);
    for (const turn of [0.32, -0.32]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(half * 2.25, 0.003, 0.0045), lace);
      bar.position.set(e.center, y + 0.0025, z);
      bar.rotation.set(-slope, turn, 0, "XYZ");
      g.add(bar);
    }
    for (const x of [-half, half]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0038, 0.0013, 6, 12), eyelet);
      ring.position.set(e.center + x * 1.05, y + 0.001, z);
      ring.rotation.x = -Math.PI / 2 - slope;
      g.add(ring);
    }
  }
  return g;
}

// inner: in ce parte e interiorul piciorului (-1 la stangul, +1 la dreptul); high: bocancul urca pe gamba
export function shoeObject(style: ShoeStyle, color: string, f: FootSize, high: boolean, inner: 1 | -1, covered = false) {
  const g = new THREE.Group();
  const throat = throatOf(f);
  // gaura pentru picior: in spatele gatului, partea de sus ramane deschisa cat e gamba de lata
  const mouth = { zMax: throat - 0.008, frac: 0.72 };
  if (style === "sneakers") {
    // Chuck Taylor: panza mata, banda alba de cauciuc de jur imprejur cu o dunga neagra, botul alb, talpa subtire
    const d: Design = { wall: 0.006, square: 2.8, collar: f.ankle * 1.35, toeBox: 0.038, toeRound: 0.3 };
    const SOLE = 0.016;
    const canvas = new THREE.MeshStandardMaterial({ color, roughness: 0.97, side: THREE.DoubleSide });
    const rubber = new THREE.MeshStandardMaterial({ color: "#efebe0", roughness: 0.6, side: THREE.DoubleSide });
    const black = new THREE.MeshStandardMaterial({ color: "#141417", roughness: 0.6 });
    const upper = lastSurface(f, d, 0, canvas, () => true, mouth);
    upper.position.y = SOLE;
    g.add(upper);
    g.add(collarRim(upper.rim, SOLE, 0.0045, canvas));
    // cauciucul: banda de jos peste tot; in fata, botul intreg
    const band = lastSurface(f, d, 0.0012, rubber, (z, frac) => frac < 0.22 || (z > f.front * 0.7 && frac < 0.72));
    band.position.y = SOLE;
    g.add(band);
    g.add(slab(soleShape(f, d, 0.003), SOLE, rubber));
    g.add(ring(soleShape(f, d, 0.0034), SOLE + 0.01, 0.0013, black));
    g.add(laces(f, d, SOLE, throat + 0.006, f.front * 0.55, 6, rubber, new THREE.MeshStandardMaterial({ color: "#c4c4c4", metalness: 0.85, roughness: 0.3 })));
    // petecul rotund de pe glezna, pe partea dinauntru
    if (!covered) {
      const zPatch = -f.back * 0.3;
      const e = edgesAt(f, d, zPatch, 0.0016);
      const patch = new THREE.Mesh(new THREE.CircleGeometry(0.014, 24), rubber);
      patch.position.set(inner > 0 ? e.l : e.r, SOLE + d.collar * 0.7, zPatch);
      patch.rotation.y = inner > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(patch);
    }
  } else {
    // 1460: piele lucioasa, bot bombat si rotund, talpa groasa cu cusatura galbena, bucla in spate
    // bocancul urca pana putin peste glezna (ca un 1460), si cu pantaloni scurti si cu blugi
    void high;
    const collar = f.ankle * 1.9;
    const d: Design = { wall: 0.006, square: 2.15, collar, toeBox: 0.046, toeRound: 0.42 };
    const SOLE = 0.026;
    const leather = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.05, side: THREE.DoubleSide });
    const sole = new THREE.MeshStandardMaterial({ color: "#17130f", roughness: 0.85 });
    const stitch = new THREE.MeshStandardMaterial({ color: "#e6c43a", roughness: 0.6 });
    const upper = lastSurface(f, d, 0, leather, () => true, mouth);
    upper.position.y = SOLE;
    g.add(upper);
    // gulerul captusit, mai gros, ca la Martens
    g.add(collarRim(upper.rim, SOLE, 0.007, leather));
    const outline = soleShape(f, d, 0.006);
    g.add(slab(outline, SOLE, sole));
    g.add(ring(soleShape(f, d, 0.0052), SOLE + 0.0015, 0.0021, stitch));
    // santul de pe marginea talpii
    g.add(ring(soleShape(f, d, 0.0068), SOLE * 0.4, 0.001, new THREE.MeshStandardMaterial({ color: "#0b0907", roughness: 0.9 })));
    g.add(laces(f, d, SOLE, throat + 0.006, f.front * 0.5, 5, new THREE.MeshStandardMaterial({ color: "#110e0b", roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: "#86857f", metalness: 0.75, roughness: 0.35 })));
    // bucla din spate, galbena, la gura pantofului
    if (!covered) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.0026, 6, 14, Math.PI), stitch);
      // punctul cel mai din spate al bordurii
      const rear = upper.rim.reduce((a, p) => (p.z < a.z ? p : a), upper.rim[0] ?? new THREE.Vector3());
      loop.position.set(rear.x, SOLE + rear.y + 0.006, rear.z - 0.006);
      loop.rotation.y = Math.PI / 2;
      g.add(loop);
    }
  }
  return g;
}
