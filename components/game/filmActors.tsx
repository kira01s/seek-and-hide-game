"use client";
// cine joaca in filme: Paznicul cu felinarul si prietenii care vin sa se joace; si felinarul insusi
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Character } from "./character/Character";
import { DEFAULT_LOOK, lookFor, renderHider, renderSeeker } from "./character/look";
import type { Actor, Shot } from "./film";
import { glow } from "./outdoors";
import { SoloModel } from "./level/models";

const SEEKER = renderSeeker(DEFAULT_LOOK.seeker);

// felinarul de alama: flacara care palpaie
// fake: fara lumina adevarata (in filmele din joc): o lumina in plus schimba numarul de lumini, si toata scena isi
// recompila shaderele (8 secunde de imagine blocata). In loc: haloul cald al flacarii si pata de lumina de pe jos
export function Lantern({ at, held = false, fake = false }: { at: [number, number, number]; held?: boolean; fake?: boolean }) {
  const light = useRef<THREE.PointLight>(null);
  const halo = useRef<THREE.Sprite>(null);
  const pool = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock: c }) => {
    const t = c.elapsedTime;
    const k = 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05 + Math.random() * 0.05;
    if (light.current) light.current.intensity = (held ? 2.2 : 1.8) * k;
    if (halo.current) halo.current.material.opacity = 0.5 * k;
    if (pool.current) pool.current.opacity = 0.32 * k;
  });
  const y = held ? 0.2 : 0.3;
  return (
    <group position={at}>
      <SoloModel k="oilLamp" height={held ? 0.3 : 0.42} />
      {fake ? (
        <>
          <sprite ref={halo} position={[0, y, 0]} scale={[0.9, 0.9, 1]} raycast={() => undefined}>
            <spriteMaterial map={glow()} color="#ffb347" opacity={0.5} {...ADD} />
          </sprite>
          <mesh position={[0, 0.02 - at[1], 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => undefined}>
            <planeGeometry args={[2.6, 2.6]} />
            <meshBasicMaterial ref={pool} map={glow()} color="#ffb347" opacity={0.32} {...ADD} />
          </mesh>
        </>
      ) : (
        <pointLight ref={light} position={[0, y, 0]} color="#ffb347" distance={held ? 7 : 5} decay={1.6} />
      )}
    </group>
  );
}

