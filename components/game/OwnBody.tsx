"use client";
// corpul tau, la persoana intai: cand te uiti in jos iti vezi pieptul, bratele si picioarele (cum te-ai imbracat,
// sau copilul in pielea caruia esti, fara cont). Capul nu se deseneaza (camera e in el), iar corpul nu face umbra:
// fara cap, umbra ar arata un om fara cap
import { Suspense, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Character, type Action } from "./character/Character";
import type { RenderLook } from "./character/look";
import { EYE_HEIGHT, player } from "./player";
import { newWarm, warmHidden } from "./warm";

const spot = new THREE.Vector3();
const noRaycast = () => {};

// cat de in spatele ochilor sta corpul: privind inainte, camera ramane in fata gatului (sa nu vezi umerii pe dinauntru);
// privind in jos, corpul vine sub tine (ca in realitate, cand te apleci sa te uiti la picioare)
const BEHIND = 0.22;
const BEHIND_DOWN = 0.16;

// lantern: Paznicul isi tine felinarul in mana (lumina vine tot din ochi, ca sa bata unde te uiti)
export default function OwnBody({ look, show, lantern = false }: { look: RenderLook; show: boolean; lantern?: boolean }) {
  const group = useRef<THREE.Group>(null);
  const action = useRef<Action>("idle");
  const head = useRef<THREE.Object3D | null>(null);
  // inainte de start corpul e ascuns; il urcam pe placa video de pe acum (vezi warm.ts)
  const warm = useRef(newWarm());

  // dupa animatie (prioritatea 0), inainte de desenare (efectele, la 1)
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    if (!show) {
      warmHidden(g, warm.current);
      return;
    }
    g.visible = true;
    const down = THREE.MathUtils.clamp((-player.pitch - 0.25) / 0.9, 0, 1);
    const behind = THREE.MathUtils.lerp(BEHIND, BEHIND_DOWN, down);
    g.position.set(player.x + Math.sin(player.yaw) * behind, 0, player.z + Math.cos(player.yaw) * behind);
    g.rotation.y = player.yaw + Math.PI;
    action.current =
      player.covered || player.crouch ? (player.moving ? "crouchWalk" : "crouch") : player.moving ? (player.running ? "sprint" : "walk") : lantern ? "torch" : "idle";
    // osul capului (si tot ce sta pe el: par, masca) se strange intr-un punct; il cautam din nou daca s-a schimbat scheletul
    if (!head.current || !isInside(head.current, g)) {
      head.current = findHead(g);
      // ochii tai (camera) sunt la aceeasi inaltime pentru oricine: corpul se potriveste dupa ei, ca un om inalt
      // sa nu-si vada umerii pe dinauntru, iar unul scund sa nu aiba gatul lung pana la camera
      if (head.current) {
        g.scale.setScalar(1);
        g.updateMatrixWorld(true);
        const y = head.current.getWorldPosition(spot).y;
        if (y > 0.5) g.scale.setScalar(THREE.MathUtils.clamp((EYE_HEIGHT - 0.1) / y, 0.75, 1.35));
      }
    }
    head.current?.scale.setScalar(0.001);
    // hainele se adauga mai tarziu (dupa ce se incarca harta lor): nici ele nu fac umbra. Si nimic de pe tine nu
    // opreste razele (e luminata ascunzatoarea? te vede?): felinarul din mana ar fi "acoperit" tot ce e in fata ta
    g.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      o.castShadow = false;
      o.raycast = noRaycast;
    });
  }, 0.25);

  return (
    <group ref={group} visible={false} name="own-body">
      <Suspense fallback={null}>
        <Character look={look} actionRef={action} flashlight={lantern} />
      </Suspense>
    </group>
  );
}

// "Head" la personajele din editor, "mixamorig:Head" / "head" la modelele gata facute
function findHead(root: THREE.Object3D) {
  let found: THREE.Object3D | null = null;
  root.traverse((o) => {
    if (!found && (o as THREE.Bone).isBone && /(^|[:_ ])head$/i.test(o.name)) found = o;
  });
  return found as THREE.Object3D | null;
}

function isInside(o: THREE.Object3D, root: THREE.Object3D) {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === root) return true;
  return false;
}
