"use client";
// cum arata fiecare fel de ascunzatoare; goale sau ocupate arata la fel, doar lumina scoate la iveala detaliile
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Character, type Action } from "../character/Character";
import { MANNEQUIN, type RenderLook } from "../character/look";
import { fxOf } from "./fx";
import { Mat } from "./materials";
import { SoloModel } from "./models";
import { drapeGeometry, pleatGeometry, sheetGeometry, tubFloorGeometry, tubGeometry } from "./cloth";
import type { Spot, SpotKind } from "./types";

export type PieceProps = {
  spot: Spot;
  occupied: boolean;
  // false cand tu esti inauntru: camera sta acolo, nu vrem sa-ti vezi capul pe dinauntru
  showFigure: boolean;
  // tu esti inauntru: usa sau capacul raman intredeschise, ca sa vezi afara
  peek: boolean;
  // cum arata cine e ascuns acolo
  look: RenderLook;
};

type PersonProps = {
  look: RenderLook;
  action?: Action;
  position?: [number, number, number];
  rotationY?: number;
  eyes?: React.RefObject<THREE.Group | null>;
  seed?: number;
  speed?: number;
};

// cineva ascuns; pana se incarca modelul, locul ramane gol (nu blocheaza restul casei)
function Person({ look, action = "idle", position = [0, 0, 0], rotationY = 0, eyes, seed = 0, speed = 1 }: PersonProps) {
  return (
    <Suspense fallback={null}>
      <Character look={look} action={action} position={position} rotationY={rotationY} eyesRef={eyes} offset={seed} speed={speed} />
    </Suspense>
  );
}

// pulsul care face detaliile sa apara si sa dispara, ca sa nu fie un semnal constant
function pulse(t: number, seed: number) {
  return Math.max(0, Math.sin(t * 1.4 + seed * 2.3)) ** 2;
}

// nuante peste texturi
const WOOD = "#6b4e36";

function Eyes({ eyes, at }: { eyes: React.RefObject<THREE.Group | null>; at: [number, number, number] }) {
  return (
    <group ref={eyes} position={at} visible={false}>
      {[-0.045, 0.045].map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <sphereGeometry args={[0.014, 8, 8]} />
          <meshBasicMaterial color="#ff2a1a" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

// cineva intins (sub pat, in apa, in scorbura), centrat pe z
function Lying({ look, y = 0.15, z = 0, seed = 0 }: { look: RenderLook; y?: number; z?: number; seed?: number }) {
  return <Person look={look} action="lying" position={[0, y - 0.1, z]} seed={seed} />;
}

// cineva ghemuit cat mai strans, ca sa incapa in mobila joasa (sub masa, dulapior, sub cearsaf)
function Tucked({ look, size, position, seed }: { look: RenderLook; size: number; position?: [number, number, number]; seed: number }) {
  return (
    <group position={position} scale={size}>
      <Person look={look} action="crouch" seed={seed} />
    </group>
  );
}

// un manechin sau cineva care sta nemiscat; arata identic, pana il luminezi
function MannequinPiece({ spot, occupied, showFigure }: PieceProps) {
  // cine se da drept manechin respira; manechinul adevarat sta inghetat
  const body = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const t = clock.elapsedTime;
    if (body.current) {
      // isi intoarce incet capul de la lumina si respira
      body.current.rotation.y = occupied ? -0.4 * f.tell * (0.5 + 0.5 * pulse(t, spot.rank)) : 0;
      body.current.position.y = occupied ? Math.sin(t * 2.4) * 0.008 * (0.3 + f.tell) : 0;
    }
    if (eyes.current) eyes.current.visible = occupied && (f.tell * pulse(t, spot.rank) > 0.5 || f.open > 0.5);
  });

  return (
    <group ref={body}>
      <Person look={MANNEQUIN} eyes={occupied && showFigure ? eyes : undefined} seed={spot.rank} speed={0} />
      {/* razele luminii trec prin oameni (Character): manechinul, facut ca un om, nu iesea niciodata luminat
          ("prea intuneric" din orice parte). Un corp simplu, nedesenat, pe care il prind razele */}
      <mesh position={[0, 0.88, 0]}>
        <boxGeometry args={[0.45, 1.75, 0.3]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  );
}

function WardrobePiece({ spot, occupied, showFigure, peek, look }: PieceProps) {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const wood = <Mat k="wood" color="#b88a5e" size={[1, 2]} />;
  const trim = <Mat k="wood" color="#8a6446" size={[1, 0.3]} />;
  const brass = <meshStandardMaterial color="#b08a4a" metalness={0.75} roughness={0.35} />;

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    // usa se intredeschide singura, cate putin, cand cineva dinauntru o tine
    const ajar = occupied ? 0.09 * f.tell * pulse(clock.elapsedTime, spot.rank) : 0;
    const angle = ajar + (peek ? 0.3 : 0) + f.open * 1.7;
    if (left.current) left.current.rotation.y = -angle;
    if (right.current) right.current.rotation.y = angle * 0.92;
  });

  // o usa: placa, doua panouri ridicate, maner de alama langa mijloc
  const door = (sgn: 1 | -1) => (
    <>
      <mesh position={[sgn * 0.275, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.55, 1.96, 0.03]} />
        {wood}
      </mesh>
      {[0.47, -0.43].map((py, i) => (
        <mesh key={py} position={[sgn * 0.275, py, 0.02]} castShadow>
          <boxGeometry args={[0.38, i ? 0.86 : 0.72, 0.014]} />
          {trim}
        </mesh>
      ))}
      <mesh position={[sgn * 0.5, 0.05, 0.045]}>
        <cylinderGeometry args={[0.009, 0.009, 0.2, 8]} />
        {brass}
      </mesh>
      {[-0.04, 0.14].map((py) => (
        <mesh key={py} position={[sgn * 0.5, py, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.03, 6]} />
          {brass}
        </mesh>
      ))}
    </>
  );

  return (
    <group>
      {/* corpul, gol pe dinauntru: spate, laterale, sus, jos */}
      <mesh position={[0, 1.1, -0.28]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 2.0, 0.04]} />
        {wood}
      </mesh>
      {[-0.53, 0.53].map((x) => (
        <mesh key={x} position={[x, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 2.0, 0.6]} />
          {wood}
        </mesh>
      ))}
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <boxGeometry args={[1.1, 0.04, 0.6]} />
        {wood}
      </mesh>
      {/* soclul si coroana de sus */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.16, 0.12, 0.64]} />
        {trim}
      </mesh>
      <mesh position={[0, 2.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.05, 0.66]} />
        {trim}
      </mesh>
      <mesh position={[0, 2.17, 0.01]} castShadow>
        <boxGeometry args={[1.24, 0.05, 0.7]} />
        {trim}
      </mesh>
      {/* inauntru: bara cu haine, ca sa arate a dulap cand il deschide */}
      <mesh position={[0, 1.88, -0.05]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 1.02, 8]} />
        {brass}
      </mesh>
      {[-0.38, 0.38].map((x, i) => (
        <mesh key={x} position={[x, 1.42, -0.05]} castShadow>
          <boxGeometry args={[0.16, 0.86, 0.4]} />
          <Mat k="fabric" color={i ? "#4a3a2c" : "#3a3a48"} size={[0.4, 0.9]} />
        </mesh>
      ))}
      {/* usile, cu balamalele pe margini */}
      <group ref={left} position={[-0.55, 1.12, 0.3]}>
        {door(1)}
      </group>
      <group ref={right} position={[0.55, 1.12, 0.3]}>
        {door(-1)}
      </group>
      {occupied && showFigure && <Person look={look} position={[0, 0.14, -0.05]} seed={spot.rank} />}
    </group>
  );
}

