"use client";
// UNEALTA (doar in dezvoltare): fiecare ascunzatoare cu cineva inauntru, vazuta din fata, ca sa vedem daca se ascunde de-adevaratelea
// /unelte-ascunzatori?loc=casa  ->  window.__view(i, side)  ->  numele ascunzatorii
// /unelte-ascunzatori?boti=1  ->  botii unul langa altul, ca sa vedem daca arata diferit
import { Suspense, useEffect, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import LevelView from "@/components/game/level/LevelView";
import { SPOTS, entryPoint, level, loadMap } from "@/components/game/level/level";
import { lookFor, renderHider } from "@/components/game/character/look";
import { Character } from "@/components/game/character/Character";
import { usePresets } from "@/components/game/character/presets";
import { botNames } from "@/components/game/level/level";

function LookAt({ y }: { y: number }) {
  const { camera } = useThree();
  useEffect(() => camera.lookAt(0, y, 0), [camera, y]);
  return null;
}

function Lineup() {
  const looks = botNames("seek").map((name) => renderHider(lookFor(name)));
  return (
    <Canvas shadows camera={new URLSearchParams(location.search).get("cap") ? { fov: 22, position: [0, 1.62, 3.2] } : { fov: 40, position: [0, 0.95, 5.2] }} gl={{ preserveDrawingBuffer: true }} onCreated={({ scene }) => Object.assign(window, { __scene: scene })}>
      <color attach="background" args={["#2a2a2e"]} />
      <ambientLight intensity={1.2} />
      <directionalLight position={[2, 5, 4]} intensity={2} castShadow />
      <LookAt y={new URLSearchParams(location.search).get("cap") ? 1.55 : 0.95} />
      <Suspense fallback={null}>
        {looks.map((look, i) => (
          <Character key={i} look={look} action="idle" position={[(i - 1) * 1.1, 0, 0]} rotationY={Number(new URLSearchParams(location.search).get("rot") ?? 0)} />
        ))}
      </Suspense>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#444" />
      </mesh>
    </Canvas>
  );
}

const LOOK = renderHider(lookFor("Maya"));

function Aim() {
  const { camera, scene } = useThree();
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    // side: 0 din fata, 1 dintr-o parte, 2 de aproape
    w.__view = (i: number, side = 0) => {
      const s = SPOTS[i];
      const [ex, ez] = entryPoint(s);
      const [x, , z] = s.position;
      let dx = ex - x;
      let dz = ez - z;
      const d = Math.hypot(dx, dz) || 1;
      dx /= d;
      dz /= d;
      if (side === 1) [dx, dz] = [dx * 0.6 + dz * 0.8, dz * 0.6 - dx * 0.8];
      const far = side === 2 ? 1.6 : 3.2;
      camera.position.set(x + dx * far, 1.55, z + dz * far);
      camera.lookAt(x, 0.9, z);
      return `${s.id} (${s.kind})`;
    };
    w.__count = SPOTS.length;
    w.__scene = scene;
  }, [camera, scene]);
  return null;
}

export default function SpotCheck() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // harta vine din ?loc=, care se citeste doar in browser
    const id = setTimeout(() => {
      void usePresets.getState().load();
      loadMap(new URLSearchParams(location.search).get("loc") ?? "casa");
      setReady(true);
    });
    return () => clearTimeout(id);
  }, []);
  if (process.env.NODE_ENV === "production" || !ready) return null;
  if (new URLSearchParams(location.search).get("boti"))
    return (
      <div style={{ width: "100vw", height: "100vh" }}>
        <Lineup />
      </div>
    );
  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <Canvas shadows camera={{ fov: 60 }} gl={{ preserveDrawingBuffer: true }}>
        <color attach="background" args={[level.map.theme.background]} />
        <ambientLight intensity={1.6} />
        <directionalLight position={[3, 8, 5]} intensity={1.5} />
        <Suspense fallback={null}>
          <LevelView occupied={() => true} lookOf={() => LOOK} />
        </Suspense>
        <Aim />
      </Canvas>
    </div>
  );
}
