"use client";
// locatia desenata: camere, pereti, mobila, lumini, ascunzatori si lucrurile de pe jos
import { memo, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { fxOf, spotObjects } from "./fx";
import { mood } from "./mood";
import { items } from "./items";
import { KIND } from "./kinds";
import { SPOTS, level } from "./level";
import { Mat, preloadMats } from "./materials";
import { ModelGroup, Occluders, SoloModel, preloadModels, type ModelKey } from "./models";
import { preloadCharacters } from "../character/Character";
import { PIECES, type PieceProps } from "./pieces";
import { InsideShell, SHELLS } from "./inside";
import type { ItemKind, MapLight, Prop, Spot } from "./types";
import OfficeDoor from "./door";
import RoomDoors from "./RoomDoors";
import { prefs } from "../prefs";
import { MANNEQUIN, type RenderLook } from "../character/look";

preloadMats();
preloadCharacters();

function PropMesh({ p }: { p: Prop }) {
  const [w, h, d] = p.size;
  // pe cilindri (trunchiuri) textura se intinde pe circumferinta
  const across = p.shape === "box" ? Math.max(w, d) : Math.PI * w;
  const material = p.glow ? (
    <meshBasicMaterial color={p.color} toneMapped={false} />
  ) : p.mat ? (
    <Mat k={p.mat} color={p.color} size={[across, h]} metalness={p.metal ?? 0} />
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
        ) : p.mat ? (
          <Mat k={p.mat} color={p.color} size={[Math.PI * w, w]} />
        ) : (
          <meshStandardMaterial color={p.color} roughness={p.rough ?? 0.9} metalness={p.metal ?? 0} />
        )}
      </mesh>
    </group>
  );
}

// reflexiile: o "camera" intunecata cu o fereastra rece, randata o singura data;
// face metalul, sticla si lacul sa arate ca materiale, nu ca plastic. Lumineaza foarte putin, ca sa ramana noapte.
function Reflections({ outdoor }: { outdoor: boolean }) {
  return (
    <Environment resolution={64} frames={1} environmentIntensity={outdoor ? 0.18 : 0.12}>
      <color attach="background" args={[outdoor ? "#0b1020" : "#0c0b0a"]} />
      <Lightformer form="rect" intensity={outdoor ? 1.2 : 0.8} color="#7f95c4" position={[0, 3, -6]} scale={[6, 3, 1]} />
      <Lightformer form="rect" intensity={0.35} color="#d8b07a" position={[5, 1.5, 4]} rotation={[0, -Math.PI / 2, 0]} scale={[3, 2, 1]} />
      <Lightformer form="ring" intensity={0.5} color="#c9d4ee" position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]} scale={4} />
    </Environment>
  );
}

// modelele locatiei, adunate dupa fel (si nuanta): fiecare grup se deseneaza instantiat
function groupModels(props: Prop[]) {
  const all = props.filter((p) => p.shape === "model" && p.model);
  const byKey = new Map<string, { id: string; k: ModelKey; tint?: string; props: Prop[] }>();
  for (const p of all) {
    const id = `${p.model}|${p.tint ?? ""}`;
    const g = byKey.get(id) ?? { id, k: p.model as ModelKey, tint: p.tint, props: [] };
    g.props.push(p);
    byKey.set(id, g);
  }
  return { all, groups: [...byKey.values()] };
}

// plintele si tocurile usilor, toate intr-o singura forma
function Trims({ color }: { color: string }) {
  const geometry = useMemo(() => {
    const boxes = level.trims.map((t) => new THREE.BoxGeometry(...t.size).translate(...t.at));
    const merged = boxes.length ? mergeGeometries(boxes) : null;
    for (const b of boxes) b.dispose();
    return merged;
  }, []);
  if (!geometry) return null;
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <Mat k="wood" color={color} size={[0.6, 0.6]} />
    </mesh>
  );
}