const PLEATS = 7;

function CurtainPiece({ spot, occupied, showFigure, look }: PieceProps) {
  const strips = useRef<(THREE.Mesh | null)[]>([]);
  const pleat = useMemo(() => pleatGeometry(0.24, 2.66), []);

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const t = clock.elapsedTime;
    // cine sta in spate misca perdeaua cand respira
    const sway = occupied ? 0.05 * f.tell * pulse(t, spot.rank) : 0;
    strips.current.forEach((m, i) => {
      if (!m) return;
      const base = -0.66 + (i * 1.32) / (PLEATS - 1);
      // trasa: faldurile se strang spre stanga
      m.position.x = THREE.MathUtils.lerp(base, -0.72 + i * 0.04, f.open);
      m.rotation.x = Math.sin(t * 2.1 + i) * sway;
    });
  });

  return (
    <group>
      {/* bara */}
      <mesh position={[0, 2.68, 0.34]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 1.7, 8]} />
        <meshStandardMaterial color="#2a241e" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* faldurile: se agata de bara si ajung pana la podea; picioarele se vad doar cand perdeaua se misca */}
      {Array.from({ length: PLEATS }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            strips.current[i] = m;
          }}
          position={[-0.66 + (i * 1.32) / (PLEATS - 1), 1.37, 0.34]}
          scale={[1, 1, i % 2 ? -1 : 1]}
          geometry={pleat}
          castShadow
          receiveShadow
        >
          <Mat k="fabric" color="#8a2c32" size={[0.3, 2.66]} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {occupied && showFigure && <Person look={look} seed={spot.rank} />}
    </group>
  );
}

const BUBBLES = 6;

