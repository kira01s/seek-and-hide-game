// numele animatiilor din anims.glb pentru fiecare actiune din joc (scheletul personajelor noastre)
import * as THREE from "three";
import type { Action } from "./Character";

export const CLIP: Record<Action, string> = {
  idle: "Idle_Loop",
  walk: "Walk_Loop",
  jog: "Jog_Fwd_Loop",
  sprint: "Sprint_Loop",
  crouch: "Crouch_Idle_Loop",
  crouchWalk: "Crouch_Fwd_Loop",
  torch: "Idle_Torch_Loop",
  swim: "Swim_Idle_Loop",
  lying: "Death01",
  dead: "Death01",
  hit: "Hit_Chest",
  talk: "Idle_Talking_Loop",
  dance: "Dance_Loop",
  interact: "Interact",
};
// o singura data, si raman asa
export const ONCE: Action[] = ["lying", "dead", "hit", "interact"];

// animatiile au fost facute pe un alt schelet decat corpurile noastre: pe langa rotatii, fiecare cadru muta si
// incheieturile la distantele scheletului aceluia (umarul femeii, de ex., cu ~8 cm mai departe de gat, gatul mai scurt),
// iar corpul se intindea si se turtea dupa ele. Din animatie pastram doar rotatiile si miscarea bazinului (cat urca si
// coboara, cat se leagana), aceasta la lungimea picioarelor corpului; oasele raman la distantele corpului.
// rest: pozitiile oaselor in poza de baza a modelului (inainte de orice animatie)
const fitted = new WeakMap<THREE.AnimationClip, Map<string, THREE.AnimationClip>>();
const legOf = (pos: (name: string) => number | undefined) => (pos("calf_l") ?? 0) + (pos("foot_l") ?? 0);

export function restOf(scene: THREE.Object3D) {
  const rest = new Map<string, THREE.Vector3>();
  scene.traverse((o) => {
    if ((o as THREE.Bone).isBone) rest.set(o.name, o.position.clone());
  });
  return rest;
}

export function fitClip(clip: THREE.AnimationClip, rest: Map<string, THREE.Vector3>) {
  const key = ["calf_l", "foot_l"].map((n) => rest.get(n)?.y.toFixed(4)).join("|");
  let byRig = fitted.get(clip);
  if (!byRig) fitted.set(clip, (byRig = new Map()));
  const hit = byRig.get(key);
  if (hit) return hit;
  const first = (name: string) => {
    const t = clip.tracks.find((x) => x.name === `${name}.position`);
    return t ? t.values[1] : undefined;
  };
  const animLeg = legOf(first);
  const bodyLeg = legOf((n) => rest.get(n)?.y);
  const k = animLeg > 0 && bodyLeg > 0 ? bodyLeg / animLeg : 1;
  const tracks = clip.tracks.flatMap((t) => {
    if (!t.name.endsWith(".position")) return [t];
    const bone = t.name.slice(0, -".position".length);
    if (bone === "root") return [t];
    if (bone !== "pelvis") return [];
    const c = t.clone();
    for (let i = 0; i < c.values.length; i++) c.values[i] *= k;
    return [c];
  });
  const out = new THREE.AnimationClip(clip.name, clip.duration, tracks, clip.blendMode);
  byRig.set(key, out);
  return out;
}
