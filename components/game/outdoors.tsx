"use client";
// afara, in filmul cu politia: strada, cladirea vazuta din fata (fatada, acoperisul), vecinii, cerul si masina.
// Harta se termina la peretele din fata; tot ce e aici exista doar pentru cadrul de afara.
// Lumini adevarate nu se adauga (alta lumina ar recompila toata scena): felinarele, becurile, neonul si
// ferestrele aprinse sunt false (becul emisiv, un halou in ceata, o pata pe jos). Singura lumina e girofarul.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { Facade, PoliceCarShot } from "./film";
import { Mat } from "./level/materials";
import { level } from "./level/level";

type V3 = [number, number, number];
type Time = React.RefObject<number>;

// ---- texturi desenate o data ----

// un cerc moale (alb in mijloc, transparent pe margini): halouri, pete de lumina, umbra de sub masina
let glowTex: THREE.CanvasTexture | null = null;
export function glow() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.35, "rgba(255,255,255,0.45)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

// pe o panza: firme, steagul, numarul masinii
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function useCanvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, key: string) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const t = useMemo(() => canvasTex(w, h, draw), [key]);
  useEffect(() => () => t.dispose(), [t]);
  return t;
}

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } as const;

// ---- lumini false ----

const LAMP = "#ffc978";

// becul (emisiv), un halou in ceata si o pata calda pe jos. on: de la ce secunda arde; flicker: palpaie din cand in cand
function FakeLight({ head, pool, size, color = LAMP, flicker = false, poolSize, bulb = true }: { head: V3; pool?: V3; size: number; color?: string; flicker?: boolean; poolSize?: number; bulb?: boolean }) {
  const mats = useRef<(THREE.Material | null)[]>([]);
  const base = [1, 0.5, 0.14, 0.3];
  useFrame(({ clock }) => {
    if (!flicker) return;
    const t = clock.elapsedTime;
    // de cele mai multe ori arde; din cand in cand tremura si se stinge o clipa
    const off = Math.sin(t * 0.9) > 0.86 && Math.sin(t * 37) > -0.2;
    mats.current.forEach((m, i) => {
      if (m) m.opacity = off ? base[i] * 0.08 : base[i];
    });
  });
  const tex = glow();
  const ps = poolSize ?? size * 2;
  return (
    <>
      {bulb && (
        <mesh position={head}>
          <boxGeometry args={[0.32, 0.06, 0.18]} />
          <meshBasicMaterial ref={(m) => void (mats.current[0] = m)} color={color} transparent opacity={1} toneMapped={false} />
        </mesh>
      )}
      <sprite position={head} scale={[size * 0.5, size * 0.5, 1]}>
        <spriteMaterial ref={(m) => void (mats.current[1] = m)} map={tex} color={color} opacity={base[1]} {...ADD} />
      </sprite>
      <sprite position={head} scale={[size * 1.5, size * 1.5, 1]}>
        <spriteMaterial ref={(m) => void (mats.current[2] = m)} map={tex} color={color} opacity={base[2]} {...ADD} />
      </sprite>
      {pool && (
        <mesh position={pool} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[ps, ps]} />
          <meshBasicMaterial ref={(m) => void (mats.current[3] = m)} map={tex} color={color} opacity={base[3]} {...ADD} />
        </mesh>
      )}
    </>
  );
}

// felinar de strada (ca un "cap de cobra"): stalp, bratul spre strada, becul
function StreetLamp({ x, z, dir, flicker }: { x: number; z: number; dir: 1 | -1; flicker?: boolean }) {
  const H = 6;
  return (
    <group>
      <mesh position={[x, H / 2, z]} castShadow>
        <cylinderGeometry args={[0.06, 0.1, H, 10]} />
        <meshStandardMaterial color="#3a3c40" roughness={0.55} metalness={0.5} />
      </mesh>
      <mesh position={[x, 0.25, z]}>
        <cylinderGeometry args={[0.14, 0.16, 0.5, 10]} />
        <meshStandardMaterial color="#3a3c40" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[x, H + 0.06, z + dir * 0.85]} rotation={[dir * -0.12, 0, 0]}>
        <boxGeometry args={[0.07, 0.07, 1.7]} />
        <meshStandardMaterial color="#3a3c40" roughness={0.55} metalness={0.5} />
      </mesh>
      <mesh position={[x, H - 0.02, z + dir * 1.72]}>
        <boxGeometry args={[0.36, 0.14, 0.62]} />
        <meshStandardMaterial color="#2a2c30" roughness={0.5} metalness={0.4} />
      </mesh>
      <FakeLight head={[x, H - 0.1, z + dir * 1.72]} pool={[x, 0.015, z + dir * 2]} size={3.8} poolSize={8} flicker={flicker} />
    </group>
  );
}

// discul lunii, cu cateva pete mai inchise
let moonTex: THREE.CanvasTexture | null = null;
function moon() {
  if (moonTex) return moonTex;
  moonTex = canvasTex(128, 128, (g) => {
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(64, 64, 60, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(120,124,140,0.35)";
    for (const [x, y, r] of [
      [48, 46, 16],
      [80, 70, 12],
      [58, 86, 9],
      [86, 42, 7],
    ]) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  });
  return moonTex;
}

// ---- cerul: aproape negru, putin albastru spre orizont; luna si stelele ----

function Sky({ x, z }: { x: number; z: number }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color("#010205") }, horizon: { value: new THREE.Color("#0b1220") } },
        vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader:
          "uniform vec3 top; uniform vec3 horizon; varying vec3 vDir; void main(){ float h = clamp(vDir.y, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, pow(h, 0.45)), 1.0); }",
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  const stars = useMemo(() => {
    // aceleasi stele de fiecare data
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const p: number[] = [];
    for (let i = 0; i < 320; i++) {
      const a = rnd() * Math.PI * 2;
      const e = 0.12 + Math.pow(rnd(), 0.7) * 1.35;
      p.push(Math.cos(a) * Math.cos(e) * 64, Math.sin(e) * 64, Math.sin(a) * Math.cos(e) * 64);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    return g;
  }, []);
  useEffect(() => () => stars.dispose(), [stars]);
  const tex = glow();
  return (
    <group position={[x, 0, z]}>
      <mesh material={mat} renderOrder={-10}>
        <sphereGeometry args={[70, 24, 12]} />
      </mesh>
      <points geometry={stars} renderOrder={-9}>
        <pointsMaterial color="#c9d2e6" size={1.6} sizeAttenuation={false} transparent opacity={0.75} fog={false} depthWrite={false} />
      </points>
      {/* luna, putin acoperita de ceata: un disc si un halou mare */}
      <sprite position={[16, 23, -50]} scale={[2.6, 2.6, 1]} renderOrder={-8}>
        <spriteMaterial map={tex} color="#f2eedc" opacity={1} fog={false} transparent depthWrite={false} toneMapped={false} />
      </sprite>
      <sprite position={[16, 23, -50]} scale={[1.5, 1.5, 1]} renderOrder={-8}>
        <spriteMaterial map={moon()} color="#ece8d6" fog={false} transparent depthWrite={false} toneMapped={false} />
      </sprite>
      <sprite position={[16, 23, -50.5]} scale={[18, 18, 1]} renderOrder={-8}>
        <spriteMaterial map={tex} color="#8fa2c4" opacity={0.18} fog={false} {...ADD} />
      </sprite>
    </group>
  );
}

// ---- jos: iarba, trotuarele, bordurile, asfaltul (ud, cu baltoace), marcajele ----