// bule la suprafata cand cineva de dedesubt isi pierde aerul
function useBubbles(spot: Spot, occupied: boolean, spread: [number, number]) {
  const bubbles = useRef<(THREE.Mesh | null)[]>([]);
  const seeds = useMemo(() => Array.from({ length: BUBBLES }, (_, i) => i * 1.7), []);
  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const t = clock.elapsedTime;
    bubbles.current.forEach((m, i) => {
      if (!m) return;
      const phase = (t * 0.9 + seeds[i]) % 1;
      const on = occupied && f.tell * pulse(t, spot.rank + i * 0.3) > 0.25;
      m.visible = on;
      m.scale.setScalar(on ? 0.4 + phase : 0.001);
    });
  });
  return seeds.map((seed, i) => (
    <mesh
      key={seed}
      ref={(m) => {
        bubbles.current[i] = m;
      }}
      position={[Math.sin(seed * 3) * spread[0], 0, Math.cos(seed * 5) * spread[1]]}
      visible={false}
    >
      <sphereGeometry args={[0.025, 8, 8]} />
      <meshStandardMaterial color="#9fb4b0" roughness={0.1} transparent opacity={0.6} />
    </mesh>
  ));
}

function BathPiece({ spot, occupied, showFigure, look }: PieceProps) {
  const body = useRef<THREE.Group>(null);
  const enamel = <meshStandardMaterial color="#9c978b" roughness={0.38} />;
  const bubbles = useBubbles(spot, occupied, [0.2, 0.5]);
  const walls = useMemo(() => tubGeometry(0.82, 1.7, 0.53), []);
  const floor = useMemo(() => tubFloorGeometry(0.74, 1.62), []);
  const water = useMemo(() => tubFloorGeometry(0.71, 1.59), []);

  useFrame(() => {
    // la verificare iese din apa
    if (body.current) body.current.position.y = -1.3 + fxOf(spot.id).open * 1.0;
  });

  return (
    <group>
      <mesh position={[0, 0.06, 0]} geometry={walls} castShadow receiveShadow>
        {enamel}
      </mesh>
      <mesh position={[0, 0.08, 0]} geometry={floor} receiveShadow>
        {enamel}
      </mesh>
      {[-0.32, 0.32].flatMap((x) =>
        [-0.7, 0.7].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.03, z]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshStandardMaterial color="#3b3326" metalness={0.5} roughness={0.5} />
          </mesh>
        )),
      )}
      {/* apa neagra, opaca: ce e sub ea nu se vede (nici de sus, nici de dedesubt) */}
      <mesh position={[0, 0.47, 0]} geometry={water}>
        <meshStandardMaterial color="#040706" roughness={0.08} metalness={0.4} side={THREE.DoubleSide} />
      </mesh>
      <group position={[0, 0.48, 0]}>{bubbles}</group>
      {occupied && showFigure && (
        <group ref={body} position={[0, -1.3, 0.2]}>
          <Person look={look} action="crouch" rotationY={Math.PI / 2} seed={spot.rank} />
        </group>
      )}
    </group>
  );
}

// piscina din curte: supraterana, cu apa adanca si o lumina inca aprinsa in ea
function PoolPiece({ spot, occupied, showFigure, look }: PieceProps) {
  const body = useRef<THREE.Group>(null);
  const side = <Mat k="tiles" color="#7fb3bf" size={[4, 0.9]} />;
  const bubbles = useBubbles(spot, occupied, [1.4, 0.8]);

  useFrame(() => {
    if (body.current) body.current.position.y = fxOf(spot.id).open * 0.55;
  });

  return (
    <group>
      {[-2, 2].map((x) => (
        <mesh key={x} position={[x, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.1, 0.9, 2.4]} />
          {side}
        </mesh>
      ))}
      {[-1.2, 1.2].map((z) => (
        <mesh key={z} position={[0, 0.45, z]} castShadow receiveShadow>
          <boxGeometry args={[4.1, 0.9, 0.1]} />
          {side}
        </mesh>
      ))}
      {/* buza de sus */}
      {[-1.22, 1.22].map((z) => (
        <mesh key={`r${z}`} position={[0, 0.92, z]}>
          <boxGeometry args={[4.2, 0.05, 0.16]} />
          <meshStandardMaterial color="#cfd2cc" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.9, 2.3]} />
        <meshStandardMaterial color="#1b5c6b" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.9, 2.3]} />
        <meshStandardMaterial color="#082a33" roughness={0.05} metalness={0.5} transparent opacity={0.88} side={THREE.DoubleSide} />
      </mesh>
      {/* scarita */}
      {[-0.2, 0.2].map((x) => (
        <mesh key={`s${x}`} position={[1.4 + x, 0.75, 1.3]}>
          <cylinderGeometry args={[0.02, 0.02, 1.3, 8]} />
          <meshStandardMaterial color="#9a9a96" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <group position={[0, 0.81, 0]}>{bubbles}</group>
      {occupied && showFigure && (
        <group ref={body}>
          <Person look={look} action="swim" position={[0, -0.95, 0]} seed={spot.rank} />
        </group>
      )}
    </group>
  );
}

const LEAVES: [number, number, number, number][] = [
  [0, 0.55, 0, 0.75],
  [-0.45, 0.45, 0.15, 0.55],
  [0.45, 0.5, 0.1, 0.55],
  [-0.2, 0.45, 0.45, 0.45],
  [0.25, 0.4, 0.45, 0.45],
  [0, 0.95, -0.1, 0.5],
];

function BushPiece({ spot, occupied, showFigure, peek, look }: PieceProps) {
  const group = useRef<THREE.Group>(null);
  const leaves = useRef<(THREE.Mesh | null)[]>([]);
  const eyes = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const t = clock.elapsedTime;
    // frunzele tremura cand cineva dinauntru respira
    const shake = occupied ? f.tell * pulse(t, spot.rank) : 0;
    if (group.current) {
      group.current.rotation.z = Math.sin(t * 9) * 0.03 * shake;
      group.current.scale.set(1 + f.open * 0.35, 1 - f.open * 0.3, 1 + f.open * 0.35);
    }
    // cand esti tu inauntru, frunzele din fata se dau la o parte
    leaves.current.forEach((m, i) => m && (m.visible = !(peek && LEAVES[i][2] > 0.1)));
    if (eyes.current) eyes.current.visible = occupied && showFigure && shake > 0.45;
  });

  return (
    <group>
      <group ref={group}>
        {LEAVES.map(([x, y, z, r], i) => (
          <mesh
            key={i}
            ref={(m) => {
              leaves.current[i] = m;
            }}
            position={[x, y, z]}
            scale={[1, 0.85, 1]}
            castShadow
            receiveShadow
          >
            <icosahedronGeometry args={[r, 1]} />
            <Mat k="leaves" color={i % 2 ? "#4a6a3a" : "#3a5a32"} size={[r * 3, r * 3]} />
          </mesh>
        ))}
        {/* frunze si ferigi adevarate pe margini, ca sa nu para niste mingi */}
        <SoloModel k="shrub" height={1.5} rotationY={spot.rank * 2.3} />
        <SoloModel k="fern" height={0.55} position={[0.5, 0, 0.5]} rotationY={spot.rank} />
        <SoloModel k="fern" height={0.45} position={[-0.6, 0, 0.3]} rotationY={spot.rank + 2} />
      </group>
      <Eyes eyes={eyes} at={[0.1, 0.75, 0.55]} />
      {occupied && showFigure && <Person look={look} action="crouch" seed={spot.rank} />}
    </group>
  );
}

