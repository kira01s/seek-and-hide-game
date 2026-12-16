"use client";
// ce poti arunca ca sa-l pacalesti: sticle, o lampa cu gaz, cutii de conserve. Le iei de pe jos (E) si le arunci (V).
// Unde cad, conteaza: sticla si lampa se sparg pe gresie, parchet sau de un perete (cioburi, o balta, lampa ia foc),
// dar in iarba sau in pamant doar se rostogolesc si raman intregi (le poti lua din nou). Cutia nu se sparge niciodata:
// zdrangane, sare de cateva ori si se opreste. Cu cat e mai tare zgomotul, cu atat il aude de mai departe.
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { create } from "zustand";
import { useFrame } from "@react-three/fiber";
import type { T } from "@/lib/i18n";
import { clearLine, collide, level, roomAt } from "../level/level";
import { glow } from "../level/halo";
import { clank, rustle, shatter, thud } from "../audio";

export type ThrowKind = "bottle" | "lamp" | "can";
export const THROW_NAME: Record<ThrowKind, T> = {
  bottle: { en: "bottle", ro: "sticla" },
  lamp: { en: "oil lamp", ro: "lampa cu gaz" },
  can: { en: "tin can", ro: "cutia de conserve" },
};

export const MAX_BOTTLES = 2;
const MIX: ThrowKind[] = ["bottle", "bottle", "lamp", "can", "bottle", "can"];
const SPEED = 9;
const GRAVITY = 9.8;
const SHARDS = 72;
const STAINS = 6;
const FIRES = 3;
const FIRE_TIME = 8;

type Lying = { kind: ThrowKind; x: number; z: number; taken: boolean; gone: boolean; tipped: boolean; rot: number };
const lying: Lying[] = [];
// ce zboara acum: slot = care obiect de pe jos e
const flight = { on: false, slot: -1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, bounces: 0, rolling: false, heard: false };
// unde a facut zgomot (citit si golit de HideWorld: acolo vine el), si de cat de departe se aude
const landed: { x: number; z: number; range: number }[] = [];

// cioburile, baltile si focul raman pe jos pana la runda urmatoare
type Shard = { on: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; rx: number; ry: number; spin: number; clear: boolean; rest: boolean; size: number };
const shards: Shard[] = Array.from({ length: SHARDS }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, spin: 0, clear: false, rest: true, size: 1 }));
const stains: { on: boolean; x: number; z: number; grow: number; size: number; oil: boolean }[] = Array.from({ length: STAINS }, () => ({ on: false, x: 0, z: 0, grow: 0, size: 0.3, oil: false }));
const fires: { on: boolean; x: number; z: number; left: number }[] = Array.from({ length: FIRES }, () => ({ on: false, x: 0, z: 0, left: 0 }));
// ce ramane din lampa: soclul de alama, care se rostogoleste putin
const bases: { on: boolean; x: number; z: number; rot: number }[] = Array.from({ length: FIRES }, () => ({ on: false, x: 0, z: 0, rot: 0 }));

export const useThrowStore = create<{ held: number; items: ThrowKind[]; set: (items: ThrowKind[]) => void }>((set) => ({
  held: 0,
  items: [],
  set: (items) => set({ items, held: items.length }),
}));
// ce ai in buzunar: indicii obiectelor de pe jos, in ordinea in care le-ai luat
const pocket: number[] = [];
const syncPocket = () => useThrowStore.getState().set(pocket.map((i) => lying[i].kind));

// pe ce cade: pe dur (gresie, parchet, beton) se sparge; pe moale (iarba, pamant) nu
function soft(x: number, z: number) {
  const r = roomAt(x, z);
  return !r || Boolean(r.outdoor) || r.floorMat === "grass" || r.floorMat === "forest";
}

// obiectele, pe jos, prin camere departe de intrare
export function resetBottles() {
  lying.length = 0;
  pocket.length = 0;
  flight.on = false;
  landed.length = 0;
  for (const p of [...shards, ...stains, ...fires, ...bases]) p.on = false;
  syncPocket();
  const [sx, sz] = level.map.start;
  const kinds = [...MIX].sort(() => Math.random() - 0.5);
  const nodes = level.map.nodes.filter(([x, z]) => Math.hypot(x - sx, z - sz) > 4).sort(() => Math.random() - 0.5);
  nodes.slice(0, kinds.length).forEach(([nx, nz], i) => {
    const [x, z] = collide(nx + (Math.random() - 0.5) * 1.2, nz + (Math.random() - 0.5) * 1.2, 0.25);
    lying.push({ kind: kinds[i], x, z, taken: false, gone: false, tipped: kinds[i] === "can" && Math.random() < 0.5, rot: Math.random() * Math.PI * 2 });
  });
}