function Ground({ x, z, from, walk }: { x: number; z: number; from: number; walk?: number }) {
  const W = 90;
  const lawn = Math.max(0.2, z - 5.1 - from);
  const joint = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2a2926", roughness: 1 }), []);
  useEffect(() => () => joint.dispose(), [joint]);
  return (
    <group>
      {/* gazonul din fata, pana la trotuar (si dincolo de strada) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, -0.01, from + lawn / 2]} receiveShadow>
        <planeGeometry args={[W, lawn]} />
        <Mat k="grass" color="#6b7560" size={[W, lawn]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, -0.01, z + 5.1 + 8]} receiveShadow>
        <planeGeometry args={[W, 16]} />
        <Mat k="grass" color="#6b7560" size={[W, 16]} />
      </mesh>
      {/* cele doua trotuare, cu rosturile dalelor, si bordurile */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.11, z + s * 4.3]} receiveShadow>
            <planeGeometry args={[W, 1.6]} />
            <Mat k="concrete" color="#a19d94" size={[W, 1.6]} />
          </mesh>
          {Array.from({ length: 56 }, (_, i) => (
            <mesh key={i} material={joint} rotation={[-Math.PI / 2, 0, 0]} position={[x - W / 2 + i * 1.6, 0.113, z + s * 4.3]}>
              <planeGeometry args={[0.025, 1.6]} />
            </mesh>
          ))}
          <mesh position={[x, 0.055, z + s * 3.45]} receiveShadow castShadow>
            <boxGeometry args={[W, 0.12, 0.16]} />
            <Mat k="concrete" color="#b3aea4" size={[W, 0.3]} />
          </mesh>
        </group>
      ))}
      {/* aleea de la trotuar la usa */}
      {walk !== undefined && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[walk, 0.005, (from + z - 5.1) / 2]} receiveShadow>
          <planeGeometry args={[1.3, Math.max(0.1, z - 5.1 - from)]} />
          <Mat k="concrete" color="#8f8b83" size={[1.3, z - 5.1 - from]} />
        </mesh>
      )}
      {/* asfaltul, putin ud: girofarul se reflecta in el */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.004, z]} receiveShadow>
        <planeGeometry args={[W, 6.8]} />
        <Mat k="asphalt" color="#6a6a6c" size={[W, 6.8]} />
      </mesh>
      {/* linia dubla galbena din mijloc, liniile albe de pe margini */}
      {[-0.09, 0.09].map((o) => (
        <mesh key={o} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.008, z + o]}>
          <planeGeometry args={[W, 0.1]} />
          <meshStandardMaterial color="#a8902e" roughness={0.7} />
        </mesh>
      ))}
      {[-3.1, 3.1].map((o) => (
        <mesh key={o} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.008, z + o]}>
          <planeGeometry args={[W, 0.12]} />
          <meshStandardMaterial color="#9a9a96" roughness={0.7} />
        </mesh>
      ))}
      {/* baltoacele: aproape oglinzi */}
      {(
        [
          [-1.2, 1.1, 2.2, 1.1],
          [4.6, -1.0, 1.6, 0.8],
          [9, 1.8, 2.8, 1.2],
          [-7, -2.4, 1.8, 0.9],
        ] as const
      ).map(([dx, dz, w, d], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x + dx, 0.01, z + dz]}>
          <planeGeometry args={[w, d]} />
          <meshStandardMaterial color="#040507" roughness={0.04} metalness={0.3} alphaMap={glow()} transparent depthWrite={false} />
        </mesh>
      ))}
      {/* gura de canal de langa bordura si capacul din mijlocul strazii */}
      <mesh position={[x - 4.6, 0.012, z - 3.15]}>
        <boxGeometry args={[0.9, 0.01, 0.4]} />
        <meshStandardMaterial color="#141414" roughness={0.5} metalness={0.7} />
      </mesh>
      <mesh position={[x + 6.5, 0.009, z + 0.9]}>
        <cylinderGeometry args={[0.36, 0.36, 0.01, 20]} />
        <meshStandardMaterial color="#232323" roughness={0.45} metalness={0.8} />
      </mesh>
    </group>
  );
}

// ---- cladirile ----

// o fereastra: geam inchis (reflecta girofarul), rama, pervazul. lit: se aprinde (la secunda `at`); boarded: batuta in scanduri
function Win({ x, y, w, h, lit, boarded, time, frame = "#d9d4c8" }: { x: number; y: number; w: number; h: number; lit?: number; boarded?: boolean; time?: Time; frame?: string }) {
  const glass = useRef<THREE.MeshBasicMaterial>(null);
  const halo = useRef<THREE.SpriteMaterial>(null);
  useFrame(() => {
    if (lit === undefined || !glass.current) return;
    const t = time?.current ?? 99;
    // se aprinde cu o mica tresarire, ca un bec vechi
    const k = t < lit ? 0 : t < lit + 0.25 ? (Math.sin((t - lit) * 90) > 0 ? 1 : 0.2) : 1;
    glass.current.opacity = k;
    if (halo.current) halo.current.opacity = 0.22 * k;
  });
  return (
    <group position={[x, y, 0]}>
      <mesh position={[0, 0, 0.005]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#0a0e15" roughness={0.05} metalness={0.55} />
      </mesh>
      {lit !== undefined && (
        <>
          {/* lumina din camera, prin perdele: doua jumatati cu o crapatura la mijloc */}
          <mesh position={[0, 0, 0.012]}>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial ref={glass} color="#d8913f" transparent opacity={0} toneMapped={false} />
          </mesh>
          <sprite position={[0, 0, 0.3]} scale={[w * 3, h * 3, 1]}>
            <spriteMaterial ref={halo} map={glow()} color="#ffb060" opacity={0} {...ADD} />
          </sprite>
        </>
      )}
      {/* rama, crucea, pervazul */}
      {[
        [0, h / 2 + 0.04, w + 0.16, 0.08],
        [0, -h / 2 - 0.04, w + 0.16, 0.08],
        [-w / 2 - 0.04, 0, 0.08, h],
        [w / 2 + 0.04, 0, 0.08, h],
        [0, 0.08, w, 0.045],
        [0, 0, 0.045, h],
      ].map(([px, py, sw, sh], i) => (
        <mesh key={i} position={[px, py, 0.03]} castShadow>
          <boxGeometry args={[sw, sh, 0.05]} />
          <meshStandardMaterial color={frame} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, -h / 2 - 0.1, 0.06]} castShadow>
        <boxGeometry args={[w + 0.3, 0.05, 0.14]} />
        <meshStandardMaterial color={frame} roughness={0.8} />
      </mesh>
      {boarded &&
        [
          [0.3, 0.16],
          [-0.05, -0.12],
          [-0.35, 0.09],
        ].map(([py, rz], i) => (
          <mesh key={i} position={[0, py * h, 0.09]} rotation={[0, 0, rz]} castShadow>
            <boxGeometry args={[w + 0.35, 0.2, 0.03]} />
            <Mat k="planks" color="#8a7860" size={[w + 0.35, 0.2]} />
          </mesh>
        ))}
    </group>
  );
}

// o usa: deschisa (golul negru al casei) sau inchisa (lemn, cu clanta)
function FrontDoor({ x, width, open, double = false, glass = false, frame = "#d9d4c8" }: { x: number; width: number; open: boolean; double?: boolean; glass?: boolean; frame?: string }) {
  return (
    <group position={[x, 0, 0]}>
      {open ? (
        <>
          <mesh position={[0, 1.07, 0.006]}>
            <planeGeometry args={[width, 2.14]} />
            <meshBasicMaterial color="#020203" />
          </mesh>
          {/* canatul, deschis spre interior: se vede doar muchia lui, in intuneric */}
          <mesh position={[-width / 2 + 0.03, 1.07, -0.2]} rotation={[0, 1.5, 0]}>
            <boxGeometry args={[0.45, 2.1, 0.04]} />
            <meshStandardMaterial color={glass ? "#1c2026" : "#2a1e16"} roughness={0.8} />
          </mesh>
        </>
      ) : (
        (double ? [-width / 4, width / 4] : [0]).map((dx) => (
          <group key={dx} position={[dx, 0, 0]}>
            <mesh position={[0, 1.07, 0.02]} castShadow>
              <boxGeometry args={[double ? width / 2 - 0.02 : width, 2.14, 0.04]} />
              <meshStandardMaterial color="#4a3426" roughness={0.75} />
            </mesh>
            {[0.55, 1.5].map((py) => (
              <mesh key={py} position={[0, py, 0.045]}>
                <boxGeometry args={[(double ? width / 2 : width) * 0.62, py > 1 ? 0.7 : 0.6, 0.02]} />
                <meshStandardMaterial color="#3e2b1f" roughness={0.8} />
              </mesh>
            ))}
            <mesh position={[(double ? width / 2 : width) * 0.36, 1.02, 0.07]}>
              <sphereGeometry args={[0.035, 10, 8]} />
              <meshStandardMaterial color="#b8a070" roughness={0.3} metalness={0.9} />
            </mesh>
          </group>
        ))
      )}
      {/* tocul */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * (width + 0.14)) / 2, 1.1, 0.04]} castShadow>
          <boxGeometry args={[0.14, 2.24, 0.1]} />
          <meshStandardMaterial color={frame} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 2.25, 0.04]} castShadow>
        <boxGeometry args={[width + 0.28, 0.14, 0.1]} />
        <meshStandardMaterial color={frame} roughness={0.8} />
      </mesh>
      {/* treptele din fata usii */}
      <mesh position={[0, 0.09, 0.42]} receiveShadow castShadow>
        <boxGeometry args={[width + 1, 0.18, 0.8]} />
        <Mat k="concrete" color="#8d8a84" size={[width + 1, 0.8]} />
      </mesh>
    </group>
  );
}

