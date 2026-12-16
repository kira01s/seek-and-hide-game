// constitutia (corp mai lat sau mai slab, talie, membre subtiri) fara sa scalam oase. Scalate, oasele isi dau scara
// mai departe celor de sub ele, iar cand incheietura se indoaie (genunchiul, cotul, spatele) gamba, antebratul sau
// pieptul se strambau; scalat tot personajul doar pe latime, bratul ridicat in fata se scurta. Aici fiecare punct al
// corpului (si al hainelor, al parului lung) se apropie sau se departeaza de axa osului de care tine, inainte de
// animatie, in shader: incheieturile raman pe loc, iar ce se misca e doar grosimea
import * as THREE from "three";

export const SHAPE_BONES = 80;

// arms: cat de groase sunt bratele fata de picioare (la femeie, bratele modelului sunt foarte subtiri)
export type Shape = { width: number; limbs: number; waist: number; arms?: number };

const TORSO = new Set(["pelvis", "spine_02", "spine_03", "clavicle_l", "clavicle_r"]);
const ARMS = new Set(["upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r"]);
const LIMBS = new Set(["thigh_l", "thigh_r", "calf_l", "calf_r"]);

function factor(bone: string, s: Shape) {
  if (bone === "spine_01") return s.width * s.waist;
  if (TORSO.has(bone)) return s.width;
  if (ARMS.has(bone)) return s.width * s.limbs * (s.arms ?? 1);
  if (LIMBS.has(bone)) return s.width * s.limbs;
  return 1;
}

const CHUNK = `
#ifdef USE_SKINNING
{
  vec3 shapeMove = vec3(0.0);
  for (int k = 0; k < 4; k++) {
    int b = int(skinIndex[k] + 0.5);
    if (b >= ${SHAPE_BONES}) continue;
    vec4 ap = shapeP[b];
    vec3 r = transformed - ap.xyz;
    r -= shapeD[b] * dot(r, shapeD[b]);
    shapeMove += skinWeight[k] * (ap.w - 1.0) * r;
  }
  transformed += shapeMove;
}
#endif
`;

type ShapeUniforms = { shapeP: { value: THREE.Vector4[] }; shapeD: { value: THREE.Vector3[] }; key: string };

// dupa celelalte modificari ale materialului (le pastreaza pe ale lui si cheia lui de program)
function withShape(m: THREE.Material): ShapeUniforms {
  const had = m.userData.shape as ShapeUniforms | undefined;
  if (had) return had;
  const u: ShapeUniforms = {
    shapeP: { value: Array.from({ length: SHAPE_BONES }, () => new THREE.Vector4(0, 0, 0, 1)) },
    shapeD: { value: Array.from({ length: SHAPE_BONES }, () => new THREE.Vector3(0, 1, 0)) },
    key: "",
  };
  m.userData.shape = u;
  const prev = m.onBeforeCompile;
  const prevKey = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    prev.call(m, shader, renderer);
    shader.uniforms.shapeP = u.shapeP;
    shader.uniforms.shapeD = u.shapeD;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nuniform vec4 shapeP[${SHAPE_BONES}];\nuniform vec3 shapeD[${SHAPE_BONES}];`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${CHUNK}`);
  };
  m.customProgramCacheKey = () => `${prevKey}|shape`;
  m.needsUpdate = true;
  return u;
}

const bind = new THREE.Matrix4();
const rot = new THREE.Matrix4();
const p = new THREE.Vector3();
const d = new THREE.Vector3();

// pentru fiecare os: unde e si in ce directie merge (in poza de legare a mesh-ului), si cat de gros devine ce tine de el
function fill(mesh: THREE.SkinnedMesh, u: ShapeUniforms, s: Shape) {
  const bones = mesh.skeleton.bones;
  for (let i = 0; i < Math.min(bones.length, SHAPE_BONES); i++) {
    bind.copy(mesh.skeleton.boneInverses[i]).invert().premultiply(mesh.bindMatrixInverse);
    p.setFromMatrixPosition(bind);
    rot.extractRotation(bind);
    d.set(0, 1, 0).applyMatrix4(rot).normalize();
    u.shapeP.value[i].set(p.x, p.y, p.z, factor(bones[i].name, s));
    u.shapeD.value[i].copy(d);
  }
}

// pe tot ce e legat de schelet (corpul, hainele, parul); se poate chema la fiecare cadru: face ceva doar pentru
// mesh-urile noi sau cand se schimba constitutia
export function applyShape(root: THREE.Object3D, s: Shape) {
  const key = `${s.width}|${s.limbs}|${s.waist}|${s.arms ?? 1}`;
  root.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh || !mesh.skeleton) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const full = `${key}|${mats.map((m) => m.uuid).join(",")}`;
    if (mesh.userData.shapeKey === full) return;
    mesh.userData.shapeKey = full;
    for (const m of mats) fill(mesh, withShape(m), s);
  });
}