// focul de tabara: flacari care tremura si o lumina calda, palpainda, pe fetele celor din jur
export function Fire({ at }: { at: [number, number, number] }) {
  const light = useRef<THREE.PointLight>(null);
  const flames = useRef<THREE.Group>(null);
  useFrame(({ clock: c }) => {
    const t = c.elapsedTime;
    if (light.current) light.current.intensity = 4.2 * (0.8 + Math.sin(t * 7) * 0.08 + Math.sin(t * 17) * 0.06 + Math.random() * 0.08);
    flames.current?.children.forEach((f, i) => {
      f.scale.y = 1 + Math.sin(t * (9 + i * 2.3) + i) * 0.22 + Math.random() * 0.08;
      f.rotation.y = t * (0.6 + i * 0.2);
    });
  });
  return (
    <group position={at}>
      <group ref={flames} position={[0, 0.12, 0]}>
        {[
          [0, 0, 0.16, 0.55, "#ffb347"],
          [0.09, 0.05, 0.1, 0.4, "#ff6a1f"],
          [-0.08, -0.06, 0.11, 0.42, "#ff6a1f"],
          [0, 0, 0.07, 0.7, "#ffe08a"],
        ].map(([x, z, r, h, color], i) => (
          <mesh key={i} name="flame" position={[x as number, (h as number) / 2, z as number]}>
            <coneGeometry args={[r as number, h as number, 8, 1, true]} />
            <meshBasicMaterial color={color as string} transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      <pointLight ref={light} position={[0, 0.6, 0]} color="#ff9a4d" distance={9} decay={1.5} />
    </group>
  );
}

// usa de la intrare, deschisa: golul negru al noptii peste usa inchisa din harta, canatul dat de perete
// si lumina rece a lunii care intra pe ea (cine vine de afara iese din intuneric)
// siren: masina politiei e afara, lumina care intra e rosie si albastra, pe rand (aceeasi lumina, doar culoarea se schimba:
// alta lumina ar schimba numarul de lumini si totul s-ar recompila). width: usile duble (scoala, restaurantul);
// frame false: afara, fara usa (curtea, padurea), doar lumina girofarului dintre copaci
export function Doorway({ at, siren = false, width = 1.05, frame = true }: { at: [number, number, number]; siren?: boolean; width?: number; frame?: boolean }) {
  const [x, y, z] = at;
  const light = useRef<THREE.SpotLight>(null);
  const aim = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    aim.position.set(x, y, z - 4);
    aim.updateMatrixWorld();
    if (light.current) light.current.target = aim;
  }, [aim, x, y, z]);
  useFrame(({ clock: c }) => {
    const l = light.current;
    if (!l || !siren) return;
    // doua sclipiri rosii, doua albastre, ca girofarul unei masini vechi
    const phase = (c.elapsedTime * 2.6) % 2;
    const blink = phase % 1 < 0.22 || (phase % 1 > 0.34 && phase % 1 < 0.56);
    l.color.set(phase < 1 ? "#ff2a2a" : "#2a5bff");
    l.intensity = blink ? 26 : 3;
  });
  return (
    <group>
      {frame && (
        <>
          {/* noaptea de afara: aproape neagra, putin albastra */}
          {/* bine in fata usii inchise din harta (si a peretelui): la 1 cm, cele doua suprafete se bateau si golul palpaia */}
          <mesh position={[x, y + 1.05, z - 0.08]} renderOrder={1}>
            <planeGeometry args={[width, 2.1]} />
            <meshBasicMaterial color="#06080d" polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
          </mesh>
          {/* canatul, deschis spre interior: balamaua putin in camera, ca grosimea lui sa nu intre in tocul din perete
              (altfel cele doua fete se taiau sub un unghi mic si dunga dintre ele tremura) */}
          <group position={[x - width / 2 + 0.05, y + 1.04, z - 0.1]} rotation={[0, Math.PI / 2 + 0.05, 0]}>
            <mesh position={[0.5, 0, 0]} castShadow>
              <boxGeometry args={[1.0, 2.06, 0.05]} />
              <meshStandardMaterial color="#5a4030" roughness={0.85} />
            </mesh>
          </group>
        </>
      )}
      <primitive object={aim} />
      <spotLight
        ref={light}
        // in camera, chiar sub buiandrug: in spatele peretelui (cum era, la +0.4) peretele ii acoperea toata harta
        // de umbre, iar umbra lui tremura pe pereti si pe usa cand se misca aparatul
        position={[x, y + 2.05, z + (frame ? -0.25 : 2)]}
        color="#9fb4e0"
        intensity={9}
        distance={siren ? 14 : 9}
        angle={siren ? 0.8 : 0.6}
        penumbra={0.8}
        decay={1.4}
        castShadow
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
    </group>
  );
}

// un actor: sta sau merge cat tine cadrul (de la `from` la `to`); Paznicul, sau unul dintre prieteni
export function FilmActor({ actor, shot, time, paused, fake = false }: { actor: Actor; shot: Shot; time: React.RefObject<number>; paused: boolean; fake?: boolean }) {
  const g = useRef<THREE.Group>(null);
  const from = useMemo(() => new THREE.Vector3(...actor.from), [actor]);
  const to = useMemo(() => new THREE.Vector3(...(actor.to ?? actor.from)), [actor]);
  const look = useMemo(() => actor.render ?? (actor.look ? renderHider(lookFor(actor.look)) : SEEKER), [actor.render, actor.look]);
  useFrame(() => {
    const start = actor.moveAt ?? 0;
    if (g.current) g.current.position.lerpVectors(from, to, Math.min(1, Math.max(0, (time.current - start) / Math.max(0.01, shot.dur - start))));
  });
  const moving = actor.action === "walk" || actor.action === "jog" || actor.action === "crouchWalk";
  return (
    <group ref={g} position={actor.from} rotation={[0, actor.rotY, 0]} scale={actor.scale ?? 1} userData={{ filmActor: true }}>
      <Character look={look} action={actor.action} flashlight={actor.torch} speed={paused ? 0 : (actor.pace ?? (moving && !actor.look ? 0.8 : 1))} />
      {actor.lantern && <Lantern at={[0.3, 0.75, 0.12]} held fake={fake} />}
      {actor.torch && <TorchBeam cone={actor.beam} />}
    </group>
  );
}

// monitorul din camera Paznicului: o masuta, un televizor vechi si imaginea gri, tremurata, a camerelor
export function FilmMonitor({ at, rot }: { at: [number, number, number]; rot: number }) {
  const screen = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const k = 0.75 + Math.sin(clock.elapsedTime * 31) * 0.06 + Math.random() * 0.08;
    if (screen.current) screen.current.color.setRGB(0.42 * k, 0.5 * k, 0.48 * k);
    if (glow.current) glow.current.intensity = 1.6 * k;
  });
  return (
    <group position={at} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.72, 0.5]} />
        <meshStandardMaterial color="#3b2f25" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.95, 0]} castShadow>
        <boxGeometry args={[0.52, 0.44, 0.46]} />
        <meshStandardMaterial color="#1c1b19" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.96, 0.232]}>
        <planeGeometry args={[0.42, 0.32]} />
        <meshBasicMaterial ref={screen} color="#6b7a76" toneMapped={false} />
      </mesh>
      <pointLight ref={glow} position={[0, 0.95, 0.6]} color="#a9c2c0" intensity={1.6} distance={3.2} decay={1.6} />
    </group>
  );
}

// fasciculul lanternei, in ceata: un con slab care se stinge spre capat, sticla aprinsa si pata de lumina de pe jos
// (fals, fara lumina adevarata: doi politisti cu lanterne ar insemna doua lumini noi si toata scena recompilata)
let beamTex: THREE.CanvasTexture | null = null;
function beam() {
  if (beamTex) return beamTex;
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createLinearGradient(0, 0, 0, 128);
  r.addColorStop(0, "#fff");
  r.addColorStop(0.5, "#555");
  r.addColorStop(1, "#000");
  g.fillStyle = r;
  g.fillRect(0, 0, 4, 128);
  beamTex = new THREE.CanvasTexture(c);
  return beamTex;
}

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } as const;

function TorchBeam({ cone = false }: { cone?: boolean }) {
  return (
    <group>
      <group position={[0.2, 1.05, 0.25]} rotation={[0.3, 0, 0]}>
        {cone && (
          <mesh position={[0, 0, 1.6]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.55, 3.2, 20, 1, true]} />
            <meshBasicMaterial color="#fff1cf" alphaMap={beam()} opacity={0.05} side={THREE.DoubleSide} {...ADD} />
          </mesh>
        )}
      </group>
      <mesh position={[0.2, 0.02, 3.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.6, 2.2]} />
        <meshBasicMaterial map={glow()} color="#fff1cf" opacity={0.22} {...ADD} />
      </mesh>
    </group>
  );
}