// panza unei firme: litere pe fond, sau neon (litere luminoase pe transparent)
function signTex(text: string, sub: string | undefined, neon: string | null) {
  return canvasTex(1024, 256, (g) => {
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (neon) {
      g.font = "italic bold 150px Georgia, serif";
      g.shadowColor = neon;
      g.shadowBlur = 28;
      g.strokeStyle = neon;
      g.lineWidth = 10;
      g.strokeText(text, 512, 128);
      g.shadowBlur = 0;
      g.strokeStyle = "#fff4f8";
      g.lineWidth = 3;
      g.strokeText(text, 512, 128);
      return;
    }
    g.fillStyle = "#e6e0d0";
    g.font = "bold 92px Georgia, serif";
    g.fillText(text, 512, sub ? 100 : 128);
    if (sub) {
      g.font = "bold 46px Georgia, serif";
      g.fillText(sub, 512, 196);
    }
  });
}

// neonul de pe acoperisul restaurantului: "Rosie's" roz, "DINER" turcoaz; o litera tot se stinge
function Neon({ at, name }: { at: V3; name: string }) {
  const top = useMemo(() => signTex(name, undefined, "#ff4f9a"), [name]);
  const bottom = useMemo(() => signTex("DINER", undefined, "#2fe0d0"), []);
  useEffect(
    () => () => {
      top.dispose();
      bottom.dispose();
    },
    [top, bottom],
  );
  const flick = useRef<THREE.MeshBasicMaterial>(null);
  const halo = useRef<THREE.SpriteMaterial>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const off = (Math.sin(t * 1.3) > 0.7 && Math.sin(t * 41) > 0) || Math.sin(t * 0.37) > 0.97;
    if (flick.current) flick.current.opacity = off ? 0.1 : 1;
    if (halo.current) halo.current.opacity = off ? 0.03 : 0.16;
  });
  const tex = glow();
  return (
    <group position={at}>
      {/* panoul si cei doi stalpi care il tin deasupra acoperisului */}
      <mesh position={[0, 0, -0.06]} castShadow>
        <boxGeometry args={[4.6, 1.9, 0.1]} />
        <meshStandardMaterial color="#15171a" roughness={0.6} metalness={0.5} />
      </mesh>
      {[-1.6, 1.6].map((dx) => (
        <mesh key={dx} position={[dx, -1.1, -0.12]}>
          <boxGeometry args={[0.08, 1.2, 0.08]} />
          <meshStandardMaterial color="#2a2c30" roughness={0.6} metalness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.38, 0.01]}>
        <planeGeometry args={[4.4, 1.1]} />
        <meshBasicMaterial map={top} {...ADD} />
      </mesh>
      <mesh position={[0, -0.5, 0.01]}>
        <planeGeometry args={[3.2, 0.8]} />
        <meshBasicMaterial ref={flick} map={bottom} {...ADD} />
      </mesh>
      <sprite position={[0, 0.38, 0.4]} scale={[7, 3.2, 1]}>
        <spriteMaterial map={tex} color="#ff4f9a" opacity={0.16} {...ADD} />
      </sprite>
      <sprite position={[0, -0.5, 0.4]} scale={[5, 2.4, 1]}>
        <spriteMaterial ref={halo} map={tex} color="#2fe0d0" opacity={0.16} {...ADD} />
      </sprite>
    </group>
  );
}

