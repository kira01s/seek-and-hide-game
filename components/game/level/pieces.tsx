"use client";
// cum arata fiecare fel de ascunzatoare; goale sau ocupate arata la fel, doar lumina scoate la iveala detaliile
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Figure } from "../world";
import { fxOf } from "./fx";
import type { Spot, SpotKind } from "./types";

export type PieceProps = {
  spot: Spot;
  occupied: boolean;
  // false cand tu esti inauntru: camera sta acolo, nu vrem sa-ti vezi capul pe dinauntru
  showFigure: boolean;
  // tu esti inauntru: usa sau capacul raman intredeschise, ca sa vezi afara
  peek: boolean;
};

// pulsul care face detaliile sa apara si sa dispara, ca sa nu fie un semnal constant
function pulse(t: number, seed: number) {
  return Math.max(0, Math.sin(t * 1.4 + seed * 2.3)) ** 2;
}

const WOOD = "#3a2a1d";
const METAL = "#3d4644";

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
function Lying({ y = 0.15, z = 0 }: { y?: number; z?: number }) {
  return (
    <group position={[0, y, z + 0.85]} rotation={[-Math.PI / 2, 0, 0]}>
      <Figure position={[0, 0, 0]} rotationY={Math.PI} />
    </group>
  );
}

// un manechin sau cineva care sta nemiscat; arata identic, pana il luminezi
function MannequinPiece({ spot, occupied, showFigure }: PieceProps) {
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
      {showFigure && <Figure position={[0, 0, 0]} rotationY={0} eyes={eyes} />}
    </group>
  );
}

function WardrobePiece({ spot, occupied, showFigure, peek }: PieceProps) {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const wood = <meshStandardMaterial color={WOOD} roughness={0.75} />;

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    // usa se intredeschide singura, cate putin, cand cineva dinauntru o tine
    const ajar = occupied ? 0.09 * f.tell * pulse(clock.elapsedTime, spot.rank) : 0;
    const angle = ajar + (peek ? 0.3 : 0) + f.open * 1.7;
    if (left.current) left.current.rotation.y = -angle;
    if (right.current) right.current.rotation.y = angle * 0.92;
  });

  return (
    <group>
      {/* corpul, gol pe dinauntru: spate, laterale, sus, jos */}
      <mesh position={[0, 1.05, -0.28]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 2.1, 0.04]} />
        {wood}
      </mesh>
      {[-0.53, 0.53].map((x) => (
        <mesh key={x} position={[x, 1.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 2.1, 0.6]} />
          {wood}
        </mesh>
      ))}
      {[0.02, 2.08].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.04, 0.6]} />
          {wood}
        </mesh>
      ))}
      {/* usile, cu balamalele pe margini */}
      <group ref={left} position={[-0.55, 1.05, 0.3]}>
        <mesh position={[0.275, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.55, 2.04, 0.03]} />
          {wood}
        </mesh>
        <mesh position={[0.5, 0, 0.03]}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial color="#6b5a3a" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>
      <group ref={right} position={[0.55, 1.05, 0.3]}>
        <mesh position={[-0.275, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.55, 2.04, 0.03]} />
          {wood}
        </mesh>
        <mesh position={[-0.5, 0, 0.03]}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial color="#6b5a3a" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>
      {occupied && showFigure && <Figure position={[0, 0.04, 0]} rotationY={0} />}
    </group>
  );
}

const PLEATS = 7;

function CurtainPiece({ spot, occupied, showFigure }: PieceProps) {
  const strips = useRef<(THREE.Mesh | null)[]>([]);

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
      {/* faldurile: se agata de bara, se termina deasupra podelei, deci picioarele se vad */}
      {Array.from({ length: PLEATS }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            strips.current[i] = m;
          }}
          position={[-0.66 + (i * 1.32) / (PLEATS - 1), 1.46, 0.32 + (i % 2) * 0.05]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.24, 2.4, 0.02]} />
          <meshStandardMaterial color="#3d1517" roughness={1} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {occupied && showFigure && <Figure position={[0, 0, 0]} rotationY={0} />}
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

