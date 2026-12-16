"use client";
// ce s-a adaugat peste runda de baza, luat din alte jocuri:
// camerele de supraveghere (Five Nights at Freddy's), telefonul la politie (Friday the 13th),
// ascunzatorile batute in cuie de la o noapte la alta (Granny) si Paznicul noptii, cu felul lui de a vana (Phasmophobia)
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { T } from "@/lib/i18n";
import { KIND } from "../level/kinds";
import { spotById, toWorld } from "../level/level";
import type { GameMap } from "../level/types";
import type { WatchmanId } from "../story";
import Halo from "../level/halo";

// dupa ce suni, cat stai ascuns pana vine politia
export const POLICE_TIME = 45;
// cat dureaza sa formezi numarul (nu te misti, si se aude)
export const DIAL_TIME = 5;
// cate secunde tine bateria camerei tale la monitor (aceeasi baterie ca vederea de noapte)
export const CAM_DRAIN = 45;
// prin crapatura: lumina lui pe ascunzatoarea ta te tradeaza de atatea ori mai repede
export const PEEK_RISK = 3;
// cat de aproape trebuie sa fie ca sa-ti auda inima, cand nu-ti tii respiratia
export const HEART_RANGE = 3.2;
// cat dureaza sa fortezi usa camerei lui (nemiscat, si se aude)
export const FORCE_TIME = 3.5;

type Where = { current: [number, number] | null };

// camerele de supraveghere: cate una in coltul celor mai mari camere de pe harta, cu ochiul spre mijlocul ei
export type SecurityCam = { pos: [number, number, number]; look: [number, number, number]; name: T };
const camCache = new Map<string, SecurityCam[]>();
export function securityCams(map: GameMap): SecurityCam[] {
  const cached = camCache.get(map.id);
  if (cached) return cached;
  const cams = map.rooms
    .filter((r) => r.id !== map.office?.room)
    .sort((a, b) => (b.rect[2] - b.rect[0]) * (b.rect[3] - b.rect[1]) - (a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1]))
    .slice(0, 3)
    .map((room) => {
      const [x0, z0, x1, z1] = room.rect;
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      // coltul cel mai departe de intrarea in casa: vezi camera pe lung
      const corners: [number, number][] = [
        [x0 + 0.3, z0 + 0.3],
        [x1 - 0.3, z0 + 0.3],
        [x0 + 0.3, z1 - 0.3],
        [x1 - 0.3, z1 - 0.3],
      ];
      const [px, pz] = corners.reduce((a, c) => (Math.hypot(c[0] - map.start[0], c[1] - map.start[1]) > Math.hypot(a[0] - map.start[0], a[1] - map.start[1]) ? c : a));
      const y = room.outdoor ? 3.2 : (room.height ?? 2.8) - 0.25;
      return { pos: [px, y, pz] as [number, number, number], look: [cx, 0.5, cz] as [number, number, number], name: room.name };
    });
  camCache.set(map.id, cams);
  return cams;
}

// regulile fiecarui Paznic, peste dificultate
export const WATCHMAN_RULES: Record<WatchmanId, { pace: number; hearing: number; farSight: number; skipWater: boolean; look: number }> = {
  // aude tot, dar merge incet
  walter: { pace: 0.9, hearing: 1.35, farSight: 1, skipWater: false, look: 1 },
  // rapida, dar nu vede departe
  emily: { pace: 1.15, hearing: 1, farSight: 0.45, skipWater: false, look: 0.85 },
  // nu se apropie de apa; in rest cauta incet, cu grija
  jake: { pace: 1, hearing: 1, farSight: 1, skipWater: true, look: 1.35 },
};

