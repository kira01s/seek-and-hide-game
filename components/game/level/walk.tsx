"use client";
// botii care merg pe hol: de la usa la ascunzatoare, sau dintr-o ascunzatoare in alta
// nu se teleporteaza: ii poti vedea in lumina si le auzi pasii
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Figure } from "../world";
import { thud } from "../audio";
import { spotSound } from "./kinds";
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
};

// pe la usi, pe drumurile locatiei, pana in fata ascunzatorii
export function startWalk(x: number, z: number, to: Spot, { wait = 0, loud = 0.1 } = {}): Walk {
  const [ex, ez] = entryPoint(to);
  return { x, z, path: planPath(x, z, ex, ez), to: to.id, wait, stepAt: 0, loud };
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
    thud(w.x, w.z, w.loud);
  }
  if (w.path.length) return false;
  spotSound(spotById(w.to).kind, w.x, w.z, 0.45);
  return true;
}

// directia in care merge (pentru silueta)
function heading(w: Walk) {
  const next = w.path[0];
  return next ? Math.atan2(next[0] - w.x, next[1] - w.z) : 0;
}

// cate o silueta pentru fiecare bot; se vede doar cat merge
export function Walkers({ names, walks }: { names: string[]; walks: React.RefObject<Map<string, Walk>> }) {
  const bodies = useRef(new Map<string, THREE.Group>());

  useFrame(({ clock }) => {
    for (const name of names) {
      const body = bodies.current.get(name);
      if (!body) continue;
      const w = walks.current.get(name);
      body.visible = Boolean(w && w.wait <= 0);
      if (!w || !body.visible) continue;
      body.position.set(w.x, Math.abs(Math.sin(clock.elapsedTime * 7)) * 0.03, w.z);
      body.rotation.y = heading(w);
    }
  });

  return (
    <>
      {names.map((name) => (
        <group
          key={name}
          visible={false}
          ref={(g) => {
            if (g) bodies.current.set(name, g);
            else bodies.current.delete(name);
          }}
        >
          {/* merg aplecati, ca sa nu-i vezi */}
          <Figure position={[0, 0, 0]} rotationY={0} crouch />
        </group>
      ))}
    </>
  );
}
