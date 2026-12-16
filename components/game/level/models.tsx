"use client";
// mobila si decorul realist: modele 3D scanate/modelate, CC0 de pe Poly Haven (public/models, vezi CREDITS.md)
// Sunt doar de privit: lanterna si coliziunile folosesc o cutie invizibila de marimea obiectului, nu miile de triunghiuri.
import { useMemo } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Prop } from "./types";

// part: un singur obiect dintr-un set (o piatra din sase, un brad din trei); scale: unele vin in alte unitati
type ModelDef = { file: string; part?: string; scale?: number };

export const MODELS = {
  barStool: { file: "bar_chair_round_01" },
  books: { file: "book_encyclopedia_set_01" },
  boulder: { file: "boulder_01" },
  pan: { file: "brass_pan_01" },
  box: { file: "cardboard_box_01" },
  register: { file: "cashregister_01" },
  chandelier: { file: "chandelier_01" },
  chemistry: { file: "chemistry_set" },
  nightstand: { file: "classicnightstand_01" },
  coffeeTable: { file: "coffeetable_01" },
  deadTrunk: { file: "dead_tree_trunk" },
  diningChair: { file: "dining_chair_02" },
  branches: { file: "dry_branches_medium_01", part: "dry_branches_medium_01_b" },
  stove: { file: "electric_stove" },
  fern: { file: "fern_02", part: "fern_02_b" },
  fir: { file: "fir_sapling", part: "fir_sapling_a" },
  firSmall: { file: "fir_sapling", part: "fir_sapling_c" },
  ball: { file: "football", part: "football_deflated" },
  gnome: { file: "garden_gnome" },
  commode: { file: "gothiccommode_01" },
  hangingLamp: { file: "hanging_industrial_lamp" },
  frame: { file: "hanging_picture_frame_01" },
  frameWide: { file: "hanging_picture_frame_02" },
  extinguisher: { file: "korean_fire_extinguisher_01" },
  trashCan: { file: "metal_trash_can", part: "metal_trash_can_rust" },
  modernChair: { file: "modern_arm_chair_01" },
  ceilingLamp: { file: "modern_ceiling_lamp_01" },
  fluorescent: { file: "mounted_fluorescent_lights", part: "mounted_fluorescent_lights_d" },
  mirror: { file: "ornate_mirror_01" },
  patioSet: { file: "outdoor_table_chair_set_01" },
  planter: { file: "planter_box_01" },
  crate: { file: "plastic_crate_01" },
  plant: { file: "potted_plant_02" },
  pot: { file: "pot_enamel_01" },
  bulb: { file: "pull_chain_light_socket" },
  rockingChair: { file: "rockingchair_01" },
  roundTable: { file: "round_wooden_table_01" },
  schoolChair: { file: "schoolchair_01" },
  schoolDesk: { file: "schooldesk_01" },
  shrub: { file: "shrub_02", part: "shrub_02_b" },
  sofa: { file: "sofa_01" },
  shelves: { file: "steel_frame_shelves_01", scale: 0.1 },
  firePit: { file: "stone_fire_pit" },
  trashBag: { file: "trashbag" },
  stump: { file: "tree_stump_01" },
  clock: { file: "vintage_grandfather_clock_01" },
  microscope: { file: "vintage_microscope" },
  oilLamp: { file: "vintage_oil_lamp" },
  suitcase: { file: "vintage_suitcase" },
  wallClock: { file: "wall_clock" },
  wetFloor: { file: "wetfloorsign_01" },
  wheelchair: { file: "wheelchair_01" },
  barrel: { file: "wine_barrel_01" },
  bottles: { file: "wine_bottles_01" },
  bookshelf: { file: "wooden_bookshelf_worn" },
  woodCrate: { file: "wooden_crate_01" },
  // obiectivele: unelte pentru a doua iesire si obiectele secrete
  hammer: { file: "wooden_hammer_01" },
  crowbar: { file: "crowbar_01" },
  cutters: { file: "bolt_cutters_01" },
  notebook: { file: "binder_notebook", part: "binder_notebook_closed" },
  torchItem: { file: "vintage_flashlight" },
  videoCamera: { file: "vintage_video_camera" },
  postcard: { file: "postcard_set_01", part: "postcard_01" },
  displayShelves: { file: "wooden_display_shelves_01" },
} satisfies Record<string, ModelDef>;

export type ModelKey = keyof typeof MODELS;

const url = (k: ModelKey) => `/models/${MODELS[k].file}.glb`;

