"use client";
// ce se vede in plus cand te ascunzi: obiectivele (toate cu aceeasi lumina chihlimbarie, ca sa le recunosti),
// a doua iesire, capcanele pentru urs, vazele, ciorile si senzorii, gurile de ventilatie, pastilele, fantomele din psihoza
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { collide } from "../level/level";
import { SoloModel, type ModelKey } from "../level/models";
import { Character } from "../character/Character";
import type { RenderLook } from "../character/look";
import type { PartKind, SecretKind } from "./maps";
import Halo from "../level/halo";

// culoarea obiectivelor: orice luceste asa se ia
export const OBJECTIVE = "#ffb347";

// fiecare obiect: ce model, cat de mare, si cum sta culcat pe jos
const ITEM: Record<PartKind | SecretKind, { model: ModelKey; height: number; tilt: [number, number] }> = {
  hammer: { model: "hammer", height: 0.28, tilt: [0, Math.PI / 2] },
  crowbar: { model: "crowbar", height: 0.56, tilt: [0, Math.PI / 2] },
  cutters: { model: "cutters", height: 0.8, tilt: [0, Math.PI / 2] },
  key: { model: "hammer", height: 0, tilt: [0, 0] },
  map: { model: "postcard", height: 0.2, tilt: [-Math.PI / 2, 0] },
  torch: { model: "torchItem", height: 0.14, tilt: [0, 0] },
  notebook: { model: "notebook", height: 0.02, tilt: [0, 0] },
  camera: { model: "videoCamera", height: 0.14, tilt: [0, 0] },
};

// o cheie mica, aurie (pentru cheile pieselor)
function SmallKey() {
  const gold = <meshStandardMaterial color="#d8b04a" metalness={0.9} roughness={0.25} emissive="#5a4410" emissiveIntensity={0.6} />;
  return (
    <group position={[0, 0.03, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.04, 0.012, 8, 16]} />
        {gold}
      </mesh>
      <mesh position={[0.09, 0, 0]}>
        <boxGeometry args={[0.12, 0.014, 0.014]} />
        {gold}
      </mesh>
    </group>
  );
}

type Where = { current: [number, number] | null };

// un obiectiv pe jos: modelul, un cerc care pulseaza si putina lumina calda; dispare cand il iei
export function ObjectiveItem({ kind, at, show }: { kind: PartKind | SecretKind; at: Where; show: { current: boolean } }) {
  const g = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const def = ITEM[kind];
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.visible = Boolean(at.current) && show.current;
    if (at.current) g.current.position.set(at.current[0], 0, at.current[1]);
    if (ring.current) (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.sin(clock.elapsedTime * 3) * 0.1;
  });
  return (
    <group ref={g} visible={false}>
      <group rotation={[def.tilt[0], 0.7, def.tilt[1]]} position={[0, def.tilt[1] ? 0.03 : 0.01, 0]}>
        {kind === "key" ? <SmallKey /> : <SoloModel k={def.model} height={def.height || undefined} />}
      </group>
      <mesh ref={ring} position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.32, 0.36, 32]} />
        <meshBasicMaterial color={OBJECTIVE} transparent opacity={0.25} toneMapped={false} />
      </mesh>
      <Halo position={[0, 0.2, 0]} color={OBJECTIVE} size={0.8} />
    </group>
  );
}

// pastilele: o cutiuta portocalie cu capac alb
export function Pills({ at, show }: { at: Where; show: { current: boolean } }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.visible = Boolean(at.current) && show.current;
    if (at.current) g.current.position.set(at.current[0], 0, at.current[1]);
    g.current.rotation.y = clock.elapsedTime * 0.5;
  });
  return (
    <group ref={g} visible={false}>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.1, 14]} />
        <meshStandardMaterial color="#d8742a" roughness={0.35} transparent opacity={0.85} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.038, 0.038, 0.025, 14]} />
        <meshStandardMaterial color="#f2efe6" roughness={0.5} />
      </mesh>
      <Halo position={[0, 0.15, 0]} color="#bfffd0" size={0.5} />
    </group>
  );
}

