"use client";
// urme pe podea, lasate de cine fuge sau se furiseaza; se sterg dupa cateva secunde
// la Seek le vezi tu (urmele botilor); la Hide le vede doar Paznicul (ale tale), tu nu
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

export type Mark = { x: number; z: number; at: number; rot: number };

// cat traieste o urma
export const MARK_LIFE = 7;
const MAX = 80;

export const marks: Mark[] = [];

export function addMark(x: number, z: number, at: number, rot: number) {
  marks.push({ x, z, at, rot });
  if (marks.length > MAX) marks.shift();
}

export function resetMarks() {
  marks.length = 0;
}

// cea mai proaspata urma pe care o vede cineva de la (x, z), nu mai departe de range
export function freshestMark(x: number, z: number, now: number, range: number, visible: (m: Mark) => boolean) {
  for (let i = marks.length - 1; i >= 0; i--) {
    const m = marks[i];
    if (now - m.at > MARK_LIFE) break;
    if (Math.hypot(m.x - x, m.z - z) < range && visible(m)) return m;
  }
  return null;
}

const dummy = new THREE.Object3D();

// zgarieturi rosiatice pe podea, tot mai sterse
export function Marks() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new THREE.PlaneGeometry(0.08, 0.5).rotateX(-Math.PI / 2), []);
  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const now = clock.elapsedTime;
    let n = 0;
    for (const mark of marks) {
      const age = now - mark.at;
      if (age > MARK_LIFE || age < 0) continue;
      const fade = 1 - age / MARK_LIFE;
      // doua-trei zgarieturi paralele, ca de unghii
      for (const dx of [-0.07, 0, 0.07]) {
        dummy.position.set(mark.x + Math.cos(mark.rot) * dx, 0.012, mark.z - Math.sin(mark.rot) * dx);
        dummy.rotation.set(0, mark.rot, 0);
        dummy.scale.set(1, 1, 0.3 + fade * 0.7);
        dummy.updateMatrix();
        m.setMatrixAt(n++, dummy.matrix);
      }
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, MAX * 3]} frustumCulled={false} raycast={() => null}>
      <meshBasicMaterial color="#b0301e" transparent opacity={0.55} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  );
}