function BathPiece({ spot, occupied, showFigure }: PieceProps) {
  const body = useRef<THREE.Group>(null);
  const enamel = <meshStandardMaterial color="#77736a" roughness={0.6} />;
  const bubbles = useBubbles(spot, occupied, [0.2, 0.5]);

  useFrame(() => {
    // la verificare iese din apa
    if (body.current) body.current.position.y = -1.3 + fxOf(spot.id).open * 1.0;
  });

  return (
    <group>
      {[-0.38, 0.38].map((x) => (
        <mesh key={x} position={[x, 0.32, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.06, 0.55, 1.7]} />
          {enamel}
        </mesh>
      ))}
      {[-0.82, 0.82].map((z) => (
        <mesh key={z} position={[0, 0.32, z]} castShadow receiveShadow>
          <boxGeometry args={[0.82, 0.55, 0.06]} />
          {enamel}
        </mesh>
      ))}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[0.82, 0.04, 1.7]} />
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
      <mesh position={[0, 0.47, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.72, 1.6]} />
        <meshStandardMaterial color="#040706" roughness={0.08} metalness={0.4} side={THREE.DoubleSide} />
      </mesh>
      <group position={[0, 0.48, 0]}>{bubbles}</group>
      {occupied && showFigure && (
        <group ref={body} position={[0, -1.3, 0.2]}>
          <Figure position={[0, 0, 0]} rotationY={Math.PI / 2} crouch />
        </group>
      )}
    </group>
  );
}

// piscina din curte: supraterana, cu apa adanca si o lumina inca aprinsa in ea
function PoolPiece({ spot, occupied, showFigure }: PieceProps) {
  const body = useRef<THREE.Group>(null);
  const side = <meshStandardMaterial color="#2c4a57" roughness={0.6} />;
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
          <Lying y={0.25} z={-0.3} />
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

function BushPiece({ spot, occupied, showFigure, peek }: PieceProps) {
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
            <meshStandardMaterial color={i % 2 ? "#1b2a1c" : "#16241a"} roughness={1} flatShading />
          </mesh>
        ))}
      </group>
      <Eyes eyes={eyes} at={[0.1, 0.75, 0.55]} />
      {occupied && showFigure && <Figure position={[0, 0, 0]} rotationY={0} crouch />}
    </group>
  );
}

// copac gros: te ascunzi in spatele lui; te vede doar cine da ocol
function TreePiece({ spot, occupied, showFigure }: PieceProps) {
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
        <meshStandardMaterial color="#2b2119" roughness={1} />
      </mesh>
      {[0, 2.1, 4.2].map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.35, 0.12, Math.sin(a) * 0.35]} rotation={[0, a, 0.9]}>
          <cylinderGeometry args={[0.06, 0.14, 0.6, 6]} />
          <meshStandardMaterial color="#251c15" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 4.2, 0]} castShadow>
        <coneGeometry args={[1.7, 3, 10]} />
        <meshStandardMaterial color="#16211a" roughness={1} />
      </mesh>
      {occupied && showFigure && (
        <group ref={hider} position={[0, 0, -0.62]}>
          <Figure position={[0, 0, 0]} rotationY={0} />
        </group>
      )}
    </group>
  );
}

// trunchi scorburos culcat: intri pe la un capat
function LogPiece({ spot, occupied, showFigure }: PieceProps) {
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
        <meshStandardMaterial color="#2e2318" roughness={1} side={THREE.DoubleSide} />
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
          <Lying y={0.42} />
        </group>
      )}
    </group>
  );
}

// dulap de metal, ingust, cu fante la nivelul ochilor
function LockerPiece({ spot, occupied, showFigure, peek }: PieceProps) {
  const door = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const metal = <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.5} />;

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
      <group ref={door} position={[-0.29, 0.97, 0.24]}>
        <mesh position={[0.29, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.57, 1.9, 0.02]} />
          {metal}
        </mesh>
        {/* fantele */}
        {[0.6, 0.66, 0.72, 0.78].map((y) => (
          <mesh key={y} position={[0.29, y, 0.012]}>
            <boxGeometry args={[0.3, 0.02, 0.005]} />
            <meshBasicMaterial color="#050505" />
          </mesh>
        ))}
      </group>
      <Eyes eyes={eyes} at={[0, 1.66, 0.2]} />
      {occupied && showFigure && <Figure position={[0, 0.04, 0]} rotationY={0} />}
    </group>
  );
}