// copac gros: te ascunzi in spatele lui; te vede doar cine da ocol
function TreePiece({ spot, occupied, showFigure, look }: PieceProps) {
  const hider = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    // cine sta in spate se apleaca sa vada unde e lumina
    if (hider.current) hider.current.position.x = occupied ? 0.22 * f.tell * pulse(clock.elapsedTime, spot.rank) : 0;
  });

  return (
    <group>
      <mesh position={[0, 1.7, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.42, 3.4, 12]} />
        <Mat k="bark" color="#8a7a68" size={[2.2, 3.4]} />
      </mesh>
      {[0, 2.1, 4.2].map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.35, 0.12, Math.sin(a) * 0.35]} rotation={[0, a, 0.9]}>
          <cylinderGeometry args={[0.06, 0.14, 0.6, 6]} />
          <meshStandardMaterial color="#251c15" roughness={1} />
        </mesh>
      ))}
      {/* coroana: un brad adevarat, ridicat deasupra trunchiului */}
      <SoloModel k="fir" height={6.2} position={[0, 1.3, 0]} rotationY={spot.rank * 1.7} />
      {occupied && showFigure && (
        <group ref={hider} position={[0, 0, -0.62]}>
          <Person look={look} seed={spot.rank} />
        </group>
      )}
    </group>
  );
}

// trunchi scorburos culcat: intri pe la un capat
function LogPiece({ spot, occupied, showFigure, look }: PieceProps) {
  const eyes = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    if (eyes.current) eyes.current.visible = occupied && showFigure && (f.tell * pulse(clock.elapsedTime, spot.rank) > 0.4 || f.open > 0.3);
    if (body.current) body.current.position.z = f.open * 0.5;
  });

  return (
    <group>
      <mesh position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.45, 0.48, 2.4, 14, 1, true]} />
        <Mat k="bark" color="#6e5e4c" size={[2.9, 2.4]} side={THREE.DoubleSide} />
      </mesh>
      {/* capatul din spate, inchis */}
      <mesh position={[0, 0.45, -1.18]}>
        <circleGeometry args={[0.46, 14]} />
        <meshStandardMaterial color="#1a140e" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* muschi pe deasupra */}
      <mesh position={[0, 0.88, 0]} scale={[0.6, 0.12, 2.2]}>
        <sphereGeometry args={[0.5, 10, 8]} />
        <meshStandardMaterial color="#1e2e1a" roughness={1} />
      </mesh>
      <Eyes eyes={eyes} at={[0, 0.45, 0.95]} />
      {occupied && showFigure && (
        <group ref={body}>
          <Lying look={look} y={0.42} z={-0.3} seed={spot.rank} />
        </group>
      )}
    </group>
  );
}

