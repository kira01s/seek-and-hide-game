"use client";
// fundalul meniului (ca focul de tabara de la Dead by Daylight): tu langa foc, Paznicul in ceata
import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { isTouch, useInView } from "./useInView";
import { Sparkles } from "@react-three/drei";
import { Character } from "./character/Character";
import { DEFAULT_LOOK, renderHider, renderSeeker } from "./character/look";
import { useAppearanceStore } from "./character/appearance";
import { Mat } from "./level/materials";
import { tree } from "./level/maps/props";
import type { Prop } from "./level/types";

const SEEKER = renderSeeker(DEFAULT_LOOK.seeker);

// focul: lumina care respira
function Fire() {
  const light = useRef<THREE.PointLight>(null);
  const flames = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const k = 0.75 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.06 + Math.random() * 0.06;
    if (light.current) light.current.intensity = 9 * k;
    if (flames.current) flames.current.scale.set(1, 0.8 + k * 0.4, 1);
  });
  return (
    <group>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.45, 0.08, Math.sin(a) * 0.45]}>
            <sphereGeometry args={[0.12, 8, 6]} />
            <meshStandardMaterial color="#3a3833" roughness={1} />
          </mesh>
        );
      })}
      <mesh ref={flames} position={[0, 0.3, 0]}>
        <coneGeometry args={[0.22, 0.6, 8]} />
        <meshBasicMaterial color="#ff8a2a" toneMapped={false} transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <sphereGeometry args={[0.3, 10, 6]} />
        <meshBasicMaterial color="#ff4a10" toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[0, 0.8, 0]} color="#ff8a3a" intensity={9} distance={9} decay={1.6} castShadow />
      <Sparkles count={30} scale={[0.6, 2, 0.6]} position={[0, 1.2, 0]} size={2.5} speed={0.8} color="#ffb060" />
    </group>
  );
}

function Trees() {
  const props = useMemo<Prop[]>(
    () =>
      [
        [-4, -3], [3.5, -4], [-6, 1], [6, 0], [-2, -6], [1, -7], [5, -6.5], [-5, -5.5],
      ].flatMap(([x, z], i) => tree(x, z, 0.9 + (i % 3) * 0.12, false)),
    [],
  );
  return (
    <>
      {props.map((p, i) => {
        const [w, h] = p.size;
        return (
          <mesh key={i} position={p.at} castShadow>
            {p.shape === "cyl" ? <cylinderGeometry args={[w / 2, w / 2, h, 10]} /> : <coneGeometry args={[w / 2, h, 10]} />}
            {p.mat ? <Mat k={p.mat} color={p.color} size={[Math.PI * w, h]} /> : <meshStandardMaterial color={p.color} />}
          </mesh>
        );
      })}
    </>
  );
}

// camera se plimba incet in jurul focului
// right: camera sta la stanga si se uita drept inainte, deci focul si tu ramaneti in jumatatea dreapta a ecranului
function Drift({ right = false }: { right?: boolean }) {
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime * 0.06;
    if (right) {
      const x = -2 + Math.sin(t * 3) * 0.25;
      camera.position.set(x, 1.45 + Math.sin(t * 2) * 0.05, 3.9);
      camera.lookAt(x, 0.75, -1);
      return;
    }
    camera.position.set(Math.sin(t) * 4.2, 1.6 + Math.sin(t * 2) * 0.1, 3.6 + Math.cos(t) * 0.8);
    camera.lookAt(0, 0.7, -1);
  });
  return null;
}

// right: pe pagina de start textul e in stanga: camera se muta la stanga, ca focul si tu sa fiti in jumatatea dreapta
export default function Lobby({ right = false }: { right?: boolean }) {
  const outfit = useAppearanceStore((s) => s.look.hider);
  const ready = useAppearanceStore((s) => s.ready);
  const mine = useMemo(() => renderHider(outfit), [outfit]);
  // e doar fundal: nu primeste atingeri (scroll-ul trece prin el) si sta pe loc cand nu se vede
  const [ref, inView] = useInView<HTMLDivElement>();
  const [touch] = useState(isTouch);
  return (
    <div ref={ref} className="pointer-events-none h-full w-full">
    <Canvas shadows={!touch} dpr={touch ? 1 : [1, 1.25]} frameloop={inView ? "always" : "never"} camera={{ position: right ? [-2, 1.45, 3.9] : [0, 1.6, 4], fov: 45 }}>
      <color attach="background" args={["#030405"]} />
      <fog attach="fog" args={["#030405", 3, 12]} />
      <ambientLight intensity={0.08} />
      <directionalLight position={[-5, 8, -4]} intensity={0.15} color="#7d93c8" />
      <Suspense fallback={null}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[30, 30]} />
          <Mat k="forest" color="#7d8a6c" size={[30, 30]} />
        </mesh>
        <Trees />
        <Fire />
        {ready && <Character look={mine} action="crouch" position={right ? [-0.75, 0, 0.45] : [-0.9, 0, 0.5]} rotationY={right ? 0.55 : Math.PI * 0.7} />}
        {/* Paznicul te pandeste din ceata, cu lanterna stinsa */}
        <Character look={SEEKER} action="idle" speed={0.6} position={[2.6, 0, -5.2]} rotationY={-0.5} />
      </Suspense>
      <Drift right={right} />
    </Canvas>
    </div>
  );
}
