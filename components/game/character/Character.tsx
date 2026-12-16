"use client";
// un om din scena: corp, par, haine pictate, animatii; Paznicul primeste masca, haina lunga si lanterna
import { useLayoutEffect, useMemo, useRef, type Ref, type RefObject, useEffect } from "react";
import * as THREE from "three";
import { glow } from "../outdoors";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { HAIRS, type Body, type Hair, type RenderLook } from "./look";
import { usePresets } from "./presets";
import { CLIP, ONCE, fitClip, restOf } from "./clips";
import { applyShape } from "./shape";
import { PresetCharacter } from "./PresetCharacter";
import { REGION_SIZE, loadRegions, normalTexture, readyNormal, readyRegions, readySkin, skinTexture } from "./skin";
import { MODELED, garmentMeshes, garmentModelsReady, loadGarmentModels } from "./garments";
import { measureFoot, shoeObject, type FootSize } from "./shoes";

// pentru plasele care nu trebuie sa opreasca razele (vezi mai jos)
const noRaycast = () => {};

export type Action =
  | "idle"
  | "walk"
  | "jog"
  | "sprint"
  | "crouch"
  | "crouchWalk"
  | "torch"
  | "swim"
  | "lying"
  | "dead"
  | "hit"
  | "talk"
  | "dance"
  | "interact";



// unde sunt ochii fata de osul capului (masurat pe model)
const EYES_FROM_HEAD = new THREE.Vector3(0, 0.075, 0.09);

// cat de inalt e un om obisnuit in joc
const HEIGHT = 1.75;

// parul pana la umeri e modelul "long" taiat la umeri (vezi reshapeHair)
// frizura cu carare are si parul de pe ceafa, facut pe capul fiecarui corp (vezi scripts/hair/back.py)
// la femei, cararea si parul lung sunt frizuri lungi, pana sub umeri (scripts/hair/sidepart.py, long.py); "scurt" e
// parul lung original, taiat la umeri. Cele lungi au doua variante: asezate pe corp (peste maiou) si asezate peste
// haine (tricou, bluza, hanorac, geaca), altfel suvitele din fata ar intra sub haina. Peste tricou si bluza e o varianta
// a ei ("tee"): asezat peste hanorac, parul ar sta departe de un tricou subtire, in placi plate, si umarul ar iesi prin el
type HairFit = "body" | "tee" | "loose";
const TEE_TOPS = new Set(["tshirt", "longsleeve"]);
const LOOSE_TOPS = new Set(["hoodie", "zipup", "jacket"]);
const hairFit = (kinds: string[]): HairFit => (kinds.some((k) => LOOSE_TOPS.has(k)) ? "loose" : kinds.some((k) => TEE_TOPS.has(k)) ? "tee" : "body");
// creste cand se refac fisierele frizurilor lungi (altfel browserul le pastreaza pe cele vechi)
const HAIR_VERSION = 6;
const hairUrl = (h: Exclude<Hair, "none">, body: Body, fit: HairFit = "body") => {
  const v = fit === "body" ? "" : `_${fit}`;
  if (h === "simpleparted") return body === "female" ? `/characters/hair_sidepart_female${v}.glb?v=${HAIR_VERSION}` : "/characters/hair_simpleparted_male.glb";
  if (h === "long" && body === "female") return `/characters/hair_long_female${v}.glb?v=${HAIR_VERSION}`;
  return `/characters/hair_${h === "shoulder" ? "long" : h}.glb`;
};

// strange parul de sub linia cutY spre linie (factor < 1), ca la o tunsoare bob. Se masoara unde e fiecare varf cu scheletul in repaus (asa cum se vede),
// apoi mutarea se transforma inapoi in coordonatele modelului
function reshapeHair(mesh: THREE.SkinnedMesh, cutY: number, factor: number) {
  const geometry = mesh.geometry.clone();
  const src = geometry.attributes.position;
  // pozitiile sunt comprimate (Int16): le copiem in Float32 ca sa le putem muta
  const pos = new THREE.Float32BufferAttribute(src.count * 3, 3);
  const local = new THREE.Vector3();
  const seen = (p: THREE.Vector3, i: number) => mesh.applyBoneTransform(i, p.clone()).applyMatrix4(mesh.matrixWorld);
  const jac = new THREE.Matrix3();
  const ex = new THREE.Vector3();
  const ey = new THREE.Vector3();
  const ez = new THREE.Vector3();
  const step = new THREE.Vector3();
  for (let i = 0; i < src.count; i++) {
    local.set(src.getX(i), src.getY(i), src.getZ(i));
    const world = seen(local, i);
    if (world.y < cutY) {
      const target = cutY - (cutY - world.y) * factor;
      // cum se misca varful pe ecran cand il misti in model (in jurul lui): din asta aflam pasul in model
      ex.copy(seen(step.copy(local).setX(local.x + 0.01), i)).sub(world).divideScalar(0.01);
      ey.copy(seen(step.copy(local).setY(local.y + 0.01), i)).sub(world).divideScalar(0.01);
      ez.copy(seen(step.copy(local).setZ(local.z + 0.01), i)).sub(world).divideScalar(0.01);
      jac.set(ex.x, ey.x, ez.x, ex.y, ey.y, ez.y, ex.z, ey.z, ez.z).invert();
      local.add(new THREE.Vector3(0, target - world.y, 0).applyMatrix3(jac));
    }
    pos.setXYZ(i, local.x, local.y, local.z);
  }
  geometry.setAttribute("position", pos);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  mesh.geometry = geometry;
}
const ANIMS = "/characters/anims.glb";

type Props = {
  look: RenderLook;
  // ce face: fix, sau citit la fiecare cadru dintr-un ref (cand il misca bucla jocului)
  action?: Action;
  actionRef?: RefObject<Action>;
  // viteza animatiei (mersul greu al Paznicului e mai lent)
  speed?: number;
  // de unde incepe animatia, ca doi oameni identici sa nu respire in acelasi timp
  offset?: number;
  // ochii rosii care se aprind cand il tradeaza lumina (ascunzatorile ii aprind si ii sting)
  eyesRef?: RefObject<THREE.Group | null>;
  // lanterna in mana dreapta
  flashlight?: boolean;
  position?: [number, number, number];
  rotationY?: number;
  ref?: Ref<THREE.Group>;
};

type Rig = {
  root: THREE.Object3D;
  bones: Map<string, THREE.Bone>;
  skin: THREE.MeshStandardMaterial | null;
  eyes: THREE.MeshStandardMaterial | null;
  eyeMesh: THREE.Object3D | null;
  // corpul cu piele: din el se fac hainele
  bodyMesh: THREE.SkinnedMesh | null;
  hair: THREE.MeshStandardMaterial[];
  // pielea de sub frizura (crestetul, ceafa) ia culoarea parului: altfel, prin golurile frizurii se vede chel
  // cover: sub o haina cu model, corpul nu se deseneaza (1 = haina inchisa, 2 = deschisa in fata; vezi markScalp)
  scalp: { tint: { value: THREE.Color }; on: { value: number }; cap: THREE.SkinnedMesh | null; cover: { value: number } };
  // texturile originale ale corpului; hainele se picteaza peste ele
  baseMap: THREE.Texture | null;
  baseNormal: THREE.Texture | null;
  scale: number;
  // din model in coordonatele oaselor de care legam lucruri, masurat in poza de baza
  rest: Map<string, THREE.Matrix4>;
  // unde sunt ochii, capul, pieptul si mana in pozitia de baza (pentru masca, haina, lanterna)
  head: THREE.Vector3;
  chest: THREE.Vector3;
  hand: THREE.Vector3;
  // mana dreapta (arma) si picioarele, sold si genunchi (buzunarele pantalonilor cargo)
  handR: THREE.Vector3;
  legs: { side: "l" | "r"; hip: THREE.Vector3; knee: THREE.Vector3 }[];
  eyeCenter: THREE.Vector3;
  eyeSpread: number;
  // fiecare laba, masurata in poza de baza: unde e glezna, incotro e varful, cat e de mare (pentru pantofi)
  feet: { side: "l" | "r"; ankle: THREE.Vector3; yaw: number; size: FootSize }[];
  ground: number;
};

// hainele, parul, masca: totul legat de oasele scheletului, ca sa se miste cu el
function attach(rig: Rig, boneName: string, object: THREE.Object3D, modelSpace: THREE.Matrix4) {
  const bone = rig.bones.get(boneName);
  const rest = rig.rest.get(boneName);
  if (!bone || !rest) return;
  // pozitia dorita in model, transformata in coordonatele osului din poza de baza (inainte de orice animatie)
  const local = rest.clone().multiply(modelSpace);
  local.decompose(object.position, object.quaternion, object.scale);
  bone.add(object);
}

