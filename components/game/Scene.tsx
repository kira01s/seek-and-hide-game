"use client";
import { useRef, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { CAMERA_POS, LOOK_AT, Dust, Figure, Flashlight, Hallway } from "./world";

// cineva sta in usa din stanga si clipeste din cand in cand
function Lurker() {
  const eyes = useRef<THREE.Group>(null);
  const blink = useRef({ next: 2.5, until: 0 });

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (t > blink.current.next) {
      blink.current.until = t + 0.14;
      blink.current.next = t + 3 + Math.random() * 4;
    }
    if (eyes.current) eyes.current.visible = t > blink.current.until;
  });

  return <Figure position={[-2.15, 0, -6]} rotationY={Math.PI / 2.6} eyes={eyes} />;
}

type SceneProps = {
  // element care primeste evenimentele mouse-ului (ex: tot hero-ul, ca lanterna sa mearga si peste text)
  eventSource?: RefObject<HTMLElement | null>;
  // false = camera fixa, fara rotire/zoom (folosit ca fundal)
  controls?: boolean;
};

export default function Scene({ eventSource, controls = true }: SceneProps) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.5]}
      camera={{ position: CAMERA_POS, fov: 62 }}
      eventSource={eventSource}
      eventPrefix={eventSource ? "client" : undefined}
    >
      <color attach="background" args={["#020202"]} />
      <fog attach="fog" args={["#020202", 3, 22]} />
      <ambientLight intensity={0.03} />

      <Flashlight />
      <Hallway />
      <Lurker />
      <Dust />

      {/* doar cand se poate roti: OrbitControls pune "touch-action: none" pe element chiar si oprit,
          iar pe telefon degetul ar misca lanterna in loc sa dea scroll pagina */}
      {controls && <OrbitControls target={LOOK_AT} />}
      <EffectComposer>
        <Bloom intensity={0.7} luminanceThreshold={0.6} mipmapBlur />
        <Vignette darkness={0.75} />
      </EffectComposer>
    </Canvas>
  );
}
