"use client";
// ce e nou cand te ascunzi: obiectele in care te transformi, cheia, usa de scapare
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Mat } from "../level/materials";
import type { T } from "@/lib/i18n";
import { level, planPath, pathLength, roomAt } from "../level/level";
import Halo from "../level/halo";

// in ce te poti transforma, pe locatie: lucruri care chiar ar sta pe jos acolo
export type Disguise = "vase" | "chair" | "box" | "plant" | "laundry" | "bin" | "cone" | "stump" | "rock" | "barrel";

export const DISGUISES: Record<string, Disguise[]> = {
  casa: ["vase", "chair", "box"],
  acasa: ["plant", "laundry", "box"],
  scoala: ["bin", "cone", "box"],
  padure: ["stump", "rock", "plant"],
  restaurant: ["barrel", "bin", "plant"],
};

export const DISGUISE_NAME: Record<Disguise, T> = {
  vase: { en: "a vase", ro: "o vază" },
  chair: { en: "a chair", ro: "un scaun" },
  box: { en: "a box", ro: "o cutie" },
  plant: { en: "a potted plant", ro: "un ghiveci" },
  laundry: { en: "a laundry basket", ro: "un coș de rufe" },
  bin: { en: "a trash can", ro: "un coș de gunoi" },
  cone: { en: "a traffic cone", ro: "un con de trafic" },
  stump: { en: "a stump", ro: "o buturugă" },
  rock: { en: "a rock", ro: "o piatră" },
  barrel: { en: "a barrel", ro: "un butoi" },
};

// de cate ori te poti transforma intr-o runda
export const DISGUISE_USES = 3;

// obiectul de pe jos care esti tu (razele de lumina nu se opresc in el: lumineaza "obiectul")
export function DisguiseModel({ kind }: { kind: Disguise }) {
  const cover = { cover: true };
  if (kind === "vase")
    return (
      <mesh position={[0, 0.35, 0]} castShadow userData={cover}>
        <cylinderGeometry args={[0.16, 0.24, 0.7, 16]} />
        <meshStandardMaterial color="#8a5a3a" roughness={0.5} />
      </mesh>
    );
  if (kind === "chair")
    return (
      <group userData={cover}>
        <mesh position={[0, 0.45, 0]} castShadow userData={cover}>
          <boxGeometry args={[0.5, 0.06, 0.5]} />
          <Mat k="wood" color="#7a5a40" size={[0.5, 0.5]} />
        </mesh>
        <mesh position={[0, 0.8, -0.22]} castShadow userData={cover}>
          <boxGeometry args={[0.5, 0.65, 0.05]} />
          <Mat k="wood" color="#7a5a40" size={[0.5, 0.65]} />
        </mesh>
        <mesh position={[0, 0.22, 0]} userData={cover}>
          <boxGeometry args={[0.44, 0.44, 0.44]} />
          <meshStandardMaterial color="#2a1f17" />
        </mesh>
      </group>
    );
  if (kind === "plant")
    return (
      <group userData={cover}>
        <mesh position={[0, 0.2, 0]} castShadow userData={cover}>
          <cylinderGeometry args={[0.22, 0.17, 0.4, 14]} />
          <meshStandardMaterial color="#7a4a32" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.65, 0]} castShadow userData={cover}>
          <icosahedronGeometry args={[0.4, 1]} />
          <Mat k="leaves" color="#3c5a34" size={[1.2, 1.2]} />
        </mesh>
      </group>
    );
  if (kind === "laundry")
    return (
      <mesh position={[0, 0.3, 0]} castShadow userData={cover}>
        <cylinderGeometry args={[0.3, 0.26, 0.6, 16]} />
        <Mat k="fabric" color="#b8a888" size={[1.8, 0.6]} />
      </mesh>
    );
  if (kind === "bin")
    return (
      <mesh position={[0, 0.38, 0]} castShadow userData={cover}>
        <cylinderGeometry args={[0.26, 0.22, 0.76, 16]} />
        <Mat k="metal" color="#7a8a86" size={[1.6, 0.8]} metalness={0.3} />
      </mesh>
    );
  if (kind === "cone")
    return (
      <mesh position={[0, 0.36, 0]} castShadow userData={cover}>
        <coneGeometry args={[0.28, 0.72, 16]} />
        <meshStandardMaterial color="#d8541e" roughness={0.6} />
      </mesh>
    );
  if (kind === "stump")
    return (
      <mesh position={[0, 0.3, 0]} castShadow userData={cover}>
        <cylinderGeometry args={[0.32, 0.4, 0.6, 14]} />
        <Mat k="bark" color="#8a7a68" size={[2.2, 0.6]} />
      </mesh>
    );
  if (kind === "rock")
    return (
      <mesh position={[0, 0.3, 0]} scale={[1, 0.7, 0.9]} castShadow userData={cover}>
        <sphereGeometry args={[0.45, 14, 10]} />
        <Mat k="concrete" color="#7a7a74" size={[2, 1]} />
      </mesh>
    );
  if (kind === "barrel")
    return (
      <mesh position={[0, 0.42, 0]} castShadow userData={cover}>
        <cylinderGeometry args={[0.3, 0.3, 0.84, 16]} />
        <Mat k="wood" color="#6b4e36" size={[1.9, 0.84]} />
      </mesh>
    );
  return (
    <mesh position={[0, 0.42, 0]} castShadow userData={cover}>
      <boxGeometry args={[0.85, 0.84, 0.85]} />
      <meshStandardMaterial color="#6b5236" roughness={0.95} />
    </mesh>
  );
}