export function bottleNear(x: number, z: number) {
  return lying.find((b) => !b.taken && !b.gone && Math.hypot(b.x - x, b.z - z) < 1) ?? null;
}

export function pickBottle(b: Lying) {
  if (pocket.length >= MAX_BOTTLES) return false;
  b.taken = true;
  pocket.push(lying.indexOf(b));
  syncPocket();
  return true;
}

// arunci din ochi, unde te uiti (primul luat pleaca primul)
export function throwBottle(x: number, y: number, z: number, yaw: number, pitch: number) {
  if (!pocket.length || flight.on) return false;
  const slot = pocket.shift()!;
  syncPocket();
  const up = pitch + 0.18;
  Object.assign(flight, {
    on: true,
    slot,
    x,
    y: y - 0.1,
    z,
    vx: -Math.sin(yaw) * Math.cos(up) * SPEED,
    vy: Math.sin(up) * SPEED,
    vz: -Math.cos(yaw) * Math.cos(up) * SPEED,
    bounces: 0,
    rolling: false,
    heard: false,
  });
  return true;
}

export function takeLanded() {
  return landed.splice(0);
}

function noise(x: number, z: number, range: number) {
  // doar prima lovitura conteaza pentru el; saltaturile de dupa sunt mai mici
  if (flight.heard) return;
  flight.heard = true;
  landed.push({ x, z, range });
}

// se sparge: cioburi in toate partile, o balta (vin sau gaz), iar lampa ia foc
function smash(kind: ThrowKind, x: number, y: number, z: number, vx: number, vz: number) {
  const [cx, cz] = collide(x, z, 0.1);
  shatter(cx, cz, kind === "lamp" ? 1 : 0.9);
  noise(cx, cz, 24);
  let n = kind === "lamp" ? 14 : 11;
  for (const s of shards) {
    if (s.on || n <= 0) continue;
    n--;
    const a = Math.random() * Math.PI * 2;
    const sp = 0.6 + Math.random() * 2.2;
    Object.assign(s, {
      on: true,
      rest: false,
      x: cx,
      y: Math.max(0.05, y),
      z: cz,
      vx: Math.cos(a) * sp + vx * 0.15,
      vy: 0.8 + Math.random() * 1.8,
      vz: Math.sin(a) * sp + vz * 0.15,
      rx: Math.random() * 6,
      ry: Math.random() * 6,
      spin: 6 + Math.random() * 14,
      clear: kind === "lamp",
      size: 0.6 + Math.random() * 0.9,
    });
  }
  // daca s-au terminat locurile, refolosim cele mai vechi cioburi
  if (n > 0) shards.slice(0, n).forEach((s) => Object.assign(s, { on: true, rest: false, x: cx, y: 0.2, z: cz, vx: Math.random() - 0.5, vy: 1, vz: Math.random() - 0.5 }));
  const st = stains.find((s) => !s.on) ?? stains[0];
  Object.assign(st, { on: true, x: cx, z: cz, grow: 0, size: kind === "lamp" ? 0.45 : 0.32 + Math.random() * 0.1, oil: kind === "lamp" });
  if (kind === "lamp") {
    const f = fires.find((p) => !p.on) ?? fires[0];
    Object.assign(f, { on: true, x: cx, z: cz, left: FIRE_TIME });
    const b = bases.find((p) => !p.on) ?? bases[0];
    const a = Math.random() * Math.PI * 2;
    const [bx, bz] = collide(cx + Math.cos(a) * 0.4, cz + Math.sin(a) * 0.4, 0.1);
    Object.assign(b, { on: true, x: bx, z: bz, rot: a });
  }
  const it = lying[flight.slot];
  if (it) it.gone = true;
  flight.on = false;
}

// s-a oprit intreg: ramane pe jos, culcat, si il poti lua iar
function rest() {
  const it = lying[flight.slot];
  flight.on = false;
  if (!it) return;
  const [x, z] = collide(flight.x, flight.z, 0.12);
  Object.assign(it, { x, z, taken: false, tipped: true, rot: Math.atan2(flight.vx, flight.vz) + Math.PI / 2 });
}