// trim: prima frizura (parul de pe cap) se taie la umeri; styled: prima din lista e chiar frizura (nu sprancenele)
function buildRig(body: THREE.Object3D, hairs: THREE.Object3D[], trim = false, styled = false): Rig {
  const root = cloneSkinned(body);
  const bones = new Map<string, THREE.Bone>();
  root.traverse((o) => {
    if ((o as THREE.Bone).isBone) bones.set(o.name, o as THREE.Bone);
  });

  let skin: THREE.MeshStandardMaterial | null = null;
  let eyes: THREE.MeshStandardMaterial | null = null;
  let eyeMesh: THREE.Object3D | null = null;
  let bodyMesh: THREE.SkinnedMesh | null = null;
  const hair: THREE.MeshStandardMaterial[] = [];
  root.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    // materialele sunt comune intre copii: fiecare personaj primeste ale lui
    const m = (mesh.material as THREE.MeshStandardMaterial).clone();
    mesh.material = m;
    if (/Superhero/.test(m.name)) [skin, bodyMesh] = [m, mesh];
    else if (/Eye/.test(m.name)) [eyes, eyeMesh] = [m, mesh];
    else if (/Hair/.test(m.name)) hair.push(m);
  });

  // frizurile au acelasi schelet: le legam de oasele corpului
  const styleMeshes: THREE.SkinnedMesh[] = [];
  for (const h of hairs) {
    const copy = cloneSkinned(h);
    copy.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh;
      if (!mesh.isSkinnedMesh) return;
      const m = (mesh.material as THREE.MeshStandardMaterial).clone();
      mesh.material = m;
      hair.push(m);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      const skeleton = new THREE.Skeleton(
        mesh.skeleton.bones.map((b) => bones.get(b.name) ?? b),
        mesh.skeleton.boneInverses,
      );
      mesh.bind(skeleton, mesh.bindMatrix);
    });
    const meshes: THREE.Object3D[] = [];
    copy.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o);
    });
    for (const m of meshes) root.add(m);
    if (styled && h === hairs[0]) styleMeshes.push(...(meshes as THREE.SkinnedMesh[]));
    if (trim && h === hairs[0]) {
      root.updateMatrixWorld(true);
      const shoulder = new THREE.Vector3();
      bones.get("upperarm_l")?.getWorldPosition(shoulder);
      for (const m of meshes) reshapeHair(m as THREE.SkinnedMesh, shoulder.y + 0.03, 0.12);
    }
  }

  root.updateMatrixWorld(true);
  const headRest = new THREE.Vector3();
  bones.get("Head")?.getWorldPosition(headRest);
  root.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh || mesh === bodyMesh || !/Hair/.test((mesh.material as THREE.Material).name)) return;
    const pos = mesh.geometry.getAttribute("position");
    // suvitele lungi din fata stau pe haina la cativa milimetri; in animatie umerii si pieptul se misca si haina
    // intra putin in ele. Ele (sub barbie, in fata gatului) se deseneaza ca si cum ar fi mai aproape de camera, pe
    // aceeasi raza (nu se muta pe ecran): castiga in fata hainei de sub ele. Nu si parul din spate, care ar iesi
    // prin umeri
    const lift = new Float32Array(pos.count);
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      mesh.applyBoneTransform(i, v).applyMatrix4(mesh.matrixWorld);
      lift[i] = THREE.MathUtils.smoothstep(headRest.y - v.y, 0.12, 0.2) * THREE.MathUtils.smoothstep(v.z - headRest.z, 0.01, 0.045) * 0.035;
    }
    mesh.geometry = mesh.geometry.clone();
    mesh.geometry.setAttribute("hairLift", new THREE.BufferAttribute(lift, 1));
    const m = mesh.material as THREE.MeshStandardMaterial;
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float hairLift;")
        .replace(
          "#include <project_vertex>",
          `#include <project_vertex>
{
  vec4 mv = mvPosition;
  mv.xyz *= max(0.0, 1.0 - hairLift / max(length(mv.xyz), 0.001));
  vec4 cp = projectionMatrix * mv;
  gl_Position.z = cp.z / cp.w * gl_Position.w;
}`,
        );
      shader.fragmentShader = shader.fragmentShader
        // unde suvita s-a turtit pe corp (asezarea din scripts/hair), se vede si fata ei dinauntru, cu normala spre
        // corp: ar iesi neagra. Normala se intoarce spre camera
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nif (dot(normal, vViewPosition) < 0.0) normal = -normal;")
        // fata din spate a unei suvite (se vede pe contur, printre suvite) e in interiorul frizurii, in umbra: cu
        // normala intoarsa spre camera prindea lumina din spate si stralucea albastrui, ca niste puncte pe margine
        .replace("#include <lights_physical_fragment>", "if (!gl_FrontFacing) diffuseColor.rgb *= 0.55;\n#include <lights_physical_fragment>")
        .replace(
          "#include <lights_fragment_end>",
          // pe contur suvita e vazuta din profil: lumina albastra din spate o prindea razant si facea puncte deschise.
          // Cu cat fata e mai pe muchie fata de camera, cu atat luciul si lumina directa scad
          "#include <lights_fragment_end>\nif (!gl_FrontFacing) { reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.0; }\n" +
            "{ float edgeK = smoothstep(0.05, 0.4, abs(dot(normalize(normal), normalize(vViewPosition))));\n" +
            "reflectedLight.directSpecular *= edgeK; reflectedLight.indirectSpecular *= edgeK; reflectedLight.directDiffuse *= mix(0.8, 1.0, edgeK); }",
        );
    };
    m.customProgramCacheKey = () => "hair-lift-facing-back-edge";
  });
  const scalp: Rig["scalp"] = { tint: { value: new THREE.Color() }, on: { value: 0 }, cap: null, cover: { value: 0 } };
  if (bodyMesh && skin) markScalp(bodyMesh, skin, styleMeshes, headRest, scalp, bones);
  const box = new THREE.Box3().setFromObject(root);
  const rest = new Map<string, THREE.Matrix4>();
  for (const name of ["Head", "spine_01", "spine_02", "spine_03", "hand_l", "hand_r", "thigh_l", "thigh_r", "foot_l", "foot_r"]) {
    const b = bones.get(name);
    if (b) rest.set(name, b.matrixWorld.clone().invert());
  }
  const feet: Rig["feet"] = [];
  if (bodyMesh)
    for (const side of ["l", "r"] as const) {
      const ankle = new THREE.Vector3();
      const ball = new THREE.Vector3();
      bones.get(`foot_${side}`)?.getWorldPosition(ankle);
      bones.get(`ball_${side}`)?.getWorldPosition(ball);
      const forward = new THREE.Vector3(ball.x - ankle.x, 0, ball.z - ankle.z).normalize();
      if (!forward.lengthSq()) forward.set(0, 0, 1);
      feet.push({ side, ankle, yaw: Math.atan2(forward.x, forward.z), size: measureFoot(bodyMesh, ankle, forward, box.min.y) });
    }
  const head = new THREE.Vector3();
  bones.get("Head")?.getWorldPosition(head);
  const chest = new THREE.Vector3();
  bones.get("spine_02")?.getWorldPosition(chest);
  const hand = new THREE.Vector3();
  bones.get("hand_l")?.getWorldPosition(hand);
  const handR = new THREE.Vector3();
  bones.get("hand_r")?.getWorldPosition(handR);
  const legs = (["l", "r"] as const).map((side) => {
    const hip = new THREE.Vector3();
    const knee = new THREE.Vector3();
    bones.get(`thigh_${side}`)?.getWorldPosition(hip);
    bones.get(`calf_${side}`)?.getWorldPosition(knee);
    return { side, hip, knee };
  });
  // ochii, masurati de la osul capului (cutia mesh-ului cu schelet nu e de incredere in poza de baza)
  const eyeCenter = head.clone().add(EYES_FROM_HEAD);
  return {
    root,
    bones,
    skin,
    eyes,
    eyeMesh,
    bodyMesh,
    hair,
    scalp,
    rest,
    chest,
    hand,
    handR,
    legs,
    baseMap: (skin as THREE.MeshStandardMaterial | null)?.map ?? null,
    baseNormal: (skin as THREE.MeshStandardMaterial | null)?.normalMap ?? null,
    scale: HEIGHT / Math.max(0.5, box.max.y - box.min.y),
    head,
    eyeCenter,
    eyeSpread: 0.032,
    feet,
    ground: box.min.y,
  };
}

