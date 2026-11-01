"use client";
// locatia desenata: camere, pereti, mobila, lumini, ascunzatori si lucrurile de pe jos
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { fxOf, spotObjects } from "./fx";
import { items } from "./items";
import { KIND } from "./kinds";
import { SPOTS, level } from "./level";
import { PIECES } from "./pieces";
import type { ItemKind, MapLight, Prop, Spot } from "./types";

function PropMesh({ p }: { p: Prop }) {
  const [w, h, d] = p.size;
  const material = p.glow ? (
    <meshBasicMaterial color={p.color} toneMapped={false} />
  ) : (
    <meshStandardMaterial color={p.color} roughness={p.rough ?? 0.85} metalness={p.metal ?? 0} />
  );
  const rotation: [number, number, number] = [p.tilt?.[0] ?? 0, p.rot ?? 0, p.tilt?.[1] ?? 0];
  return (
    <mesh position={p.at} rotation={rotation} scale={p.shape === "box" ? 1 : [1, 1, d / w]} castShadow={!p.glow} receiveShadow>
      {p.shape === "box" && <boxGeometry args={[w, h, d]} />}
      {p.shape === "cyl" && <cylinderGeometry args={[w / 2, w / 2, h, 12]} />}
      {p.shape === "cone" && <coneGeometry args={[w / 2, h, 10]} />}
      {material}
    </mesh>
  );
}

// sfera are inaltimea data separat: o turtim pe y
function Sphereish({ p }: { p: Prop }) {
  const [w, h, d] = p.size;
  return (
    <group position={p.at} rotation={[0, p.rot ?? 0, 0]} scale={[1, h / w, d / w]}>
      <mesh castShadow={!p.glow} receiveShadow>
        <sphereGeometry args={[w / 2, 14, 10]} />
        {p.glow ? (
          <meshBasicMaterial color={p.color} toneMapped={false} />
        ) : (
          <meshStandardMaterial color={p.color} roughness={p.rough ?? 0.9} metalness={p.metal ?? 0} />
        )}
      </mesh>
    </group>
  );
}

function FlickerLight({ light }: { light: MapLight }) {
  const ref = useRef<THREE.PointLight>(null);
  const next = useRef({ at: 0, until: 0 });
  useFrame(({ clock }) => {
    const l = ref.current;
    if (!l || !light.flicker) return;
    const t = clock.elapsedTime;
    if (t > next.current.at) {
      next.current.until = t + 0.05 + Math.random() * 0.25;
      next.current.at = t + 0.3 + Math.random() * 2.5;
    }
    l.intensity = t < next.current.until ? light.intensity * Math.random() * 0.3 : light.intensity;
  });
  return (
    <pointLight
      ref={ref}
      position={light.at}
      color={light.color}
      intensity={light.intensity}
      distance={light.distance}
      decay={light.decay ?? 1.6}
    />
  );
}

