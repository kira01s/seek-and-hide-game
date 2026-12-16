"use client";
// prietenii din camera, in casa ta: fiecare cu personajul lui (cel din editor, sau copilul de la locul asta, fara cont),
// cu numele deasupra; ascunsi, nu se vad
import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { Character, type Action } from "../character/Character";
import { lookFor, renderHider, type HiderLook } from "../character/look";
import { coop, livePeers, useCoop } from "./coop";

// tags: numele deasupra capului (Paznicul nu le vede: ar fi prea usor)
function Peer({ id, tags }: { id: string; tags: boolean }) {
  const group = useRef<THREE.Group>(null);
  const action = useRef<Action>("idle");
  const last = useRef({ x: 0, z: 0 });
  const p = coop.peers.get(id);
  const member = useCoop((s) => s.members.find((m) => m.id === id));
  const name = member?.name ?? p?.name ?? "";
  // cine n-a trimis inca tinuta (versiune veche a jocului) primeste una dupa nume, ca inainte
  // (dupa continut, nu dupa obiect: la fiecare sincronizare a camerei vine un obiect nou, cu aceeasi tinuta)
  const saved = member?.look ? JSON.stringify(member.look) : "";
  const look = useMemo(() => renderHider(saved ? (JSON.parse(saved) as HiderLook) : lookFor(name || "Maya")), [saved, name]);
  useFrame((_, delta) => {
    const peer = coop.peers.get(id);
    const g = group.current;
    if (!peer || !g) return;
    g.visible = !peer.spot && !peer.caught;
    const k = Math.min(1, delta * 10);
    g.position.x += (peer.x - g.position.x) * k;
    g.position.z += (peer.z - g.position.z) * k;
    g.rotation.y = peer.yaw + Math.PI;
    const moved = Math.hypot(peer.x - last.current.x, peer.z - last.current.z) > 0.01;
    last.current = { x: peer.x, z: peer.z };
    action.current = peer.crouch ? (moved ? "crouchWalk" : "crouch") : moved ? "walk" : "idle";
  });
  return (
    <group ref={group} position={[p?.x ?? 0, 0, p?.z ?? 0]}>
      <Suspense fallback={null}>
        <Character look={look} actionRef={action} />
      </Suspense>
      {tags && (
        <Html position={[0, 2.05, 0]} center distanceFactor={8} zIndexRange={[5, 0]}>
          <span className="whitespace-nowrap rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.15em] text-white/85">{name}</span>
        </Html>
      )}
    </group>
  );
}

export default function Peers({ tags = true }: { tags?: boolean }) {
  const [ids, setIds] = useState<string[]>([]);
  const next = useRef(0);
  useFrame(({ clock }) => {
    if (clock.elapsedTime < next.current) return;
    next.current = clock.elapsedTime + 1;
    const live = livePeers().map(([id]) => id);
    if (live.join() !== ids.join()) setIds(live);
  });
  return (
    <>
      {ids.map((id) => (
        <Peer key={id} id={id} tags={tags} />
      ))}
    </>
  );
}