// pielea de sub frizura: tot ce e deasupra liniei parului (crestetul, lateralele de deasupra urechilor, ceafa),
// dar nu urechile si nici fata. In shader, acolo pielea se amesteca cu culoarea parului (margine moale)
function markScalp(
  body: THREE.SkinnedMesh,
  skin: THREE.MeshStandardMaterial,
  hairs: THREE.SkinnedMesh[],
  head: THREE.Vector3,
  scalp: Rig["scalp"],
  bones: Map<string, THREE.Bone>,
) {
  const pos = body.geometry.getAttribute("position");
  // ce acopera hanoracul / geaca (cu model): trunchiul intre tiv si gat, bratele pana la mansete. Acolo corpul nu se
  // deseneaza: cand soldul sau umarul se misca altfel decat haina, ar iesi prin ea (pete, "rupturi" la tiv)
  const cover = new Float32Array(pos.count);
  const bp = (name: string) => {
    const v = new THREE.Vector3();
    bones.get(name)?.getWorldPosition(v);
    return v;
  };
  const pelvis = bp("pelvis");
  const neck = bp("neck_01");
  const hand = Math.abs(bp("hand_l").x - pelvis.x);
  const shoulder = Math.abs(bp("upperarm_l").x - pelvis.x);
  // pe coapsa, putin deasupra tivului pantalonilor scurti (la 60% de la genunchi spre sold); glezna
  const thighLine = THREE.MathUtils.lerp(bp("calf_l").y, bp("thigh_l").y, 0.6);
  const ankle = bp("foot_l");
  {
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      body.applyBoneTransform(i, v).applyMatrix4(body.matrixWorld);
      const dx = Math.abs(v.x - pelvis.x);
      const front = v.z - neck.z > 0.02;
      const top = neck.y - (front ? 0.075 : 0.05);
      if (v.y > pelvis.y + 0.075 && v.y < top && dx < hand - 0.08)
        // in fata, pe mijloc: la haina deschisa acolo se vede ce porti dedesubt (si pielea de la decolteu; fasia e mai lata
        // decat deschizatura: pe langa maiou, privit din lateral, s-ar vedea altfel prin corp captuseala hainei);
        // bratele separat (tricoul are maneci scurte, maioul deloc)
        // (5 / 6: aceleasi, dar sub piept, unde ajunge si maioul: el lasa liber umerii, subratul si decolteul)
        cover[i] = dx > shoulder ? 3 : (front && dx < 0.14 ? 2 : 1) + (v.y < neck.y - 0.22 && dx < shoulder - 0.04 ? 4 : 0);
      // soldul de sub tivul tricoului (pana putin sub bazin; mai jos sunt pantalonii): cand piciorul se misca iese prin tiv
      else if (v.y > pelvis.y - 0.03 && v.y <= pelvis.y + 0.075) cover[i] = 4;
      // picioarele, sub pantalonii cu model: 7 coapsa de sus (si sub pantalonii scurti), 8 restul pana deasupra gleznei
      // (unde incepe pantoful); cand piciorul se misca, ar iesi prin pantalonii stransi
      else if (v.y <= pelvis.y - 0.03 && v.y > thighLine) cover[i] = 7;
      else if (v.y <= thighLine && v.y > ankle.y + 0.07) cover[i] = 8;
    }
  }
  const weight = new Float32Array(pos.count);
  // inaltimea fata de ochi (pentru calota, vezi capMaterial)
  const above = new Float32Array(pos.count).fill(-1);
  if (hairs.length) {
    // linia parului, masurata pe model (fata de ochi): fruntea are ~7 cm pana la par, pe laterale parul incepe deasupra
    // urechilor, iar in spate coboara pe ceafa. Tot ce e deasupra ei e acoperit de par (macar scurt, sub frizura)
    const eyeY = head.y + EYES_FROM_HEAD.y;
    const v = new THREE.Vector3();
    // pe frunte si pe tample, linia nu sta mai jos decat marginea frizurii de deasupra (masurata pe ea, in felii de
    // 1 cm pe latime): altfel intre ele ramane o dunga de piele colorata si de par tuns, ca o umbra pe frunte
    const edge = new Map<number, number>();
    for (const h of hairs) {
      const hp = h.geometry.getAttribute("position");
      for (let i = 0; i < hp.count; i++) {
        v.fromBufferAttribute(hp, i);
        h.applyBoneTransform(i, v).applyMatrix4(h.matrixWorld);
        const up = v.y - eyeY;
        if (up < 0.02 || v.z - head.z < 0.02) continue;
        const k = Math.round((v.x - head.x) / 0.01);
        edge.set(k, Math.min(edge.get(k) ?? Infinity, up));
      }
    }
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      body.applyBoneTransform(i, v).applyMatrix4(body.matrixWorld);
      const up = v.y - eyeY;
      above[i] = up;
      if (up < -0.13) continue;
      const dx = Math.abs(v.x - head.x);
      const dz = v.z - head.z;
      // inaltimea liniei parului, din fata spre ceafa (in spate la nivelul lobului urechii: mai jos e gatul, piele)
      // pe frunte linia sta sus, la tample coboara (altfel tamplele raman chele)
      let front = dx < 0.04 ? 0.07 : dx < 0.06 ? 0.07 - ((dx - 0.04) / 0.02) * 0.03 : 0.04;
      const e = edge.get(Math.round((v.x - head.x) / 0.01));
      if (e !== undefined && Number.isFinite(e)) front = Math.max(front, e + 0.006);
      // (pe ceafa rotunjita, putin deasupra marginii parului de pe ceafa al frizurii cu carare, ca sa stea sub el)
      const nape = -0.034 - 0.016 * Math.max(0, 1 - (dx / 0.06) ** 2);
      const line =
        dz > 0.05 ? front : dz > -0.03 ? 0.022 + ((dz + 0.03) / 0.08) * (front - 0.022) : dz > -0.06 ? nape + ((dz + 0.06) / 0.03) * (0.022 - nape) : nape;
      // urechile raman piele
      const ear = dx > 0.068 && up > -0.05 && up < 0.038 && dz > -0.065 && dz < 0.035;
      if (ear) continue;
      weight[i] = THREE.MathUtils.smoothstep(up, line - 0.008, line + 0.01);
    }
  }
  body.geometry = body.geometry.clone();
  body.geometry.setAttribute("scalp", new THREE.BufferAttribute(weight, 1));
  body.geometry.setAttribute("cover", new THREE.BufferAttribute(cover, 1));
  // sub frizura, o calota de par: o foaie subtire peste tot scalpul (pana la linia parului de pe ceafa), din culoarea
  // parului, cu fire. Printre suvite (la carare, la crestet, pe ceafa sub coafurile scurte sau stranse) se vede ea, nu
  // pielea. Spre linia parului se subtiaza (transparenta in puncte, fara sortare), deci nu are margine taiata
  if (hairs.length) {
    const geo = body.geometry;
    const index = geo.getIndex();
    const normal = geo.getAttribute("normal");
    const skinIndex = geo.getAttribute("skinIndex");
    const skinWeight = geo.getAttribute("skinWeight");
    if (index && normal && skinIndex && skinWeight) {
      geo.computeBoundingBox();
      const unit = (geo.boundingBox!.max.y - geo.boundingBox!.min.y) / 1.8 || 1;
      const remap = new Map<number, number>();
      const tris: number[] = [];
      for (let t = 0; t < index.count; t += 3) {
        const a = index.getX(t);
        const b = index.getX(t + 1);
        const c = index.getX(t + 2);
        if (Math.max(weight[a], weight[b], weight[c]) < 0.05) continue;
        for (const i of [a, b, c]) {
          if (!remap.has(i)) remap.set(i, remap.size);
          tris.push(remap.get(i)!);
        }
      }
      const n = remap.size;
      const p = new Float32Array(n * 3);
      const nm = new Float32Array(n * 3);
      const si = new Uint16Array(n * 4);
      const sw = new Float32Array(n * 4);
      const fade = new Float32Array(n);
      const ups = new Float32Array(n);
      const lift = 0.003 * unit;
      for (const [i, j] of remap) {
        const nx = normal.getX(i);
        const ny = normal.getY(i);
        const nz = normal.getZ(i);
        p[j * 3] = pos.getX(i) + nx * lift;
        p[j * 3 + 1] = pos.getY(i) + ny * lift;
        p[j * 3 + 2] = pos.getZ(i) + nz * lift;
        nm.set([nx, ny, nz], j * 3);
        fade[j] = weight[i];
        ups[j] = above[i];
        for (let k = 0; k < 4; k++) {
          si[j * 4 + k] = skinIndex.getComponent(i, k);
          sw[j * 4 + k] = skinWeight.getComponent(i, k);
        }
      }
      const cap = new THREE.BufferGeometry();
      cap.setAttribute("position", new THREE.BufferAttribute(p, 3));
      cap.setAttribute("normal", new THREE.BufferAttribute(nm, 3));
      cap.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
      cap.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
      cap.setAttribute("fade", new THREE.BufferAttribute(fade, 1));
      cap.setAttribute("capUp", new THREE.BufferAttribute(ups, 1));
      cap.setIndex(tris);
      cap.computeVertexNormals();
      cap.computeBoundingBox();
      const mesh = new THREE.SkinnedMesh(cap, capMaterial(cap.boundingBox!.getCenter(new THREE.Vector3()), cap.boundingBox!.max.y - cap.boundingBox!.min.y));
      mesh.name = "hair-cap";
      mesh.userData.floor = (mesh.material as THREE.Material).userData.floor;
      mesh.frustumCulled = false;
      mesh.position.copy(body.position);
      mesh.quaternion.copy(body.quaternion);
      mesh.scale.copy(body.scale);
      mesh.bind(body.skeleton, body.bindMatrix);
      mesh.visible = false;
      body.parent?.add(mesh);
      scalp.cap = mesh;
    }
  }
  // (codul zonei, "flat": neinterpolat pe triunghi. Interpolat, intre o zona care se vede (bratul, 3) si piele fara zona
  // (0) ar fi trecut prin 1 si 2, ascunse sub tricou: dungi gaurite pe antebrat)
  skin.onBeforeCompile = (shader) => {
    shader.uniforms.scalpTint = scalp.tint;
    shader.uniforms.scalpOn = scalp.on;
    shader.uniforms.coverMode = scalp.cover;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float scalp;\nattribute float cover;\nvarying float vScalp;\nflat varying float vCover;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvScalp = scalp;\nvCover = cover;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 scalpTint;\nuniform float scalpOn;\nuniform float coverMode;\nvarying float vScalp;\nflat varying float vCover;")
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n{ int cm = int(coverMode + 0.5); int cr = int(vCover + 0.5); if (cr > 0 && (cm & (1 << (cr - 1))) != 0) discard; }")
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, scalpTint, clamp(vScalp * scalpOn, 0.0, 1.0));");
  };
  skin.customProgramCacheKey = () => "skin-scalp-cover5";
}