// a doua iesire: un cerc chihlimbariu pe jos si cate un bec pentru fiecare piesa adusa
export function AltExit({ at, parts, done }: { at: [number, number]; parts: number; done: { current: boolean[] } }) {
  const ring = useRef<THREE.Mesh>(null);
  const bulbs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    if (ring.current) (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(clock.elapsedTime * 2.2) * 0.08;
    bulbs.current.forEach((b, i) => b && (b.material as THREE.MeshBasicMaterial).color.set(done.current[i] ? "#ffb347" : "#3a2a10"));
  });
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh ref={ring} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.62, 40]} />
        <meshBasicMaterial color={OBJECTIVE} transparent opacity={0.25} toneMapped={false} />
      </mesh>
      {Array.from({ length: parts }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            bulbs.current[i] = m;
          }}
          position={[(i - (parts - 1) / 2) * 0.2, 0.05, 0]}
        >
          <sphereGeometry args={[0.035, 10, 10]} />
          <meshBasicMaterial color="#3a2a10" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

// capcanele pentru urs: falci de fier cu dinti; deschise pandesc, inchise nu mai fac nimic
export type BearTrap = { x: number; z: number; rot: number; armed: boolean };
export const bearTraps: BearTrap[] = [];

function Jaw({ side, armed }: { side: 1 | -1; armed: boolean }) {
  // deschisa: falcile stau culcate; inchisa: se ridica si se intalnesc sus
  const angle = armed ? side * 1.35 : side * 0.1;
  return (
    <group rotation={[0, 0, angle]}>
      <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.11, 0.008, 6, 20, Math.PI]} />
        <meshStandardMaterial color="#7a7068" metalness={0.75} roughness={0.3} />
      </mesh>
      {[-0.08, -0.04, 0, 0.04, 0.08].map((x) => (
        <mesh key={x} position={[x, 0.2 - Math.abs(x) * 0.9, 0]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.01, 0.035, 4]} />
          <meshStandardMaterial color="#9a9088" metalness={0.75} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

export function BearTraps() {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const states = useRef<boolean[]>([]);
  useFrame(() => {
    bearTraps.forEach((b, i) => {
      const g = groups.current[i];
      if (!g) return;
      g.visible = true;
      g.position.set(b.x, 0, b.z);
      g.rotation.y = b.rot;
      if (states.current[i] !== b.armed) {
        states.current[i] = b.armed;
        // falcile: copiii 1 si 2
        const [left, right] = [g.children[1], g.children[2]];
        left.rotation.z = b.armed ? 1.35 : 0.1;
        right.rotation.z = b.armed ? -1.35 : -0.1;
      }
    });
    for (let i = bearTraps.length; i < groups.current.length; i++) if (groups.current[i]) groups.current[i]!.visible = false;
  });
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <group
          key={i}
          visible={false}
          scale={1.5}
          ref={(g) => {
            groups.current[i] = g;
          }}
        >
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.04, 0.12, 20]} />
            <meshStandardMaterial color="#6a6258" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
          </mesh>
          <Jaw side={1} armed />
          <Jaw side={-1} armed />
        </group>
      ))}
    </>
  );
}

// vazele de pe jos: cad si se sparg daca fugi pe langa ele
export const vaseBroken: boolean[] = [];

