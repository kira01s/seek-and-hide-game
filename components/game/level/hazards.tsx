"use client";
// lucruri de pe jos care fac zgomot cand calci pe ele: cioburi, scanduri care scartaie, crenguțe
// stau pe drumurile pe care se merge des (intre punctele de drum), mereu in aceleasi locuri pentru o locatie
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { crack, creak, snap } from "../audio";
import { SPOTS, collide, entryPoint, level } from "./level";
import type { T } from "@/lib/i18n";

export type HazardKind = "glass" | "board" | "twigs" | "bottles";
export type Hazard = { x: number; z: number; kind: HazardKind; rot: number };

const PER_MAP = 4;
// cand ai calcat pe el ultima data (sa nu sune la fiecare cadru)
const lastStep = new Map<number, number>();

// acelasi "aleator" pentru aceeasi locatie
function seeded(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h >>> 0) % 10000) / 10000;
  };
}

function kindsFor(mapId: string): HazardKind[] {
  if (mapId === "padure") return ["twigs"];
  if (mapId === "casa") return ["board", "glass"];
  if (mapId === "acasa") return ["board"];
  return ["glass", "board"];
}

let cache: { mapId: string; list: Hazard[] } | null = null;

export function hazards(): Hazard[] {
  const map = level.map;
  if (cache?.mapId === map.id) return cache.list;
  const rand = seeded(map.id);
  const kinds = kindsFor(map.id);
  const list: Hazard[] = [];
  const nodes = map.nodes;
  for (let tries = 0; list.length < PER_MAP && tries < 300; tries++) {
    const i = Math.floor(rand() * nodes.length);
    const links = level.links[i];
    if (!links?.length) continue;
    const j = links[Math.floor(rand() * links.length)];
    const t = 0.3 + rand() * 0.4;
    // pe drumul dintre doua puncte, putin intr-o parte
    const x = nodes[i][0] + (nodes[j][0] - nodes[i][0]) * t + (rand() - 0.5) * 0.4;
    const z = nodes[i][1] + (nodes[j][1] - nodes[i][1]) * t + (rand() - 0.5) * 0.4;
    const [cx, cz] = collide(x, z, 0.3);
    if (Math.hypot(cx - x, cz - z) > 0.01) continue;
    // nu chiar in fata unei ascunzatori, nu la start, nu unul peste altul
    if (SPOTS.some((s) => {
      const [ex, ez] = entryPoint(s);
      return Math.hypot(ex - x, ez - z) < 1.2;
    }))
      continue;
    if (Math.hypot(x - map.start[0], z - map.start[1]) < 2.5) continue;
    if (list.some((h) => Math.hypot(h.x - x, h.z - z) < 1.8)) continue;
    list.push({ x, z, kind: kinds[Math.floor(rand() * kinds.length)], rot: rand() * Math.PI });
  }
  cache = { mapId: map.id, list };
  return list;
}

// a calcat cineva pe ceva? intoarce ce si unde (o data la 1.5 s pentru acelasi lucru)
export function stepOn(x: number, z: number, t: number): Hazard | null {
  const list = [...hazards(), ...traps];
  for (let i = 0; i < list.length; i++) {
    const h = list[i];
    if (Math.hypot(h.x - x, h.z - z) > 0.38) continue;
    if (t - (lastStep.get(i) ?? -10) < 1.5) return null;
    lastStep.set(i, t);
    return h;
  }
  return null;
}

// capcanele Paznicului: sticle puse in fata ascunzatorii tale preferate (cate una, doua pe runda)
export const traps: Hazard[] = [];
const MAX_TRAPS = 1;

export function addTrap(x: number, z: number) {
  if (traps.length >= MAX_TRAPS) traps.shift();
  traps.push({ x, z, kind: "bottles", rot: Math.random() * Math.PI });
}

export function resetHazards() {
  lastStep.clear();
  traps.length = 0;
}

export const HAZARD_NAME: Record<HazardKind, T> = {
  glass: { en: "You stepped on broken glass!", ro: "Ai călcat pe cioburi!" },
  board: { en: "A floorboard creaked under your foot!", ro: "Scândura a scârțâit sub tine!" },
  twigs: { en: "Twigs snapped under your feet!", ro: "Crengile au trosnit sub tine!" },
  bottles: { en: "You knocked over a row of bottles! It was a trap.", ro: "Ai dărâmat sticlele! E o capcană." },
};

function Glass({ rot }: { rot: number }) {
  const shards = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const a = rot + i * 0.9;
        const r = 0.05 + (i % 3) * 0.06;
        return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.04 + (i % 2) * 0.03, a };
      }),
    [rot],
  );
  return (
    <>
      {shards.map((p, i) => (
        <mesh key={i} position={[p.x, 0.006, p.z]} rotation={[-Math.PI / 2, 0, p.a]}>
          <circleGeometry args={[p.s, 3]} />
          <meshStandardMaterial color="#c8d8dc" roughness={0.05} metalness={0.6} transparent opacity={0.75} />
        </mesh>
      ))}
    </>
  );
}

function Board({ rot }: { rot: number }) {
  return (
    <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, rot]} receiveShadow>
      <planeGeometry args={[0.22, 0.9]} />
      <meshStandardMaterial color="#6b5440" roughness={0.9} />
    </mesh>
  );
}

function Twigs({ rot }: { rot: number }) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[(i - 2) * 0.05, 0.015, (i % 2) * 0.06]} rotation={[0, rot + i * 0.7, Math.PI / 2]}>
          <cylinderGeometry args={[0.01, 0.014, 0.45, 5]} />
          <meshStandardMaterial color="#3b2c1e" roughness={1} />
        </mesh>
      ))}
    </>
  );
}

function Bottles() {
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.7) * 0.12, 0.12, Math.sin(i * 1.7) * 0.12]} castShadow>
          <cylinderGeometry args={[0.035, 0.04, 0.24, 10]} />
          <meshStandardMaterial color={i % 2 ? "#2f5a3a" : "#5a3a1e"} roughness={0.15} metalness={0.2} transparent opacity={0.85} />
        </mesh>
      ))}
    </>
  );
}

// locurile capcanelor: puse in timpul jocului, deci pozitia se citeste la fiecare cadru
function TrapSlot({ index }: { index: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!g.current) return;
    const trap = traps[index];
    g.current.visible = Boolean(trap);
    if (trap) g.current.position.set(trap.x, 0, trap.z);
  });
  return (
    <group ref={g} visible={false}>
      <Bottles />
    </group>
  );
}

export function Hazards() {
  const list = hazards();
  return (
    <>
      {Array.from({ length: MAX_TRAPS }, (_, i) => (
        <TrapSlot key={`trap${i}`} index={i} />
      ))}
      {list.map((h, i) => (
        <group key={i} position={[h.x, 0, h.z]}>
          {h.kind === "glass" ? <Glass rot={h.rot} /> : h.kind === "board" ? <Board rot={h.rot} /> : <Twigs rot={h.rot} />}
        </group>
      ))}
    </>
  );
}

// sunetul: geam care se sparge, lemn care scartaie, crengi care trosnesc
export function hazardSound(h: Hazard, loud: number) {
  if (h.kind === "glass" || h.kind === "bottles") crack(h.x, h.z, h.kind === "bottles" ? Math.max(0.8, loud) : loud);
  else if (h.kind === "twigs") snap(h.x, h.z, loud);
  else creak(h.x, h.z, loud);
}