// monitorul camerelor: o masa veche cu un televizor care palpaie albastru
export function Monitor({ at, rot = 0 }: { at: Where; rot?: number }) {
  const g = useRef<THREE.Group>(null);
  const screen = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.visible = Boolean(at.current);
    if (at.current) g.current.position.set(at.current[0], 0, at.current[1]);
    if (screen.current) screen.current.color.setHSL(0.55, 0.5, 0.35 + Math.sin(clock.elapsedTime * 23) * 0.04 + Math.random() * 0.03);
  });
  return (
    <group ref={g} visible={false} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.36, 0]} castShadow>
        <boxGeometry args={[0.7, 0.72, 0.45]} />
        <meshStandardMaterial color="#3a2c22" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.92, 0]} castShadow>
        <boxGeometry args={[0.46, 0.38, 0.4]} />
        <meshStandardMaterial color="#1c1c1a" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.93, 0.205]}>
        <planeGeometry args={[0.36, 0.27]} />
        <meshBasicMaterial ref={screen} color="#5c8fa8" toneMapped={false} />
      </mesh>
      <Halo position={[0, 0.93, 0.3]} color="#8fc6e6" size={1.1} opacity={0.35} />
    </group>
  );
}

// telefonul vechi, cu fir: de aici chemi politia
export function Phone({ at, used }: { at: Where; used: { current: boolean } }) {
  const g = useRef<THREE.Group>(null);
  const glow = useRef<THREE.SpriteMaterial>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.visible = Boolean(at.current);
    if (at.current) g.current.position.set(at.current[0], 0, at.current[1]);
    if (glow.current) glow.current.opacity = used.current ? 0 : 0.3 + Math.sin(clock.elapsedTime * 3) * 0.12;
  });
  return (
    <group ref={g} visible={false}>
      <mesh position={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.22, 0.8, 12]} />
        <meshStandardMaterial color="#2a2420" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <boxGeometry args={[0.22, 0.1, 0.2]} />
        <meshStandardMaterial color="#7a1c16" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.93, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.025, 0.18, 4, 8]} />
        <meshStandardMaterial color="#7a1c16" roughness={0.45} />
      </mesh>
      <Halo matRef={glow} position={[0, 0.95, 0]} color="#ffd9a0" size={0.7} />
    </group>
  );
}

// ascunzatorile batute in cuie: doua scanduri in cruce, in fata usii
export function Boards({ ids }: { ids: string[] }) {
  return (
    <>
      {ids.map((id) => {
        const spot = spotById(id);
        const k = KIND[spot.kind];
        const [x, y, z] = toWorld(spot, [k.entry[0] * 0.55, Math.min(0.95, Math.max(0.35, k.view[1] * 0.6)), k.entry[1] * 0.55]);
        return (
          <group key={id} position={[x, y, z]} rotation={[0, spot.rotationY, 0]}>
            {[0.6, -0.6].map((r) => (
              <mesh key={r} rotation={[0, 0, r]} castShadow>
                <boxGeometry args={[0.95, 0.12, 0.03]} />
                <meshStandardMaterial color="#6b5236" roughness={0.95} />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
}

// razele luminii lui trec prin contur (altfel nu te-ar mai vedea cat timp il vezi tu)
const noRaycast = () => undefined;

// ce iti arata lanterna cand o asculti: conturul lui, ca un jar, prin pereti
export function Glimpse({ at, on }: { at: { current: { x: number; z: number } }; on: boolean }) {
  const g = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.visible = on;
    g.current.position.set(at.current.x, 0, at.current.z);
    if (mat.current) mat.current.opacity = 0.45 + Math.sin(clock.elapsedTime * 6) * 0.15;
  });
  return (
    <group ref={g} visible={false} renderOrder={999}>
      <mesh position={[0, 1.0, 0]} renderOrder={999} raycast={noRaycast}>
        <capsuleGeometry args={[0.24, 1.3, 4, 12]} />
        <meshBasicMaterial ref={mat} color="#ff7a2a" transparent opacity={0.45} depthTest={false} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[0, 1.85, 0]} renderOrder={999} raycast={noRaycast}>
        <sphereGeometry args={[0.16, 12, 10]} />
        <meshBasicMaterial color="#ffb347" transparent opacity={0.6} depthTest={false} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}
