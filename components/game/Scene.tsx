"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";

function Flashlight() {
  const light = useRef<THREE.SpotLight>(null);
  const { camera, pointer } = useThree();

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const floor = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const l = light.current;
    if (!l) return;

    // lanterna pleaca din pozitia camerei
    l.position.copy(camera.position);

    // directia: unde loveste raza mouse-ului podeaua
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.ray.intersectPlane(floor, hit)) {
      l.target.position.lerp(hit, 0.15);
      l.target.updateMatrixWorld();
    }
  });

  return (
    <spotLight
      ref={light}
      color="#ffe7b0"
      intensity={200}
      angle={0.35}
      penumbra={0.7}
      decay={2}
    />
  );
}

export default function Scene() {
  return (
    <Canvas camera={{ position: [0, 2, 5], fov: 60 }}>
      <color attach="background" args={["#020202"]} />
      <fog attach="fog" args={["#020202", 3, 12]} />
      <ambientLight intensity={0.02} />

      <Flashlight />

      {/* podea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>

      {/* obiect de test */}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#8b0000" />
      </mesh>

      <OrbitControls />
      <EffectComposer>
        <Bloom intensity={0.6} />
        <Vignette darkness={0.7} />
      </EffectComposer>
    </Canvas>
  );
}