// dulap de metal, ingust, cu fante la nivelul ochilor
function LockerPiece({ spot, occupied, showFigure, peek, look }: PieceProps) {
  const door = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const metal = <Mat k="metal" color="#7f9a8c" size={[0.6, 2]} metalness={0.3} />;
  const steel = <meshStandardMaterial color="#b8bcbf" metalness={0.85} roughness={0.3} />;

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const t = clock.elapsedTime;
    // usa zdrangane cand cineva se misca inauntru
    const rattle = occupied ? 0.04 * f.tell * pulse(t, spot.rank) * (0.5 + 0.5 * Math.sin(t * 30)) : 0;
    if (door.current) door.current.rotation.y = -(rattle + (peek ? 0.12 : 0) + f.open * 1.8);
    if (eyes.current) eyes.current.visible = occupied && showFigure && f.tell * pulse(t, spot.rank + 1) > 0.4;
  });

  return (
    <group>
      <mesh position={[0, 0.97, -0.23]} castShadow receiveShadow>
        <boxGeometry args={[0.58, 1.94, 0.04]} />
        {metal}
      </mesh>
      {[-0.28, 0.28].map((x) => (
        <mesh key={x} position={[x, 0.97, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.03, 1.94, 0.48]} />
          {metal}
        </mesh>
      ))}
      {[0.02, 1.93].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[0.58, 0.04, 0.48]} />
          {metal}
        </mesh>
      ))}
      {/* raftul de sus si un ghiozdan uitat */}
      <mesh position={[0, 1.76, 0]}>
        <boxGeometry args={[0.54, 0.015, 0.44]} />
        {metal}
      </mesh>
      <mesh position={[0, 1.83, -0.06]}>
        <boxGeometry args={[0.3, 0.12, 0.2]} />
        <Mat k="fabric" color="#3a4a6a" size={[0.3, 0.2]} />
      </mesh>
      <group ref={door} position={[-0.29, 0.97, 0.24]}>
        <mesh position={[0.29, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.57, 1.9, 0.02]} />
          {metal}
        </mesh>
        {/* fantele de aerisire, sus si jos */}
        {[0.62, 0.66, 0.7, 0.74, 0.78, -0.62, -0.66, -0.7].map((y) => (
          <mesh key={y} position={[0.29, y, 0.012]}>
            <boxGeometry args={[0.3, 0.016, 0.005]} />
            <meshBasicMaterial color="#050505" />
          </mesh>
        ))}
        {/* manerul si placuta cu numarul */}
        <mesh position={[0.5, 0, 0.03]}>
          <boxGeometry args={[0.03, 0.16, 0.025]} />
          {steel}
        </mesh>
        <mesh position={[0.29, 0.42, 0.012]}>
          <boxGeometry args={[0.1, 0.05, 0.004]} />
          <meshStandardMaterial color="#d8d2c0" roughness={0.6} />
        </mesh>
      </group>
      <Eyes eyes={eyes} at={[0, 1.66, 0.2]} />
      {occupied && showFigure && <Person look={look} position={[0, 0.04, -0.07]} seed={spot.rank} />}
    </group>
  );
}

// masa cu fata de masa pana la podea; in fata, panza se poate ridica
function TablePiece({ spot, occupied, showFigure, peek, look }: PieceProps) {
  const front = useRef<THREE.Group>(null);
  const long = useMemo(() => drapeGeometry(1.66, 0.76, spot.rank), [spot.rank]);
  const short = useMemo(() => drapeGeometry(0.96, 0.76, spot.rank + 2), [spot.rank]);
  const cloth = <Mat k="fabric" color="#e4dccb" size={[1.6, 0.8]} side={THREE.DoubleSide} />;

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const sway = occupied ? 0.06 * f.tell * pulse(clock.elapsedTime, spot.rank) : 0;
    if (front.current) front.current.rotation.x = -(sway + (peek ? 0.25 : 0) + f.open * 1.35);
  });

  return (
    <group>
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.62, 0.05, 0.92]} />
        <Mat k="wood" color={WOOD} size={[1.6, 0.9]} />
      </mesh>
      <mesh position={[0, 0.79, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.66, 0.96]} />
        {cloth}
      </mesh>
      {/* marginile care atarna */}
      <mesh position={[0, 0.41, -0.48]} rotation={[0, Math.PI, 0]} geometry={long} castShadow receiveShadow>
        {cloth}
      </mesh>
      {[-0.83, 0.83].map((x) => (
        <mesh key={x} position={[x, 0.41, 0]} rotation={[0, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0]} geometry={short} castShadow receiveShadow>
          {cloth}
        </mesh>
      ))}
      <group ref={front} position={[0, 0.79, 0.48]}>
        <mesh position={[0, -0.38, 0]} geometry={long} castShadow receiveShadow>
          {cloth}
        </mesh>
      </group>
      {/* tacamurile de pe masa */}
      <mesh position={[0.3, 0.8, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.01, 16]} />
        <meshStandardMaterial color="#e8e4dc" roughness={0.4} />
      </mesh>
      {occupied && showFigure && <Tucked look={look} size={0.62} seed={spot.rank} />}
    </group>
  );
}

