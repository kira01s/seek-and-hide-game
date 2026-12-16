"use client";
// usile dintre camere: se rotesc pe balamale dupa cat de deschise sunt
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { level, type RoomDoor } from "./level";
import { Mat } from "./materials";

function Panel({ door }: { door: RoomDoor }) {
  const hinge = useRef<THREE.Group>(null);
  useFrame(() => {
    if (hinge.current) hinge.current.rotation.y = door.swing * door.open * (Math.PI / 2);
  });
  const w = door.width;
  // deschisa, usa sta fix la 90 de grade, lipita de stalpul tocului: balamaua e pe muchia golului, iar fata
  // stalpului (0.5 cm in gol, vezi roomWalls) ramane in grosimea canatului si nu se vede. Cu balamaua 3 cm in gol
  // si usa la 86 de grade ramanea intre ele o fanta de sub un pixel, care palpaia cand se misca privirea; cu
  // usa la 86 de grade, canatul taia tocul sub un unghi mic si dunga dintre ele palpaia
  const leaf = w - 0.03;
  const c = leaf / 2;
  return (
    <group position={[door.x, 0, door.z]} rotation={[0, door.rot, 0]}>
      <group ref={hinge} position={[-w / 2, 0, 0]}>
        <mesh position={[c, 1.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[leaf, 2.08, 0.045]} />
          <Mat k="wood" color="#5b4636" size={[w, 2.08]} />
        </mesh>
        {/* doua panouri adancite, ca la usile vechi */}
        {[0.55, 1.45].map((y) => (
          <mesh key={y} position={[c, y, 0]}>
            <boxGeometry args={[w * 0.62, 0.62, 0.052]} />
            <meshStandardMaterial color="#4a3829" roughness={0.9} />
          </mesh>
        ))}
        {[1, -1].map((s) => (
          <mesh key={s} position={[leaf - 0.09, 1.0, s * 0.04]}>
            <sphereGeometry args={[0.032, 10, 8]} />
            <meshStandardMaterial color="#8a7550" metalness={0.8} roughness={0.35} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export default function RoomDoors() {
  return (
    <>
      {level.roomDoors.map((d) => (
        <Panel key={`${level.map.id}-${d.id}`} door={d} />
      ))}
    </>
  );
}
