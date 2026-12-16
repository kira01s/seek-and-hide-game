"use client";
// personajul tau pe pagina de start: cum arati cand te ascunzi si cum arati ca Paznic, cum ti i-ai facut in editor
import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { isTouch, useInView } from "@/components/game/useInView";
import { Character } from "@/components/game/character/Character";
import { renderHider, renderSeeker } from "@/components/game/character/look";
import { useAppearanceStore } from "@/components/game/character/appearance";

// se rotesc incet, ca sa vezi tinuta din toate partile
function Turn({ children, x }: { children: React.ReactNode; x: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.35;
  });
  return (
    <group ref={g} position={[x, 0, 0]} rotation={[0, x < 0 ? 0.5 : -0.5, 0]}>
      {children}
    </group>
  );
}

export default function CharacterPreview() {
  const look = useAppearanceStore((s) => s.look);
  const ready = useAppearanceStore((s) => s.ready);
  const hider = useMemo(() => renderHider(look.hider), [look.hider]);
  const seeker = useMemo(() => renderSeeker(look.seeker), [look.seeker]);
  // nu primeste atingeri (scroll-ul trece prin el) si sta pe loc cand nu se vede
  const [ref, inView] = useInView<HTMLDivElement>();
  const [touch] = useState(isTouch);
  return (
    <div ref={ref} className="pointer-events-none h-full w-full">
    <Canvas dpr={touch ? 1 : [1, 1.5]} frameloop={inView ? "always" : "never"} camera={{ position: [0, 1.1, 4.8], fov: 36 }} onCreated={({ camera }) => camera.lookAt(0, 0.88, 0)}>
      <ambientLight intensity={1.1} />
      <directionalLight position={[2, 4, 4]} intensity={2.8} color="#ffe7c4" />
      <directionalLight position={[-2.5, 2, 3]} intensity={1.2} color="#ffffff" />
      <directionalLight position={[-3, 3, -3]} intensity={1.4} color="#7d93c8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.4, 48]} />
        <meshStandardMaterial color="#141414" />
      </mesh>
      <Suspense fallback={null}>
        {ready && (
          <>
            <Turn x={-0.7}>
              <Character look={hider} action="idle" />
            </Turn>
            <Turn x={0.7}>
              <Character look={seeker} action="torch" />
            </Turn>
          </>
        )}
      </Suspense>
    </Canvas>
    </div>
  );
}