// steagul scolii, pe catarg: 13 dungi si cantonul albastru; flutura incet
function Flag({ at }: { at: V3 }) {
  const tex = useCanvasTex(
    380,
    200,
    (g) => {
      for (let i = 0; i < 13; i++) {
        g.fillStyle = i % 2 ? "#e8e4dc" : "#9e1b22";
        g.fillRect(0, (i * 200) / 13, 380, 200 / 13 + 1);
      }
      g.fillStyle = "#1f2a55";
      g.fillRect(0, 0, 152, 108);
      g.fillStyle = "#e8e4dc";
      for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) g.fillRect(10 + c * 24 + (r % 2 ? 12 : 0), 8 + r * 11, 4, 4);
    },
    "flag",
  );
  const geo = useMemo(() => new THREE.PlaneGeometry(1.5, 0.8, 16, 4), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const rest = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  const cloth = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = cloth.current;
    if (!m) return;
    const p = m.geometry.attributes.position;
    const t = clock.elapsedTime;
    for (let i = 0; i < p.count; i++) {
      const x = rest[i * 3] + 0.75;
      p.setZ(i, Math.sin(x * 4 - t * 2.2) * 0.07 * x);
    }
    p.needsUpdate = true;
    m.geometry.computeVertexNormals();
  });
  return (
    <group position={at}>
      <mesh position={[0, 3.6, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.06, 7.2, 10]} />
        <meshStandardMaterial color="#b9bcc0" roughness={0.35} metalness={0.8} />
      </mesh>
      <mesh position={[0, 7.25, 0]}>
        <sphereGeometry args={[0.08, 10, 8]} />
        <meshStandardMaterial color="#c9a54a" roughness={0.3} metalness={0.9} />
      </mesh>
      <mesh ref={cloth} geometry={geo} position={[0.79, 6.7, 0]} rotation={[0, -0.5, 0]}>
        <meshStandardMaterial map={tex} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// fatada (fata cladirii, cu ferestrele si usa), peretii laterali si acoperisul, dupa felul cladirii
const KIND = {
  abandoned: { mat: "sidingOld" as const, tint: "#b8b6aa", trim: "#a8a497", roof: "gable" as const, roofTint: "#77736c" },
  home: { mat: "siding" as const, tint: "#a9bccb", trim: "#ece8de", roof: "gable" as const, roofTint: "#7e7f86" },
  neighbor: { mat: "siding" as const, tint: "#c4b9a2", trim: "#e2ddd2", roof: "gable" as const, roofTint: "#6e6a66" },
  school: { mat: "bricks" as const, tint: "#c4a49a", trim: "#c9c4b8", roof: "flat" as const, roofTint: "#777" },
  diner: { mat: "plaster" as const, tint: "#e2cba8", trim: "#d8d2c4", roof: "flat" as const, roofTint: "#777" },
};

function Building({ f, time }: { f: Facade; time: Time }) {
  const k = KIND[f.kind];
  const fz = f.z + 0.115;
  const W = f.x1 - f.x0;
  const cx = (f.x0 + f.x1) / 2;
  const flat = k.roof === "flat";
  const wallH = flat ? f.h + 0.75 : f.h;
  const D = 11;
  // acoperisul in doua ape, cu coama paralela cu strada
  const R = 5.2;
  const rise = f.kind === "neighbor" ? 2.2 : 2.6;
  const L = Math.hypot(R, rise);
  const a = Math.atan2(rise, R);
  const o = 0.5;
  const sMid = (L - o) / 2;
  const gable = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-R - 0.02, 0);
    s.lineTo(R + 0.02, 0);
    s.lineTo(0, rise);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, [rise]);
  useEffect(() => () => gable.dispose(), [gable]);
  const shop = f.kind === "diner";
  const abandoned = f.kind === "abandoned";
  const eaveZ = fz + o * Math.cos(a);
  const eaveY = f.h - o * Math.sin(a);
  return (
    <group>
      {/* fata, cu textura (lambriu, caramida, tencuiala) */}
      <mesh position={[cx, wallH / 2, fz]} receiveShadow>
        <planeGeometry args={[W, wallH]} />
        <Mat k={k.mat} color={k.tint} size={[W, wallH]} />
      </mesh>
      {/* peretii laterali, spre spate */}
      {[f.x0, f.x1].map((x, i) => (
        <group key={i}>
          <mesh position={[x, wallH / 2, fz - D / 2]} rotation={[0, i ? Math.PI / 2 : -Math.PI / 2, 0]} receiveShadow>
            <planeGeometry args={[D, wallH]} />
            <Mat k={k.mat} color={k.tint} size={[D, wallH]} />
          </mesh>
          {!flat && (
            <mesh geometry={gable} position={[x, f.h, fz - R]} rotation={[0, i ? Math.PI / 2 : -Math.PI / 2, 0]}>
              <Mat k={k.mat} color={k.tint} size={[1, 1]} side={THREE.DoubleSide} />
            </mesh>
          )}
        </group>
      ))}
      {/* soclul de beton */}
      <mesh position={[cx, 0.2, fz + 0.03]} receiveShadow>
        <boxGeometry args={[W + 0.06, 0.4, 0.06]} />
        <Mat k="concrete" color="#8a877f" size={[W, 0.4]} />
      </mesh>
      {flat ? (
        <>
          {/* aticul: capacul de beton de sus */}
          <mesh position={[cx, wallH + 0.06, fz - 0.1]} castShadow>
            <boxGeometry args={[W + 0.12, 0.12, 0.34]} />
            <Mat k="concrete" color={k.trim} size={[W, 0.34]} />
          </mesh>
          {[f.x0, f.x1].map((x) => (
            <mesh key={x} position={[x, wallH + 0.06, fz - D / 2]} castShadow>
              <boxGeometry args={[0.34, 0.12, D]} />
              <Mat k="concrete" color={k.trim} size={[0.34, D]} />
            </mesh>
          ))}
          {/* o banda deasupra ferestrelor */}
          <mesh position={[cx, f.h - 0.25, fz + 0.04]}>
            <boxGeometry args={[W, 0.16, 0.08]} />
            <Mat k="concrete" color={k.trim} size={[W, 0.16]} />
          </mesh>
        </>
      ) : (
        <>
          {/* acoperisul: cele doua ape, cu tigla */}
          <mesh position={[cx, f.h + sMid * Math.sin(a), fz - sMid * Math.cos(a)]} rotation={[-(Math.PI / 2 - a), 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[W + 0.7, L + o, 0.08]} />
            <Mat k="roof" color={k.roofTint} size={[W + 0.7, L + o]} />
          </mesh>
          <mesh position={[cx, f.h + sMid * Math.sin(a), fz - 2 * R + sMid * Math.cos(a)]} rotation={[-(Math.PI / 2 + a), 0, 0]} castShadow>
            <boxGeometry args={[W + 0.7, L + o, 0.08]} />
            <Mat k="roof" color={k.roofTint} size={[W + 0.7, L + o]} />
          </mesh>
          {/* coama, streasina, jgheabul (la casa parasita, atarna stramb) */}
          <mesh position={[cx, f.h + rise + 0.03, fz - R]}>
            <boxGeometry args={[W + 0.72, 0.1, 0.22]} />
            <meshStandardMaterial color="#3c3a38" roughness={0.8} />
          </mesh>
          <mesh position={[cx, eaveY - 0.06, eaveZ]} castShadow>
            <boxGeometry args={[W + 0.7, 0.2, 0.04]} />
            <meshStandardMaterial color={k.trim} roughness={0.8} />
          </mesh>
          <mesh position={[cx, eaveY - 0.18, eaveZ + 0.08]} rotation={[0, 0, abandoned ? 0.035 : 0]}>
            <boxGeometry args={[W + 0.7, 0.11, 0.13]} />
            <meshStandardMaterial color={abandoned ? "#5c5a55" : "#e4e2dc"} roughness={0.5} metalness={0.4} />
          </mesh>
          {/* sub streasina: umbra */}
          <mesh position={[cx, eaveY - 0.01, (eaveZ + fz) / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[W + 0.6, eaveZ - fz]} />
            <meshStandardMaterial color="#1b1a19" roughness={1} />
          </mesh>
          {/* scandurile de colt */}
          {[f.x0, f.x1].map((x) => (
            <mesh key={x} position={[x, f.h / 2, fz + 0.02]} castShadow>
              <boxGeometry args={[0.16, f.h, 0.08]} />
              <meshStandardMaterial color={k.trim} roughness={0.8} />
            </mesh>
          ))}
        </>
      )}
      {/* ferestrele si usa, pe fata */}
      <group position={[0, 0, fz]}>
        {shop
          ? f.windows.map((x) => (
              <group key={x}>
                <Win x={x} y={1.7} w={2.5} h={1.6} time={time} frame="#2c2e31" />
                <mesh position={[x, 0.5, 0.02]}>
                  <boxGeometry args={[2.7, 0.6, 0.06]} />
                  <meshStandardMaterial color="#8a2424" roughness={0.6} />
                </mesh>
              </group>
            ))
          : f.windows.map((x, i) => <Win key={x} x={x} y={1.55} w={1.05} h={1.25} time={time} frame={k.trim} lit={f.lit === x ? (f.litAt ?? 0) : undefined} boarded={abandoned && i === 1} />)}
        <FrontDoor x={f.door.x} width={f.door.width} open={f.door.open} double={f.door.width > 1.4} glass={shop} frame={shop ? "#2c2e31" : k.trim} />
        {/* usa casei parasite: "NO TRESPASSING", batut in cuie langa toc */}
        {abandoned && <Notice x={f.door.x + f.door.width / 2 + 0.45} />}
        {/* copertina scolii, peste usa dubla */}
        {f.kind === "school" && (
          <>
            <mesh position={[f.door.x, 2.65, 0.75]} castShadow receiveShadow>
              <boxGeometry args={[f.door.width + 2, 0.16, 1.5]} />
              <Mat k="concrete" color="#a9a59b" size={[f.door.width + 2, 1.5]} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[f.door.x + s * (f.door.width / 2 + 0.85), 1.3, 1.38]} castShadow>
                <cylinderGeometry args={[0.07, 0.07, 2.6, 10]} />
                <meshStandardMaterial color="#d4d1ca" roughness={0.5} metalness={0.3} />
              </mesh>
            ))}
            <FakeLight head={[f.door.x, 2.52, 0.6]} pool={[f.door.x, 0.2, 1.1]} size={1.6} poolSize={3.6} color="#dfe8ff" />
          </>
        )}
        {/* copertina restaurantului, cu dungi */}
        {shop && <Awning x0={f.x0 + 0.4} x1={f.x1 - 0.4} y={2.75} />}
        {/* firma scolii, deasupra copertinei */}
        {f.kind === "school" && f.name && <SchoolSign x={f.door.x} y={3.3} name={f.name} />}
        {/* becul de langa usa, ramas aprins (acasa) */}
        {f.kind === "home" && (
          <>
            <mesh position={[f.door.x + f.door.width / 2 + 0.4, 2.0, 0.04]}>
              <boxGeometry args={[0.14, 0.24, 0.08]} />
              <meshStandardMaterial color="#1c1d20" roughness={0.6} />
            </mesh>
            <FakeLight head={[f.door.x + f.door.width / 2 + 0.4, 1.86, 0.12]} pool={[f.door.x, 0.2, 1.2]} size={2.4} poolSize={5} bulb={false} />
          </>
        )}
        {f.kind === "neighbor" && (
          <>
            <mesh position={[f.door.x + f.door.width / 2 + 0.4, 2.0, 0.04]}>
              <boxGeometry args={[0.14, 0.24, 0.08]} />
              <meshStandardMaterial color="#1c1d20" roughness={0.6} />
            </mesh>
          </>
        )}
      </group>
      {shop && f.name && <Neon at={[f.door.x + 2.2, wallH + 1.15, fz - 0.4]} name={f.name} />}
    </group>
  );
}