// materialul calotei de par: fire fine care pornesc din crestet si coboara spre frunte, tample si ceafa (dungi dupa
// unghiul in jurul capului, putin ondulate), mai inchise la radacina, unde se subtiaza calota. Sub "floor" (inaltimea
// fata de ochi) nu se deseneaza
function capMaterial(center: THREE.Vector3, size: number) {
  const m = new THREE.MeshStandardMaterial({ color: "#000", roughness: 0.7, alphaHash: true });
  const floor = { value: -1 };
  m.userData.floor = floor;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.capCenter = { value: center };
    shader.uniforms.capSize = { value: size };
    shader.uniforms.capFloor = floor;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float fade;\nattribute float capUp;\nvarying float vFade;\nvarying float vUp;\nvarying vec3 vCap;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFade = fade;\nvUp = capUp;\nvCap = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 capCenter;\nuniform float capSize;\nuniform float capFloor;\nvarying float vFade;\nvarying float vUp;\nvarying vec3 vCap;")
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (vUp < capFloor) discard;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
{
  vec3 d = (vCap - capCenter) / capSize;
  float th = atan(d.x, d.z);
  float el = d.y;
  float w = th + sin(el * 17.0 + th * 3.0) * 0.035 + sin(el * 41.0 - th * 7.0) * 0.012;
  float s = sin(w * 151.0) * 0.5 + 0.5;
  float s2 = sin(w * 67.0 + el * 13.0) * 0.5 + 0.5;
  float s3 = sin(w * 233.0 - el * 29.0) * 0.5 + 0.5;
  float strand = 0.64 + 0.38 * (s * 0.45 + s2 * 0.35 + s3 * 0.2) * (0.7 + 0.3 * s2);
  diffuseColor.rgb *= strand * mix(0.82, 1.0, smoothstep(0.3, 0.9, vFade));
  diffuseColor.a *= smoothstep(0.45, 0.95, vFade);
}`,
      );
  };
  m.customProgramCacheKey = () => "hair-cap-strands2";
  return m;
}

// sub hanoracul / geaca cu model corpul nu se deseneaza (vezi markScalp): modul vine de la haina (1 inchisa, 2 deschisa)
function coverBody(rig: Rig, meshes: THREE.Object3D[]) {
  // fiecare haina spune ce parti ale corpului ascunde (biti: 1 trunchi, 2 fata pe mijloc, 4 bratele, 8 soldul); se aduna
  const mode = meshes.reduce((m, x) => m | ((x.userData.cover as number | undefined) ?? 0), 0);
  // cu pantaloni cu model (64: coapsa), soldul ramane: talia lor e taiata sub haina de sus, si privit de jos, pe sub
  // tivul ei, s-ar vedea golul dintre haina si pantaloni (corpul ascuns acolo)
  rig.scalp.cover.value = mode & 64 ? mode & ~8 : mode;
}

const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));

// masca de portelan: textura pictata o singura data (crapaturi, praf, lacrimi de sange sub ochi).
// Pe sfera partiala a mastii, ochii cad la u = 0,36 si 0,64, v = 0,51 (din unghiurile sferei)
let porcelain: THREE.Texture | null = null;
function porcelainTexture() {
  if (porcelain) return porcelain;
  const W = 512;
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const g = c.getContext("2d")!;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const base = g.createRadialGradient(W / 2, W * 0.45, W * 0.1, W / 2, W / 2, W * 0.75);
  base.addColorStop(0, "#ece6da");
  base.addColorStop(1, "#b9b0a0");
  g.fillStyle = base;
  g.fillRect(0, 0, W, W);
  // praf si pori
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(60,50,40,${rnd() * 0.12})`;
    g.fillRect(rnd() * W, rnd() * W, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  // crapaturi: linii frante care se ramifica
  const crack = (x: number, y: number, a: number, len: number, w: number) => {
    g.strokeStyle = "rgba(45,38,30,0.85)";
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    for (let i = 0; i < len; i++) {
      a += (rnd() - 0.5) * 0.9;
      x += Math.cos(a) * 9;
      y += Math.sin(a) * 9;
      g.lineTo(x, y);
      if (rnd() < 0.12 && w > 0.8) crack(x, y, a + (rnd() - 0.5) * 2, len / 2, w * 0.6);
    }
    g.stroke();
  };
  crack(W * 0.22, W * 0.12, 1.2, 22, 2.4);
  crack(W * 0.78, W * 0.2, 2.0, 18, 2);
  crack(W * 0.5, W * 0.08, 1.6, 14, 1.6);
  crack(W * 0.3, W * 0.8, -1.2, 12, 1.6);
  // umbra din jurul ochilor
  for (const u of [0.364, 0.636]) {
    const ring = g.createRadialGradient(W * u, W * 0.51, 4, W * u, W * 0.51, W * 0.09);
    ring.addColorStop(0, "rgba(20,10,8,0.65)");
    ring.addColorStop(1, "rgba(20,10,8,0)");
    g.fillStyle = ring;
    g.fillRect(0, 0, W, W);
    // lacrimile de sange: dare care curg in jos din ochi, mai groase sus
    for (let k = 0; k < 4; k++) {
      const x0 = W * u + (rnd() - 0.5) * W * 0.07;
      const len = W * (0.12 + rnd() * 0.3);
      const grad = g.createLinearGradient(0, W * 0.53, 0, W * 0.53 + len);
      grad.addColorStop(0, "rgba(95,8,6,0.95)");
      grad.addColorStop(1, "rgba(70,6,4,0.15)");
      g.strokeStyle = grad;
      g.lineCap = "round";
      g.lineWidth = 3 + rnd() * 5;
      g.beginPath();
      g.moveTo(x0, W * 0.53);
      g.bezierCurveTo(x0 + (rnd() - 0.5) * 10, W * 0.53 + len * 0.4, x0 + (rnd() - 0.5) * 14, W * 0.53 + len * 0.7, x0 + (rnd() - 0.5) * 8, W * 0.53 + len);
      g.stroke();
    }
  }
  porcelain = new THREE.CanvasTexture(c);
  porcelain.colorSpace = THREE.SRGBColorSpace;
  return porcelain;
}

// masca Paznicului, in coordonatele modelului (fata spre +z; la sfera, unghiul phi = PI/2 e spre +z)
function maskObject(kind: RenderLook["mask"], head: THREE.Vector3, eye: THREE.Vector3) {
  const g = new THREE.Group();
  if (kind === "porcelain") {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 28, 18, Math.PI / 2 - Math.PI / 2.6, Math.PI / 1.3, 0.25, 2.3),
      new THREE.MeshStandardMaterial({ map: porcelainTexture(), roughness: 0.45 }),
    );
    shell.scale.set(0.95, 1.25, 0.9);
    g.add(shell);
    // ochii: doua gauri negre, alungite, putin oblice
    const dark = new THREE.MeshBasicMaterial({ color: "#030202" });
    for (const x of [-0.04, 0.04]) {
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.02, 18), dark);
      hole.position.set(x, 0.026, 0.119);
      hole.scale.set(1.55, 0.85, 1);
      hole.rotation.set(0, x * 4, x > 0 ? 0.18 : -0.18);
      g.add(hole);
    }
    // curelele care o tin pe cap
    const strap = new THREE.MeshStandardMaterial({ color: "#1c1612", roughness: 0.8 });
    for (const x of [-1, 1]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.12), strap);
      band.position.set(x * 0.112, 0.02, 0.02);
      band.rotation.y = x * 0.35;
      g.add(band);
    }
  } else if (kind === "hockey") {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 24, 16, Math.PI / 2 - Math.PI / 2.6, Math.PI / 1.3, 0.25, 2.3),
      new THREE.MeshStandardMaterial({ color: "#e9e4d6", roughness: 0.55 }),
    );
    shell.scale.set(0.95, 1.25, 0.9);
    g.add(shell);
    // gauri si dungi rosii, ca la masca de hochei
    const dark = new THREE.MeshBasicMaterial({ color: "#050505" });
    for (const [x, y, r] of [
      [-0.04, 0.025, 0.018],
      [0.04, 0.025, 0.018],
      [0, -0.05, 0.008],
      [-0.025, -0.07, 0.006],
      [0.025, -0.07, 0.006],
    ]) {
      const hole = new THREE.Mesh(new THREE.CircleGeometry(r, 12), dark);
      hole.position.set(x, y, 0.118);
      g.add(hole);
    }
    // pete de sange uscat si crapaturi
    const blood = new THREE.MeshStandardMaterial({ color: "#4a0a08", roughness: 0.4 });
    for (const [x, y, r] of [
      [0.05, -0.02, 0.016],
      [0.065, -0.045, 0.009],
      [-0.03, 0.08, 0.012],
      [0.02, -0.09, 0.01],
    ]) {
      const drop = new THREE.Mesh(new THREE.CircleGeometry(r, 9), blood);
      drop.position.set(x, y, 0.117);
      drop.scale.y = 1.4;
      g.add(drop);
    }
    const crack = new THREE.MeshBasicMaterial({ color: "#2a2620" });
    for (const [x, y, rot, len] of [
      [-0.06, -0.02, 0.6, 0.05],
      [-0.055, -0.045, -0.4, 0.035],
    ]) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(0.003, len), crack);
      c.position.set(x, y, 0.118);
      c.rotation.z = rot;
      g.add(c);
    }
    const red = new THREE.MeshStandardMaterial({ color: "#8a1a14", roughness: 0.6 });
    for (const x of [-0.045, 0.045]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.05, 0.004), red);
      stripe.position.set(x, 0.075, 0.112);
      stripe.rotation.z = x > 0 ? -0.5 : 0.5;
      g.add(stripe);
    }
  } else if (kind === "sack") {
    const sack = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 20, 16),
      new THREE.MeshStandardMaterial({ color: "#8a7656", roughness: 1 }),
    );
    sack.scale.set(1.05, 1.3, 1.1);
    g.add(sack);
    const hole = new THREE.MeshBasicMaterial({ color: "#020202" });
    for (const x of [-0.045, 0.045]) {
      const eyeHole = new THREE.Mesh(new THREE.CircleGeometry(0.02, 10), hole);
      eyeHole.position.set(x, 0.03, 0.163);
      eyeHole.scale.y = 0.7;
      g.add(eyeHole);
    }
    // sfoara la gat
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.01, 6, 20), new THREE.MeshStandardMaterial({ color: "#5a4a30" }));
    rope.rotation.x = Math.PI / 2;
    rope.position.y = -0.17;
    g.add(rope);
  } else if (kind === "gas") {
    const rubber = new THREE.MeshStandardMaterial({ color: "#1b1d1b", roughness: 0.7 });
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14, Math.PI / 2 - Math.PI / 2.4, Math.PI / 1.2, 0.3, 2.1), rubber);
    face.scale.set(1, 1.15, 0.95);
    g.add(face);
    const glass = new THREE.MeshStandardMaterial({ color: "#2a3a30", metalness: 0.6, roughness: 0.1 });
    for (const x of [-0.045, 0.045]) {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), glass);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(x, 0.025, 0.12);
      g.add(lens);
    }
    const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.07, 14), rubber);
    filter.rotation.x = Math.PI / 2;
    filter.position.set(0, -0.06, 0.15);
    g.add(filter);
  }
  // centrul mastii: centrul capului, ca masca sa stea lipita de fata
  g.position.set(0, eye.y - head.y - 0.015, eye.z - head.z - 0.065);
  const holder = new THREE.Group();
  holder.add(g);
  return holder;
}