// masa cu fata de masa pana la podea; in fata, panza se poate ridica
function TablePiece({ spot, occupied, showFigure, peek }: PieceProps) {
  const front = useRef<THREE.Group>(null);
  const cloth = <meshStandardMaterial color="#c9c1b0" roughness={1} side={THREE.DoubleSide} />;

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const sway = occupied ? 0.06 * f.tell * pulse(clock.elapsedTime, spot.rank) : 0;
    if (front.current) front.current.rotation.x = -(sway + (peek ? 0.25 : 0) + f.open * 1.35);
  });

  return (
    <group>
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.62, 0.05, 0.92]} />
        <meshStandardMaterial color={WOOD} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.79, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.66, 0.96]} />
        {cloth}
      </mesh>
      {/* marginile care atarna */}
      <mesh position={[0, 0.41, -0.48]} castShadow receiveShadow>
        <planeGeometry args={[1.66, 0.76]} />
        {cloth}
      </mesh>
      {[-0.83, 0.83].map((x) => (
        <mesh key={x} position={[x, 0.41, 0]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow>
          <planeGeometry args={[0.96, 0.76]} />
          {cloth}
        </mesh>
      ))}
      <group ref={front} position={[0, 0.79, 0.48]}>
        <mesh position={[0, -0.38, 0]} castShadow receiveShadow>
          <planeGeometry args={[1.66, 0.76]} />
          {cloth}
        </mesh>
      </group>
      {/* tacamurile de pe masa */}
      <mesh position={[0.3, 0.8, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.01, 16]} />
        <meshStandardMaterial color="#e8e4dc" roughness={0.4} />
      </mesh>
      {occupied && showFigure && <Figure position={[0, 0, 0]} rotationY={0} crouch />}
    </group>
  );
}

// patul: cuvertura atarna pana jos, dedesubt e loc de un om intins
function BedPiece({ spot, occupied, showFigure, peek }: PieceProps) {
  const foot = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const blanket = <meshStandardMaterial color="#3a2f3a" roughness={1} side={THREE.DoubleSide} />;

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const t = clock.elapsedTime;
    const sway = occupied ? 0.07 * f.tell * pulse(t, spot.rank) : 0;
    if (foot.current) foot.current.rotation.x = -(sway + (peek ? 0.35 : 0) + f.open * 1.3);
    if (eyes.current) eyes.current.visible = occupied && showFigure && (sway > 0.04 || f.open > 0.3);
  });

  return (
    <group>
      {/* tablia de la cap */}
      <mesh position={[0, 0.6, -1.0]} castShadow receiveShadow>
        <boxGeometry args={[1.45, 1.2, 0.06]} />
        <meshStandardMaterial color={WOOD} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.25, 2]} />
        <meshStandardMaterial color="#d0c8b8" roughness={1} />
      </mesh>
      <mesh position={[0, 0.66, -0.75]} castShadow>
        <boxGeometry args={[0.9, 0.12, 0.35]} />
        <meshStandardMaterial color="#e2dccf" roughness={1} />
      </mesh>
      {/* cuvertura: deasupra si pe margini, pana la podea */}
      <mesh position={[0, 0.64, 0.15]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[1.5, 1.75]} />
        {blanket}
      </mesh>
      {[-0.75, 0.75].map((x) => (
        <mesh key={x} position={[x, 0.33, 0.1]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow>
          <planeGeometry args={[1.85, 0.62]} />
          {blanket}
        </mesh>
      ))}
      <group ref={foot} position={[0, 0.64, 1.02]}>
        <mesh position={[0, -0.31, 0]} castShadow receiveShadow>
          <planeGeometry args={[1.5, 0.62]} />
          {blanket}
        </mesh>
      </group>
      <Eyes eyes={eyes} at={[0.1, 0.16, 0.85]} />
      {occupied && showFigure && <Lying y={0.18} />}
    </group>
  );
}