function Notice({ x }: { x: number }) {
  const tex = useCanvasTex(
    256,
    160,
    (g) => {
      g.fillStyle = "#d9b52a";
      g.fillRect(0, 0, 256, 160);
      g.fillStyle = "#161410";
      g.textAlign = "center";
      g.font = "bold 46px Arial, sans-serif";
      g.fillText("NO", 128, 62);
      g.font = "bold 36px Arial, sans-serif";
      g.fillText("TRESPASSING", 128, 116);
    },
    "notice",
  );
  return (
    <mesh position={[x, 1.45, 0.03]} rotation={[0, 0, -0.06]}>
      <planeGeometry args={[0.42, 0.26]} />
      <meshStandardMaterial map={tex} roughness={0.7} />
    </mesh>
  );
}

function SchoolSign({ x, y, name }: { x: number; y: number; name: string }) {
  const tex = useMemo(() => signTex(name.toUpperCase(), "ELEMENTARY SCHOOL", null), [name]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={[x, y, 0.03]}>
      <planeGeometry args={[4.2, 1.05]} />
      <meshStandardMaterial map={tex} transparent roughness={0.4} metalness={0.6} />
    </mesh>
  );
}

function Awning({ x0, x1, y }: { x0: number; x1: number; y: number }) {
  const tex = useCanvasTex(
    256,
    64,
    (g) => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? "#e9e2d2" : "#a3262b";
        g.fillRect(i * 32, 0, 32, 64);
      }
    },
    "awning",
  );
  const w = x1 - x0;
  const t = useMemo(() => {
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.repeat.set(w / 2.4, 1);
    c.needsUpdate = true;
    return c;
  }, [tex, w]);
  useEffect(() => () => t.dispose(), [t]);
  return (
    <group>
      <mesh position={[(x0 + x1) / 2, y - 0.2, 0.5]} rotation={[-(Math.PI / 2 - 0.42), 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[w, 1.1]} />
        <meshStandardMaterial map={t} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[(x0 + x1) / 2, y - 0.5, 0.96]}>
        <planeGeometry args={[w, 0.2]} />
        <meshStandardMaterial map={t} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// un copac de pe strada, aproape doar o silueta noaptea
function Tree({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.22, 3.2, 8]} />
        <Mat k="bark" color="#5a5048" size={[1, 3]} />
      </mesh>
      {(
        [
          [0, 4.2, 0, 1.9],
          [0.9, 3.6, 0.4, 1.3],
          [-0.8, 3.7, -0.3, 1.4],
          [0.1, 5.3, -0.2, 1.3],
        ] as const
      ).map(([px, py, pz, r], i) => (
        <mesh key={i} position={[px, py, pz]} castShadow>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color="#1f2b1e" roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
}

// stalpii de lemn cu firele de curent (atarna putin intre stalpi)
function Wires({ x, z, posts, house }: { x: number; z: number; posts: number[]; house?: V3 }) {
  const geos = useMemo(() => {
    const out: THREE.TubeGeometry[] = [];
    const xs = [x - 60, ...posts.map((p) => x + p), x + 60].sort((a, b) => a - b);
    for (const [h, dz] of [
      [7.55, -0.7],
      [7.55, 0.7],
      [6.7, 0],
    ] as const) {
      for (let i = 0; i < xs.length - 1; i++) {
        const a = new THREE.Vector3(xs[i], h, z + dz);
        const b = new THREE.Vector3(xs[i + 1], h, z + dz);
        const mid = a.clone().lerp(b, 0.5);
        mid.y -= Math.abs(xs[i + 1] - xs[i]) * 0.025;
        out.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 24, 0.012, 4));
      }
    }
    // firul care intra in casa
    if (house && posts.length) {
      const p = posts.reduce((m, q) => (Math.abs(x + q - house[0]) < Math.abs(x + m - house[0]) ? q : m));
      const a = new THREE.Vector3(x + p, 6.7, z);
      const b = new THREE.Vector3(...house);
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.6;
      out.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 20, 0.012, 4));
    }
    return out;
  }, [x, z, posts, house]);
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos]);
  const wire = useMemo(() => new THREE.MeshBasicMaterial({ color: "#050505" }), []);
  useEffect(() => () => wire.dispose(), [wire]);
  return (
    <group>
      {posts.map((p) => (
        <group key={p} position={[x + p, 0, z]}>
          <mesh position={[0, 4, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.15, 8, 8]} />
            <Mat k="wood" color="#5d4a3a" size={[1, 8]} />
          </mesh>
          <mesh position={[0, 7.5, 0]} castShadow>
            <boxGeometry args={[0.1, 0.1, 1.8]} />
            <Mat k="wood" color="#5d4a3a" size={[0.2, 1.8]} />
          </mesh>
          {/* transformatorul */}
          <mesh position={[0, 6.2, -0.22]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.6, 12]} />
            <meshStandardMaterial color="#6f7378" roughness={0.5} metalness={0.6} />
          </mesh>
        </group>
      ))}
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} material={wire} />
      ))}
    </group>
  );
}

// hidrantul rosu de pe trotuar
function Hydrant({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.11, z]}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.13, 0.6, 12]} />
        <meshStandardMaterial color="#a8231d" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.65, 0]} castShadow>
        <sphereGeometry args={[0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#a8231d" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.4, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.36, 8]} />
        <meshStandardMaterial color="#a8231d" roughness={0.45} metalness={0.3} />
      </mesh>
    </group>
  );
}

// cutia postala de la marginea aleii, pe un stalp (la casa parasita, stramba)
function Mailbox({ x, z, lean = 0 }: { x: number; z: number; lean?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, 0, lean]}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[0.08, 1.1, 0.08]} />
        <Mat k="wood" color="#6a5644" size={[0.1, 1.1]} />
      </mesh>
      <mesh position={[0, 1.18, 0.05]} castShadow>
        <boxGeometry args={[0.2, 0.22, 0.48]} />
        <meshStandardMaterial color="#2b2d30" roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position={[0.11, 1.28, -0.08]}>
        <boxGeometry args={[0.02, 0.18, 0.05]} />
        <meshStandardMaterial color="#9a2a22" roughness={0.6} />
      </mesh>
    </group>
  );
}