// patul: cuvertura atarna pana jos, dedesubt e loc de un om intins
function BedPiece({ spot, occupied, showFigure, peek, look }: PieceProps) {
  const foot = useRef<THREE.Group>(null);
  const side = useMemo(() => drapeGeometry(1.85, 0.62, spot.rank), [spot.rank]);
  const end = useMemo(() => drapeGeometry(1.5, 0.62, spot.rank + 1), [spot.rank]);
  const eyes = useRef<THREE.Group>(null);
  const blanket = <Mat k="fabric" color="#7a5f84" size={[1.5, 1.5]} side={THREE.DoubleSide} />;
  const frame = <Mat k="wood" color="#7a5638" size={[0.2, 1.2]} />;

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const t = clock.elapsedTime;
    const sway = occupied ? 0.07 * f.tell * pulse(t, spot.rank) : 0;
    if (foot.current) foot.current.rotation.x = -(sway + (peek ? 0.35 : 0) + f.open * 1.3);
    if (eyes.current) eyes.current.visible = occupied && showFigure && (sway > 0.04 || f.open > 0.3);
  });

  return (
    <group>
      {/* tablia de la cap, cu stalpi si bile in varf */}
      <mesh position={[0, 0.7, -1.0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.8, 0.05]} />
        <Mat k="wood" color="#8a6646" size={[1.4, 0.8]} />
      </mesh>
      <mesh position={[0, 1.12, -1.0]} castShadow>
        <boxGeometry args={[1.5, 0.06, 0.08]} />
        {frame}
      </mesh>
      {[-0.74, 0.74].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.6, -1.0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.04, 0.045, 1.2, 10]} />
            {frame}
          </mesh>
          <mesh position={[x, 1.24, -1.0]} castShadow>
            <sphereGeometry args={[0.055, 12, 10]} />
            {frame}
          </mesh>
          {/* stalpii scunzi de la picioare */}
          <mesh position={[x + Math.sign(x) * 0.02, 0.38, 1.06]} castShadow receiveShadow>
            <cylinderGeometry args={[0.035, 0.04, 0.76, 10]} />
            {frame}
          </mesh>
          <mesh position={[x + Math.sign(x) * 0.02, 0.8, 1.06]} castShadow>
            <sphereGeometry args={[0.045, 12, 10]} />
            {frame}
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.25, 2]} />
        <Mat k="fabric" color="#d8d0c0" size={[1.4, 2]} />
      </mesh>
      {/* doua perne */}
      {[-0.34, 0.34].map((x) => (
        <mesh key={x} position={[x, 0.69, -0.76]} scale={[0.3, 0.075, 0.17]} castShadow>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color="#e6e0d3" roughness={1} />
        </mesh>
      ))}
      {/* cuvertura: deasupra si pe margini, pana la podea; marginea intoarsa langa perne */}
      <mesh position={[0, 0.64, 0.15]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[1.5, 1.75]} />
        {blanket}
      </mesh>
      <mesh position={[0, 0.655, -0.66]} castShadow>
        <boxGeometry args={[1.5, 0.03, 0.16]} />
        <Mat k="fabric" color="#e0d8c8" size={[1.5, 0.2]} />
      </mesh>
      {[-0.75, 0.75].map((x) => (
        <mesh key={x} position={[x, 0.33, 0.1]} rotation={[0, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0]} geometry={side} castShadow receiveShadow>
          {blanket}
        </mesh>
      ))}
      <group ref={foot} position={[0, 0.64, 1.02]}>
        <mesh position={[0, -0.31, 0]} geometry={end} castShadow receiveShadow>
          {blanket}
        </mesh>
      </group>
      <Eyes eyes={eyes} at={[0.1, 0.16, 0.85]} />
      {occupied && showFigure && <Lying look={look} y={0.18} seed={spot.rank} />}
    </group>
  );
}

