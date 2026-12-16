"use client";
// bucatele mici din scena Hide: ce porti peste tine, prietenii din cusca, cadrul pentru clip
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Character } from "../character/Character";
import { lookFor, renderHider } from "../character/look";
import { ItemModel } from "../level/LevelView";
import { player } from "../player";
import { DisguiseModel } from "./extras";
import { useHideStore } from "./store";

// ce porti peste tine, la pozitia ta
export function Cover() {
  const group = useRef<THREE.Group>(null);
  const covered = useHideStore((s) => s.covered);
  const kind = useHideStore((s) => s.item);
  const disguise = useHideStore((s) => s.disguise);
  useFrame(() => {
    if (!group.current) return;
    group.current.position.set(player.x, 0, player.z);
    group.current.rotation.y = player.yaw;
  });
  if (disguise)
    return (
      <group ref={group}>
        <DisguiseModel kind={disguise} />
      </group>
    );
  if (!covered || !kind) return null;
  return (
    <group ref={group}>
      <ItemModel kind={kind} />
    </group>
  );
}

// cine a fost prins sta in cusca, ingenuncheat, pana il eliberezi
export function Captive({ name, slot, cage }: { name: string; slot: number; cage: { current: [number, number] | null } }) {
  const group = useRef<THREE.Group>(null);
  const captive = useHideStore((s) => Boolean(s.players.find((p) => p.name === name)?.captive));
  const look = useMemo(() => renderHider(lookFor(name)), [name]);
  useFrame(() => {
    const g = group.current;
    if (!g || !cage.current) return;
    g.position.set(cage.current[0] + (slot ? 0.35 : -0.35), 0, cage.current[1]);
  });
  if (!captive) return null;
  return (
    <group ref={group}>
      <Suspense fallback={null}>
        <Character look={look} action="crouch" offset={slot} />
      </Suspense>
    </group>
  );
}

// cadrul pentru clip: micsorat inainte de JPEG (codarea intregului ecran, in mijlocul jocului, tinea un cadru pe loc)
let snapCanvas: HTMLCanvasElement | null = null;
export function snapshot(src: HTMLCanvasElement) {
  const w = 480;
  const h = Math.max(1, Math.round((src.height / Math.max(1, src.width)) * w));
  snapCanvas ??= document.createElement("canvas");
  if (snapCanvas.width !== w || snapCanvas.height !== h) {
    snapCanvas.width = w;
    snapCanvas.height = h;
  }
  snapCanvas.getContext("2d")!.drawImage(src, 0, 0, w, h);
  return snapCanvas.toDataURL("image/jpeg", 0.75);
}