// a lovit podeaua: se sparge, sare sau se rostogoleste, dupa obiect si dupa ce e dedesubt
function hitFloor() {
  const it = lying[flight.slot];
  const kind = it?.kind ?? "bottle";
  const fall = -flight.vy;
  const speed = Math.hypot(flight.vx, flight.vz, flight.vy);
  const onSoft = soft(flight.x, flight.z);
  flight.y = 0.05;
  if (kind !== "can" && !onSoft && speed > 3.2) return smash(kind, flight.x, 0.05, flight.z, flight.vx, flight.vz);
  // sare: cutia zdrangane pe dur, orice face doar un "poc" in iarba
  if (fall > 0.9) {
    if (onSoft) {
      thud(flight.x, flight.z, Math.min(0.5, fall * 0.08));
      rustle(flight.x, flight.z, Math.min(0.3, fall * 0.05));
      noise(flight.x, flight.z, 8);
    } else if (kind === "can") {
      clank(flight.x, flight.z, Math.min(0.8, 0.2 + fall * 0.1));
      noise(flight.x, flight.z, 18);
    } else {
      thud(flight.x, flight.z, Math.min(0.6, fall * 0.1));
      noise(flight.x, flight.z, 12);
    }
    const keep = onSoft ? 0.18 : kind === "can" ? 0.45 : 0.3;
    flight.vy = fall * keep;
    flight.vx *= onSoft ? 0.35 : 0.65;
    flight.vz *= onSoft ? 0.35 : 0.65;
    flight.bounces++;
    return;
  }
  // nu mai sare: se rostogoleste pana se opreste
  flight.vy = 0;
  flight.rolling = true;
}

function GlassMat({ clear = false }: { clear?: boolean }) {
  return <meshStandardMaterial color={clear ? "#d8e4e0" : "#2f5a32"} roughness={0.15} metalness={0.1} transparent opacity={clear ? 0.6 : 0.85} />;
}

function BottleMesh() {
  return (
    <group>
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.035, 0.04, 0.2, 10]} />
        <GlassMat />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.012, 0.03, 0.09, 8]} />
        <GlassMat />
      </mesh>
    </group>
  );
}

// lampa cu gaz: rezervor si soclu de alama, sticla deasupra, toarta
function LampMesh() {
  const brass = <meshStandardMaterial color="#a8823e" metalness={0.8} roughness={0.35} />;
  return (
    <group>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.06, 0.07, 0.06, 14]} />
        {brass}
      </mesh>
      <mesh position={[0, 0.09, 0]}>
        <sphereGeometry args={[0.065, 14, 10]} />
        {brass}
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.035, 0.045, 0.14, 12]} />
        <GlassMat clear />
      </mesh>
      <mesh position={[0, 0.17, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.08, 0.006, 6, 16, Math.PI]} />
        {brass}
      </mesh>
    </group>
  );
}

function CanMesh() {
  return (
    <group>
      <mesh position={[0, 0.055, 0]}>
        <cylinderGeometry args={[0.038, 0.038, 0.11, 14]} />
        <meshStandardMaterial color="#b9bec2" metalness={0.85} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.055, 0]}>
        <cylinderGeometry args={[0.0385, 0.0385, 0.07, 14]} />
        <meshStandardMaterial color="#9a3a2a" metalness={0.2} roughness={0.6} />
      </mesh>
    </group>
  );
}

const noRaycast = () => {};
const MESH: Record<ThrowKind, () => React.ReactNode> = { bottle: BottleMesh, lamp: LampMesh, can: CanMesh };
// cat de jos sta centrul cand e culcat (cat de gros e obiectul)
const RADIUS: Record<ThrowKind, number> = { bottle: 0.04, lamp: 0.07, can: 0.038 };