// dulapul de sub blat: doua usi mici, loc de un om ghemuit
function CabinetPiece({ spot, occupied, showFigure, peek, look }: PieceProps) {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const wood = <Mat k="wood" color="#b49a7c" size={[1, 0.9]} />;
  const chrome = <meshStandardMaterial color="#c8ccd0" metalness={0.9} roughness={0.25} />;

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const t = clock.elapsedTime;
    const ajar = occupied ? 0.12 * f.tell * pulse(t, spot.rank) : 0;
    const angle = ajar + (peek ? 0.22 : 0) + f.open * 1.6;
    if (left.current) left.current.rotation.y = -angle;
    if (right.current) right.current.rotation.y = angle * 0.9;
    if (eyes.current) eyes.current.visible = occupied && showFigure && ajar > 0.07;
  });

  // o usa: placa, panoul din mijloc si butonul cromat
  const door = (sgn: 1 | -1) => (
    <>
      <mesh position={[sgn * 0.25, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.78, 0.025]} />
        {wood}
      </mesh>
      <mesh position={[sgn * 0.25, 0, 0.016]}>
        <boxGeometry args={[0.36, 0.6, 0.01]} />
        <Mat k="wood" color="#9a8064" size={[0.4, 0.6]} />
      </mesh>
      <mesh position={[sgn * 0.44, 0.2, 0.035]}>
        <sphereGeometry args={[0.016, 10, 8]} />
        {chrome}
      </mesh>
    </>
  );

  return (
    <group>
      <mesh position={[0, 0.47, -0.28]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.82, 0.04]} />
        {wood}
      </mesh>
      {[-0.49, 0.49].map((x) => (
        <mesh key={x} position={[x, 0.47, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.82, 0.58]} />
          {wood}
        </mesh>
      ))}
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[1.0, 0.04, 0.58]} />
        {wood}
      </mesh>
      {/* plinta, retrasa */}
      <mesh position={[0, 0.03, -0.02]}>
        <boxGeometry args={[0.98, 0.06, 0.52]} />
        <meshStandardMaterial color="#2a241e" roughness={0.9} />
      </mesh>
      {/* blatul cu chiuveta si robinetul */}
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.06, 0.05, 0.64]} />
        <meshStandardMaterial color="#d8d4cc" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.926, 0.02]}>
        <boxGeometry args={[0.5, 0.004, 0.36]} />
        <meshStandardMaterial color="#9a9890" roughness={0.2} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.0, -0.22]}>
        <cylinderGeometry args={[0.018, 0.022, 0.16, 10]} />
        {chrome}
      </mesh>
      <mesh position={[0, 1.07, -0.15]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.013, 0.013, 0.15, 8]} />
        {chrome}
      </mesh>
      <group ref={left} position={[-0.5, 0.48, 0.29]}>
        {door(1)}
      </group>
      <group ref={right} position={[0.5, 0.48, 0.29]}>
        {door(-1)}
      </group>
      <Eyes eyes={eyes} at={[0, 0.55, 0.2]} />
      {occupied && showFigure && <Tucked look={look} size={0.74} position={[0, 0.08, -0.06]} seed={spot.rank} />}
    </group>
  );
}

// cabina de toaleta: usa nu ajunge pana jos, si de dedesubt se vad picioarele
function StallPiece({ spot, occupied, showFigure, peek, look }: PieceProps) {
  const door = useRef<THREE.Group>(null);
  const feet = useRef<THREE.Group>(null);
  const panel = <Mat k="metal" color="#9fb0b8" size={[1.2, 1.8]} metalness={0.2} />;

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const t = clock.elapsedTime;
    if (door.current) door.current.rotation.y = -((peek ? 0.15 : 0) + f.open * 1.6);
    // cine sta pe vas isi ridica picioarele; cand lumina il sperie, mai scapa cate unul
    if (feet.current) feet.current.visible = occupied && showFigure && (f.tell * pulse(t, spot.rank) > 0.3 || f.open > 0.3);
  });

  return (
    <group>
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 1.8, 1.25]} />
          {panel}
        </mesh>
      ))}
      <mesh position={[0, 1.1, -0.6]} castShadow receiveShadow>
        <boxGeometry args={[1, 1.8, 0.04]} />
        {panel}
      </mesh>
      <group ref={door} position={[-0.48, 1.1, 0.62]}>
        <mesh position={[0.48, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.94, 1.7, 0.03]} />
          {panel}
        </mesh>
      </group>
      {/* vasul */}
      <mesh position={[0, 0.22, -0.3]}>
        <cylinderGeometry args={[0.2, 0.16, 0.42, 14]} />
        <meshStandardMaterial color="#a7a49c" roughness={0.4} />
      </mesh>
      <group ref={feet} visible={false}>
        {[-0.1, 0.1].map((x) => (
          <mesh key={x} position={[x, 0.05, 0.15]}>
            <boxGeometry args={[0.1, 0.08, 0.25]} />
            <meshStandardMaterial color="#141210" roughness={0.9} />
          </mesh>
        ))}
      </group>
      {occupied && showFigure && <Person look={look} action="crouch" position={[0, 0.2, -0.2]} seed={spot.rank} />}
    </group>
  );
}

