"use client";
// usa camerei Paznicului: se deschide spre inauntru cand vine el (are cheia) sau dupa ce ai fortat-o
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { level } from "./level";
import { Mat } from "./materials";

// spre ce parte e camera fata de usa: usa se deschide inauntru
function inward() {
  const office = level.map.office;
  const door = level.door;
  const room = level.map.rooms.find((r) => r.id === office?.room);
  if (!door || !room) return 1;
  const [x0, z0, x1, z1] = room.rect;
  return Math.sign(((x0 + x1) / 2 - door.x) * Math.sin(door.rot) + ((z0 + z1) / 2 - door.z) * Math.cos(door.rot)) || 1;
}

export default function OfficeDoor() {
  const hinge = useRef<THREE.Group>(null);
  const lock = useRef<THREE.Mesh>(null);
  const side = inward();

  useFrame((_, delta) => {
    const door = level.door;
    if (!door || !hinge.current) return;
    const target = !door.locked || door.wants ? 1 : 0;
    door.open += (target - door.open) * Math.min(1, delta * 3);
    if (Math.abs(target - door.open) < 0.002) door.open = target;
    hinge.current.rotation.y = -side * door.open * 1.55;
    if (lock.current) lock.current.visible = door.locked;
  });

  const door = level.door;
  if (!door) return null;
  const w = door.width;

  return (
    <group position={[door.x, 0, door.z]} rotation={[0, door.rot, 0]}>
      <group ref={hinge} position={[-w / 2, 0, 0]}>
        <mesh position={[w / 2, 1.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[w - 0.04, 2.08, 0.05]} />
          <Mat k="wood" color="#6a5444" size={[w, 2.08]} />
        </mesh>
        {/* clanta, pe ambele fete */}
        {[1, -1].map((s) => (
          <mesh key={s} position={[w - 0.12, 1.0, s * 0.045]}>
            <sphereGeometry args={[0.035, 10, 8]} />
            <meshStandardMaterial color="#8a7550" metalness={0.8} roughness={0.35} />
          </mesh>
        ))}
        {/* lacatul, pe partea dinspre afara */}
        <mesh ref={lock} position={[w - 0.12, 1.22, -side * 0.06]}>
          <boxGeometry args={[0.07, 0.08, 0.03]} />
          <meshStandardMaterial color="#9a8148" metalness={0.85} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}
