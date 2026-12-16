// un obiect ascuns (visible = false) nu ajunge pe placa video pana nu apare: geometria, texturile si oasele se urca
// atunci, toate deodata, si cadrul acela sta pe loc (un personaj care iese din ascunzatoare, corpul tau la start).
// Cat sta ascuns, il desenam totusi cateva cadre, sub podea si fara sa fie decupat de camera, de fiecare data cand
// i se mai adauga o piesa (hainele se incarca pe rand)
import type * as THREE from "three";

export type Warm = { sig: number; frames: number };
export const newWarm = (): Warm => ({ sig: -1, frames: 0 });

// apelat in fiecare cadru cat obiectul ar trebui sa fie ascuns; true = acum il desenam (sub podea)
export function warmHidden(g: THREE.Object3D, w: Warm): boolean {
  let sig = 0;
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) sig++;
  });
  if (sig !== w.sig) {
    w.sig = sig;
    w.frames = 2;
  }
  const warming = w.frames > 0;
  if (warming) w.frames--;
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.frustumCulled = !warming;
  });
  g.visible = warming;
  if (warming) g.position.set(0, -60, 0);
  return warming;
}
