"use client";
// UNEALTA TEMPORARA (se sterge dupa folosire): pune scheletul personajelor noastre intr-un model generat de Meshy.
// Corpul de baza e adus in aceeasi poza ca modelul (bratele coborate spre mainile lui); fiecare varf al modelului
// ia oasele celor mai apropiate varfuri ale corpului. Rezultatul: un GLB cu schelet, pe care merg animatiile jocului.
// /unelte-rig?model=/characters/presets/fata/model.glb&body=female  ->  window.__rig = { done, b64, log }
import { useEffect, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

type Out = { done: boolean; b64?: string; log: string[]; error?: string };

async function rig(modelUrl: string, body: string, log: (s: string) => void) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [baseG, meshG] = await Promise.all([loader.loadAsync(`/characters/body_${body}.glb`), loader.loadAsync(modelUrl)]);
  const base = baseG.scene;
  base.updateMatrixWorld(true);
  let bodyMesh: THREE.SkinnedMesh | null = null;
  const drop: THREE.Object3D[] = [];
  base.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isMesh) return;
    if (m.isSkinnedMesh && /Superhero|SuperHero/i.test(m.name + (m.material as THREE.Material).name)) bodyMesh = m;
    drop.push(m);
  });
  if (!bodyMesh) throw new Error("nu gasesc corpul de baza");
  const bm = bodyMesh as THREE.SkinnedMesh;
  const bones = new Map<string, THREE.Bone>();
  bm.skeleton.bones.forEach((b) => bones.set(b.name, b));

  // modelul: o singura plasa, adusa la inaltimea corpului, cu talpile pe acelasi sol si centrat pe bazin
  let src: THREE.Mesh | null = null;
  meshG.scene.traverse((o) => {
    if (!src && (o as THREE.Mesh).isMesh) src = o as THREE.Mesh;
  });
  if (!src) throw new Error("modelul nu are plasa");
  const sm = src as THREE.Mesh;
  meshG.scene.updateMatrixWorld(true);
  const geo = sm.geometry.clone();
  geo.applyMatrix4(sm.matrixWorld);
  geo.computeBoundingBox();
  const baseBox = new THREE.Box3();
  {
    const p = new THREE.Vector3();
    const pos = bm.geometry.getAttribute("position");
    for (let i = 0; i < pos.count; i += 3) {
      p.fromBufferAttribute(pos, i);
      bm.applyBoneTransform(i, p).applyMatrix4(bm.matrixWorld);
      baseBox.expandByPoint(p);
    }
  }
  const mb = geo.boundingBox!;
  const scale = (baseBox.max.y - baseBox.min.y) / (mb.max.y - mb.min.y);
  const pelvis = new THREE.Vector3();
  bones.get("pelvis")?.getWorldPosition(pelvis);
  geo.translate(-(mb.min.x + mb.max.x) / 2, -mb.min.y, -(mb.min.z + mb.max.z) / 2);
  geo.scale(scale, scale, scale);
  geo.translate(pelvis.x, baseBox.min.y, pelvis.z);
  log(`inaltime corp ${(baseBox.max.y - baseBox.min.y).toFixed(3)}, scara model ${scale.toFixed(3)}`);
  const mpos = geo.getAttribute("position");
  const H = baseBox.max.y - baseBox.min.y;

  // mainile modelului: cele mai laterale puncte, la inaltimea soldurilor (bratele lasate in jos, putin departate)
  const handOf = (side: number) => {
    const cand: THREE.Vector3[] = [];
    const v = new THREE.Vector3();
    for (let i = 0; i < mpos.count; i += 2) {
      v.fromBufferAttribute(mpos, i);
      const h = (v.y - baseBox.min.y) / H;
      if (h < 0.35 || h > 0.75 || Math.sign(v.x - pelvis.x) !== side) continue;
      cand.push(v.clone());
    }
    cand.sort((a, b) => Math.abs(b.x - pelvis.x) - Math.abs(a.x - pelvis.x));
    const top = cand.slice(0, Math.max(5, Math.floor(cand.length * 0.004)));
    return top.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / top.length);
  };

  // corpul de baza e in T: rotim fiecare brat (umar) ca mana lui sa ajunga unde e mana modelului
  for (const [side, suffix] of [[1, "l"], [-1, "r"]] as const) {
    const upper = bones.get(`upperarm_${suffix}`);
    const hand = bones.get(`hand_${suffix}`);
    if (!upper || !hand) continue;
    const handNow = new THREE.Vector3();
    hand.getWorldPosition(handNow);
    const sideOfHand = Math.sign(handNow.x - pelvis.x) || side;
    const target = handOf(sideOfHand);
    for (let it = 0; it < 3; it++) {
      base.updateMatrixWorld(true);
      const s = new THREE.Vector3();
      const h = new THREE.Vector3();
      upper.getWorldPosition(s);
      hand.getWorldPosition(h);
      const delta = new THREE.Quaternion().setFromUnitVectors(h.sub(s).normalize(), target.clone().sub(s).normalize());
      const parentQ = new THREE.Quaternion();
      upper.parent!.getWorldQuaternion(parentQ);
      const worldQ = new THREE.Quaternion();
      upper.getWorldQuaternion(worldQ);
      upper.quaternion.copy(parentQ.clone().invert().multiply(delta).multiply(worldQ));
    }
    log(`brat ${suffix}: mana spre (${target.x.toFixed(2)}, ${target.y.toFixed(2)}, ${target.z.toFixed(2)})`);
  }
  base.updateMatrixWorld(true);

  // varfurile corpului in poza noua, intr-o grila, cu oasele lor
  const bpos = bm.geometry.getAttribute("position");
  const bidx = bm.geometry.getAttribute("skinIndex");
  const bw = bm.geometry.getAttribute("skinWeight");
  const posed = new Float32Array(bpos.count * 3);
  const cell = 0.04;
  const grid = new Map<string, number[]>();
  const key = (x: number, y: number, z: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  {
    const p = new THREE.Vector3();
    for (let i = 0; i < bpos.count; i++) {
      p.fromBufferAttribute(bpos, i);
      bm.applyBoneTransform(i, p).applyMatrix4(bm.matrixWorld);
      posed.set([p.x, p.y, p.z], i * 3);
      const k = key(p.x, p.y, p.z);
      const list = grid.get(k);
      if (list) list.push(i);
      else grid.set(k, [i]);
    }
  }
  // degetele corpului de baza nu se potrivesc cu mainile modelului: animatiile le-ar strange si relaxa si mana
  // generata s-ar zvarcoli tot timpul. Tot ce tine de degete trece pe osul mainii (mana se misca intreaga, cu bratul)
  const boneIndex = new Map(bm.skeleton.bones.map((b, i) => [b.name, i]));
  const onHand = bm.skeleton.bones.map((b, i) => {
    const m = /^(index|middle|ring|pinky|thumb)_.*_(l|r)$/.exec(b.name);
    return m ? (boneIndex.get(`hand_${m[2]}`) ?? i) : i;
  });
  // fiecare varf al modelului: cele mai apropiate 6 varfuri ale corpului, ponderate cu distanta; pastram 4 oase
  const skinIndex = new Uint16Array(mpos.count * 4);
  const skinWeight = new Float32Array(mpos.count * 4);
  const v = new THREE.Vector3();
  for (let i = 0; i < mpos.count; i++) {
    v.fromBufferAttribute(mpos, i);
    const cx = Math.floor(v.x / cell);
    const cy = Math.floor(v.y / cell);
    const cz = Math.floor(v.z / cell);
    const near: [number, number][] = [];
    for (let r = 1; r <= 6 && near.length < 6; r++) {
      near.length = 0;
      for (let a = -r; a <= r; a++)
        for (let b = -r; b <= r; b++)
          for (let c = -r; c <= r; c++)
            for (const j of grid.get(`${cx + a},${cy + b},${cz + c}`) ?? []) {
              const d = (posed[j * 3] - v.x) ** 2 + (posed[j * 3 + 1] - v.y) ** 2 + (posed[j * 3 + 2] - v.z) ** 2;
              near.push([d, j]);
            }
    }
    near.sort((a, b) => a[0] - b[0]);
    const acc = new Map<number, number>();
    for (const [d, j] of near.slice(0, 6)) {
      const w = 1 / (Math.sqrt(d) + 0.005);
      for (let k = 0; k < 4; k++) {
        const bone = onHand[bidx.getComponent(j, k)];
        const bwk = bw.getComponent(j, k) * w;
        if (bwk > 0) acc.set(bone, (acc.get(bone) ?? 0) + bwk);
      }
    }
    const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = top.reduce((s, x) => s + x[1], 0) || 1;
    top.forEach(([bone, w], k) => {
      skinIndex[i * 4 + k] = bone;
      skinWeight[i * 4 + k] = w / sum;
    });
    if (!top.length) skinWeight[i * 4] = 1;
  }
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndex, 4));
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));

  // plasa noua, legata de schelet in poza de acum; corpul de baza, ochii si sprancenele pleaca
  const material = sm.material as THREE.MeshStandardMaterial;
  if (material.map) material.map.userData.mimeType = "image/jpeg";
  material.side = THREE.FrontSide;
  const skinned = new THREE.SkinnedMesh(geo, material);
  skinned.name = "model";
  bm.skeleton.calculateInverses();
  for (const m of drop) m.removeFromParent();
  base.add(skinned);
  skinned.bind(bm.skeleton, new THREE.Matrix4());
  base.updateMatrixWorld(true);

  const glb = (await new GLTFExporter().parseAsync(base, { binary: true, maxTextureSize: 2048 })) as ArrayBuffer;
  let s = "";
  const bytes = new Uint8Array(glb);
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  log(`gata: ${(bytes.length / 1e6).toFixed(2)} MB`);
  return btoa(s);
}

export default function RigTool() {
  // doar pe calculatorul nostru, la dezvoltare; in varianta publicata pagina e goala
  if (process.env.NODE_ENV === "production") return null;
  return <Tool />;
}

function Tool() {
  const [lines, setLines] = useState<string[]>([]);
  useEffect(() => {
    const out: Out = { done: false, log: [] };
    (window as unknown as { __rig: Out }).__rig = out;
    const p = new URLSearchParams(location.search);
    const log = (s: string) => {
      out.log.push(s);
      setLines([...out.log]);
    };
    rig(p.get("model") ?? "", p.get("body") ?? "female", log)
      .then((b64) => Object.assign(out, { b64, done: true }))
      .catch((e: Error) => Object.assign(out, { error: e.message, done: true }));
  }, []);
  return <pre style={{ color: "#ddd", padding: 20 }}>{lines.join("\n") || "lucrez…"}</pre>;
}
