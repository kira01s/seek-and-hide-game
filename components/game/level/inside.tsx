"use client";
// ascunzatoarea vazuta din interior: pereti aproape de fata ta si lumina care intra doar prin crapaturi
// (fara ea, camera statea in lemnul usii si vedeai negru; ca in dulapurile din Outlast, vezi afara doar printre scanduri)
import { useMemo } from "react";
import * as THREE from "three";
import { KIND } from "./kinds";
import type { SpotKind } from "./types";

// o gaura in usa: u de-a latul (0 = mijloc), v pe inaltime (0 = mijloc), in metri
type Gap = { u: number; v: number; w: number; h: number };
type Shell = {
  // usa incepe putin deasupra podelei (fata de masa, usa de toaleta) si se poate opri sub tavan
  bottom: number;
  top: number;
  gaps: (w: number, h: number) => Gap[];
  // panza in loc de lemn: lumina trece prin ea, se vad umbre
  fabric?: { opacity: number; sides?: boolean };
  // patul: dedesubt e loc doar cat sa stai culcat
  height?: number;
};

const slats = (count: number, from: number, step: number, w: number, h = 0.012): Gap[] =>
  Array.from({ length: count }, (_, i) => ({ u: 0, v: from - i * step, w, h }));

export const SHELLS: Partial<Record<SpotKind, Shell>> = {
  // doua usi care nu se mai inchid bine: o dunga pe mijloc, cat sa vezi camera printre ele
  wardrobe: { bottom: 0.02, top: 0, gaps: (_, h) => [{ u: 0.004, v: 0.05, w: 0.045, h: h - 0.3 }] },
  cabinet: { bottom: 0.02, top: 0, gaps: (_, h) => [{ u: 0, v: 0, w: 0.035, h: h - 0.12 }] },
  // usa de toaleta: loc mare dedesubt, deasupra e deschis
  stall: { bottom: 0.26, top: 0.2, gaps: (w, h) => [{ u: w / 2 - 0.05, v: 0, w: 0.03, h: h - 0.7 }] },
  // fantele de aerisire, sus si jos, ca la vestiare
  locker: { bottom: 0.01, top: 0, gaps: (_, h) => [...slats(6, h / 2 - 0.16, 0.04, 0.3, 0.016), ...slats(3, -h / 2 + 0.22, 0.04, 0.3, 0.016)] },
  // capacul tinut un deget mai sus: o fanta de-a latul, in dreptul ochilor, si gaura cheii
  chest: { bottom: 0, top: 0.06, gaps: (w, h) => [{ u: 0, v: h / 2 - 0.1, w: 0.016, h: 0.03 }, { u: 0, v: h / 2 - 0.02, w: w - 0.1, h: 0.03 }] },
  // fata de masa, cuvertura, cearsaful: panza, cu loc la podea (de acolo vezi picioarele lui)
  table: { bottom: 0.16, top: 0, gaps: () => [], fabric: { opacity: 0.86 } },
  bed: { bottom: 0.13, top: 0, gaps: () => [], fabric: { opacity: 0.85 }, height: 0.4 },
  sheet: { bottom: 0.05, top: 0, gaps: () => [], fabric: { opacity: 0.78, sides: true } },
  curtain: { bottom: 0.06, top: 0, gaps: (w) => [{ u: w / 2 - 0.05, v: 0, w: 0.04, h: 1.6 }], fabric: { opacity: 0.88 } },
};

function rect(path: THREE.Path, x0: number, y0: number, x1: number, y1: number) {
  path.moveTo(x0, y0);
  path.lineTo(x1, y0);
  path.lineTo(x1, y1);
  path.lineTo(x0, y1);
  path.lineTo(x0, y0);
}

// fata cu gauri: o forma plina din care taiem crapaturile
function doorGeometry(w: number, h: number, gaps: Gap[]) {
  const shape = new THREE.Shape();
  rect(shape, -w / 2, -h / 2, w / 2, h / 2);
  for (const g of gaps) {
    const hole = new THREE.Path();
    // gaurile se tin departe de margine, altfel forma se rupe
    const x0 = Math.max(-w / 2 + 0.01, g.u - g.w / 2);
    const x1 = Math.min(w / 2 - 0.01, g.u + g.w / 2);
    const y0 = Math.max(-h / 2 + 0.01, g.v - g.h / 2);
    const y1 = Math.min(h / 2 - 0.01, g.v + g.h / 2);
    // gaurile se deseneaza invers fata de forma
    hole.moveTo(x0, y0);
    hole.lineTo(x0, y1);
    hole.lineTo(x1, y1);
    hole.lineTo(x1, y0);
    hole.lineTo(x0, y0);
    shape.holes.push(hole);
  }
  return new THREE.ShapeGeometry(shape);
}