function FlickerLight({ light }: { light: MapLight }) {
  const ref = useRef<THREE.PointLight>(null);
  const next = useRef({ at: 0, until: 0 });
  useFrame(({ clock }) => {
    const l = ref.current;
    // pana de curent: totul se stinge
    if (l && mood.blackout) {
      l.intensity = 0;
      return;
    }
    // cand vaneaza, pâlpâie toate luminile casei, des
    if (!l || (!light.flicker && !mood.hunt) || prefs().reduceFlicker) {
      if (l) l.intensity = light.intensity;
      return;
    }
    const t = clock.elapsedTime;
    if (t > next.current.at) {
      next.current.until = t + 0.05 + Math.random() * (mood.hunt ? 0.4 : 0.25);
      next.current.at = t + (mood.hunt ? 0.1 + Math.random() * 0.5 : 0.3 + Math.random() * 2.5);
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
  if (kind === "box") return <SoloModel k="box" height={0.84} />;
  if (kind === "blanket")
    return (
      <mesh position={[0, 0.32, 0]} scale={[1, 0.62, 1.15]} castShadow receiveShadow userData={{ cover: true }}>
        <sphereGeometry args={[0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2 + 0.25]} />
        <Mat k="fabric" color="#7a6582" size={[1.6, 1.6]} side={THREE.DoubleSide} />
      </mesh>
    );
  return (
    <group userData={{ cover: true }}>
      {[0, 1.1, 2.2, 3.3].map((a) => (
        <mesh key={a} position={[0, 0.3, 0]} rotation={[0.5, a, 0.25]} castShadow userData={{ cover: true }}>
          <coneGeometry args={[0.5, 1.1, 6]} />
          <Mat k="leaves" color="#4a6a3a" size={[1.5, 1.1]} />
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
  // cum arata cine sta in fiecare ascunzatoare
  lookOf?: (spotId: string) => RenderLook | null;
  // in filme: ascunzatorile care nu trebuie sa intre in cadru (un manechin taiat de marginea ecranului)
  hidden?: string[];
  // tu inauntru si nu tragi cu ochiul: ascunzatoarea se vede din interior, cu lumina doar prin crapaturi
  shell?: boolean;
};

export default function LevelView({ occupied, inside = null, rings, pickups = false, lookOf, hidden, shell = false }: LevelProps) {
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
      <StaticLevel />
      {SPOTS.filter((spot) => !hidden?.includes(spot.id)).map((spot) => {
        const Piece = PIECES[spot.kind];
        const hit = KIND[spot.kind].hitbox;
        const fromInside = shell && inside === spot.id && Boolean(SHELLS[spot.kind]);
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
            {/* din interior, piesa ramane in scena (lumina si umbrele ei), doar nu se mai deseneaza */}
            <group visible={!fromInside}>
              <SpotPiece
                Piece={Piece}
                spot={spot}
                occupied={occupied(spot.id)}
                showFigure={inside !== spot.id}
                peek={inside === spot.id}
                look={lookOf?.(spot.id) ?? MANNEQUIN}
              />
            </group>
            {fromInside && <InsideShell kind={spot.kind} />}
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

// harta propriu-zisa: podele, pereti, usi, mobila, lumini. Nu depinde de nimic din runda, deci nu se redeseneaza cand
// cineva intra sau iese dintr-o ascunzatoare (inainte, fiecare mutare a unui bot reconstruia toata casa in React)
const StaticLevel = memo(function StaticLevel() {
  const map = level.map;
  preloadModels(map.props);
  const models = useMemo(() => groupModels(map.props), [map]);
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
              {room.floorMat ? (
                <Mat k={room.floorMat} color={room.floor} size={[w + 0.2, d + 0.2]} />
              ) : (
                <meshStandardMaterial color={room.floor ?? "#1d1915"} roughness={room.outdoor ? 1 : 0.85} />
              )}
            </mesh>
            {!room.outdoor && (
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[cx, room.height ?? 3, cz]}>
                <planeGeometry args={[w + 0.2, d + 0.2]} />
                {room.wallMat ? (
                  <Mat k="plasterDirty" color="#4a4640" size={[w + 0.2, d + 0.2]} />
                ) : (
                  <meshStandardMaterial color="#141210" roughness={1} />
                )}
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
            {wall.mat ? (
              <Mat k={wall.mat} color={wall.color} size={[Math.max(wall.size[0], wall.size[2]), wall.size[1]]} />
            ) : (
              <meshStandardMaterial color={wall.color} roughness={0.95} />
            )}
          </mesh>
        ))}
      <OfficeDoor />
      <RoomDoors />
      <Reflections outdoor={Boolean(map.theme.moon)} />
      <Trims color={map.theme.trim ?? "#4a3628"} />
      {map.props.map((p, i) =>
        p.shape === "model" ? null : p.shape === "sphere" ? <Sphereish key={i} p={p} /> : <PropMesh key={i} p={p} />,
      )}
      {models.groups.map((g) => (
        <ModelGroup key={g.id} k={g.k} tint={g.tint} props={g.props} />
      ))}
      <Occluders props={models.all} />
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

    </>
  );
});

// o ascunzatoare: se redeseneaza doar cand se schimba ce e in ea
const SpotPiece = memo(function SpotPiece({ Piece, ...props }: { Piece: (typeof PIECES)[keyof typeof PIECES] } & PieceProps) {
  return <Piece {...props} />;
});