// haina lunga: un clopot deschis de la piept pana sub genunchi
function coatObject(color: string, ragged: boolean) {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide });
  const skirtGeometry = new THREE.CylinderGeometry(0.2, 0.34, 0.95, 28, 2, true);
  if (ragged) {
    // poalele rupte in fasii: varfurile de jos urca la intamplare
    const p = skirtGeometry.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > -0.47) continue;
      p.setY(i, p.getY(i) + (i % 3 === 0 ? 0.05 : Math.random() * 0.3));
      p.setX(i, p.getX(i) * (0.95 + Math.random() * 0.12));
    }
    skirtGeometry.computeVertexNormals();
  }
  const skirt = new THREE.Mesh(skirtGeometry, cloth);
  skirt.position.y = -0.52;
  skirt.castShadow = true;
  g.add(skirt);
  const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.4, 18, 1, true), cloth);
  shoulders.position.y = 0.12;
  // trunchiul e lat si turtit: un cilindru rotund ar iesi prin spate ca o placa; turtit, imbraca umerii
  shoulders.scale.set(1.3, 1, 0.78);
  shoulders.castShadow = true;
  g.add(shoulders);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.12, 14, 1, true), cloth);
  collar.position.y = 0.36;
  collar.scale.set(1.1, 1, 0.85);
  g.add(collar);
  return g;
}

// gluga Paznicului, trasa peste masca: acopera crestetul si ceafa, deschisa doar in dreptul fetei. In coordonatele
// modelului, din dreptul osului capului, fata spre +z
function hoodObject(color: string) {
  const g = new THREE.Group();
  const fabric = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.8), roughness: 0.95, side: THREE.DoubleSide });
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.135, 22, 8, 0, Math.PI * 2, 0, Math.PI * 0.3), fabric);
  const sides = new THREE.Mesh(new THREE.SphereGeometry(0.135, 22, 10, Math.PI / 2 + 0.85, Math.PI * 2 - 1.7, Math.PI * 0.3, Math.PI * 0.44), fabric);
  // marginea din jurul fetei, mai groasa
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 24, Math.PI * 1.25), fabric);
  rim.rotation.set(0, 0, -Math.PI * 0.125);
  rim.position.set(0, -0.005, 0.105);
  // intr-un grup al ei: grupul de afara primeste pozitia capului cand e legat de os
  const shell = new THREE.Group();
  for (const m of [top, sides, rim]) {
    m.castShadow = true;
    shell.add(m);
  }
  shell.position.set(0, 0.1, -0.025);
  shell.scale.set(1, 1.15, 1.1);
  g.add(shell);
  // de sub gluga pana pe umeri, pe ceafa si pe langa gat (deschis doar in fata): fara ea, gluga pluteste ca o casca
  const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.135, 0.14, 22, 1, true, 0.75, Math.PI * 2 - 1.5), fabric);
  drape.position.set(0, -0.07, -0.025);
  drape.scale.set(1, 1, 1.1);
  drape.castShadow = true;
  g.add(drape);
  return g;
}

// curelele de piele ale Paznicului: doua in cruce pe piept (si pe spate), cu o catarama unde se intalnesc
function strapsObject(depth: number) {
  const g = new THREE.Group();
  const leather = new THREE.MeshStandardMaterial({ color: "#2a1d14", roughness: 0.7 });
  const metal = new THREE.MeshStandardMaterial({ color: "#6a5a40", metalness: 0.8, roughness: 0.35 });
  for (const z of [depth, -depth])
    for (const r of [0.55, -0.55]) {
      // scurte, doar pe piept (mai jos le-ar acoperi poalele hainei)
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.012), leather);
      strap.position.set(0, 0.0, z);
      strap.rotation.z = r;
      strap.castShadow = true;
      g.add(strap);
    }
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.014), metal);
  buckle.position.set(0, 0.0, depth + 0.008);
  g.add(buckle);
  return g;
}

function beltObject(radius: number) {
  const g = new THREE.Group();
  const belt = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.022, 4, 32), new THREE.MeshStandardMaterial({ color: "#241810", roughness: 0.7 }));
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1, 1, 0.55);
  g.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.012), new THREE.MeshStandardMaterial({ color: "#6a5a40", metalness: 0.8, roughness: 0.35 }));
  buckle.position.z = radius + 0.012;
  g.add(buckle);
  return g;
}

