"use client";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";

export default function Scene() {
  return (
    <Canvas camera={{ position: [0, 2, 5], fov: 60 }}>
      <color attach="background" args={["#050505"]} />
      <fog attach="fog" args={["#050505", 3, 12]} />
      <ambientLight intensity={0.05} />
      <spotLight position={[0, 4, 2]} angle={0.4} penumbra={0.8} intensity={60} />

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