"use client";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Sparkles } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";

const CAMERA_POS: [number, number, number] = [0, 1.6, 4.5];
const LOOK_AT: [number, number, number] = [0, 1.2, -4];

const HALL_WIDTH = 5;
const HALL_HEIGHT = 3.2;
const HALL_LENGTH = 30;
const HALL_CENTER_Z = -8;
const END_Z = -13;

function Flashlight() {
  const light = useRef<THREE.SpotLight>(null);
  const { camera, pointer } = useThree();

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const floor = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const aim = useMemo(() => new THREE.Vector2(), []);
  const last = useRef({ x: 0, y: 0, movedAt: -10 });
  const flicker = useRef({ next: 4, until: 0 });

  useFrame(({ clock }) => {
    const l = light.current;
    if (!l) return;
    const t = clock.elapsedTime;

    // lanterna pleaca din pozitia camerei
    l.position.copy(camera.position);

    // fara mouse (telefon, sau utilizatorul nu misca) lanterna "cauta" singura
    if (pointer.x !== last.current.x || pointer.y !== last.current.y) {
      last.current = { x: pointer.x, y: pointer.y, movedAt: t };
    }
    const idle = t - last.current.movedAt > 3;
    if (idle) aim.set(Math.sin(t * 0.35) * 0.55, -0.15 + Math.sin(t * 0.6) * 0.12);
    else aim.copy(pointer);

    // directia: unde loveste raza podeaua; daca tinti spre orizont, un punct in fata
    raycaster.setFromCamera(aim, camera);
    const onFloor = raycaster.ray.intersectPlane(floor, hit);
    if (!onFloor || hit.distanceTo(camera.position) > 14) raycaster.ray.at(10, hit);
    l.target.position.lerp(hit, idle ? 0.04 : 0.15);
    l.target.updateMatrixWorld();

    // bateria nu e perfecta: din cand in cand lumina paleste
    if (t > flicker.current.next) {
      flicker.current.until = t + 0.25 + Math.random() * 0.35;
      flicker.current.next = t + 5 + Math.random() * 6;
    }
    const flickering = t < flicker.current.until;
    l.intensity = flickering ? 60 + Math.random() * 140 : 220;
  });

  return (
    <spotLight
      ref={light}
      color="#ffe7b0"
      intensity={220}
      angle={0.38}
      penumbra={0.75}
      decay={2}
      distance={22}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-bias={-0.0004}
    />
  );
}

function Doorway({ side, z }: { side: -1 | 1; z: number }) {
  const x = side * (HALL_WIDTH / 2 - 0.02);
  const rotY = side === -1 ? Math.PI / 2 : -Math.PI / 2;
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* golul usii: negru complet, nu se lumineaza */}
      <mesh position={[0, 1.05, 0.005]}>
        <planeGeometry args={[1, 2.1]} />
        <meshBasicMaterial color="#000" />
      </mesh>
      {/* tocul */}
      {[-0.55, 0.55].map((dx) => (
        <mesh key={dx} position={[dx, 1.1, 0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.1, 2.2, 0.1]} />
          <meshStandardMaterial color="#3a2f26" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 2.2, 0.05]} castShadow receiveShadow>
        <boxGeometry args={[1.2, 0.1, 0.1]} />
        <meshStandardMaterial color="#3a2f26" roughness={0.8} />
      </mesh>
    </group>
  );
}

