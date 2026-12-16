"use client";
// UNEALTA (doar in dezvoltare): scoate cadrele filmului de la inceput din joc, ca sa fie randate in Blender
// (scripts/film/render.py). Pentru fiecare cadru: scena intreaga (harta, felinarul, focul, actorii, camera) intr-un GLB,
// cu miscarea actorilor, a oaselor si a camerei "coapta" la 24 de cadre pe secunda; plus un JSON cu ce nu intra
// in GLB (lumina ambientala, ceata, scrisul de pe pereti).
// /unelte-film  ->  await window.__shot(i)  ->  { glb: base64, meta }
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { FILM } from "@/components/game/film";
import { FilmWorld } from "@/components/game/IntroFilm";
import { filmFocus } from "@/components/game/FilmFX";
import { level, loadMap } from "@/components/game/level/level";

const FPS = 24;
// ceasul cadrului: il misca unealta, cadru cu cadru
const time = { current: 0 };

type Sign = { text: string; size: number; maxWidth: number; lineHeight: number; color: string; matrix: number[] };

// scrisul de pe pereti e text desenat de troika: nu intra intr-un GLB, il refacem in Blender
function isText(o: THREE.Object3D): o is THREE.Mesh & { text: string; fontSize: number; maxWidth: number; lineHeight: number } {
  return (o as THREE.Mesh).isMesh && typeof (o as unknown as { text?: unknown }).text === "string" && "anchorX" in o;
}