// uniforma de politist, peste geaca: insigna aurie pe piept (stanga), ecusonul (dreapta), statia pe umar,
// centura neagra cu tocul si catusele, si "POLICE" mare pe spate (se vede cand merg cu spatele la camera)
let policeBack: THREE.CanvasTexture | null = null;
function policeGear(rig: Rig): [string, THREE.Object3D, THREE.Matrix4][] {
  const c = rig.chest;
  const gold = new THREE.MeshStandardMaterial({ color: "#c9a447", metalness: 0.9, roughness: 0.3, emissive: "#3a2a08" });
  const black = new THREE.MeshStandardMaterial({ color: "#0c0d0f", roughness: 0.55, metalness: 0.2 });
  const badge = new THREE.Group();
  const shield = new THREE.Shape();
  shield.moveTo(-0.03, 0.035);
  shield.lineTo(0.03, 0.035);
  shield.lineTo(0.03, -0.005);
  shield.quadraticCurveTo(0.03, -0.03, 0, -0.042);
  shield.quadraticCurveTo(-0.03, -0.03, -0.03, -0.005);
  shield.closePath();
  badge.add(new THREE.Mesh(new THREE.ExtrudeGeometry(shield, { depth: 0.006, bevelEnabled: false }), gold));
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.018, 0.005), new THREE.MeshStandardMaterial({ color: "#b8bcc2", metalness: 0.8, roughness: 0.3 }));
  const radio = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.07, 0.025), black);
  radio.add(box);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 6), black);
  ant.position.set(0.012, 0.06, 0);
  radio.add(ant);
  const belt = new THREE.Group();
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 4, 32), black);
  strap.rotation.x = Math.PI / 2;
  strap.scale.set(1, 1, 0.6);
  belt.add(strap);
  const holster = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 0.08), black);
  holster.position.set(-0.17, -0.05, 0.01);
  belt.add(holster);
  const cuffs = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.035), black);
  cuffs.position.set(0.05, 0, -0.11);
  belt.add(cuffs);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.01), new THREE.MeshStandardMaterial({ color: "#9a9ea4", metalness: 0.9, roughness: 0.3 }));
  buckle.position.z = 0.108;
  belt.add(buckle);
  if (!policeBack) {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 64;
    const g = cv.getContext("2d")!;
    g.fillStyle = "#e8e4d4";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 50px Arial, sans-serif";
    g.fillText("POLICE", 128, 34);
    policeBack = new THREE.CanvasTexture(cv);
    policeBack.colorSpace = THREE.SRGBColorSpace;
  }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.06), new THREE.MeshStandardMaterial({ map: policeBack, transparent: true, roughness: 0.7 }));
  return [
    ["spine_02", badge, at(c.x + 0.07, c.y + 0.07, c.z + 0.125)],
    ["spine_02", tag, at(c.x - 0.07, c.y + 0.07, c.z + 0.128)],
    ["spine_03", radio, at(c.x + 0.1, c.y + 0.15, c.z + 0.1, 0, 0, -0.2)],
    ["spine_01", belt, at(c.x, c.y - 0.3, c.z)],
    ["spine_02", back, at(c.x, c.y + 0.1, c.z - 0.14, 0, Math.PI, 0)],
  ];
}

// in mana: maceta sau toporul, cu lungul pe +y (manerul jos, in pumn), patate de sange
function weaponObject(kind: "machete" | "axe") {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: "#3a2618", roughness: 0.85 });
  const steel = new THREE.MeshStandardMaterial({ color: "#8a8a84", metalness: 0.85, roughness: 0.4 });
  const blood = new THREE.MeshStandardMaterial({ color: "#3a0505", roughness: 0.35 });
  if (kind === "machete") {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.14, 10), wood);
    g.add(grip);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.004), steel);
    blade.position.set(0.006, 0.29, 0);
    blade.castShadow = true;
    g.add(blade);
    const stain = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.005), blood);
    stain.position.set(0.008, 0.42, 0);
    g.add(stain);
  } else {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.62, 10), wood);
    handle.position.y = 0.24;
    handle.castShadow = true;
    g.add(handle);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.025), steel);
    head.position.set(0.06, 0.5, 0);
    head.castShadow = true;
    g.add(head);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.026), blood);
    edge.position.set(0.135, 0.5, 0);
    g.add(edge);
  }
  return g;
}

// gluga lasata: un cos moale, culcat pe spate, deschis in sus, cu o margine groasa
function hoodDownObject(color: string) {
  const g = new THREE.Group();
  // ca hanoracul: aceeasi tesatura, nuanta putin mai inchisa (gluga e in umbra cefei)
  const cloth = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.62), roughness: 1, side: THREE.DoubleSide });
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 22, 14, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6), cloth);
  bowl.scale.set(1.25, 0.95, 0.75);
  bowl.rotation.x = -0.25;
  bowl.castShadow = true;
  g.add(bowl);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 26), cloth);
  rim.rotation.x = Math.PI / 2 - 0.25;
  rim.scale.set(1.25, 0.72, 1);
  rim.position.set(0, -0.035, 0.015);
  g.add(rim);
  return g;
}

// gulerul gecii: rasfrant pe umeri, cu cele doua colturi in fata (ca la o geaca trucker), deschis sub barbie
function collarObject(color: string) {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.85), roughness: 0.9, side: THREE.DoubleSide });
  // banda din jurul gatului: un con scurt, deschis in fata
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.092, 0.05, 24, 1, true, Math.PI * 0.18, Math.PI * 1.64), cloth);
  band.scale.set(1.15, 1, 1);
  band.castShadow = true;
  g.add(band);
  // partea rasfranta: mai lata, culcata pe umeri si pe spate
  const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.13, 0.035, 24, 1, true, Math.PI * 0.16, Math.PI * 1.68), cloth);
  fold.scale.set(1.15, 1, 1);
  fold.position.y = -0.025;
  fold.castShadow = true;
  g.add(fold);
  return g;
}

// snururile glugii, pe piept
function drawstringsObject(color: string) {
  const g = new THREE.Group();
  const cord = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).lerp(new THREE.Color("#e8e2d6"), 0.65), roughness: 0.8 });
  for (const side of [-1, 1]) {
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 6), cord);
    string.position.set(side * 0.032, -0.065, 0);
    string.rotation.z = side * 0.06;
    g.add(string);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.02, 6), new THREE.MeshStandardMaterial({ color: "#d6d0c4", metalness: 0.4, roughness: 0.5 }));
    tip.position.set(side * 0.036, -0.135, 0);
    g.add(tip);
  }
  return g;
}

function flashlightObject() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.018, 0.2, 10),
    new THREE.MeshStandardMaterial({ color: "#121212", metalness: 0.6, roughness: 0.4 }),
  );
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), new THREE.MeshBasicMaterial({ color: "#fff3cf", toneMapped: false }));
  lens.position.z = 0.101;
  g.add(lens);
  // sticla aprinsa: un halou mic, chiar pe lanterna din mana (se misca odata cu ea)
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glow(), color: "#fff1cf", opacity: 0.55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
  );
  halo.position.z = 0.13;
  halo.scale.set(0.14, 0.14, 1);
  // doar stralucire: razele (lumina lanternei, privirea) trec prin ea; altfel three cere camera razei si arunca eroare
  halo.raycast = () => {};
  g.add(halo);
  return g;
}


// coloreaza pielea, hainele, parul; intoarce functia care opreste o colorare inca neterminata
function paint(rig: Rig, look: RenderLook) {
  let alive = true;
  const skin = rig.skin;
  if (skin && rig.baseMap) {
    // daca textura e deja gata (alta coafura, aceleasi haine), se pune imediat; altfel cand se termina.
    // Daca pictarea nu reuseste, personajul ramane cu textura de baza
    const ready = readySkin(look);
    const readyN = readyNormal(look);
    if (ready) skin.map = ready;
    if (readyN) skin.normalMap = readyN;
    skinTexture(rig.baseMap, look)
      .then((t) => {
        if (!alive) return;
        skin.map = t;
        skin.needsUpdate = true;
      })
      .catch(() => {});
    if (rig.baseNormal)
      normalTexture(rig.baseNormal, look)
        .then((t) => {
          if (!alive) return;
          skin.normalMap = t;
          skin.needsUpdate = true;
        })
        .catch(() => {});
    skin.roughness = look.mannequin ? 0.45 : 1;
    // laba ascunsa sub pantofi (vezi skinTexture): pixelii transparenti nu se deseneaza
    skin.alphaTest = look.shoes ? 0.5 : 0;
    skin.needsUpdate = true;
  }
  for (const h of rig.hair) h.color.set(look.hairColor);
  // sub par, pielea crestetului: culoarea parului, putin mai inchisa (e in umbra suvitelor); la tunsoarea scurta, doar o nuanta
  rig.scalp.tint.value.set(look.hairColor).multiplyScalar(0.85);
  // (la femei frizurile acopera tot capul, iar linia parului, masurata pe capul barbatului, cobora sub ele: pe frunte
  // si pe tample ramanea o pata inchisa, mai vizibila la parul inchis. La fel frizura cu carare a barbatului: are par
  // adevarat si pe laterale si pe ceafa, iar pielea colorata si calota ieseau pe margini, pete gri pe tample si pe ceafa)
  rig.scalp.on.value =
    look.hair === "none" || look.mannequin ? 0 : look.hair === "buzzed" ? 0.55 : look.body === "female" || look.hair === "simpleparted" ? 0 : 1;
  if (rig.scalp.cap) {
    // la femei frizurile (lungi, pana la umeri, cararea, cocurile) acopera tot capul: fara calota (pe frunte ar ramane
    // o dunga de par tuns, ca o umbra)
    rig.scalp.cap.visible = rig.scalp.on.value === 1 && look.body !== "female";
    // frizura cu carare are par adevarat pe ceafa (sub el calota s-ar vedea pe margine): calota ramane doar sus
    (rig.scalp.cap.userData.floor as { value: number }).value = look.hair === "simpleparted" ? 0 : -1;
    (rig.scalp.cap.material as THREE.MeshStandardMaterial).color.set(look.hairColor).multiplyScalar(0.6);
  }
  if (rig.eyeMesh) rig.eyeMesh.visible = look.eyes === "normal";
  return () => {
    alive = false;
  };
}

