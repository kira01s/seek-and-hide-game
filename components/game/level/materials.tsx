"use client";
// materialele cu textura (lemn, tencuiala, gresie...): pozele sunt in public/textures, CC0 de pe ambientCG
import { useMemo } from "react";
import * as THREE from "three";
import { useTexture } from "@react-three/drei";

export const MATS = [
  "woodOld",
  "parquet",
  "planks",
  "plasterDirty",
  "plaster",
  "tiles",
  "tilesFloor",
  "concrete",
  "grass",
  "forest",
  "leaves",
  "bark",
  "wood",
  "fabric",
  "metal",
  // afara, in filmul cu politia: strada, fatadele, acoperisurile
  "asphalt",
  "bricks",
  "roof",
  "siding",
  "sidingOld",
] as const;
export type MatKey = (typeof MATS)[number];

// cati metri acopera o poza, ca scandurile si faiantul sa aiba marimea reala
export const TILE: Record<MatKey, number> = {
  woodOld: 2,
  parquet: 1.6,
  planks: 2,
  plasterDirty: 3,
  plaster: 2.5,
  tiles: 1.2,
  tilesFloor: 1.6,
  concrete: 3,
  grass: 3,
  forest: 4,
  leaves: 3,
  bark: 1.2,
  wood: 1.2,
  fabric: 0.8,
  metal: 1.2,
  asphalt: 4,
  bricks: 2.2,
  roof: 2.5,
  siding: 2.4,
  sidingOld: 2.4,
};

const ROUGH: Partial<Record<MatKey, number>> = { tiles: 0.6, metal: 0.8, asphalt: 0.75 };

const paths = (k: MatKey) => ({
  map: `/textures/${k}/color.jpg`,
  normalMap: `/textures/${k}/normal.jpg`,
  roughnessMap: `/textures/${k}/rough.jpg`,
});

type MatProps = {
  k: MatKey;
  // nuanta peste textura: tapet ingalbenit, catifea rosie, metal verde
  color?: string;
  // pe cati metri se intinde suprafata (latime, inaltime), ca textura sa se repete la marimea ei
  size?: [number, number];
  side?: THREE.Side;
  metalness?: number;
};

// o copie a texturii cu repetarea potrivita; copiile impart aceeasi poza pe placa video
function tiled(source: THREE.Texture, u: number, v: number, srgb: boolean) {
  const t = source.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(u, v);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  // doar copia trebuie pregatita, nu si poza comuna: needsUpdate ar marca si poza, si ar urca-o iar pe placa
  // video pentru toate materialele (o poza de 1024 la fiecare piesa de mobila redesenata)
  t.version++;
  return t;
}

export function Mat({ k, color = "#ffffff", size = [1, 1], side, metalness = 0 }: MatProps) {
  const tex = useTexture(paths(k));
  const u = Math.max(0.25, size[0] / TILE[k]);
  const v = Math.max(0.25, size[1] / TILE[k]);
  // texturile din cache sunt aceleasi de la o randare la alta (obiectul care le tine, nu): dupa ele memoram
  const { map, normalMap, roughnessMap } = tex;
  const maps = useMemo(
    () => ({
      map: tiled(map, u, v, true),
      normalMap: tiled(normalMap, u, v, false),
      roughnessMap: tiled(roughnessMap, u, v, false),
    }),
    [map, normalMap, roughnessMap, u, v],
  );
  return (
    <meshStandardMaterial
      {...maps}
      color={color}
      roughness={ROUGH[k] ?? 1}
      metalness={metalness}
      side={side}
    />
  );
}

// incarca toate texturile dinainte, ca sa nu apara pe rand cand intri intr-o camera noua
export function preloadMats() {
  for (const k of MATS) useTexture.preload(Object.values(paths(k)));
}
