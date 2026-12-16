"use client";
// three.js recompileaza toate materialele de fiecare data cand se schimba numarul de lumini din scena (o lanterna
// aprinsa, un monitor care apare, alta harta in film). Pe placile video integrate, fiecare recompilare tinea secunde.
// Aici numarul ramane mereu acelasi: lumini stinse tin locul celor care lipsesc
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";

type Spare = { points: THREE.PointLight[]; spots: THREE.SpotLight[]; shadows: THREE.SpotLight[]; own: Set<THREE.Object3D> };
// cate o rezerva pentru fiecare scena (jocul si filmul au fiecare scena lor)
const spares = new WeakMap<THREE.Scene, Spare>();

// aprinde atatea lumini de rezerva cate lipsesc ca sa fie mereu acelasi numar
function balance(scene: THREE.Scene) {
  const spare = spares.get(scene);
  if (!spare) return;
  let p = 0;
  let s = 0;
  let sh = 0;
  scene.traverseVisible((o) => {
    if (spare.own.has(o)) return;
    if ((o as THREE.PointLight).isPointLight) p++;
    else if ((o as THREE.SpotLight).isSpotLight) {
      s++;
      if (o.castShadow) sh++;
    }
  });
  // si cele cu umbre se numara separat (usa din film are una): tot atatea mereu
  const shadows = Math.max(0, spare.shadows.length - sh);
  spare.shadows.forEach((l, i) => (l.visible = i < shadows));
  spare.points.forEach((l, i) => (l.visible = i < spare.points.length - p));
  spare.spots.forEach((l, i) => (l.visible = i < spare.spots.length - s - shadows));
}

export default function LightBudget({ point = 8, spot = 2, shadow = 2 }: { point?: number; spot?: number; shadow?: number }) {
  const scene = useThree((s) => s.scene);
  const spare = useMemo(() => {
    const group = new THREE.Group();
    const points = Array.from({ length: point }, () => new THREE.PointLight(0x000000, 0, 0.01));
    const spots = Array.from({ length: spot }, () => new THREE.SpotLight(0x000000, 0, 0.01));
    // cu umbra, dar sub podea si cu raza mica: harta ei de umbre nu prinde nimic, deci nu costa nimic
    const shadows = Array.from({ length: shadow }, () => {
      const l = new THREE.SpotLight(0x000000, 0, 0.6);
      l.castShadow = true;
      l.shadow.mapSize.set(16, 16);
      l.shadow.camera.near = 0.1;
      return l;
    });
    for (const l of [...points, ...spots, ...shadows]) {
      l.position.set(0, -100, 0);
      group.add(l);
    }
    return { group, points, spots, shadows, own: new Set<THREE.Object3D>([...points, ...spots, ...shadows]) };
  }, [point, spot, shadow]);

  useEffect(() => {
    scene.add(spare.group);
    spares.set(scene, spare);
    balance(scene);
    return () => {
      scene.remove(spare.group);
      spares.delete(scene);
    };
  }, [scene, spare]);

  useFrame(() => balance(scene));
  return null;
}

// programele grafice se compileaza toate odata, in paralel (Chrome stie), inainte de primul cadru;
// altfel se compilau unul cate unul la primul cadru si pagina statea blocata zeci de secunde
// offscreen: scena se deseneaza intr-o textura (efectele de dupa, EffectComposer), nu direct pe ecran. Programele
// pentru textura sunt altele (culori liniare, fara tone mapping): daca le-am compila pentru ecran, s-ar compila
// inca o data la primul cadru adevarat (cam o treime din programe, de doua ori)
export function ShaderWarmup({ onReady, offscreen = false }: { onReady?: () => void; offscreen?: boolean }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const setFrameloop = useThree((s) => s.setFrameloop);
  // cadre desenate dupa compilare: umbrele si efectele de dupa isi fac programele abia la primul cadru,
  // asa ca "gata" inseamna dupa cateva cadre (cat inca se vede ecranul de incarcare)
  const compiled = useRef(-1);
  useFrame(() => {
    if (compiled.current < 0) return;
    compiled.current++;
    if (compiled.current === 3) onReady?.();
  });
  useLayoutEffect(() => {
    let alive = true;
    compiled.current = -1;
    setFrameloop("never");
    // compilam abia dupa ce toate efectele s-au aplicat (luminile de rezerva din LightBudget se inregistreaza intr-un
    // efect obisnuit, dupa acesta): altfel programele se faceau pentru alt numar de lumini si se refaceau la primul cadru
    // (si efectele de dupa, unde sta LightBudget, se pot incarca mai tarziu: asteptam rezervele, cel mult cateva secunde)
    let id = 0;
    let tries = 0;
    const warm = () => {
      if (!alive) return;
      if (!spares.has(scene) && tries++ < 300) {
        id = requestAnimationFrame(warm);
        return;
      }
      balance(scene);
      // sticla si panza transparente, vazute din ambele parti: o singura trecere (altfel, doua programe pentru fiecare)
      scene.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        for (const mat of Array.isArray(m) ? m : m ? [m] : []) if (mat.transparent && mat.side === THREE.DoubleSide) mat.forceSinglePass = true;
      });
      // programele se aleg chiar acum, la apel (asteptarea e doar pentru compilarea lor); textura poate pleca imediat
      const target = offscreen ? new THREE.WebGLRenderTarget(1, 1) : null;
      const before = gl.getRenderTarget();
      if (target) gl.setRenderTarget(target);
      const done = gl.compileAsync(scene, camera);
      if (target) {
        gl.setRenderTarget(before);
        target.dispose();
      }
      done
        .catch(() => undefined)
        .finally(() => {
          if (!alive) return;
          setFrameloop("always");
          compiled.current = 0;
        });
    };
    id = requestAnimationFrame(warm);
    return () => {
      alive = false;
      cancelAnimationFrame(id);
      setFrameloop("always");
    };
    // doar la intrare (sau cand se schimba harta, la film: componenta se monteaza din nou)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