function dress(rig: Rig, look: RenderLook, flashlight: boolean) {
  const added: THREE.Object3D[] = [];
  const add = (bone: string, object: THREE.Object3D, m: THREE.Matrix4) => {
    attach(rig, bone, object, m);
    added.push(object);
  };
  const { head, eyeCenter } = rig;
  if (look.mask !== "none") add("Head", maskObject(look.mask, head, eyeCenter), at(head.x, head.y, head.z));
  if (look.coat) add("spine_01", coatObject(look.coat, look.ragged), at(rig.chest.x, rig.chest.y - 0.05, rig.chest.z));
  // gluga Paznicului, din stofa hainei lui lungi (sau a salopetei)
  if (look.hood) add("Head", hoodObject(look.coat ?? look.regions.top ?? "#1a1a18"), at(head.x, head.y, head.z));
  // baza gatului: de aici pornesc snururile hanoracului si gulerul gecii
  const neck = new THREE.Vector3(head.x, head.y - 0.11, head.z + 0.035);
  // (buzunarele pantalonilor cargo sunt in modelul lor, vezi scripts/garments/pants.py)
  // Paznicul: curelele in cruce, cureaua de la brau, arma in mana dreapta (spre degete: in lungul bratului)
  if (look.straps) {
    add("spine_02", strapsObject(look.coat ? 0.185 : 0.13), at(rig.chest.x, rig.chest.y, rig.chest.z));
    add("spine_01", beltObject(look.coat ? 0.25 : 0.165), at(rig.chest.x, rig.chest.y - 0.3, rig.chest.z));
  }
  if (look.police) for (const [bone, o, m] of policeGear(rig)) add(bone, o, m);
  if (look.weapon && look.weapon !== "none") {
    const out = Math.sign(rig.handR.x) || -1;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(out, 0, 0));
    add("hand_r", weaponObject(look.weapon), new THREE.Matrix4().compose(rig.handR.clone().add(new THREE.Vector3(out * 0.03, -0.02, 0.01)), q, new THREE.Vector3(1, 1, 1)));
  }
  // hanoracele au gluga; cand nu e trasa pe cap, sta lasata pe spate, sub ceafa. Cel inchis are si snururi pe piept
  const hoodie = look.garments.find((g) => g.kind === "hoodie" || g.kind === "zipup");
  // (hanoracul cu model are gluga lasata in modelul lui)
  if (hoodie && !MODELED.has(hoodie.kind)) add("spine_02", hoodDownObject(hoodie.color), at(head.x, head.y - 0.12, head.z - 0.115));
  if (hoodie?.kind === "hoodie" && !MODELED.has(hoodie.kind)) add("spine_03", drawstringsObject(hoodie.color), at(neck.x, neck.y - 0.02, neck.z + 0.11));
  // geaca: guler rasfrant, nu gluga
  const jacket = look.garments.find((g) => g.kind === "jacket");
  if (jacket && !MODELED.has(jacket.kind)) add("spine_03", collarObject(jacket.color), at(neck.x, neck.y + 0.005, neck.z - 0.025));
  if (flashlight) add("hand_l", flashlightObject(), at(rig.hand.x, rig.hand.y, rig.hand.z + 0.06));
  // pantofii, legati de laba: asezati pe sol sub glezna, cu varful spre degete
  // sub pantalonii lungi, ce e pe glezna (petecul adidasilor, bucla bocancilor) ramane sub crac
  const longPants = look.garments.some((g) => ["wide", "cargo", "jeans", "straight"].includes(g.kind));
  if (look.shoes)
    for (const foot of rig.feet) {
      const shoe = shoeObject(look.shoes.style, look.shoes.color, foot.size, look.shoes.high, foot.side === "l" ? -1 : 1, longPants);
      add(`foot_${foot.side}`, shoe, at(foot.ankle.x, rig.ground, foot.ankle.z, 0, foot.yaw, 0));
    }
  // ochii care lucesc in intuneric (ai Paznicului mereu, ai celorlalti doar cand ii tradeaza lumina)
  const glowing = new THREE.Group();
  const color = look.eyes === "white" ? "#e8f4ff" : "#ff2a1a";
  for (const dx of [-rig.eyeSpread, rig.eyeSpread]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    e.position.set(dx, 0, 0);
    glowing.add(e);
  }
  glowing.visible = look.eyes === "red" || look.eyes === "white";
  // prin gaurile mastii: sacul e mai larg decat fata
  const through = { none: 0.01, porcelain: 0.055, hockey: 0.055, gas: 0.065, sack: 0.1 }[look.mask];
  add("Head", glowing, at(eyeCenter.x, eyeCenter.y, eyeCenter.z + through));
  return {
    glowing,
    remove: () => {
      for (const o of added) o.removeFromParent();
    },
  };
}

// alege: personajul gata facut (daca e ales si exista fisierul) sau cel construit din cod
export function Character({ look, action, actionRef, speed, offset, eyesRef, flashlight, position, rotationY, ref }: Props) {
  const presets = usePresets((s) => s.presets);
  useEffect(() => {
    void usePresets.getState().load();
  }, []);
  // un bot isi primeste modelul si daca lista de modele a venit dupa ce i s-a ales infatisarea
  const preset = look.preset ? presets.find((p) => p.id === look.preset) : look.bot ? presets.find((p) => p.role !== "seeker" && p.bot === look.bot) : undefined;
  if (preset)
    return (
      <PresetCharacter
        preset={preset}
        action={action}
        actionRef={actionRef}
        speed={speed}
        offset={offset}
        flashlight={flashlight}
        position={position}
        rotationY={rotationY}
        ref={ref}
      />
    );
  return (
    <BuiltCharacter
      look={look}
      action={action}
      actionRef={actionRef}
      speed={speed}
      offset={offset}
      eyesRef={eyesRef}
      flashlight={flashlight}
      position={position}
      rotationY={rotationY}
      ref={ref}
    />
  );
}

// personajele deja construite, puse deoparte cand ies din scena (un prieten iese din dulap si intra sub pat):
// urmatorul cu acelasi corp si aceeasi coafura il ia pe loc, cu tot cu haine, in loc sa-l construiasca din nou.
// Pe placile video integrate, construirea (schelet, par, haine, texturi urcate pe placa) oprea jocul ~1 secunda
const rigPool = new Map<string, Rig[]>();
const POOL_MAX = 4;
function takeRig(key: string) {
  const rig = rigPool.get(key)?.pop() ?? null;
  // ce i-a schimbat cel dinainte se pune la loc: umbrele (corpul tau la persoana intai nu face umbra), capul
  // (strans intr-un punct, tot la persoana intai) si oasele lungite ale Paznicului slabanog
  rig?.root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    if ((o as THREE.Bone).isBone) o.scale.setScalar(1);
  });
  if (rig) restArms.get(rig)?.forEach((at, name) => rig.bones.get(name)?.position.copy(at));
  return rig;
}
// pozitia de repaus a bratelor, luata o singura data, cand se construieste scheletul (cine il refoloseste
// poate avea umerii altfel: nu masuram din nou dupa el)
const restArms = new WeakMap<Rig, Map<string, THREE.Vector3>>();
function armsAtRest(rig: Rig) {
  let arms = restArms.get(rig);
  if (!arms) {
    arms = new Map(["upperarm_l", "upperarm_r"].map((n) => [n, rig.bones.get(n)?.position.clone() ?? new THREE.Vector3()]));
    restArms.set(rig, arms);
  }
  return arms;
}
function keepRig(key: string, rig: Rig) {
  const list = rigPool.get(key) ?? [];
  if (list.includes(rig)) return;
  // ramane unde e (grupul vechi iese oricum din scena); cine il ia il muta la el. Scos de aici, s-ar fi pierdut
  // cand React ruleaza efectele de doua ori (mod de dezvoltare): scheletul ramanea in afara scenei
  if (list.length < POOL_MAX) list.push(rig);
  rigPool.set(key, list);
}
function claimRig(key: string, rig: Rig) {
  const list = rigPool.get(key);
  const i = list?.indexOf(rig) ?? -1;
  if (list && i >= 0) list.splice(i, 1);
}
// hainele construite raman pe schelet (ascunse) cand personajul iese; daca revine cu aceleasi haine, se refolosesc
type Worn = { key: string; meshes: THREE.SkinnedMesh[] };
const worn = new WeakMap<Rig, Worn>();
function dropWorn(rig: Rig) {
  const w = worn.get(rig);
  if (!w) return;
  for (const m of w.meshes) {
    m.removeFromParent();
    m.geometry.dispose();
    (m.material as THREE.Material).dispose();
  }
  worn.delete(rig);
}