function Bake({ index, onDone }: { index: number; onDone: (r: { glb: ArrayBuffer; meta: unknown }) => void }) {
  const state = useThree();
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const shot = FILM[index];
    const { scene, camera } = state;
    const cam = camera as THREE.PerspectiveCamera;
    (async () => {
      // asteptam sa se compileze tot (ShaderWarmup opreste desenarea pana atunci) si sa apara modelele, apoi ceasul e al nostru
      await new Promise((r) => setTimeout(r, 500));
      while (state.get().frameloop !== "always") await new Promise((r) => setTimeout(r, 200));
      // hainele se construiesc dupa ce se incarca harta lor de regiuni: asteptam pana nu mai apare nicio piesa noua
      const pieces = () => {
        let n = 0;
        scene.traverse((o) => {
          if ((o as THREE.SkinnedMesh).isSkinnedMesh) n++;
        });
        return n;
      };
      let last = -1;
      for (let stable = 0; stable < 4; ) {
        await new Promise((r) => setTimeout(r, 500));
        const n = pieces();
        stable = n === last ? stable + 1 : 0;
        last = n;
      }
      state.setFrameloop("never");

      const actors: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (o.userData.filmActor) actors.push(o);
      });
      // ce se misca: actorii si toate oasele lor
      const moving: THREE.Object3D[] = [];
      for (const a of actors)
        a.traverse((o) => {
          if (o === a || (o as THREE.Bone).isBone) moving.push(o);
        });
      // camera si punctul de claritate, ca obiecte in scena (camera implicita nu e in scena)
      const filmCam = new THREE.PerspectiveCamera(cam.fov, 2.39, 0.05, 100);
      filmCam.name = "FilmCamera";
      const focus = new THREE.Object3D();
      focus.name = "FilmFocus";
      scene.add(filmCam, focus);

      const frames = Math.round(shot.dur * FPS) + 1;
      const times = new Float32Array(frames);
      const pos = moving.map(() => new Float32Array(frames * 3));
      const rot = moving.map(() => new Float32Array(frames * 4));
      const scl = moving.map(() => new Float32Array(frames * 3));
      const camPos = new Float32Array(frames * 3);
      const camRot = new Float32Array(frames * 4);
      const focusPos = new Float32Array(frames * 3);
      for (let f = 0; f < frames; f++) {
        const t = f / FPS;
        times[f] = t;
        time.current = t;
        state.advance(10 + t);
        moving.forEach((o, i) => {
          o.position.toArray(pos[i], f * 3);
          o.quaternion.toArray(rot[i], f * 4);
          o.scale.toArray(scl[i], f * 3);
        });
        cam.position.toArray(camPos, f * 3);
        cam.quaternion.toArray(camRot, f * 4);
        filmFocus.toArray(focusPos, f * 3);
      }
      // numele pistelor: uuid-ul obiectului (oasele au aceleasi nume la toti actorii)
      const tracks: THREE.KeyframeTrack[] = [];
      moving.forEach((o, i) => {
        tracks.push(new THREE.VectorKeyframeTrack(`${o.uuid}.position`, times, pos[i]));
        tracks.push(new THREE.QuaternionKeyframeTrack(`${o.uuid}.quaternion`, times, rot[i]));
        tracks.push(new THREE.VectorKeyframeTrack(`${o.uuid}.scale`, times, scl[i]));
      });
      tracks.push(new THREE.VectorKeyframeTrack(`${filmCam.uuid}.position`, times, camPos));
      tracks.push(new THREE.QuaternionKeyframeTrack(`${filmCam.uuid}.quaternion`, times, camRot));
      tracks.push(new THREE.VectorKeyframeTrack(`${focus.uuid}.position`, times, focusPos));
      const clip = new THREE.AnimationClip(`shot${index}`, shot.dur, tracks);

      // scrisul de pe pereti: separat; in GLB nu intra
      const signs: Sign[] = [];
      const hidden: THREE.Object3D[] = [];
      scene.updateMatrixWorld(true);
      scene.traverse((o) => {
        if (isText(o) && o.visible) {
          const m = o.material as THREE.MeshStandardMaterial;
          signs.push({ text: o.text, size: o.fontSize, maxWidth: o.maxWidth, lineHeight: o.lineHeight, color: `#${m.color?.getHexString() ?? "7a1612"}`, matrix: o.matrixWorld.toArray() });
          o.visible = false;
          hidden.push(o);
        }
        // ce straluceste singur (flacari, becuri): in Blender nu face umbra (lumina dinauntru ar ramane prinsa) si arde mai tare
        const basic = (o as THREE.Mesh).material as THREE.Material | undefined;
        if ((o as THREE.Mesh).isMesh && basic && !Array.isArray(basic) && basic.type === "MeshBasicMaterial" && !o.name.startsWith("glow")) o.name = `glow-${o.name}`;
        // blocurile care doar ascund (nu se deseneaza, doar umbresc) ar iesi cutii albe
        const mat = (o as THREE.Mesh).material as THREE.Material | undefined;
        if ((o as THREE.Mesh).isMesh && mat && !Array.isArray(mat) && mat.colorWrite === false && o.visible) {
          o.visible = false;
          hidden.push(o);
        }
        // aureolele (sprite) si luminile stinse de rezerva nu au ce cauta in Blender
        if ((o as THREE.Sprite).isSprite && o.visible) {
          o.visible = false;
          hidden.push(o);
        }
        const l = o as THREE.Light;
        if (l.isLight && l.intensity === 0 && o.visible) {
          o.visible = false;
          hidden.push(o);
        }
      });
      // pozitia de la inceputul cadrului, ca scena din GLB sa porneasca de acolo
      time.current = 0;
      state.advance(10);
      filmCam.position.copy(cam.position);
      filmCam.quaternion.copy(cam.quaternion);
      focus.position.copy(filmFocus);

      const lights: { name: string; color: string; intensity: number; distance: number; decay: number; type: string }[] = [];
      scene.traverse((o) => {
        const l = o as THREE.PointLight;
        if (l.isLight && o.visible && !(l as unknown as THREE.AmbientLight).isAmbientLight) {
          o.name ||= `light-${lights.length}`;
          lights.push({ name: o.name, type: l.type, color: `#${l.color.getHexString()}`, intensity: l.intensity, distance: l.distance ?? 0, decay: l.decay ?? 2 });
        }
      });
      const ambient = scene.children.find((o) => (o as THREE.AmbientLight).isAmbientLight) as THREE.AmbientLight | undefined;
      const fog = scene.fog as THREE.Fog | null;
      const meta = {
        index,
        map: shot.map,
        dur: shot.dur,
        fps: FPS,
        frames,
        fov: cam.fov,
        big: Boolean(shot.big),
        fill: shot.fill ?? null,
        pieces: last,
        background: `#${(scene.background as THREE.Color | null)?.getHexString() ?? "000000"}`,
        fog: fog ? { color: `#${fog.color.getHexString()}`, near: fog.near, far: fog.far } : null,
        ambient: ambient ? { color: `#${ambient.color.getHexString()}`, intensity: ambient.intensity } : null,
        moon: level.map.theme.moon ?? null,
        signs,
        lights,
      };
      const glb = (await new GLTFExporter().parseAsync(scene, { binary: true, animations: [clip], onlyVisible: true, maxTextureSize: 2048 })) as ArrayBuffer;
      for (const o of hidden) o.visible = true;
      onDone({ glb, meta });
    })();
  }, [index, state, onDone]);
  return null;
}

function toB64(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export default function FilmExport() {
  const [job, setJob] = useState<{ index: number; resolve: (r: { glb: string; meta: unknown }) => void } | null>(null);
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const w = window as unknown as Record<string, unknown>;
    w.__shot = (index: number) =>
      new Promise((resolve) => {
        loadMap(FILM[index].map);
        setJob({ index, resolve });
      });
    w.__count = FILM.length;
  }, []);
  if (process.env.NODE_ENV === "production") return null;
  if (!job) return <p className="p-6 font-mono text-sm text-white">window.__shot(i)</p>;
  const shot = FILM[job.index];
  return (
    <div style={{ width: 960, height: 402 }}>
      <Canvas key={job.index} shadows frameloop="always" camera={{ position: shot.cam.from, fov: 50 }} gl={{ preserveDrawingBuffer: true }}>
        <Suspense fallback={null}>
          <FilmWorld shot={shot} index={job.index} time={time} paused={false} onReady={() => {}} />
          <Bake index={job.index} onDone={({ glb, meta }) => job.resolve({ glb: toB64(glb), meta })} />
        </Suspense>
      </Canvas>
    </div>
  );
}