// dulapul de sub blat: doua usi mici, loc de un om ghemuit
function CabinetPiece({ spot, occupied, showFigure, peek }: PieceProps) {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const wood = <meshStandardMaterial color="#3b3027" roughness={0.75} />;

  useFrame(({ clock }) => {
    const f = fxOf(spot.id);
    const t = clock.elapsedTime;
    const ajar = occupied ? 0.12 * f.tell * pulse(t, spot.rank) : 0;
    const angle = ajar + (peek ? 0.22 : 0) + f.open * 1.6;
    if (left.current) left.current.rotation.y = -angle;
    if (right.current) right.current.rotation.y = angle * 0.9;
    if (eyes.current) eyes.current.visible = occupied && showFigure && ajar > 0.07;
  });

  return (
    <group>
      <mesh position={[0, 0.45, -0.28]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.86, 0.04]} />
        {wood}
      </mesh>
      {[-0.49, 0.49].map((x) => (
        <mesh key={x} position={[x, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.86, 0.58]} />
          {wood}
        </mesh>
      ))}
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[1.0, 0.04, 0.58]} />
        {wood}
      </mesh>
      {/* blatul */}
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.06, 0.05, 0.64]} />
        <meshStandardMaterial color="#5a564f" roughness={0.4} metalness={0.2} />
      </mesh>
      <group ref={left} position={[-0.5, 0.45, 0.29]}>
        <mesh position={[0.25, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.84, 0.025]} />
          {wood}
        </mesh>
      </group>
      <group ref={right} position={[0.5, 0.45, 0.29]}>
        <mesh position={[-0.25, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.84, 0.025]} />
          {wood}
        </mesh>
      </group>
      <Eyes eyes={eyes} at={[0, 0.55, 0.2]} />
      {occupied && showFigure && <Figure position={[0, -0.05, -0.05]} rotationY={0} crouch />}
    </group>
  );
}

// cabina de toaleta: usa nu ajunge pana jos, si de dedesubt se vad picioarele
function StallPiece({ spot, occupied, showFigure, peek }: PieceProps) {
  const door = useRef<THREE.Group>(null);
  const feet = useRef<THREE.Group>(null);
  const panel = <meshStandardMaterial color="#4a5552" roughness={0.6} />;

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
      {occupied && showFigure && <Figure position={[0, 0.2, -0.2]} rotationY={0} crouch />}
    </group>
  );
}

function ChestPiece({ spot, occupied, showFigure, peek }: PieceProps) {
  const lid = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const wood = <meshStandardMaterial color={WOOD} roughness={0.8} />;
  const iron = <meshStandardMaterial color="#1c1a18" metalness={0.6} roughness={0.5} />;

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
      <mesh position={[0, 0.27, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.54, 0.6]} />
        {wood}
      </mesh>
      {[-0.35, 0.35].map((x) => (
        <mesh key={x} position={[x, 0.27, 0]}>
          <boxGeometry args={[0.05, 0.56, 0.62]} />
          {iron}
        </mesh>
      ))}
      <group ref={lid} position={[0, 0.54, -0.3]}>
        <mesh position={[0, 0.04, 0.3]} castShadow receiveShadow>
          <boxGeometry args={[1.02, 0.08, 0.62]} />
          {wood}
        </mesh>
      </group>
      <Eyes eyes={eyes} at={[0, 0.56, 0.1]} />
    </group>
  );
}

function SheetPiece({ spot, occupied, showFigure }: PieceProps) {
  const sheet = useRef<THREE.Group>(null);
  const cloth = <meshStandardMaterial color="#4d4a43" roughness={1} />;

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
        showFigure && <Figure position={[0, -0.12, 0]} rotationY={0} crouch />
      ) : (
        <mesh position={[0, 0.3, 0]}>
          <boxGeometry args={[0.8, 0.6, 0.6]} />
          <meshStandardMaterial color="#2a1f17" roughness={0.8} />
        </mesh>
      )}
      <group ref={sheet}>
        <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 0.64, 0.8]} />
          {cloth}
        </mesh>
        <mesh position={[0, 0.66, -0.05]} scale={[0.6, 0.42, 0.42]} castShadow receiveShadow>
          <sphereGeometry args={[0.8, 18, 14]} />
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