function BuiltCharacter({ look, action = "idle", actionRef, speed = 1, offset = 0, eyesRef, flashlight = false, position, rotationY = 0, ref }: Props) {
  const hairList: string[] = [];
  if (look.hair !== "none") hairList.push(hairUrl(look.hair, look.body, hairFit(look.garments.map((g) => g.kind))));
  if (!look.mannequin) hairList.push(`/characters/hair_brows_${look.body === "female" ? "female" : "regular"}.glb`);
  if (look.beard) hairList.push("/characters/hair_beard.glb");

  const body = useGLTF(`/characters/body_${look.body}.glb`);
  const anims = useGLTF(ANIMS);
  // distantele dintre oase ale corpului (animatiile se potrivesc pe ele, vezi fitClip)
  const rest = useMemo(() => restOf(body.scene), [body.scene]);
  // fiecare fisier separat, in trei locuri fixe (coafura, sprancene, barba): fisierele deja incarcate (vezi preloadCharacters)
  // se folosesc pe loc. Incarcate ca lista, orice combinatie noua s-ar fi incarcat din nou si personajul ar fi disparut intre timp
  const slot0 = useGLTF(hairList[0] ?? ANIMS);
  const slot1 = useGLTF(hairList[1] ?? ANIMS);
  const slot2 = useGLTF(hairList[2] ?? ANIMS);
  const hairScenes = [slot0, slot1, slot2].slice(0, hairList.length).map((g) => g.scene);
  const hairKey = `${hairList.join("|")}|${look.hair}`;

  const poolKey = `${look.body}|${hairKey}`;
  const rig = useMemo(
    () => {
      const reused = takeRig(poolKey);
      if (reused) return reused;
      const built = buildRig(body.scene, hairScenes, look.hair === "shoulder", look.hair !== "none");
      armsAtRest(built);
      return built;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [body.scene, hairKey],
  );
  // cat e in scena, scheletul e al nostru; cand iesim, il punem deoparte pentru urmatorul
  useEffect(() => {
    claimRig(poolKey, rig);
    return () => keepRig(poolKey, rig);
  }, [poolKey, rig]);
  const mixer = useMemo(() => new THREE.AnimationMixer(rig.root), [rig]);
  const current = useRef<{ action: Action | null; clip: THREE.AnimationAction | null }>({ action: null, clip: null });
  // schelet nou (alta coafura, alt corp): animatia trebuie pornita din nou pe el
  useLayoutEffect(() => {
    current.current = { action: null, clip: null };
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(rig.root);
    };
  }, [mixer, rig]);
  // pozitia de repaus a bratelor fata de clavicula: umerii lati se calculeaza din ea, nu se aduna de la un cadru la altul
  const armRest = useMemo(() => armsAtRest(rig), [rig]);

  // razele luminii (e luminata ascunzatoarea? te vede?) trec prin oameni: altfel three.js calcula fiecare varf al
  // corpului animat, la fiecare raza, si asta lua aproape o treime din cadru cand cautai cu felinarul
  useLayoutEffect(() => {
    rig.root.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) o.raycast = noRaycast;
    });
  }, [rig]);

  // culori: piele, haine, par, ochi. Inainte de desenare (layout), ca un schelet nou sa nu apara un cadru gol
  useLayoutEffect(() => paint(rig, look), [rig, look]);

  // hainele 3D: din corp, pe acelasi schelet; se refac doar cand se schimba ce porti
  const garmentKey = JSON.stringify([look.garments, look.wear ?? 0, look.skin]);
  useLayoutEffect(() => {
    const body = rig.bodyMesh;
    const [garments, wear, skinTone] = JSON.parse(garmentKey) as [RenderLook["garments"], number, string];
    // haine ramase pe schelet de data trecuta: aceleasi se pun la loc, altele se arunca
    const kept = worn.get(rig);
    if (kept && kept.key !== garmentKey) dropWorn(rig);
    if (!body || !garments.length) return;
    let alive = true;
    let meshes: THREE.SkinnedMesh[] = [];
    const build = (regions: Uint8ClampedArray) => {
      const again = worn.get(rig);
      meshes = again ? again.meshes : garmentMeshes(body, regions, REGION_SIZE, garments, wear, skinTone, look.body);
      worn.set(rig, { key: garmentKey, meshes });
      for (const m of meshes) {
        m.raycast = noRaycast;
        body.parent?.add(m);
      }
      coverBody(rig, meshes);
    };
    // harta regiunilor e de obicei deja incarcata: hainele se pun pe loc
    // (si modelele hainelor care au unul, ca hanoracul)
    const kinds = garments.map((g) => g.kind);
    const regions = readyRegions(look.body);
    // (si celelalte haine cu model, pentru corpul asta: in editor, cand alegi alta, sa nu dispara totul cat se incarca)
    loadGarmentModels(look.body, [...MODELED]).catch(() => {});
    if (regions && garmentModelsReady(look.body, kinds)) build(regions);
    else
      Promise.all([loadRegions(look.body), loadGarmentModels(look.body, kinds)])
        .then(([r]) => alive && build(r))
        .catch(() => {});
    return () => {
      alive = false;
      // raman pe schelet; daca se schimba ce porti (editorul), efectul urmator le arunca si le face din nou
      for (const m of meshes) m.removeFromParent();
      coverBody(rig, []);
    };
  }, [rig, look.body, garmentKey]);
  // (hainele, scheletul si accesoriile la fel: useLayoutEffect, ca sa fie gata la primul cadru al scheletului nou)


  // Paznicul slabanog: brate mai lungi
  useLayoutEffect(() => {
    const k = look.gaunt ? 1.09 : 1;
    for (const name of ["upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r"]) rig.bones.get(name)?.scale.setScalar(k);
  }, [rig, look.gaunt]);

  // ce poarta peste corp: masca, haina, lanterna, ochii care se aprind
  useLayoutEffect(() => {
    const { glowing, remove } = dress(rig, look, flashlight);
    if (eyesRef) eyesRef.current = look.eyes === "red" || look.eyes === "white" ? null : glowing;
    return remove;
  }, [rig, look, flashlight, eyesRef]);

  useFrame((_, delta) => {
    const want = actionRef?.current ?? action;
    const c = current.current;
    if (c.action !== want) {
      const found = anims.animations.find((a) => a.name === CLIP[want]);
      const clip = found && fitClip(found, rest);
      if (clip) {
        const next = mixer.clipAction(clip);
        next.reset();
        if (ONCE.includes(want)) {
          next.setLoop(THREE.LoopOnce, 1);
          next.clampWhenFinished = true;
          // intins de la inceput: sarim direct la final
          if (want === "lying") next.time = clip.duration;
        } else {
          next.setLoop(THREE.LoopRepeat, Infinity);
          next.time = (offset * 0.73) % clip.duration;
        }
        next.play();
        if (c.clip && c.clip !== next) next.crossFadeFrom(c.clip, want === "lying" ? 0 : 0.25, false);
        c.clip = next;
      }
      c.action = want;
    }
    mixer.update(Math.min(delta, 0.1) * speed);
    // constitutia (latimea, talia, membrele mai subtiri): in shader, pe corp, haine si par (vezi shape.ts); se
    // aplica doar pe ce e nou sau cand se schimba
    applyShape(rig.root, { width: look.width, limbs: look.limbs ?? 1, waist: look.waist ?? 1, arms: look.body === "female" ? 1.15 : 1.1 });
    // umerii se latesc impingand bratele in afara de-a lungul claviculei
    // (si la latimea obisnuita: altfel, dupa o silueta cu umeri lati, bratele ar ramane departate)
    const wide = look.shoulders ?? 1;
    for (const name of ["upperarm_l", "upperarm_r"]) rig.bones.get(name)?.position.copy(armRest.get(name)!).multiplyScalar(wide);
    // mainile modelului sunt mari fata de brat (mai ales la femeie, cu bratele subtiri): mai mici, la fel pe toate
    // directiile (degetele vin cu ele), si inca putin la membrele subtiri
    const hand = (look.body === "female" ? 0.84 : 0.92) * Math.sqrt(look.limbs ?? 1);
    for (const name of ["hand_l", "hand_r"]) rig.bones.get(name)?.scale.setScalar(hand);
    // slabanogul isi tine capul aplecat intr-o parte, si gatul inainte
    if (look.gaunt) {
      const head = rig.bones.get("Head");
      const neck = rig.bones.get("neck_01");
      if (head) head.rotation.z += 0.38;
      if (neck) neck.rotation.x += 0.25;
    }
  });

  const s = rig.scale * look.scale;
  return (
    <group ref={ref} position={position} rotation={[0, rotationY, 0]}>
      <primitive object={rig.root} scale={s} />
    </group>
  );
}

// incarca din timp corpurile si animatiile, ca personajele sa apara odata cu scena
// cu tot cu frizuri, sprancene si barba: altfel, cand schimbi coafura in editor, personajul dispare cat se incarca fisierul
export function preloadCharacters() {
  const hair = HAIRS.filter((h): h is Exclude<Hair, "none"> => h !== "none").flatMap((h) => [
    hairUrl(h, "male"),
    hairUrl(h, "female"),
    hairUrl(h, "female", "tee"),
    hairUrl(h, "female", "loose"),
  ]);
  const extras = ["/characters/hair_brows_female.glb", "/characters/hair_brows_regular.glb", "/characters/hair_beard.glb"];
  for (const url of new Set(["/characters/body_male.glb", "/characters/body_female.glb", ANIMS, ...hair, ...extras])) useGLTF.preload(url);
  // si harta pe care se picteaza hainele: fara ea, personajul apare o clipa fara haine
  void loadRegions("male").catch(() => {});
  void loadRegions("female").catch(() => {});
}