// cheia de la usa de intrare: undeva departe, in fundul casei
export function pickKeySpot(): [number, number] {
  const map = level.map;
  const [sx, sz] = map.start;
  const far = map.nodes
    .map((n) => ({ n, d: pathLength(sx, sz, planPath(sx, sz, n[0], n[1])) }))
    .filter((x) => x.d > 9)
    .sort(() => Math.random() - 0.5);
  const pick = far[0]?.n ?? map.nodes[map.nodes.length - 1];
  // putin langa punctul de drum, ca sa nu stea chiar in mijlocul drumului
  return [pick[0] + (Math.random() - 0.5) * 0.6, pick[1] + (Math.random() - 0.5) * 0.6];
}

// usa pe unde ai intrat: in spatele startului, spre unde numara Paznicul
export function exitDoor(): [number, number] {
  const [sx, sz] = level.map.start;
  const yaw = level.map.countYaw;
  return [sx - Math.sin(yaw) * 0.9, sz - Math.cos(yaw) * 0.9];
}

// cheia: sclipeste slab in intuneric, cat s-o observi daca treci pe langa
export function KeyModel({ at, taken }: { at: { current: [number, number] | null }; taken: { current: boolean } }) {
  const holder = useRef<THREE.Group>(null);
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = group.current;
    if (!g || !holder.current) return;
    holder.current.visible = Boolean(at.current) && !taken.current;
    if (at.current) holder.current.position.set(at.current[0], 0, at.current[1]);
    g.rotation.y = clock.elapsedTime * 0.8;
    g.position.y = 0.06 + Math.sin(clock.elapsedTime * 2) * 0.01;
  });
  const gold = <meshStandardMaterial color="#d8b04a" metalness={0.9} roughness={0.25} emissive="#5a4410" emissiveIntensity={0.6} />;
  return (
    <group ref={holder} visible={false}>
      <group ref={group}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.04, 0.012, 8, 16]} />
          {gold}
        </mesh>
        <mesh position={[0.09, 0, 0]}>
          <boxGeometry args={[0.12, 0.014, 0.014]} />
          {gold}
        </mesh>
        <mesh position={[0.13, 0, 0.015]}>
          <boxGeometry args={[0.02, 0.014, 0.03]} />
          {gold}
        </mesh>
      </group>
      <Halo position={[0, 0.12, 0]} color="#ffd98a" size={0.6} />
    </group>
  );
}