function ChestPiece({ spot, occupied, showFigure, peek }: PieceProps) {
  const lid = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const wood = <Mat k="woodOld" color="#c49a6c" size={[1, 0.6]} />;
  const iron = <meshStandardMaterial color="#2a2622" metalness={0.7} roughness={0.45} />;
  const brass = <meshStandardMaterial color="#8a6a34" metalness={0.8} roughness={0.35} />;

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const t = clock.elapsedTime;
    // capacul se ridica un deget: cineva se uita afara
    const lift = occupied ? 0.07 * f.tell * pulse(t, spot.rank) : 0;
    if (lid.current) lid.current.rotation.x = -(lift + (peek ? 0.1 : 0) + f.open * 1.3);
    if (eyes.current) eyes.current.visible = occupied && showFigure && (lift > 0.04 || f.open > 0.3);
  });

  return (
    <group>
      {/* lada, goala pe dinauntru (cand o deschide, vezi fundul si paturile vechi) */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[1.0, 0.06, 0.6]} />
        {wood}
      </mesh>
      {[-0.285, 0.285].map((z) => (
        <mesh key={z} position={[0, 0.29, z]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.5, 0.03]} />
          {wood}
        </mesh>
      ))}
      {[-0.485, 0.485].map((x) => (
        <mesh key={x} position={[x, 0.29, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.03, 0.5, 0.6]} />
          {wood}
        </mesh>
      ))}
      <mesh position={[0, 0.11, -0.08]}>
        <boxGeometry args={[0.8, 0.1, 0.3]} />
        <Mat k="fabric" color="#5a4038" size={[0.8, 0.3]} />
      </mesh>
      {/* ferecaturile: benzi de fier, colturi, lacatul si manerele din lateral */}
      {[-0.35, 0.35].map((x) => (
        <mesh key={x} position={[x, 0.27, 0]}>
          <boxGeometry args={[0.05, 0.55, 0.625]} />
          {iron}
        </mesh>
      ))}
      {[-0.49, 0.49].flatMap((x) =>
        [-0.29, 0.29].map((z) => (
          <mesh key={`${x}:${z}`} position={[x, 0.06, z]}>
            <boxGeometry args={[0.06, 0.12, 0.06]} />
            {iron}
          </mesh>
        )),
      )}
      <mesh position={[0, 0.44, 0.31]}>
        <boxGeometry args={[0.12, 0.14, 0.012]} />
        {brass}
      </mesh>
      <mesh position={[0, 0.42, 0.318]}>
        <boxGeometry args={[0.014, 0.03, 0.004]} />
        <meshBasicMaterial color="#050403" />
      </mesh>
      {[-0.52, 0.52].map((x) => (
        <mesh key={x} position={[x, 0.36, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.05, 0.008, 6, 14, Math.PI]} />
          {iron}
        </mesh>
      ))}
      {/* capacul, cu balamalele in spate */}
      <group ref={lid} position={[0, 0.54, -0.3]}>
        <mesh position={[0, 0.04, 0.3]} castShadow receiveShadow>
          <boxGeometry args={[1.04, 0.08, 0.63]} />
          {wood}
        </mesh>
        <mesh position={[0, 0.095, 0.3]} castShadow>
          <boxGeometry args={[0.94, 0.03, 0.55]} />
          {wood}
        </mesh>
        {[-0.35, 0.35].map((x) => (
          <mesh key={x} position={[x, 0.05, 0.3]}>
            <boxGeometry args={[0.05, 0.1, 0.645]} />
            {iron}
          </mesh>
        ))}
        <mesh position={[0, 0.0, 0.615]}>
          <boxGeometry args={[0.08, 0.1, 0.012]} />
          {brass}
        </mesh>
      </group>
      <Eyes eyes={eyes} at={[0, 0.56, 0.1]} />
    </group>
  );
}

function SheetPiece({ spot, occupied, showFigure, look }: PieceProps) {
  const sheet = useRef<THREE.Group>(null);
  const shape = useMemo(() => sheetGeometry(1.15, 0.92, 1.05, spot.rank), [spot.rank]);
  // panza veche, mata: fara textura (tesatura marita pe o forma rotunda facea valuri ciudate)
  const cloth = <meshStandardMaterial color="#7d776c" roughness={0.95} side={THREE.DoubleSide} />;

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const t = clock.elapsedTime;
    const s = sheet.current;
    if (!s) return;
    // sub cearsaf, cineva respira
    const breath = occupied ? 1 + 0.045 * f.tell * Math.sin(t * 2.6) * (0.4 + 0.6 * pulse(t, spot.rank)) : 1;
    s.scale.set(1, breath, 1);
    // la verificare, cearsaful e smuls
    s.position.set(f.open * 0.6, f.open * 1.4, 0);
    s.rotation.z = -f.open * 0.9;
    s.visible = f.open < 0.95;
  });

  return (
    <group>
      {/* ce e sub cearsaf: un fotoliu vechi sau cineva ghemuit */}
      {occupied ? (
        showFigure && <Tucked look={look} size={0.8} position={[0, -0.08, 0]} seed={spot.rank} />
      ) : (
        <mesh position={[0, 0.3, 0]}>
          <boxGeometry args={[0.8, 0.6, 0.6]} />
          <meshStandardMaterial color="#2a1f17" roughness={0.8} />
        </mesh>
      )}
      <group ref={sheet}>
        <mesh geometry={shape} castShadow receiveShadow>
          {cloth}
        </mesh>
      </group>
    </group>
  );
}

export const PIECES: Record<SpotKind, (props: PieceProps) => React.ReactNode> = {
  mannequin: MannequinPiece,
  wardrobe: WardrobePiece,
  curtain: CurtainPiece,
  bath: BathPiece,
  chest: ChestPiece,
  sheet: SheetPiece,
  pool: PoolPiece,
  bush: BushPiece,
  tree: TreePiece,
  log: LogPiece,
  locker: LockerPiece,
  table: TablePiece,
  bed: BedPiece,
  cabinet: CabinetPiece,
  stall: StallPiece,
};