export function Bottles() {
  const items = useRef<(THREE.Group | null)[]>([]);
  const flying = useRef<(THREE.Group | null)[]>([]);
  const shardRefs = useRef<(THREE.Mesh | null)[]>([]);
  const stainRefs = useRef<(THREE.Mesh | null)[]>([]);
  const fireRefs = useRef<(THREE.Group | null)[]>([]);
  const baseRefs = useRef<(THREE.Group | null)[]>([]);
  const glass = useMemo(
    () => ({
      green: new THREE.MeshStandardMaterial({ color: "#2f5a32", roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }),
      clear: new THREE.MeshStandardMaterial({ color: "#d8e4e0", roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.6 }),
    }),
    [],
  );
  const map = useMemo(() => glow(), []);
  // nimic de aici nu opreste razele (e luminat locul? te vede?): un ciob sau o flacara nu te ascund,
  // iar sprite-urile n-au voie sa fie lovite deloc de raze (three.js cere atunci o camera si da eroare)
  const root = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    root.current?.traverse((o) => {
      o.raycast = noRaycast;
    });
  });

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    lying.forEach((b, i) => {
      const g = items.current[i];
      if (!g) return;
      g.visible = !b.taken && !b.gone && !(flight.on && flight.slot === i);
      // culcat pe o parte (dupa ce a fost aruncat) sau in picioare
      g.position.set(b.x, b.tipped ? RADIUS[b.kind] : 0, b.z);
      g.rotation.set(b.tipped ? Math.PI / 2 : 0, b.rot, 0, "YXZ");
    });
    for (let i = 0; i < items.current.length; i++) if (i >= lying.length && items.current[i]) items.current[i]!.visible = false;

    // ce zboara: cativa pasi mici pe cadru, ca sa nu treaca prin pereti subtiri
    const kind = lying[flight.slot]?.kind;
    (["bottle", "lamp", "can"] as ThrowKind[]).forEach((k, i) => {
      const f = flying.current[i];
      if (f) f.visible = flight.on && kind === k;
    });
    if (flight.on && kind) {
      for (let k = 0; k < 3 && flight.on; k++) {
        const h = dt / 3;
        const nx = flight.x + flight.vx * h;
        const nz = flight.z + flight.vz * h;
        if (!flight.rolling) flight.vy -= GRAVITY * h;
        const ny = flight.y + flight.vy * h;
        // a lovit un perete: sticla se sparge de el, cutia ricoseaza
        if (!clearLine(flight.x, flight.z, nx, nz, 0.02) && ny < 2.6) {
          const across = Math.hypot(flight.vx, flight.vz);
          if (kind !== "can" && across > 3.5) {
            smash(kind, flight.x, flight.y, flight.z, -flight.vx, -flight.vz);
            break;
          }
          if (kind === "can") clank(flight.x, flight.z, Math.min(0.8, across * 0.1));
          else thud(flight.x, flight.z, Math.min(0.5, across * 0.08));
          noise(flight.x, flight.z, kind === "can" ? 16 : 10);
          flight.vx *= -0.3;
          flight.vz *= -0.3;
          continue;
        }
        [flight.x, flight.y, flight.z] = [nx, ny, nz];
        if (flight.rolling) {
          // se rostogoleste si incetineste (in iarba mult mai repede)
          const drag = soft(flight.x, flight.z) ? 5 : 1.6;
          const sp = Math.hypot(flight.vx, flight.vz);
          const slow = Math.max(0, sp - drag * h) / (sp || 1);
          flight.vx *= slow;
          flight.vz *= slow;
          flight.y = RADIUS[kind];
          if (sp < 0.08) rest();
        } else if (flight.y <= 0.05 && flight.vy < 0) hitFloor();
      }
      const f = flying.current[(["bottle", "lamp", "can"] as ThrowKind[]).indexOf(kind)];
      if (f && flight.on) {
        const sp = Math.hypot(flight.vx, flight.vz);
        flight.spin += dt * (flight.rolling ? sp / RADIUS[kind] : 14);
        f.position.set(flight.x, flight.y, flight.z);
        if (flight.rolling) f.rotation.set(Math.PI / 2, Math.atan2(flight.vx, flight.vz) + Math.PI / 2, flight.spin, "YXZ");
        else f.rotation.set(flight.spin, 0, flight.spin * 0.6);
      }
    }

    // cioburile zboara, sar o data si raman pe jos
    shards.forEach((s, i) => {
      const m = shardRefs.current[i];
      if (!m) return;
      m.visible = s.on;
      if (!s.on) return;
      if (!s.rest) {
        s.vy -= GRAVITY * dt;
        const nx = s.x + s.vx * dt;
        const nz = s.z + s.vz * dt;
        if (clearLine(s.x, s.z, nx, nz, 0.01)) {
          s.x = nx;
          s.z = nz;
        } else {
          s.vx *= -0.3;
          s.vz *= -0.3;
        }
        s.y += s.vy * dt;
        s.rx += s.spin * dt;
        s.ry += s.spin * 0.7 * dt;
        if (s.y <= 0.006) {
          s.y = 0.006;
          if (Math.abs(s.vy) > 1.2) {
            s.vy = -s.vy * 0.25;
            s.vx *= 0.4;
            s.vz *= 0.4;
          } else {
            // culcat pe podea, plat
            s.rest = true;
            s.rx = Math.PI / 2;
          }
        }
      }
      m.position.set(s.x, s.y, s.z);
      m.rotation.set(s.rx, s.ry, 0);
      m.scale.set(s.size, s.size * 0.25, s.size);
      m.material = s.clear ? glass.clear : glass.green;
    });

    // balta se intinde incet
    stains.forEach((s, i) => {
      const m = stainRefs.current[i];
      if (!m) return;
      m.visible = s.on;
      if (!s.on) return;
      s.grow = Math.min(1, s.grow + dt * 0.5);
      const r = s.size * (0.3 + 0.7 * Math.sqrt(s.grow));
      m.position.set(s.x, 0.012 + i * 0.001, s.z);
      m.scale.set(r, r * 0.8, 1);
      (m.material as THREE.MeshStandardMaterial).color.set(s.oil ? "#1a140c" : "#2a0d10");
    });

    // focul din gazul varsat: palpaie, apoi se stinge
    fires.forEach((f, i) => {
      const g = fireRefs.current[i];
      if (!g) return;
      if (f.on) f.left -= dt;
      if (f.on && f.left <= 0) f.on = false;
      g.visible = f.on;
      if (!f.on) return;
      const life = Math.min(1, f.left / 2) * Math.min(1, (FIRE_TIME - f.left) * 4);
      g.position.set(f.x, 0, f.z);
      g.children.forEach((c, k) => {
        const flick = 0.75 + 0.25 * Math.sin(t * (13 + k * 4) + k * 2) + 0.1 * Math.sin(t * 31 + k);
        c.scale.set((k ? 0.34 : 1.6) * life * flick, (k ? 0.75 : 1.6) * life * flick * (k ? 1 + 0.2 * Math.sin(t * 9 + k) : 1), 1);
      });
    });
    bases.forEach((b, i) => {
      const g = baseRefs.current[i];
      if (!g) return;
      g.visible = b.on;
      if (b.on) {
        g.position.set(b.x, 0.065, b.z);
        g.rotation.set(Math.PI / 2, b.rot, 0, "YXZ");
      }
    });
  });

  return (
    <group ref={root}>
      {MIX.map((_, i) => (
        <group key={i} ref={(g) => void (items.current[i] = g)} visible={false}>
          <LyingMesh slot={i} />
        </group>
      ))}
      {(["bottle", "lamp", "can"] as ThrowKind[]).map((k, i) => {
        const M = MESH[k];
        return (
          <group key={k} ref={(g) => void (flying.current[i] = g)} visible={false}>
            <M />
          </group>
        );
      })}
      {shards.map((_, i) => (
        <mesh key={i} ref={(m) => void (shardRefs.current[i] = m)} visible={false} material={glass.green}>
          <tetrahedronGeometry args={[0.045]} />
        </mesh>
      ))}
      {stains.map((_, i) => (
        <mesh key={i} ref={(m) => void (stainRefs.current[i] = m)} visible={false} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <circleGeometry args={[1, 20]} />
          <meshStandardMaterial color="#2a0d10" roughness={0.1} metalness={0.1} transparent opacity={0.8} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      ))}
      {fires.map((_, i) => (
        <group key={i} ref={(g) => void (fireRefs.current[i] = g)} visible={false}>
          {/* stralucirea de pe podea si trei limbi de foc (nu e o lumina adevarata: ar recompila toata scena) */}
          <sprite position={[0, 0.15, 0]} renderOrder={2} raycast={noRaycast}>
            <spriteMaterial map={map} color="#ff8a2a" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </sprite>
          {[-0.1, 0.0, 0.1, 0.03].map((x, k) => (
            <sprite key={k} position={[x, 0.28, (k - 1.5) * 0.06]} renderOrder={2} raycast={noRaycast}>
              <spriteMaterial map={map} color={k === 1 ? "#ffd27a" : "#ff6a1a"} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </sprite>
          ))}
        </group>
      ))}
      {bases.map((_, i) => (
        <group key={i} ref={(g) => void (baseRefs.current[i] = g)} visible={false}>
          <mesh>
            <cylinderGeometry args={[0.06, 0.07, 0.06, 14]} />
            <meshStandardMaterial color="#6a5228" metalness={0.8} roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// obiectul de pe jos: felul lui se alege la fiecare runda
function LyingMesh({ slot }: { slot: number }) {
  const shown = useRef<ThrowKind | null>(null);
  const parts = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const k = lying[slot]?.kind ?? null;
    if (k === shown.current) return;
    shown.current = k;
    (["bottle", "lamp", "can"] as ThrowKind[]).forEach((kind, i) => {
      const p = parts.current[i];
      if (p) p.visible = kind === k;
    });
  });
  return (
    <group>
      {(["bottle", "lamp", "can"] as ThrowKind[]).map((k, i) => {
        const M = MESH[k];
        return (
          <group key={k} ref={(p) => void (parts.current[i] = p)} visible={k === "bottle"}>
            <M />
          </group>
        );
      })}
    </group>
  );
}

