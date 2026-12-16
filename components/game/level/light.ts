import * as THREE from "three";
import { spotObjects } from "./fx";
import { KIND } from "./kinds";
import { spotById } from "./level";

// obiecte de lucru refolosite la fiecare cadru, ca sa nu alocam in bucla de randare
const ray = new THREE.Raycaster();
// o raza fara camera nu poate lovi sprite-uri (stralucirile): three arunca eroare, la fiecare cadru. Cu o camera oarecare
// nu mai arunca; oricum, mai jos conteaza doar mesh-urile
ray.camera = new THREE.PerspectiveCamera();
const beam = new THREE.Vector3();
const toPoint = new THREE.Vector3();
const point = new THREE.Vector3();
const origin = new THREE.Vector3();
const aim = new THREE.Vector3();
const seenFrom = new THREE.Vector3();

// sub atat, lanterna e stinsa (sau bateria s-a terminat). Nu 1: lanterna din mana se estompeaza cand esti lipit
// de ceva solid (langa cada, sub 1), iar ce luminai de aproape iesea "prea intuneric"
const OFF = 0.05;

function isInside(object: THREE.Object3D, parent: THREE.Object3D) {
  for (let o: THREE.Object3D | null = object; o; o = o.parent) if (o === parent) return true;
  return false;
}

function isShown(object: THREE.Object3D) {
  for (let o: THREE.Object3D | null = object; o; o = o.parent) if (!o.visible) return false;
  return true;
}

// e ascunzatoarea in conul lanternei, destul de aproape, si fara nimic intre ea si lumina?
export function spotIsLit(light: THREE.SpotLight, spotId: string, scene: THREE.Scene, coneFactor = 0.85) {
  const target = spotObjects.get(spotId);
  if (!target || light.intensity < OFF) return false;

  light.getWorldPosition(origin);
  light.target.getWorldPosition(aim);
  beam.copy(aim).sub(origin).normalize();

  const spot = spotById(spotId);
  // unele ascunzatori se vad doar dintr-o parte: in scorbura te vede doar cine se uita in ea,
  // dupa copac doar cine da ocol
  const side = KIND[spot.kind].litFrom;
  if (side) {
    target.worldToLocal(seenFrom.copy(origin));
    if (side === "front" && seenFrom.z < 0.8) return false;
    if (side === "around" && seenFrom.z > 0.2) return false;
  }
  // unde bate chiar mijlocul fasciculului: aplecat peste cada, lanterna bate aproape drept in jos, in partea ei
  // dinspre tine, iar toate punctele de mai jos raman in afara conului
  if (beamHit(origin, beam, light.distance || 22, scene) === target) return true;

  // mijlocul, si cate un punct spre fiecare capat: de aproape (aplecat peste cada, cu privirea in jos) mijlocul
  // iese din con, desi lumina bate in ascunzatoare si o ai sub tinta. Raza se trage doar pentru punctele din con
  const { size } = KIND[spot.kind].hitbox;
  const ax = size[0] * 0.3;
  const az = size[2] * 0.3;
  for (const [px, pz] of SAMPLES) {
    target.localToWorld(point.set(px * ax, spot.anchorY, pz * az));
    toPoint.copy(point).sub(origin);
    const distance = toPoint.length();
    if (distance > (light.distance || 22) || beam.angleTo(toPoint) > light.angle * coneFactor) continue;

    ray.set(origin, toPoint.normalize());
    ray.far = distance + 0.6;
    const first = ray
      .intersectObjects(scene.children, true)
      .find((i) => (i.object as THREE.Mesh).isMesh && isShown(i.object) && !i.object.userData.cover);
    if (first && isInside(first.object, target)) return true;
  }
  return false;
}

// ascunzatoarea in care intra primul mijlocul fasciculului (sau null). O singura raza pe cadru: toate
// ascunzatorile se verifica la rand cu aceeasi lanterna, din acelasi loc
const lastBeam = { origin: new THREE.Vector3(NaN, 0, 0), dir: new THREE.Vector3(), at: 0, hit: null as THREE.Object3D | null };
function beamHit(from: THREE.Vector3, dir: THREE.Vector3, far: number, scene: THREE.Scene) {
  const now = performance.now();
  // si dupa 50 ms din nou, chiar daca stai pe loc: intre timp se poate deschide un capac
  if (now - lastBeam.at < 50 && lastBeam.origin.equals(from) && lastBeam.dir.equals(dir)) return lastBeam.hit;
  lastBeam.at = now;
  lastBeam.origin.copy(from);
  lastBeam.dir.copy(dir);
  ray.set(from, dir);
  ray.far = far;
  const first = ray
    .intersectObjects(scene.children, true)
    .find((i) => (i.object as THREE.Mesh).isMesh && isShown(i.object) && !i.object.userData.cover);
  lastBeam.hit = null;
  if (first) for (const g of spotObjects.values()) if (isInside(first.object, g)) lastBeam.hit = g;
  return lastBeam.hit;
}

const SAMPLES: [number, number][] = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const center = new THREE.Vector2(0, 0);

// ce ascunzatoare ai in fata, in centrul privirii, si cat de departe e
export function spotInView(camera: THREE.Camera): { id: string; distance: number } | null {
  ray.setFromCamera(center, camera);
  ray.far = 30;
  const hit = ray.intersectObjects([...spotObjects.values()], true).find((i) => i.object.userData.spot);
  return hit ? { id: hit.object.userData.spot as string, distance: hit.distance } : null;
}

// un punct oarecare (tu, pe hol) e in lumina? ca la ascunzatori, dar fara tinta
export function pointIsLit(light: THREE.SpotLight, target: THREE.Vector3, scene: THREE.Scene) {
  if (light.intensity < OFF) return false;
  light.getWorldPosition(origin);
  light.target.getWorldPosition(aim);
  beam.copy(aim).sub(origin).normalize();
  toPoint.copy(target).sub(origin);
  const distance = toPoint.length();
  if (distance > (light.distance || 22) || beam.angleTo(toPoint) > light.angle * 0.9) return false;

  ray.set(origin, toPoint.normalize());
  ray.far = distance;
  const blocked = ray
    .intersectObjects(scene.children, true)
    // ce porti peste tine (cutia, patura) nu te acopera de lumina: o lumineaza pe ea
    .some((i) => (i.object as THREE.Mesh).isMesh && isShown(i.object) && !i.object.userData.cover && i.distance < distance - 0.3);
  return !blocked;
}