// materialele modelelor, simplificate o singura data (copiile le impart). Fiecare fel de material e un program
// separat pe placa video, si fiecare program se compileaza cateva zecimi de secunda la intrare:
// - "fizic" (sticla cu transmisie, lustru) devine standard: in lumina asta nu se vede diferenta;
// - sticla transparenta vazuta din ambele parti se deseneaza dintr-o trecere, nu din doua (cu doua programe)
const simpler = new WeakMap<THREE.Material, THREE.Material>();
function simplify(material: THREE.Material) {
  const known = simpler.get(material);
  if (known) return known;
  let out = material;
  if ((material as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) {
    const p = material as THREE.MeshPhysicalMaterial;
    const s = new THREE.MeshStandardMaterial();
    s.name = p.name;
    s.color.copy(p.color);
    s.emissive.copy(p.emissive);
    s.emissiveIntensity = p.emissiveIntensity;
    s.roughness = p.roughness;
    s.metalness = p.metalness;
    s.normalScale.copy(p.normalScale);
    for (const key of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap", "alphaMap"] as const) s[key] = p[key];
    s.side = p.side;
    s.alphaTest = p.alphaTest;
    s.depthWrite = p.depthWrite;
    s.vertexColors = p.vertexColors;
    s.transparent = p.transparent || p.transmission > 0;
    s.opacity = p.transmission > 0 ? Math.min(p.opacity, 1 - p.transmission * 0.6) : p.opacity;
    out = s;
  }
  if (out.transparent && out.side === THREE.DoubleSide) out.forceSinglePass = true;
  simpler.set(material, out);
  return out;
}

// copia unui model (sau a unei bucati din set), asezata cu baza pe podea in centru; umbrele pornite
function build(scene: THREE.Group, def: ModelDef, tint?: string) {
  let source: THREE.Object3D = scene;
  if (def.part) source = scene.getObjectByName(def.part) ?? scene;
  const copy = source.clone(true);
  const root = new THREE.Group();
  root.add(copy);
  root.scale.setScalar(def.scale ?? 1);
  root.updateMatrixWorld(true);
  // bucata dintr-un set: o mutam in centru, cu baza pe podea
  if (def.part) {
    const box = new THREE.Box3().setFromObject(root);
    copy.position.x -= (box.min.x + box.max.x) / 2 / (def.scale ?? 1);
    copy.position.z -= (box.min.z + box.max.z) / 2 / (def.scale ?? 1);
    copy.position.y -= box.min.y / (def.scale ?? 1);
  }
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // nu le cauta lanterna triunghi cu triunghi: o face cutia invizibila
    mesh.raycast = () => {};
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(simplify) : simplify(mesh.material);
    if (tint) {
      const m = (mesh.material as THREE.MeshStandardMaterial).clone();
      m.color.multiply(new THREE.Color(tint));
      mesh.material = m;
    }
  });
  return root;
}

// unde e asezat fiecare obiect: pozitie, rotatie (si inclinare), marime
const euler = new THREE.Euler();
const turn = new THREE.Quaternion();
function placement(p: Prop, scaled = true) {
  euler.set(p.tilt?.[0] ?? 0, p.rot ?? 0, p.tilt?.[1] ?? 0);
  const s = scaled ? (p.scale ?? 1) : 1;
  return new THREE.Matrix4().compose(new THREE.Vector3(...p.at), turn.setFromEuler(euler), new THREE.Vector3(s, s, s));
}

// toate aparitiile unui model intr-o locatie: fiecare bucata a lui e o singura forma instantiata (o desenare, nu zeci)
function instances(scene: THREE.Group, def: ModelDef, tint: string | undefined, props: Prop[]) {
  const root = build(scene, def, tint);
  root.updateMatrixWorld(true);
  const places = props.map((p) => placement(p));
  const out: THREE.InstancedMesh[] = [];
  const m = new THREE.Matrix4();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const inst = new THREE.InstancedMesh(mesh.geometry, mesh.material, props.length);
    places.forEach((place, i) => inst.setMatrixAt(i, m.multiplyMatrices(place, mesh.matrixWorld)));
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.raycast = () => {};
    inst.computeBoundingSphere();
    out.push(inst);
  });
  return out;
}

export function ModelGroup({ k, tint, props }: { k: ModelKey; tint?: string; props: Prop[] }) {
  const def: ModelDef = MODELS[k];
  const { scene } = useGLTF(url(k));
  const parts = useMemo(() => instances(scene, def, tint, props), [scene, def, tint, props]);
  return (
    <>
      {parts.map((part, i) => (
        <primitive key={i} object={part} />
      ))}
    </>
  );
}

// cutiile prin care nu trece lumina lanternei, toate intr-o forma; nu se deseneaza.
// Obiectele mari ascund ce e in spatele lor; cele mici (o carte, o oala) si cele rare (o planta) nu.
const hidden = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export function Occluders({ props }: { props: Prop[] }) {
  const geometry = useMemo(() => {
    const boxes = props
      .filter((p) => p.blocks !== false && p.size[1] > 0.5)
      .map((p) => new THREE.BoxGeometry(...p.size).translate(0, p.size[1] / 2, 0).applyMatrix4(placement(p, false)));
    const merged = boxes.length ? mergeGeometries(boxes) : null;
    for (const g of boxes) g.dispose();
    return merged;
  }, [props]);
  if (!geometry) return null;
  return <mesh geometry={geometry} material={hidden} />;
}

// un singur model, pus de mana intr-o ascunzatoare (coroana copacului, tufisul); height: il marim cat sa aiba inaltimea asta
export function SoloModel({ k, height, position, rotationY = 0 }: { k: ModelKey; height?: number; position?: [number, number, number]; rotationY?: number }) {
  const def: ModelDef = MODELS[k];
  const { scene } = useGLTF(url(k));
  const object = useMemo(() => {
    const o = build(scene, def);
    if (height) {
      const box = new THREE.Box3().setFromObject(o);
      o.scale.multiplyScalar(height / Math.max(0.01, box.max.y - box.min.y));
    }
    return o;
  }, [scene, def, height]);
  return <primitive object={object} position={position} rotation-y={rotationY} />;
}

// incarca dinainte modelele unei locatii, ca sa nu apara pe rand
export function preloadModels(props: Prop[]) {
  const keys = new Set(props.flatMap((p) => (p.model ? [p.model] : [])));
  for (const k of keys) useGLTF.preload(url(k));
}