// ce poti lua de pe jos: arata la fel si cand il porti peste tine
export function ItemModel({ kind }: { kind: ItemKind }) {
  if (kind === "box")
    return (
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow userData={{ cover: true }}>
        <boxGeometry args={[0.85, 0.84, 0.85]} />
        <meshStandardMaterial color="#6b5236" roughness={0.95} />
      </mesh>
    );
  if (kind === "blanket")
    return (
      <mesh position={[0, 0.32, 0]} scale={[1, 0.62, 1.15]} castShadow receiveShadow userData={{ cover: true }}>
        <sphereGeometry args={[0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2 + 0.25]} />
        <meshStandardMaterial color="#4a3b4f" roughness={1} side={THREE.DoubleSide} />
      </mesh>
    );
  return (
    <group userData={{ cover: true }}>
      {[0, 1.1, 2.2, 3.3].map((a) => (
        <mesh key={a} position={[0, 0.3, 0]} rotation={[0.5, a, 0.25]} castShadow userData={{ cover: true }}>
          <coneGeometry args={[0.5, 1.1, 6]} />
          <meshStandardMaterial color="#1c2a1b" roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
}

// lucrurile de pe jos; cand le iei, dispar de acolo
function Pickups() {
  const groups = useRef(new Map<string, THREE.Group>());

  useFrame(() => {
    for (const [id, g] of groups.current) {
      const it = items.get(id);
      g.visible = Boolean(it && !it.held);
      if (it) g.position.set(it.x, 0, it.z);
      if (it) g.rotation.y = it.yaw;
    }
  });

  return (
    <>
      {level.map.pickups.map((it) => (
        <group
          key={it.id}
          ref={(g) => {
            if (g) groups.current.set(it.id, g);
            else groups.current.delete(it.id);
          }}
        >
          <ItemModel kind={it.kind} />
        </group>
      ))}
    </>
  );
}

function Ring({ spot }: { spot: Spot }) {
  const [x, z] = KIND[spot.kind].entry;
  return (
    <mesh position={[x * 0.85, 0.02, z * 0.85]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.32, 0.37, 40]} />
      <meshBasicMaterial color="#ece8de" transparent opacity={0.3} toneMapped={false} />
    </mesh>
  );
}

type LevelProps = {
  // cine e unde; ascunzatorile goale arata la fel, doar fara detaliile care il tradeaza
  occupied: (spotId: string) => boolean;
  // ascunzatoarea in care stai tu (camera e acolo)
  inside?: string | null;
  // in Hide, cat timp umbli: cercuri pe podea in fata ascunzatorilor libere
  rings?: (spotId: string) => boolean;
  // lucrurile de luat apar doar cand te ascunzi
  pickups?: boolean;
};

export default function LevelView({ occupied, inside = null, rings, pickups = false }: LevelProps) {
  const map = level.map;

  // deschiderea si inchiderea ascunzatorilor, lin
  useFrame((_, delta) => {
    const k = Math.min(1, delta * 4);
    for (const spot of SPOTS) {
      const f = fxOf(spot.id);
      f.open += (f.openTarget - f.open) * k;
    }
  });

  return (
    <>
      {map.rooms.map((room, i) => {
        const [x0, z0, x1, z1] = room.rect;
        const w = x1 - x0;
        const d = z1 - z0;
        const cx = (x0 + x1) / 2;
        const cz = (z0 + z1) / 2;
        return (
          <group key={room.id}>
            {/* podelele mai mici stau putin mai sus, ca sa nu se bata cu cele mari */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.002 * i, cz]} receiveShadow>
              <planeGeometry args={[w + 0.2, d + 0.2]} />
              <meshStandardMaterial color={room.floor ?? "#1d1915"} roughness={room.outdoor ? 1 : 0.85} />
            </mesh>
            {!room.outdoor && (
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[cx, room.height ?? 3, cz]}>
                <planeGeometry args={[w + 0.2, d + 0.2]} />
                <meshStandardMaterial color="#141210" roughness={1} />
              </mesh>
            )}
          </group>
        );
      })}
      {level.walls
        .filter((wall) => wall.visible)
        .map((wall, i) => (
          <mesh key={i} position={wall.at} castShadow receiveShadow>
            <boxGeometry args={wall.size} />
            <meshStandardMaterial color={wall.color} roughness={0.95} />
          </mesh>
        ))}
      {map.props.map((p, i) => (p.shape === "sphere" ? <Sphereish key={i} p={p} /> : <PropMesh key={i} p={p} />))}
      {map.lights.map((l, i) => (
        <FlickerLight key={i} light={l} />
      ))}
      {map.theme.moon && (
        <>
          <directionalLight position={[-6, 12, 4]} color={map.theme.moon.color} intensity={map.theme.moon.intensity} />
          <mesh position={[-30, 40, -60]}>
            <sphereGeometry args={[3, 20, 16]} />
            <meshBasicMaterial color="#dfe6f5" toneMapped={false} fog={false} />
          </mesh>
        </>
      )}

      {SPOTS.map((spot) => {
        const Piece = PIECES[spot.kind];
        const hit = KIND[spot.kind].hitbox;
        return (
          <group
            key={spot.id}
            ref={(g) => {
              if (g) spotObjects.set(spot.id, g);
              else spotObjects.delete(spot.id);
            }}
            position={spot.position}
            rotation={[0, spot.rotationY, 0]}
          >
            <Piece spot={spot} occupied={occupied(spot.id)} showFigure={inside !== spot.id} peek={inside === spot.id} />
            {/* tinta pentru ce ai in fata: raza din centrul privirii o prinde */}
            <mesh position={hit.position} visible={false} userData={{ spot: spot.id }}>
              <boxGeometry args={hit.size} />
            </mesh>
            {rings?.(spot.id) && <Ring spot={spot} />}
          </group>
        );
      })}
      {pickups && <Pickups />}
    </>
  );
}
