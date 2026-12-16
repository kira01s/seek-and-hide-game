"use client";
// un personaj gata facut (vezi presets.ts): modelul lui, animatiile lui, la inaltimea ceruta
import { useEffect, useMemo, useRef, type Ref, type RefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Action } from "./Character";
import { CLIP, ONCE as BASE_ONCE, fitClip, restOf } from "./clips";
import { PRESET_CLIP, presetUrl, type Preset } from "./presets";

type Props = {
  preset: Preset;
  action?: Action;
  actionRef?: RefObject<Action>;
  speed?: number;
  offset?: number;
  flashlight?: boolean;
  position?: [number, number, number];
  rotationY?: number;
  ref?: Ref<THREE.Group>;
};

const ONCE: Action[] = ["lying", "dead"];

export function PresetCharacter({ preset, action = "idle", actionRef, speed = 1, offset = 0, flashlight = false, position, rotationY = 0, ref }: Props) {
  const gltf = useGLTF(presetUrl(preset.model));
  // cu scheletul nostru: animatiile jocului, toate, din acelasi fisier ca la personajele construite
  const base = useGLTF("/characters/anims.glb");
  const keys = Object.keys(preset.animations) as (keyof Preset["animations"])[];
  // fiecare animatie e in fisierul ei (asa exporta Mixamo); din fiecare luam primul clip
  const files = useGLTF(keys.map((k) => presetUrl(preset.animations[k]!)));
  const clips = useMemo(() => {
    const out = new Map<string, THREE.AnimationClip>();
    keys.forEach((k, i) => {
      const clip = files[i]?.animations[0] ?? (k === "idle" ? gltf.animations[0] : undefined);
      if (clip) out.set(k, clip);
    });
    if (!out.has("idle") && gltf.animations[0]) out.set("idle", gltf.animations[0]);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, gltf]);

  // o copie a modelului pentru fiecare personaj, cu umbre; scalat la inaltimea din manifest, cu talpile pe sol
  const { root, scale, lift, hand } = useMemo(() => {
    const root = cloneSkinned(gltf.scene);
    let hand: THREE.Object3D | null = null;
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        // razele luminii trec prin oameni (altfel se calcula fiecare varf al corpului animat, la fiecare raza)
        if ((m as THREE.SkinnedMesh).isSkinnedMesh) m.raycast = () => {};
        m.frustumCulled = false;
      }
      if (!hand && /(right.?hand|hand_r)$/i.test(o.name)) hand = o;
    });
    const box = new THREE.Box3().setFromObject(root);
    const tall = Math.max(0.01, box.max.y - box.min.y);
    const scale = preset.height / tall;
    return { root, scale, lift: -box.min.y * scale, hand: hand as THREE.Object3D | null };
  }, [gltf, preset.height]);

  // lanterna in mana dreapta (Paznicul in joc)
  useEffect(() => {
    if (!flashlight || !hand) return;
    const torch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.018, 0.2, 10),
      new THREE.MeshStandardMaterial({ color: "#121212", metalness: 0.6, roughness: 0.4 }),
    );
    torch.rotation.x = Math.PI / 2;
    // osul mainii e la scara modelului: lanterna se micsoreaza/mareste invers, ca sa ramana de 20 cm
    const s = 1 / (scale || 1);
    torch.scale.setScalar(s);
    hand.add(torch);
    return () => {
      torch.removeFromParent();
      torch.geometry.dispose();
    };
  }, [flashlight, hand, scale]);

  const mixer = useMemo(() => new THREE.AnimationMixer(root), [root]);
  // animatiile jocului, potrivite pe distantele dintre oasele modelului (vezi fitClip)
  const rest = useMemo(() => restOf(gltf.scene), [gltf]);
  // umerii (scheletul nostru) si de ce parte e fiecare, masurat in poza de legare; axa din fata, in coordonatele lumii
  const forward = useMemo(() => new THREE.Vector3(0, 0, 1), []);
  const arms = useMemo(() => {
    if (preset.rig !== "base") return [];
    root.updateMatrixWorld(true);
    const center = new THREE.Vector3();
    root.getObjectByName("pelvis")?.getWorldPosition(center);
    return ["upperarm_l", "upperarm_r"].flatMap((name) => {
      const bone = root.getObjectByName(name);
      if (!bone) return [];
      const p = new THREE.Vector3();
      bone.getWorldPosition(p);
      return [{ bone, side: Math.sign(p.x - center.x) || 1, raw: bone.quaternion.clone(), written: new THREE.Quaternion(NaN, NaN, NaN, NaN) }];
    });
  }, [root, preset.rig]);
  const current = useRef<{ action: Action | null; clip: THREE.AnimationAction | null }>({ action: null, clip: null });
  useEffect(() => () => void mixer.stopAllAction(), [mixer]);

  useFrame((_, delta) => {
    const want = actionRef?.current ?? action;
    const c = current.current;
    if (c.action !== want) {
      const key = PRESET_CLIP[want].find((k) => clips.has(k));
      const found = preset.rig === "base" ? base.animations.find((a) => a.name === CLIP[want]) : undefined;
      const clip = found ? fitClip(found, rest) : preset.rig !== "base" && key ? clips.get(key) : undefined;
      if (clip) {
        const next = mixer.clipAction(clip);
        next.reset();
        if ((preset.rig === "base" ? BASE_ONCE : ONCE).includes(want)) {
          if (want === "lying") next.time = clip.duration;
          next.setLoop(THREE.LoopOnce, 1);
          next.clampWhenFinished = true;
        } else {
          next.setLoop(THREE.LoopRepeat, Infinity);
          next.time = (offset * 0.73) % clip.duration;
        }
        next.play();
        if (c.clip && c.clip !== next) next.crossFadeFrom(c.clip, 0.25, false);
        c.clip = next;
      }
      c.action = want;
    }
    mixer.update(Math.min(delta, 0.1) * speed);
    // bratele mai aproape de corp, dupa animatie: rotite in jos, in jurul axei din fata a personajului
    if (preset.rig === "base" && arms.length) {
      root.updateMatrixWorld(true);
      // fata personajului, oricum ar fi intors in scena
      const facing = new THREE.Quaternion();
      root.getWorldQuaternion(facing);
      forward.set(0, 0, 1).applyQuaternion(facing);
      for (const arm of arms) {
        const { bone, side } = arm;
        // daca animatia nu a rescris osul in cadrul asta, el are inca corectia de data trecuta: o scoatem,
        // altfel s-ar aduna de la un cadru la altul si bratele s-ar roti la nesfarsit
        if (bone.quaternion.equals(arm.written)) bone.quaternion.copy(arm.raw);
        arm.raw.copy(bone.quaternion);
        const turn = new THREE.Quaternion().setFromAxisAngle(forward, -side * (preset.armsIn ?? 0.26));
        const parentQ = new THREE.Quaternion();
        bone.parent!.getWorldQuaternion(parentQ);
        const worldQ = new THREE.Quaternion();
        bone.getWorldQuaternion(worldQ);
        bone.quaternion.copy(parentQ.invert().multiply(turn).multiply(worldQ));
        arm.written.copy(bone.quaternion);
      }
    }
  });

  return (
    <group ref={ref} position={position} rotation={[0, rotationY, 0]}>
      <primitive object={root} scale={scale} position={[0, lift, 0]} />
    </group>
  );
}
