"use client";
// semnele lasate de cei disparuti: scris pe pereti, biletele si dosare pe jos, zgarieturi pe dinauntrul ascunzatorilor;
// si felinarul din ultima noapte, cand cade din mana lui
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { useT } from "@/lib/i18n/client";
import { KIND } from "../level/kinds";
import { SPOTS } from "../level/level";
import { SoloModel } from "../level/models";
import type { Chapter } from "../story";
import Halo from "../level/halo";

const FONT = "/fonts/Caveat.ttf";

// scrisul de pe pereti: cu mana, putin stramb; se vede doar cand il lumineaza ceva
function WallText({ text, at, yaw, size = 0.28, color = "#7a1612" }: { text: string; at: [number, number, number]; yaw: number; size?: number; color?: string }) {
  const tilt = useMemo(() => ((at[0] * 13.1 + at[2] * 7.7) % 0.12) - 0.06, [at]);
  return (
    <Text font={FONT} position={at} rotation={[0, yaw, tilt]} fontSize={size} lineHeight={1.05} anchorX="center" anchorY="middle" textAlign="center" maxWidth={2.6}>
      {text}
      <meshStandardMaterial color={color} roughness={0.9} transparent opacity={0.92} />
    </Text>
  );
}

// o foaie de hartie pe jos sau pe o mobila; un dosar e mai gros, de carton
function Paper({ at, yaw, file }: { at: [number, number, number]; yaw: number; file: boolean }) {
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      {file ? (
        <>
          <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.32, 0.024, 0.24]} />
            <meshStandardMaterial color="#c9a76a" roughness={0.85} />
          </mesh>
          {/* eticheta rosie de pe coperta */}
          <mesh position={[0.06, 0.025, -0.05]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.12, 0.04]} />
            <meshStandardMaterial color="#8a1f1a" roughness={0.8} />
          </mesh>
        </>
      ) : (
        <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0.08]} receiveShadow>
          <planeGeometry args={[0.21, 0.28]} />
          <meshStandardMaterial color="#e2dccd" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
      )}
      {/* o lumina foarte slaba, cat sa le gasesti pe intuneric */}
      <Halo position={[0, 0.08, 0]} color="#ffe2b0" size={0.55} opacity={0.3} />
    </group>
  );
}

// zgarieturi pe usa unei ascunzatori, pe dinauntru si pe dinafara
function Scratches({ spotId }: { spotId: string }) {
  const spot = SPOTS.find((s) => s.id === spotId);
  const lines = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        x: -0.18 + (i % 5) * 0.09 + ((i * 37) % 7) * 0.006,
        y: 0.85 + ((i * 53) % 11) * 0.05,
        len: 0.12 + ((i * 29) % 5) * 0.04,
        rot: 0.2 + ((i * 17) % 7) * 0.08,
      })),
    [],
  );
  if (!spot) return null;
  const hit = KIND[spot.kind].hitbox;
  const front = hit.position[2] + hit.size[2] / 2;
  return (
    <group position={spot.position} rotation={[0, spot.rotationY, 0]}>
      {[front + 0.006, front - 0.05].map((z) =>
        lines.map((l, i) => (
          <mesh key={`${z}-${i}`} position={[l.x, l.y, z]} rotation={[0, 0, l.rot]}>
            <planeGeometry args={[0.008, l.len]} />
            <meshStandardMaterial color="#d8d0c0" roughness={0.6} side={THREE.DoubleSide} transparent opacity={0.75} />
          </mesh>
        )),
      )}
    </group>
  );
}

export function Signs({ chapter }: { chapter: Chapter }) {
  const t = useT();
  return (
    <>
      {chapter.signs.map((s) =>
        s.kind === "wall" && s.at ? (
          <WallText key={s.id} text={t(s.text)} at={s.at} yaw={s.yaw ?? 0} size={s.size} color={s.color} />
        ) : (s.kind === "note" || s.kind === "file") && s.at ? (
          <Paper key={s.id} at={s.at} yaw={s.yaw ?? 0} file={s.kind === "file"} />
        ) : s.kind === "scratch" && s.spot ? (
          <Scratches key={s.id} spotId={s.spot} />
        ) : null,
      )}
    </>
  );
}

// felinarul de alama, cazut pe jos langa el; luceste cald
export function DroppedLantern({ at }: { at: { current: { x: number; z: number; on: boolean } } }) {
  const g = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.visible = at.current.on;
    g.current.position.set(at.current.x, 0, at.current.z);
    if (light.current) light.current.intensity = 1.2 + Math.sin(clock.elapsedTime * 7) * 0.25;
  });
  return (
    <group ref={g} visible={false}>
      <group rotation={[0, 0, Math.PI / 2.3]} position={[0, 0.1, 0]}>
        <SoloModel k="oilLamp" height={0.42} />
      </group>
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.52, 40]} />
        <meshBasicMaterial color="#ffb347" transparent opacity={0.35} toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[0, 0.35, 0]} intensity={1.2} distance={4} color="#ffb347" />
    </group>
  );
}
