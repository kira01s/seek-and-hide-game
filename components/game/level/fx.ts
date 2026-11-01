import type * as THREE from "three";

// starea animatiilor din fiecare ascunzatoare; scrisa de bucla jocului, citita de piese in useFrame,
// fara sa treaca prin React (se schimba la fiecare cadru)
export type SpotFx = {
  // 0..1, cat de tare se tradeaza cel ascuns (respira, misca, face bule)
  tell: number;
  // 0..1, cat de deschisa e ascunzatoarea (usa dulapului, capacul lazii, perdeaua trasa)
  open: number;
  // unde trebuie sa ajunga `open`; piesele se misca lin spre el
  openTarget: number;
  // in Hide: ascunzatoarea ta se vede cu un contur cat timp alegi
  highlight: boolean;
};

const fx = new Map<string, SpotFx>();
// grupurile 3D ale ascunzatorilor, pentru testul de lumina (ce loveste raza)
export const spotObjects = new Map<string, THREE.Object3D>();

export function fxOf(id: string) {
  let f = fx.get(id);
  if (!f) {
    f = { tell: 0, open: 0, openTarget: 0, highlight: false };
    fx.set(id, f);
  }
  return f;
}

export function resetFx() {
  fx.clear();
}
