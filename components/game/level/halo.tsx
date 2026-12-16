"use client";
// o sclipire in jurul unui obiect (o siguranta, un bilet, monitorul): arata ca o lumina mica, dar nu e una.
// Fiecare lumina adevarata se calculeaza pentru fiecare pixel de pe ecran; pe placile video integrate,
// cateva zeci de luminite il faceau sa mearga greu
import { useMemo } from "react";
import * as THREE from "three";

let texture: THREE.Texture | null = null;
export function glow() {
  if (texture) return texture;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.3, "rgba(255,255,255,0.35)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const noRaycast = () => undefined;

type HaloProps = {
  position?: [number, number, number];
  color: string;
  size?: number;
  opacity?: number;
  matRef?: React.Ref<THREE.SpriteMaterial>;
};

export default function Halo({ position = [0, 0, 0], color, size = 0.8, opacity = 0.45, matRef }: HaloProps) {
  const map = useMemo(() => glow(), []);
  return (
    // raycast gol: razele luminii (te vede? e luminat?) trec prin ea, nu se opresc intr-o sclipire
    <sprite position={position} scale={[size, size, size]} renderOrder={2} raycast={noRaycast}>
      <spriteMaterial ref={matRef} map={map} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </sprite>
  );
}
