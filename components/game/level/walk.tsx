"use client";
// botii care merg pe hol: de la usa la ascunzatoare, sau dintr-o ascunzatoare in alta
// nu se teleporteaza: ii poti vedea in lumina si le auzi pasii
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Character, type Action } from "../character/Character";
import { lookFor, renderHider } from "../character/look";
import { footstep } from "../audio";
import { spotSound } from "./kinds";
import { newWarm, warmHidden } from "../warm";
import { entryPoint, planPath, spotById } from "./level";
import type { Spot } from "./types";

export type Walk = {
  x: number;
  z: number;
  // punctele ramase pana la ascunzatoare
  path: [number, number][];
  to: string;
  // asteapta atatea secunde inainte sa porneasca (la numaratoare nu pleaca toti odata)
  wait: number;
  stepAt: number;
  // cat de tare calca
  loud: number;
  // fuge (la numaratoare) sau se furiseaza aplecat (cand se muta)
  pace: "jog" | "sneak";
};

// pe la usi, pe drumurile locatiei, pana in fata ascunzatorii
export function startWalk(x: number, z: number, to: Spot, { wait = 0, loud = 0.1, pace = "sneak" as Walk["pace"] } = {}): Walk {
  const [ex, ez] = entryPoint(to);
  return { x, z, path: planPath(x, z, ex, ez), to: to.id, wait, stepAt: 0, loud, pace };
}

// un pas din mers; true cand a ajuns in fata ascunzatorii
export function stepWalk(w: Walk, dt: number, speed: number, t: number) {
  if (w.wait > 0) {
    w.wait -= dt;
    return false;
  }
  let move = speed * dt;
  while (move > 0 && w.path.length) {
    const [tx, tz] = w.path[0];
    const d = Math.hypot(tx - w.x, tz - w.z);
    if (d <= move) {
      w.x = tx;
      w.z = tz;
      w.path.shift();
      move -= d;
    } else {
      w.x += ((tx - w.x) / d) * move;
      w.z += ((tz - w.z) / d) * move;
      move = 0;
    }
  }
  if (t > w.stepAt) {
    w.stepAt = t + 0.75 / Math.max(0.5, speed);
    footstep(w.x, w.z, w.loud);
  }
  if (w.path.length) return false;
  // sunetul ascunzatorii in care intra (la telefon, de pilda, nu e nicio ascunzatoare)
  const spot = spotById(w.to) as ReturnType<typeof spotById> | undefined;
  if (spot) spotSound(spot.kind, w.x, w.z, 0.45);
  return true;
}

// directia in care merge (pentru silueta)
function heading(w: Walk) {
  const next = w.path[0];
  return next ? Math.atan2(next[0] - w.x, next[1] - w.z) : 0;
}

// un bot pe drum: se vede doar cat merge
function Walker({ name, walks }: { name: string; walks: React.RefObject<Map<string, Walk>> }) {
  const body = useRef<THREE.Group>(null);
  const action = useRef<Action>("crouchWalk");
  const look = useMemo(() => renderHider(lookFor(name)), [name]);

  // cat sta ascuns, placa video il primeste totusi (vezi warm.ts): altfel iesirea din ascunzatoare sacadeaza
  const warm = useRef(newWarm());
  useFrame(() => {
    const g = body.current;
    if (!g) return;
    const w = walks.current.get(name);
    const out = Boolean(w && w.wait <= 0);
    if (!out) {
      warmHidden(g, warm.current);
      return;
    }
    g.visible = true;
    if (!w) return;
    g.position.set(w.x, 0, w.z);
    g.rotation.y = heading(w);
    action.current = w.pace === "jog" ? "jog" : "crouchWalk";
  });

  return (
    <group ref={body} visible={false}>
      <Suspense fallback={null}>
        <Character look={look} actionRef={action} />
      </Suspense>
    </group>
  );
}

export function Walkers({ names, walks }: { names: string[]; walks: React.RefObject<Map<string, Walk>> }) {
  return (
    <>
      {names.map((name) => (
        <Walker key={name} name={name} walks={walks} />
      ))}
    </>
  );
}