// cercul de la usa: apare doar cand ai cheia
export function ExitMarker({ at, show }: { at: [number, number]; show: { current: boolean } }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ring.current) return;
    ring.current.visible = show.current;
    (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(clock.elapsedTime * 3) * 0.12;
  });
  return (
    <mesh ref={ring} position={[at[0], 0.02, at[1]]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
      <ringGeometry args={[0.45, 0.52, 40]} />
      <meshBasicMaterial color="#d8b04a" transparent opacity={0.3} toneMapped={false} />
    </mesh>
  );
}

// locuri departe de intrare si departe unele de altele (pentru sigurante, cusca)
export function pickFar(count: number, minFromStart = 7, apart = 4): [number, number][] {
  const map = level.map;
  const [sx, sz] = map.start;
  const options = map.nodes
    .filter((n) => !map.office || roomAt(n[0], n[1])?.id !== map.office.room)
    // nici chiar in fata usii lui: acolo E trebuie sa fie pentru usa
    .filter((n) => !level.door || Math.hypot(n[0] - level.door.x, n[1] - level.door.z) > 2)
    .map((n) => ({ n, d: pathLength(sx, sz, planPath(sx, sz, n[0], n[1])) }))
    .filter((x) => x.d > minFromStart)
    .sort(() => Math.random() - 0.5);
  const out: [number, number][] = [];
  for (const { n } of options) {
    if (out.length >= count) break;
    if (out.some(([x, z]) => Math.hypot(x - n[0], z - n[1]) < apart)) continue;
    out.push([n[0] + (Math.random() - 0.5) * 0.5, n[1] + (Math.random() - 0.5) * 0.5]);
  }
  return out;
}

// cate locuri pentru obiecte: intai departe de intrare si unele de altele, apoi, daca nu ajung, mai aproape
// avoid: locuri langa care nu punem nimic (iesirile: n-ar avea farmec sa gasesti piesa chiar acolo unde o duci)
export function pickMany(count: number, avoid: [number, number][] = []): [number, number][] {
  const ok = (p: [number, number]) => avoid.every(([x, z]) => Math.hypot(x - p[0], z - p[1]) > 3);
  const out = pickFar(count * 2, 5, 3).filter(ok).slice(0, count);
  for (const [min, apart] of [[3, 1.8], [1, 1]] as const) {
    if (out.length >= count) break;
    for (const p of pickFar(count * 3, min, apart)) {
      if (out.length >= count) break;
      if (ok(p) && out.every(([x, z]) => Math.hypot(x - p[0], z - p[1]) > apart)) out.push(p);
    }
  }
  return out;
}

// mijlocul fiecarei usi dintre camere (acolo pune Paznicul capcanele pentru urs)
export function doorPoints(): [number, number][] {
  const out: [number, number][] = [];
  for (const room of level.map.rooms) {
    if (room.outdoor) continue;
    const [x0, z0, x1, z1] = room.rect;
    for (const d of room.doors ?? []) {
      out.push(d.side === "n" ? [d.at, z0] : d.side === "s" ? [d.at, z1] : d.side === "w" ? [x0, d.at] : [x1, d.at]);
    }
  }
  return out;
}