export function Vases({ list }: { list: [number, number][] }) {
  const whole = useRef<(THREE.Group | null)[]>([]);
  const shards = useRef<(THREE.Group | null)[]>([]);
  const profile = useMemo(
    () => [
      [0.0, 0],
      [0.09, 0],
      [0.13, 0.08],
      [0.15, 0.2],
      [0.1, 0.34],
      [0.06, 0.4],
      [0.08, 0.46],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    [],
  );
  useFrame(() => {
    list.forEach((_, i) => {
      if (whole.current[i]) whole.current[i]!.visible = !vaseBroken[i];
      if (shards.current[i]) shards.current[i]!.visible = Boolean(vaseBroken[i]);
    });
  });
  return (
    <>
      {list.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <group
            ref={(g) => {
              whole.current[i] = g;
            }}
          >
            <mesh castShadow>
              <latheGeometry args={[profile, 18]} />
              <meshStandardMaterial color="#8a6a4a" roughness={0.35} metalness={0.05} side={THREE.DoubleSide} />
            </mesh>
          </group>
          <group
            visible={false}
            ref={(g) => {
              shards.current[i] = g;
            }}
          >
            {Array.from({ length: 7 }, (_, k) => (
              <mesh key={k} position={[Math.cos(k * 2.1) * 0.18 * (0.5 + (k % 3) * 0.3), 0.012, Math.sin(k * 2.1) * 0.2]} rotation={[0.2 * k, k, 0.3]}>
                <boxGeometry args={[0.06, 0.012, 0.04]} />
                <meshStandardMaterial color="#8a6a4a" roughness={0.4} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </>
  );
}

// ciorile si senzorii: cand ii declansezi, cioara zboara (dispare o vreme), senzorul clipeste rosu
export const alarmUntil: number[] = [];

export function Alarms({ list }: { list: { at: [number, number]; kind: "crow" | "sensor" }[] }) {
  const items = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    list.forEach((a, i) => {
      const g = items.current[i];
      if (!g) return;
      const active = (alarmUntil[i] ?? 0) > t;
      if (a.kind === "crow") g.visible = !active;
      else {
        const led = g.children[1] as THREE.Mesh;
        (led.material as THREE.MeshBasicMaterial).color.set(active && Math.sin(t * 20) > 0 ? "#ff2020" : "#401010");
      }
    });
  });
  return (
    <>
      {list.map((a, i) =>
        a.kind === "crow" ? (
          // o cioara pe o creanga, la vreo doi metri
          <group
            key={i}
            position={[a.at[0], 2.1, a.at[1]]}
            rotation={[0, i * 1.7, 0]}
            scale={1.6}
            ref={(g) => {
              items.current[i] = g;
            }}
          >
            <mesh scale={[0.11, 0.1, 0.2]}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color="#0c0c0e" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.1, 0.16]}>
              <sphereGeometry args={[0.065, 8, 8]} />
              <meshStandardMaterial color="#0c0c0e" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.09, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.02, 0.09, 6]} />
              <meshStandardMaterial color="#1a1a1a" />
            </mesh>
            <mesh position={[0, -0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.025, 0.035, 0.9, 6]} />
              <meshStandardMaterial color="#3a2e24" roughness={1} />
            </mesh>
          </group>
        ) : (
          // senzorul: o cutiuta alba in colt, cu un led
          <group
            key={i}
            position={[a.at[0], 2.5, a.at[1]]}
            ref={(g) => {
              items.current[i] = g;
            }}
          >
            <mesh>
              <boxGeometry args={[0.1, 0.12, 0.06]} />
              <meshStandardMaterial color="#e8e6e0" roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.03, 0.035]}>
              <sphereGeometry args={[0.012, 8, 8]} />
              <meshBasicMaterial color="#401010" toneMapped={false} />
            </mesh>
          </group>
        ),
      )}
    </>
  );
}

// unde stai cand intri in ventilatie: putin in fata gurii, pe podea libera
export function ventStand([x, z]: [number, number]): [number, number] {
  return collide(x, z, 0.35);
}

// gura de ventilatie: un gratar de tabla jos pe perete
export function Vents({ list }: { list: [number, number][] }) {
  return (
    <>
      {list.map((v, i) => {
        const [sx, sz] = ventStand(v);
        // spre ce parte se uita gratarul: dinspre perete spre camera
        const yaw = Math.atan2(sx - v[0], sz - v[1]);
        return (
          <group key={i} position={[v[0] + Math.sin(yaw) * 0.04, 0.28, v[1] + Math.cos(yaw) * 0.04]} rotation={[0, yaw, 0]}>
            <mesh>
              <boxGeometry args={[0.6, 0.4, 0.03]} />
              <meshStandardMaterial color="#202224" metalness={0.6} roughness={0.5} />
            </mesh>
            {[-0.13, -0.065, 0, 0.065, 0.13].map((y) => (
              <mesh key={y} position={[0, y, 0.02]} rotation={[0.5, 0, 0]}>
                <boxGeometry args={[0.54, 0.035, 0.01]} />
                <meshStandardMaterial color="#6a6e70" metalness={0.8} roughness={0.35} />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
}

// fantoma din psihoza: Paznicul, intunecat, acolo unde nu e; apare o clipa si dispare
export function Phantom({ look, at }: { look: RenderLook; at: { current: { x: number; z: number; yaw: number; until: number } } }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const p = at.current;
    g.current.visible = clock.elapsedTime < p.until;
    g.current.position.set(p.x, 0, p.z);
    g.current.rotation.y = p.yaw;
  });
  return (
    <group ref={g} visible={false}>
      <Suspense fallback={null}>
        <Character look={look} action="idle" speed={0.3} />
      </Suspense>
    </group>
  );
}