// cineva sta in usa din stanga; se vede doar cand il prinzi cu lanterna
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

  const skin = <meshStandardMaterial color="#26221f" roughness={1} />;

  return (
    <group position={[-2.15, 0, -6]} rotation={[0, Math.PI / 2.6, 0]}>
      <mesh position={[0, 1.66, 0]} castShadow>
        <sphereGeometry args={[0.13, 20, 20]} />
        {skin}
      </mesh>
      <mesh position={[0, 1.08, 0]} castShadow>
        <capsuleGeometry args={[0.2, 0.62, 6, 14]} />
        {skin}
      </mesh>
      {[-0.27, 0.27].map((x) => (
        <mesh key={`arm${x}`} position={[x, 1.02, 0]} rotation={[0, 0, x > 0 ? 0.08 : -0.08]} castShadow>
          <capsuleGeometry args={[0.055, 0.72, 4, 10]} />
          {skin}
        </mesh>
      ))}
      {[-0.09, 0.09].map((x) => (
        <mesh key={`leg${x}`} position={[x, 0.4, 0]} castShadow>
          <capsuleGeometry args={[0.075, 0.68, 4, 10]} />
          {skin}
        </mesh>
      ))}
      <group ref={eyes} position={[0, 1.68, 0.115]}>
        {[-0.045, 0.045].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <sphereGeometry args={[0.014, 8, 8]} />
            <meshBasicMaterial color="#ff2a1a" toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Hallway() {
  const wall = <meshStandardMaterial color="#2b2622" roughness={0.95} />;
  return (
    <group>
      {/* podea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, HALL_CENTER_Z]} receiveShadow>
        <planeGeometry args={[HALL_WIDTH, HALL_LENGTH]} />
        <meshStandardMaterial color="#1d1915" roughness={0.85} />
      </mesh>
      {/* tavan */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, HALL_HEIGHT, HALL_CENTER_Z]}>
        <planeGeometry args={[HALL_WIDTH, HALL_LENGTH]} />
        <meshStandardMaterial color="#141210" roughness={1} />
      </mesh>
      {/* pereti */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-HALL_WIDTH / 2, HALL_HEIGHT / 2, HALL_CENTER_Z]} receiveShadow>
        <planeGeometry args={[HALL_LENGTH, HALL_HEIGHT]} />
        {wall}
      </mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[HALL_WIDTH / 2, HALL_HEIGHT / 2, HALL_CENTER_Z]} receiveShadow>
        <planeGeometry args={[HALL_LENGTH, HALL_HEIGHT]} />
        {wall}
      </mesh>
      {/* plinta */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (HALL_WIDTH / 2 - 0.03), 0.06, HALL_CENTER_Z]} receiveShadow>
          <boxGeometry args={[0.06, 0.12, HALL_LENGTH]} />
          <meshStandardMaterial color="#120f0d" />
        </mesh>
      ))}

      <Doorway side={-1} z={-6} />
      <Doorway side={1} z={-2.5} />
      <Doorway side={1} z={-10.5} />

      {/* comoda pe dreapta, cu o rama strambă deasupra */}
      <mesh position={[HALL_WIDTH / 2 - 0.3, 0.45, -5.6]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.9, 1.3]} />
        <meshStandardMaterial color="#2a1f17" roughness={0.7} />
      </mesh>
      <mesh position={[HALL_WIDTH / 2 - 0.03, 1.75, -5.6]} rotation={[0.07, -Math.PI / 2, 0]} castShadow>
        <boxGeometry args={[0.7, 0.9, 0.04]} />
        <meshStandardMaterial color="#4a3a2a" roughness={0.6} />
      </mesh>
      {/* un scaun rasturnat in mijlocul holului */}
      <group position={[0.6, 0.22, -3.6]} rotation={[0, 0.6, Math.PI / 2]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.45, 0.05, 0.45]} />
          <meshStandardMaterial color="#3a2a1d" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.3, -0.2]} castShadow>
          <boxGeometry args={[0.45, 0.6, 0.04]} />
          <meshStandardMaterial color="#3a2a1d" roughness={0.8} />
        </mesh>
      </group>

      {/* peretele din capat, cu o fereastra prin care intra luna */}
      <mesh position={[0, HALL_HEIGHT / 2, END_Z]} receiveShadow>
        <planeGeometry args={[HALL_WIDTH, HALL_HEIGHT]} />
        {wall}
      </mesh>
      <group position={[0, 1.7, END_Z + 0.02]}>
        <mesh>
          <planeGeometry args={[1.1, 1.3]} />
          <meshBasicMaterial color="#5f7fb8" toneMapped={false} />
        </mesh>
        {/* gratiile ferestrei */}
        <mesh position={[0, 0, 0.01]}>
          <boxGeometry args={[0.06, 1.3, 0.02]} />
          <meshBasicMaterial color="#050505" />
        </mesh>
        <mesh position={[0, 0.1, 0.01]}>
          <boxGeometry args={[1.1, 0.06, 0.02]} />
          <meshBasicMaterial color="#050505" />
        </mesh>
      </group>
      <pointLight position={[0, 1.8, END_Z + 1]} color="#6d8cc7" intensity={6} distance={14} decay={1.6} />
    </group>
  );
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
      shadows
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

      {/* praf care pluteste prin lumina */}
      <Sparkles
        count={90}
        scale={[HALL_WIDTH - 0.5, HALL_HEIGHT - 0.4, 9]}
        position={[0, HALL_HEIGHT / 2, -2]}
        size={1.6}
        speed={0.25}
        opacity={0.28}
        color="#ffd98a"
      />

      <OrbitControls enabled={controls} target={LOOK_AT} />
      <EffectComposer>
        <Bloom intensity={0.7} luminanceThreshold={0.6} mipmapBlur />
        <Vignette darkness={0.75} />
      </EffectComposer>
    </Canvas>
  );
}