// tomberoanele de la bordura: corpul putin mai ingust jos, capacul, rotile din spate
function Bins({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.11, z]}>
      {(
        [
          [0, "#1f3326"],
          [0.72, "#232c3b"],
        ] as const
      ).map(([dx, c]) => (
        <group key={dx} position={[dx, 0, 0]} rotation={[0, dx * 0.25 - 0.1, 0]}>
          <mesh position={[0, 0.52, 0]} castShadow>
            <cylinderGeometry args={[0.36, 0.3, 0.98, 4, 1]} />
            <meshStandardMaterial color={c} roughness={0.65} flatShading />
          </mesh>
          <mesh position={[0, 1.03, -0.02]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <boxGeometry args={[0.56, 0.05, 0.56]} />
            <meshStandardMaterial color={c} roughness={0.55} />
          </mesh>
          {[-0.2, 0.2].map((wx) => (
            <mesh key={wx} position={[wx, 0.09, -0.24]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.09, 0.09, 0.05, 12]} />
              <meshStandardMaterial color="#0c0c0c" roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// panoul de la intrarea in padure si gardul de lemn de langa poteca
function Trailhead({ x, z, name }: { x: number; z: number; name: string }) {
  const tex = useMemo(
    () =>
      canvasTex(1024, 384, (g) => {
        g.fillStyle = "#4b3a28";
        g.fillRect(0, 0, 1024, 384);
        g.strokeStyle = "#d8c9a6";
        g.lineWidth = 10;
        g.strokeRect(24, 24, 976, 336);
        g.fillStyle = "#e3d4ae";
        g.textAlign = "center";
        g.font = "bold 92px Georgia, serif";
        g.fillText(name.toUpperCase(), 512, 170);
        g.font = "bold 48px Georgia, serif";
        g.fillText("TRAIL · CLOSED AT DUSK", 512, 280);
      }),
    [name],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group>
      <group position={[x - 2.8, 0, z]} rotation={[0, 0.25, 0]}>
        {[-1.05, 1.05].map((dx) => (
          <mesh key={dx} position={[dx, 1.1, 0]} castShadow>
            <boxGeometry args={[0.16, 2.2, 0.16]} />
            <Mat k="wood" color="#5d4a3a" size={[0.2, 2.2]} />
          </mesh>
        ))}
        <mesh position={[0, 1.55, 0.09]} castShadow>
          <boxGeometry args={[2.3, 0.86, 0.06]} />
          <meshStandardMaterial map={tex} roughness={0.85} />
        </mesh>
      </group>
      {[-1, 1].map((s) => (
        <group key={s}>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} position={[x + s * (1.6 + i * 2.2), 0.55, z]} castShadow>
              <boxGeometry args={[0.12, 1.1, 0.12]} />
              <Mat k="wood" color="#6a5644" size={[0.2, 1.1]} />
            </mesh>
          ))}
          {[0.45, 0.9].map((y) => (
            <mesh key={y} position={[x + s * (1.6 + 5.5), y, z]} castShadow>
              <boxGeometry args={[11, 0.09, 0.06]} />
              <Mat k="wood" color="#6a5644" size={[11, 0.1]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// ---- strada ----

// iarba, trotuarele, asfaltul; cladirea din fata si vecinii; felinarele, stalpii, cerul
export function Street({ from, z, x, facade, trail, time }: { from: number; z: number; x: number; facade?: Facade; trail?: string; time: Time }) {
  const houses = facade && (facade.kind === "abandoned" || facade.kind === "home");
  // vecinii: cate o casa de o parte si de alta; la dreapta (de unde vine masina) se aprinde o lumina, de la sirena
  const neighbors: Facade[] = useMemo(() => {
    if (!facade || !houses) return [];
    const w = 9;
    const mk = (x0: number, lit?: number, litAt?: number): Facade => ({
      kind: "neighbor",
      z: facade.z - 1.5,
      x0,
      x1: x0 + w,
      h: 2.9,
      door: { x: x0 + w / 2, width: 0.95, open: false },
      windows: [x0 + 1.8, x0 + w - 1.8],
      lit,
      litAt,
    });
    return [mk(facade.x0 - 4 - w, facade.x0 - 4 - w + 1.8, 0), mk(facade.x1 + 4, facade.x1 + 4 + w - 1.8, 5.6)];
  }, [facade, houses]);
  const poleZ = z - 5.5;
  // afara aerul e mai limpede decat in casa: ceata incepe mai departe; la iesire se pune la loc cea a hartii
  // (tot o ceata liniara: materialele nu se recompileaza)
  const get = useThree((s) => s.get);
  useEffect(() => {
    const sc = get().scene;
    const before = sc.fog;
    sc.fog = new THREE.Fog(level.map.theme.background, 7, 48);
    return () => {
      sc.fog = before;
    };
  }, [get]);
  return (
    <group>
      <Sky x={x} z={from} />
      <Ground x={x} z={z} from={from} walk={facade ? facade.door.x : trail ? x : undefined} />
      {facade && <Building f={facade} time={time} />}
      {neighbors.map((n) => (
        <Building key={n.x0} f={n} time={time} />
      ))}
      {facade && (
        <>
          <Tree x={facade.x0 - 2} z={facade.z - 0.5} s={1.1} />
          <Tree x={facade.x1 + 2} z={facade.z - 2} s={0.95} />
          <Tree x={(facade.x0 + facade.x1) / 2 - 4} z={facade.z - 12} s={1.4} />
          <Tree x={(facade.x0 + facade.x1) / 2 + 6} z={facade.z - 14} s={1.6} />
          {!houses && <Tree x={facade.x1 + 8} z={facade.z - 4} s={1.2} />}
          {!houses && <Tree x={facade.x0 - 8} z={facade.z - 3} s={1.3} />}
        </>
      )}
      {facade?.kind === "school" && <Flag at={[facade.door.x - 4.5, 0, Math.min(facade.z + 1.1, z - 5.4)]} />}
      {houses && <Mailbox x={facade.door.x + 1} z={z - 5.35} lean={facade.kind === "abandoned" ? 0.12 : 0} />}
      {houses && <Bins x={x - 7} z={z - 3.85} />}
      {trail && <Trailhead x={x} z={from + 0.6} name={trail} />}
      <Hydrant x={x + 6.2} z={z - 3.9} />
      {/* felinarele: doua pe partea casei (unul palpaie), unul pe partea cealalta */}
      <StreetLamp x={x - 8} z={z - 3.75} dir={1} flicker />
      <StreetLamp x={x + 10} z={z - 3.75} dir={1} />
      <StreetLamp x={x + 15} z={z + 3.75} dir={-1} />
      <Wires x={x} z={poleZ} posts={[-15, 14]} house={houses && facade ? [facade.x1 - 0.5, facade.h - 0.1, facade.z + 0.3] : undefined} />
    </group>
  );
}

// mostre din tot ce e nou afara (cerul, stelele, sprite-urile), desenate cat e ecranul de incarcare:
// shaderele lor se compileaza atunci, nu cand incepe cadrul de afara
export function OutdoorPrewarm() {
  return (
    <group scale={0.02}>
      <Sky x={0} z={0} />
      <FakeLight head={[0, 1, 0]} pool={[0, 0, 0]} size={1} />
      <Win x={0} y={1} w={1} h={1} lit={0} />
      <mesh>
        <boxGeometry args={[1, 1, 1]} />
        <Mat k="asphalt" />
      </mesh>
    </group>
  );
}

// ---- masina politiei ----

// "POLICE" si orasul, pe usi
function doorText(label: string) {
  return canvasTex(512, 96, (g) => {
    g.fillStyle = "#101318";
    g.textAlign = "center";
    g.font = "bold 58px Arial, sans-serif";
    g.fillText("POLICE", 256, 58);
    g.font = "bold 22px Arial, sans-serif";
    g.fillText(label, 256, 88);
  });
}

// ce se oglindeste in vopsea si in geamuri: cerul de noapte, orizontul putin mai deschis, felinarele si luna
// (o panza echirectangulara; fara ea, vopseaua neagra se pierde de tot in intuneric)
let envTex: THREE.CanvasTexture | null = null;
function nightEnv() {
  if (envTex) return envTex;
  envTex = canvasTex(512, 256, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, "#03050a");
    sky.addColorStop(0.44, "#1c2638");
    sky.addColorStop(0.5, "#2a3142");
    sky.addColorStop(0.56, "#0d0e10");
    sky.addColorStop(1, "#050505");
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 256);
    for (const [x, y, r, c] of [
      [60, 112, 14, "rgba(255,200,120,0.9)"],
      [190, 108, 10, "rgba(255,200,120,0.8)"],
      [330, 114, 12, "rgba(255,200,120,0.85)"],
      [450, 110, 9, "rgba(255,200,120,0.7)"],
      [280, 52, 8, "rgba(230,232,240,0.9)"],
    ] as const) {
      const grad = g.createRadialGradient(x, y, 0, x, y, r * 2.5);
      grad.addColorStop(0, c);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad;
      g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    }
  });
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  return envTex;
}

const CAR_BLACK = "#24272d";
const CAR_WHITE = "#e2e4e6";

// profilul masinii, din lateral (lungimea pe z, inaltimea pe y): bot coborat, capota, portbagaj, arcadele rotilor
function bodyGeo() {
  const s = new THREE.Shape();
  s.moveTo(-2.34, 0.3);
  s.lineTo(-1.9, 0.3);
  s.absarc(-1.45, 0.3, 0.45, Math.PI, 0, true);
  s.lineTo(1.0, 0.3);
  s.absarc(1.45, 0.3, 0.45, Math.PI, 0, true);
  s.lineTo(2.32, 0.3);
  s.lineTo(2.4, 0.5);
  s.lineTo(2.37, 0.72);
  s.lineTo(2.18, 0.83);
  s.lineTo(1.0, 0.9);
  s.lineTo(-1.5, 0.92);
  s.lineTo(-2.26, 0.88);
  s.lineTo(-2.38, 0.72);
  s.lineTo(-2.37, 0.42);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.72, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3, curveSegments: 12 });
  g.rotateY(-Math.PI / 2);
  g.translate(0.86, 0, 0);
  return g;
}

// cabina: parbrizul culcat, luneta, geamurile
function cabinGeo() {
  const s = new THREE.Shape();
  s.moveTo(-1.5, 0.9);
  s.lineTo(0.95, 0.9);
  s.lineTo(0.25, 1.38);
  s.lineTo(-1.05, 1.38);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.52, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  g.rotateY(-Math.PI / 2);
  g.translate(0.76, 0, 0);
  return g;
}

// geamul unei usi, ca un trapez care urmeaza cabina (in coordonatele usii: balamaua la z=0, usa spre -z)
function doorGlassGeo(pts: [number, number][]) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (const [a, b] of pts.slice(1)) s.lineTo(a, b);
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.rotateY(-Math.PI / 2);
  return g;
}

// o usa din dreapta (spre casa): tabla alba, geamul; se deschide in afara, din balamaua din fata
function CarDoor({ z, len, glass, angle }: { z: number; len: number; glass: THREE.BufferGeometry; angle: React.RefObject<number> }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.rotation.y = angle.current;
  });
  return (
    <group ref={g} position={[-0.935, 0, z]}>
      <mesh position={[0, 0.63, -len / 2]} castShadow>
        <boxGeometry args={[0.05, 0.5, len]} />
        <meshStandardMaterial color={CAR_WHITE} roughness={0.3} metalness={0.15} />
      </mesh>
      {/* maner */}
      <mesh position={[-0.035, 0.8, -len + 0.2]}>
        <boxGeometry args={[0.02, 0.03, 0.14]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh geometry={glass} position={[0.115, 0, 0]}>
        <meshStandardMaterial color="#0b0e13" roughness={0.04} metalness={0.8} envMap={nightEnv()} envMapIntensity={2.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// masina politiei, alb cu negru: girofarul pe acoperis (rosu, albastru), farurile aprinse.
// Lumina girofarului e una singura, un spot ca al usii din celelalte cadre
export function PoliceCar({ car, time }: { car: PoliceCarShot; time: Time }) {
  const g = useRef<THREE.Group>(null);
  const red = useRef<THREE.MeshBasicMaterial>(null);
  const blue = useRef<THREE.MeshBasicMaterial>(null);
  const redHalo = useRef<THREE.SpriteMaterial>(null);
  const blueHalo = useRef<THREE.SpriteMaterial>(null);
  const light = useRef<THREE.SpotLight>(null);
  const wheels = useRef<THREE.Group>(null);
  const door = useRef(0);
  const from = useMemo(() => new THREE.Vector3(...car.from), [car]);
  const to = useMemo(() => new THREE.Vector3(...car.to), [car]);
  const aim = useMemo(() => new THREE.Object3D(), []);
  const text = useMemo(() => doorText(car.label), [car.label]);
  const geos = useMemo(
    () => ({
      body: bodyGeo(),
      cabin: cabinGeo(),
      front: doorGlassGeo([
        [-0.06, 0.92],
        [-0.7, 1.36],
        [-1.0, 1.36],
        [-1.0, 0.92],
      ]),
      rear: doorGlassGeo([
        [-0.04, 0.92],
        [-0.04, 1.36],
        [-0.92, 1.36],
        [-0.94, 0.92],
      ]),
    }),
    [],
  );
  useEffect(
    () => () => {
      text.dispose();
      Object.values(geos).forEach((x) => x.dispose());
    },
    [text, geos],
  );
  useEffect(() => {
    aim.position.set(...car.aim);
    aim.updateMatrixWorld();
    if (light.current) light.current.target = aim;
  }, [aim, car.aim]);
  useFrame(({ clock: c }) => {
    const t = time.current;
    const k = Math.min(1, t / car.arrive);
    // franeaza: repede la inceput, din ce in ce mai incet, pana sta; botul se lasa putin la franare
    const e = 1 - (1 - k) * (1 - k) * (1 - k);
    if (g.current) {
      g.current.position.lerpVectors(from, to, e);
      const dive = k < 1 ? Math.sin(k * Math.PI) * 0.025 : Math.max(0, Math.sin((t - car.arrive) * 9) * Math.exp(-(t - car.arrive) * 4)) * 0.02;
      g.current.children[0]?.rotation.set(dive, 0, 0);
    }
    if (wheels.current) {
      const rolled = from.distanceTo(to) * e;
      for (const w of wheels.current.children) w.rotation.x = rolled / 0.34;
    }
    door.current = Math.min(1, Math.max(0, (t - car.doors) / 0.7)) * 1.05;
    const phase = (c.elapsedTime * 2.6) % 2;
    const blink = phase % 1 < 0.22 || (phase % 1 > 0.34 && phase % 1 < 0.56);
    const r = phase < 1 && blink;
    const b = phase >= 1 && blink;
    if (red.current) red.current.color.set(r ? "#ff3030" : "#3a0808");
    if (blue.current) blue.current.color.set(b ? "#3a6bff" : "#08103a");
    if (redHalo.current) redHalo.current.opacity = r ? 0.4 : 0;
    if (blueHalo.current) blueHalo.current.opacity = b ? 0.4 : 0;
    if (light.current) {
      light.current.color.set(phase < 1 ? "#ff2a2a" : "#2a5bff");
      light.current.intensity = blink ? 30 : 3;
    }
  });
  const tex = glow();
  return (
    <>
      <primitive object={aim} />
      <group ref={g} position={car.from} rotation={[0, car.rot, 0]}>
        {/* tot ce sta pe arcuri (se lasa in fata la franare) */}
        <group>
          {/* caroseria neagra, usile albe (pe partea dinspre strada; pe cealalta sunt usile care se deschid) */}
          <mesh geometry={geos.body} castShadow receiveShadow>
            <meshStandardMaterial color={CAR_BLACK} roughness={0.22} metalness={0.6} envMap={nightEnv()} envMapIntensity={2.2} />
          </mesh>
          <mesh position={[0.925, 0.63, -0.04]} castShadow>
            <boxGeometry args={[0.03, 0.5, 2.04]} />
            <meshStandardMaterial color={CAR_WHITE} roughness={0.3} metalness={0.15} />
          </mesh>
          {/* linia cromata de sub geamuri, pe ambele parti */}
          {[-0.93, 0.945].map((x) => (
            <mesh key={x} position={[x, 0.9, -0.25]}>
              <boxGeometry args={[0.012, 0.018, 2.5]} />
              <meshStandardMaterial color="#c9ccd0" roughness={0.15} metalness={1} envMap={nightEnv()} envMapIntensity={3} />
            </mesh>
          ))}
          {/* liniile dintre usi */}
          <mesh position={[0.942, 0.62, -0.06]}>
            <boxGeometry args={[0.004, 0.5, 0.012]} />
            <meshBasicMaterial color="#222" />
          </mesh>
          <mesh geometry={geos.cabin} castShadow>
            <meshStandardMaterial color="#0b0e13" roughness={0.04} metalness={0.8} envMap={nightEnv()} envMapIntensity={2.5} />
          </mesh>
          {/* acoperisul alb si stalpul dintre usi */}
          <mesh position={[0, 1.4, -0.4]} castShadow>
            <boxGeometry args={[1.5, 0.04, 1.28]} />
            <meshStandardMaterial color={CAR_WHITE} roughness={0.3} metalness={0.15} />
          </mesh>
          <mesh position={[0, 1.14, -0.06]}>
            <boxGeometry args={[1.6, 0.48, 0.08]} />
            <meshStandardMaterial color="#121418" roughness={0.5} />
          </mesh>
          {/* girofarul */}
          <mesh position={[0, 1.46, -0.4]}>
            <boxGeometry args={[1.34, 0.08, 0.3]} />
            <meshStandardMaterial color="#15161a" roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0.34, 1.53, -0.4]}>
            <boxGeometry args={[0.6, 0.09, 0.26]} />
            <meshBasicMaterial ref={red} color="#3a0808" toneMapped={false} />
          </mesh>
          <mesh position={[-0.34, 1.53, -0.4]}>
            <boxGeometry args={[0.6, 0.09, 0.26]} />
            <meshBasicMaterial ref={blue} color="#08103a" toneMapped={false} />
          </mesh>
          <sprite position={[0.4, 1.55, -0.4]} scale={[1.5, 1.1, 1]}>
            <spriteMaterial ref={redHalo} map={tex} color="#ff2020" opacity={0} {...ADD} />
          </sprite>
          <sprite position={[-0.4, 1.55, -0.4]} scale={[1.5, 1.1, 1]}>
            <spriteMaterial ref={blueHalo} map={tex} color="#2a5bff" opacity={0} {...ADD} />
          </sprite>
          {/* "POLICE", pe usile dinspre strada */}
          <mesh position={[0.942, 0.63, -0.05]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.7, 0.32]} />
            <meshStandardMaterial map={text} transparent roughness={0.6} />
          </mesh>
          {/* farurile (cu halou si lumina lor pe asfalt), grila, stopurile */}
          {[-0.58, 0.58].map((x) => (
            <group key={x}>
              <mesh position={[x, 0.64, 2.43]}>
                <boxGeometry args={[0.38, 0.12, 0.03]} />
                <meshBasicMaterial color="#fff6dc" toneMapped={false} />
              </mesh>
              <sprite position={[x, 0.64, 2.5]} scale={[0.5, 0.42, 1]}>
                <spriteMaterial map={tex} color="#fff2d0" opacity={0.35} {...ADD} />
              </sprite>
              <mesh position={[x, 0.72, -2.43]}>
                <boxGeometry args={[0.34, 0.12, 0.03]} />
                <meshBasicMaterial color="#c01010" toneMapped={false} />
              </mesh>
              <sprite position={[x, 0.72, -2.5]} scale={[0.4, 0.34, 1]}>
                <spriteMaterial map={tex} color="#ff2a2a" opacity={0.45} {...ADD} />
              </sprite>
            </group>
          ))}
          <mesh position={[0, 0.6, 2.44]}>
            <boxGeometry args={[0.66, 0.12, 0.02]} />
            <meshStandardMaterial color="#08090a" roughness={0.6} />
          </mesh>
          {/* barele, bara de impingere din fata (ca la masinile de politie), numerele */}
          {[2.44, -2.44].map((z) => (
            <mesh key={z} position={[0, 0.38, z]} castShadow>
              <boxGeometry args={[1.86, 0.16, 0.1]} />
              <meshStandardMaterial color="#141518" roughness={0.6} metalness={0.3} />
            </mesh>
          ))}
          {[-0.36, 0.36].map((x) => (
            <mesh key={x} position={[x, 0.58, 2.6]} castShadow>
              <boxGeometry args={[0.06, 0.6, 0.06]} />
              <meshStandardMaterial color="#0e0f11" roughness={0.5} metalness={0.5} />
            </mesh>
          ))}
          {[0.42, 0.82].map((y) => (
            <mesh key={y} position={[0, y, 2.6]} castShadow>
              <boxGeometry args={[0.9, 0.05, 0.05]} />
              <meshStandardMaterial color="#0e0f11" roughness={0.5} metalness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, 0.52, -2.5]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.34, 0.16]} />
            <meshStandardMaterial color="#dcdcd4" roughness={0.6} />
          </mesh>
          {/* oglinzile */}
          {[-0.98, 0.98].map((x) => (
            <mesh key={x} position={[x, 1.0, 0.8]} castShadow>
              <boxGeometry args={[0.14, 0.11, 0.18]} />
              <meshStandardMaterial color={CAR_BLACK} roughness={0.3} metalness={0.3} />
            </mesh>
          ))}
          {/* usile din dreapta, spre casa: de aici coboara politistii */}
          <CarDoor z={1.0} len={1.04} glass={geos.front} angle={door} />
          <CarDoor z={-0.06} len={0.94} glass={geos.rear} angle={door} />
        </group>
        {/* rotile: cauciucul si janta */}
        <group ref={wheels}>
          {[
            [0.86, 1.45],
            [-0.86, 1.45],
            [0.86, -1.45],
            [-0.86, -1.45],
          ].map(([x, z]) => (
            <group key={`${x}${z}`} position={[x, 0.34, z]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.34, 0.34, 0.24, 20]} />
                <meshStandardMaterial color="#0b0b0b" roughness={0.9} />
              </mesh>
              <mesh position={[Math.sign(x) * 0.122, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.2, 0.2, 0.01, 6]} />
                <meshStandardMaterial color="#8d9196" roughness={0.3} metalness={0.9} />
              </mesh>
            </group>
          ))}
        </group>
        {/* umbra de sub masina si lumina farurilor pe asfalt */}
        <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.6, 5.6]} />
          <meshBasicMaterial map={tex} color="#000" transparent opacity={0.85} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.016, 5.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.4, 6.5]} />
          <meshBasicMaterial map={tex} color="#fff0cc" opacity={0.14} {...ADD} />
        </mesh>
        <spotLight ref={light} position={[0, 1.7, -0.4]} color="#ff2a2a" intensity={3} distance={18} angle={0.95} penumbra={0.8} decay={1.3} castShadow />
      </group>
    </>
  );
}
