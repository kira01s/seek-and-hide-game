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
  if (!target || light.intensity < 1) return false;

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
  target.localToWorld(point.set(0, spot.anchorY, 0));
  toPoint.copy(point).sub(origin);
  const distance = toPoint.length();
  if (distance > (light.distance || 22) || beam.angleTo(toPoint) > light.angle * coneFactor) return false;

  ray.set(origin, toPoint.normalize());
  ray.far = distance + 0.6;
  const first = ray
    .intersectObjects(scene.children, true)
    .find((i) => (i.object as THREE.Mesh).isMesh && isShown(i.object) && !i.object.userData.cover);
  return Boolean(first && isInside(first.object, target));
}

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
  if (light.intensity < 1) return false;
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
