"use client";
// dupa ce te-a prins: privesti restul rundei. Peste umarul lui, sau din ascunzatoarea unei prietene
// ← / → schimbi pe cine privesti, Enter sari la rezultat
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { setListener } from "../audio";
import { isTouch } from "../player";
import { KIND } from "../level/kinds";
import { spotById, toWorld } from "../level/level";
import { useHideStore } from "./store";

// cat tine momentul in care te prinde (si cat asteapta rezultatul / spectatorul)
export const SCARE_TIME = 1.8;

const target = new THREE.Vector3();
const eye = new THREE.Vector3();

export function SpectatorCam({ seeker }: { seeker: { current: { x: number; z: number } } }) {
  const camera = useThree((s) => s.camera);
  const view = useRef(0);
  const yaw = useRef(0);
  const last = useRef({ x: seeker.current.x, z: seeker.current.z });

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "ArrowRight" || e.code === "KeyD") view.current++;
      else if (e.code === "ArrowLeft" || e.code === "KeyA") view.current--;
      // Enter: nu mai privesti, vezi rezultatul
      else if (e.code === "Enter") useHideStore.getState().endSpectate();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const born = useRef(-1);
  useFrame(({ clock }, delta) => {
    // intai momentul in care te-a prins, apoi privesti
    if (born.current < 0) born.current = clock.elapsedTime;
    if (clock.elapsedTime - born.current < SCARE_TIME) return;
    const dt = Math.min(delta, 0.1);
    const s = seeker.current;
    const friends = useHideStore.getState().players.filter((p) => !p.you && !p.caught && p.spot);
    const n = friends.length + 1;
    const pick = ((view.current % n) + n) % n;
    const who = pick === 0 ? "Spectating the Watchman" : `Spectating ${friends[pick - 1].name}`;
    useHideStore.getState().setPrompt(isTouch() ? `${who} · ◀ ▶ switch view` : `${who} · ←/→ switch view · Enter to skip`);
    if (pick === 0) {
      // incotro merge el
      const dx = s.x - last.current.x;
      const dz = s.z - last.current.z;
      if (Math.hypot(dx, dz) > 0.002) {
        let d = Math.atan2(dx, dz) - yaw.current;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        yaw.current += d * Math.min(1, dt * 3);
      }
      last.current = { x: s.x, z: s.z };
      target.set(s.x - Math.sin(yaw.current) * 2.6, 2.3, s.z - Math.cos(yaw.current) * 2.6);
      camera.position.lerp(target, Math.min(1, dt * 4));
      eye.set(s.x + Math.sin(yaw.current) * 2, 1.2, s.z + Math.cos(yaw.current) * 2);
      camera.lookAt(eye);
    } else {
      const spot = spotById(friends[pick - 1].spot!);
      const k = KIND[spot.kind];
      camera.position.set(...toWorld(spot, k.view));
      const [lx, , lz] = toWorld(spot, [k.entry[0] * 3, k.view[1], k.entry[1] * 3]);
      camera.lookAt(lx, k.view[1], lz);
    }
    setListener(camera.position.x, camera.position.z, Math.atan2(-camera.getWorldDirection(eye).x, -eye.z));
  });
  return null;
}
