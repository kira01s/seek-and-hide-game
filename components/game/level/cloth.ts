// forme moi, facute din calcul: cearsaf aruncat peste ceva, perdea plisata, panza care atarna, cada cu margini rotunde
// (cutiile drepte de dinainte aratau a carton, nu a material)
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// zgomot mic si repetabil, ca faldurile sa nu fie toate la fel
const wave = (a: number, seed: number) => Math.sin(a * 7 + seed) * 0.6 + Math.sin(a * 13 + seed * 2.1) * 0.3 + Math.sin(a * 23 + seed * 0.7) * 0.1;

// cearsaf aruncat peste un fotoliu (sau peste cineva ghemuit): rotund sus, cade aproape drept si se intinde pe podea, cu falduri spre poale
export function sheetGeometry(width: number, depth: number, height: number, seed = 0) {
  const rows = 28;
  const profile: THREE.Vector2[] = [];
  for (let i = rows; i >= 0; i--) {
    // t: 0 sus, 1 jos
    const t = i / rows;
    // sus: o cupola turtita (ca peste spatarul si bratele unui fotoliu), nu un varf
    const u = Math.min(1, t / 0.3);
    const r = t < 0.3 ? (1 - (1 - u) ** 3) ** (1 / 3) * 0.9 : 0.9 + (t - 0.3) * 0.16 + Math.max(0, (t - 0.86) / 0.14) ** 2 * 0.1;
    profile.push(new THREE.Vector2(Math.max(0.002, r), height * (1 - t)));
  }
  const geo = new THREE.LatheGeometry(profile, 56);
  // cusatura (unde se intalneste forma cu ea insasi) ajunge in spate, spre perete
  geo.rotateY(Math.PI);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const sx = width / 2 / 1.08;
  const sz = depth / 2 / 1.08;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const t = 1 - v.y / height;
    const a = Math.atan2(v.z, v.x);
    // sectiunea: mai mult patrata decat rotunda (dedesubt e un fotoliu, nu un butoi)
    const square = 1 / (Math.abs(Math.cos(a)) ** 3.5 + Math.abs(Math.sin(a)) ** 3.5) ** (1 / 3.5);
    // faldurile cresc spre poale; sus, materialul e intins
    const fold = 1 + wave(a, seed) * 0.11 * Math.max(0, t - 0.2);
    // spatarul (in spate) ridica panza; in fata cade mai jos, peste perna
    // (o inclinare dupa z, nu dupa unghi: langa varf unghiul sare, iar forma s-ar fi indoit acolo)
    const r = Math.hypot(v.x, v.z);
    const y = v.y - v.z * height * 0.16 * (1 - t) ** 2 + Math.sin(a * 2 + seed) * 0.02 * r * (1 - t);
    pos.setXYZ(i, v.x * sx * fold * square, Math.max(0, y), v.z * sz * fold * square);
  }
  // fara cusatura: marginile formei se lipesc, iar textura se intinde din fata, nu de jur imprejur
  geo.deleteAttribute("uv");
  const smooth = mergeVertices(geo, 1e-4);
  const p = smooth.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) * 0.8 + p.getZ(i) * 0.6;
    uv[i * 2 + 1] = p.getY(i);
  }
  smooth.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  smooth.computeVertexNormals();
  geo.dispose();
  return smooth;
}

// o panza care atarna (marginea fetei de masa, cuvertura): valuri care se adancesc spre poale
export function drapeGeometry(width: number, drop: number, seed = 0, folds = Math.max(3, Math.round(width * 4))) {
  const geo = new THREE.PlaneGeometry(width, drop, Math.max(16, Math.round(width * 28)), 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // k: 0 sus (prinsa), 1 jos (libera)
    // (limitat: la marginea de sus iese uneori un -0.0000001, si o putere cu virgula din el da NaN)
    const k = THREE.MathUtils.clamp((drop / 2 - y) / drop, 0, 1);
    const u = x / width + 0.5;
    const z = (Math.sin(u * Math.PI * 2 * folds + seed) * 0.022 + Math.sin(u * Math.PI * 2 * folds * 2.3 + seed * 3) * 0.006) * k ** 1.4;
    pos.setXYZ(i, x * (1 + 0.025 * k), y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// un pliu de perdea: o jumatate de val, nu o scandura dreapta
export function pleatGeometry(width: number, height: number, depth = width * 0.32) {
  const geo = new THREE.PlaneGeometry(width, height, 10, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / width + 0.5;
    pos.setZ(i, Math.sin(u * Math.PI) * depth);
  }
  geo.computeVertexNormals();
  return geo;
}

// dreptunghi cu colturi rotunde, pentru cada
function rounded<P extends THREE.Path>(shape: P, w: number, d: number, r: number): P {
  const x = -w / 2;
  const y = -d / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x + w, y + d - r);
  shape.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2, false);
  shape.lineTo(x + r, y + d);
  shape.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

// peretii cazii: o rama rotunjita, groasa, cu buza tesita; culcata pe podea (inaltimea pe Y)
export function tubGeometry(width: number, length: number, height: number, wall = 0.06) {
  const outer = rounded(new THREE.Shape(), width, length, Math.min(width, length) * 0.42);
  outer.holes.push(rounded(new THREE.Path(), width - wall * 2, length - wall * 2, Math.min(width, length) * 0.42 - wall));
  const geo = new THREE.ExtrudeGeometry(outer, { depth: height, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 3, curveSegments: 18 });
  // extrudarea merge pe Z: o ridicam in picioare
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// fundul cazii, aceeasi forma rotunjita
export function tubFloorGeometry(width: number, length: number) {
  const geo = new THREE.ShapeGeometry(rounded(new THREE.Shape(), width, length, Math.min(width, length) * 0.42), 18);
  geo.rotateX(-Math.PI / 2);
  return geo;
}