// o siguranta veche, de portelan, cu un capat de cupru care luceste
export function FuseModel({ at, taken }: { at: { current: [number, number] | null }; taken: { current: boolean } }) {
  const holder = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const h = holder.current;
    if (!h) return;
    h.visible = Boolean(at.current) && !taken.current;
    if (at.current) h.position.set(at.current[0], 0.07 + Math.sin(clock.elapsedTime * 2.4) * 0.01, at.current[1]);
    h.rotation.y = clock.elapsedTime * 0.6;
  });
  return (
    <group ref={holder} visible={false}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 0.12, 12]} />
        <meshStandardMaterial color="#e8e2d4" roughness={0.3} />
      </mesh>
      {[-0.07, 0.07].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 0.03, 10]} />
          <meshStandardMaterial color="#c87a3a" metalness={0.9} roughness={0.2} emissive="#5a2a0a" emissiveIntensity={0.5} />
        </mesh>
      ))}
      <Halo position={[0, 0.1, 0]} color="#ffb070" size={0.55} />
    </group>
  );
}

// unde sta tabloul: pe peretele cu usa de iesire, langa toc, cu fata spre camera (inainte plutea in mijlocul
// holului, la 0,7 m de punctul din fata usii). Afara, fara perete (padurea), sta pe un stalp
function fuseBoxSpot() {
  const [sx, sz] = level.map.start;
  const yaw = level.map.countYaw;
  const dx = -Math.sin(yaw);
  const dz = -Math.cos(yaw);
  const outdoor = Boolean(roomAt(sx, sz)?.outdoor);
  let d = 0.9;
  while (d < 8 && roomAt(sx + dx * d, sz + dz * d)) d += 0.05;
  // fata peretelui (peretele are 0,2 m, cu mijlocul pe marginea camerei), apoi jumatate din grosimea cutiei
  const back = outdoor ? 0.6 : 0.1 + 0.05;
  // langa usa (cea dubla a restaurantului are 2 m), nu in golul ei
  const side = 1.5;
  return {
    x: sx + dx * (d - back) + dz * side,
    z: sz + dz * (d - back) - dx * side,
    rot: Math.atan2(-dx, -dz),
    post: outdoor,
  };
}

// tabloul electric de langa usa: cate un bec pentru fiecare siguranta pusa
export function FuseBox({ placed, count }: { at?: [number, number]; placed: { current: number }; count: number }) {
  const bulbs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    bulbs.current.forEach((b, i) => {
      if (!b) return;
      (b.material as THREE.MeshBasicMaterial).color.set(i < placed.current ? "#3ad06a" : "#3a0a0a");
    });
  });
  const spot = useMemo(() => fuseBoxSpot(), []);
  return (
    <group position={[spot.x, 1.3, spot.z]} rotation={[0, spot.rot, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.35, 0.45, 0.08]} />
        <meshStandardMaterial color="#3a3f3c" metalness={0.5} roughness={0.5} />
      </mesh>
      {spot.post && (
        <mesh position={[0, -0.55, -0.1]} castShadow>
          <boxGeometry args={[0.12, 1.6, 0.12]} />
          <Mat k="wood" color="#5d4a3a" size={[0.2, 1.6]} />
        </mesh>
      )}
      {Array.from({ length: count }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            bulbs.current[i] = m;
          }}
          position={[(i - (count - 1) / 2) * 0.09, 0.12, 0.05]}
        >
          <sphereGeometry args={[0.025, 10, 10]} />
          <meshBasicMaterial color="#3a0a0a" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

// unde ii duce Paznicul pe cei prinsi: un cerc rosu pe podea, cu lanturi
export function CageMarker({ at }: { at: { current: [number, number] | null } }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.visible = Boolean(at.current);
    if (at.current) g.current.position.set(at.current[0], 0, at.current[1]);
    const ring = g.current.children[0] as THREE.Mesh;
    (ring.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(clock.elapsedTime * 2) * 0.1;
  });
  return (
    <group ref={g} visible={false}>
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.7, 0.78, 40]} />
        <meshBasicMaterial color="#b0201a" transparent opacity={0.3} toneMapped={false} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.57) * 0.7, 1.2, Math.sin(i * 1.57) * 0.7]}>
          <cylinderGeometry args={[0.012, 0.012, 2.4, 6]} />
          <meshStandardMaterial color="#2a2a28" metalness={0.8} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}