export function InsideShell({ kind }: { kind: SpotKind }) {
  const shell = SHELLS[kind];
  const hit = KIND[kind].hitbox;
  const built = useMemo(() => {
    if (!shell) return null;
    const w = hit.size[0] * 0.94;
    const d = hit.size[2] * 0.94;
    const h = shell.height ?? hit.size[1] * 0.97;
    const y = shell.height !== undefined ? shell.height / 2 : hit.position[1];
    const doorH = h - shell.bottom - shell.top;
    const gaps = shell.gaps(w, doorH);
    return { w, d, h, y, doorH, doorY: (shell.bottom - shell.top) / 2, gaps, door: doorGeometry(w, doorH, gaps) };
  }, [shell, hit]);
  if (!shell || !built) return null;
  const { w, d, h, y, doorH, doorY, gaps, door } = built;
  // inauntru nu bate nicio lampa: culori stinse, fiecare perete altfel (umbra falsa), ca sa-ti dai seama unde esti
  const tone = (c: string) =>
    shell.fabric?.sides ? (
      <meshBasicMaterial color={c} transparent opacity={shell.fabric.opacity} depthWrite={false} side={THREE.DoubleSide} />
    ) : (
      <meshBasicMaterial color={c} side={THREE.DoubleSide} />
    );
  const metal = kind === "locker" || kind === "stall";
  const [back, side, ceil] = metal ? ["#1f2427", "#272d31", "#171b1d"] : ["#21190f", "#2b2116", "#1a130c"];
  const cloth = shell.fabric && (
    <meshBasicMaterial color="#3d352c" transparent opacity={shell.fabric.opacity} depthWrite={false} side={THREE.DoubleSide} />
  );
  return (
    <group position={[hit.position[0], y, hit.position[2]]}>
      {/* spatele, lateralele, tavanul: aproape de tine */}
      <mesh position={[0, 0, -d / 2]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color={back} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-w / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[d, h]} />
        {tone(side)}
      </mesh>
      <mesh position={[w / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[d, h]} />
        {tone(side)}
      </mesh>
      <mesh position={[0, h / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, d]} />
        {tone(ceil)}
      </mesh>
      {/* usa, cu crapaturile ei; sau panza */}
      <mesh position={[0, doorY, d / 2]} geometry={door}>
        {cloth ?? <meshBasicMaterial color={metal ? "#22282b" : "#2e2317"} side={THREE.DoubleSide} />}
      </mesh>
      {/* praful din crapaturi prinde lumina: dunga se vede si cand afara e bezna */}
      {gaps.map((g, i) => (
        <mesh key={i} position={[g.u, doorY + g.v, d / 2 - 0.004]}>
          <planeGeometry args={[g.w + 0.03, Math.min(g.h + 0.03, doorH)]} />
          <meshBasicMaterial color="#9fb0c8" transparent opacity={0.07} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      <Dressing kind={kind} w={w} d={d} h={h} />
    </group>
  );
}

// ce e inauntru, ca sa recunosti locul: hainele din dulap, sipcile patului, teava de sub chiuveta
function Dressing({ kind, w, d, h }: { kind: SpotKind; w: number; d: number; h: number }) {
  const dark = (c: string) => <meshBasicMaterial color={c} />;
  if (kind === "wardrobe")
    return (
      <group>
        {/* bara si doua haine atarnate, pe margini (la mijloc stai tu) */}
        <mesh position={[0, h / 2 - 0.16, -d / 6]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, w * 0.96, 8]} />
          {dark("#4a4036")}
        </mesh>
        {[-1, 1].map((sgn) => (
          <group key={sgn} position={[sgn * (w / 2 - 0.12), h / 2 - 0.62, -d / 6]}>
            <mesh>
              <boxGeometry args={[0.16, 0.9, 0.38]} />
              {dark(sgn < 0 ? "#2c2a30" : "#33281f")}
            </mesh>
            <mesh position={[0, 0.47, 0]}>
              <boxGeometry args={[0.03, 0.06, 0.36]} />
              {dark("#3d3a35")}
            </mesh>
          </group>
        ))}
        {/* pantofi pe fundul dulapului */}
        <mesh position={[w / 2 - 0.2, -h / 2 + 0.05, -d / 4]}>
          <boxGeometry args={[0.22, 0.08, 0.1]} />
          {dark("#18120d")}
        </mesh>
      </group>
    );
  if (kind === "bed")
    return (
      <group>
        {/* sipcile de sub saltea, deasupra capului */}
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} position={[0, h / 2 - 0.03, -d / 2 + (i + 0.5) * (d / 7)]}>
            <boxGeometry args={[w * 0.98, 0.025, 0.09]} />
            {dark("#3a2b1c")}
          </mesh>
        ))}
        {/* praful si o cutie uitata */}
        <mesh position={[-w / 2 + 0.3, -h / 2 + 0.07, -d / 3]}>
          <boxGeometry args={[0.4, 0.14, 0.3]} />
          {dark("#3b3326")}
        </mesh>
      </group>
    );
  if (kind === "cabinet")
    return (
      <group>
        {/* teava de la chiuveta, in forma de U */}
        <mesh position={[0, h / 2 - 0.15, -d / 4]}>
          <cylinderGeometry args={[0.025, 0.025, 0.3, 10]} />
          {dark("#5b5e60")}
        </mesh>
        <mesh position={[-w / 2 + 0.2, -h / 2 + 0.1, -d / 4]}>
          <cylinderGeometry args={[0.07, 0.07, 0.2, 12]} />
          {dark("#3f4a52")}
        </mesh>
      </group>
    );
  if (kind === "locker")
    return (
      <group>
        <mesh position={[0, h / 2 - 0.3, 0]}>
          <boxGeometry args={[w * 0.96, 0.015, d * 0.9]} />
          {dark("#30373b")}
        </mesh>
        <mesh position={[w / 2 - 0.12, h / 2 - 0.6, -d / 4]}>
          <boxGeometry args={[0.12, 0.5, 0.18]} />
          {dark("#25303a")}
        </mesh>
      </group>
    );
  if (kind === "chest")
    return (
      <group>
        {/* paturi vechi impaturite pe fund */}
        <mesh position={[0, -h / 2 + 0.06, -d / 4]}>
          <boxGeometry args={[w * 0.8, 0.1, d * 0.4]} />
          {dark("#3a2f2a")}
        </mesh>
      </group>
    );
  return null;
}
