"use client";
// tu, la persoana intai: WASD / sageti ca sa mergi, mouse-ul ca sa te uiti in jur
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { clearLine, collide, level } from "./level/level";
import { footstep, gasp, setListener, setRoomEcho } from "./audio";
import { prefs } from "./prefs";
import { installInput, pollGamepad } from "./input";

export const EYE_HEIGHT = 1.6;
// ghemuit: mai jos, mai incet, aproape fara zgomot
export const CROUCH_HEIGHT = 0.95;
// sub cutie sau patura: aproape de podea
const COVERED_HEIGHT = 0.5;
const RADIUS = 0.3;
const SPEED = 2.6;
const CROUCH_SPEED = 1.2;
const RUN_SPEED = 4.3;
const COVERED_SPEED = 0.6;
const MOUSE_LOOK = 0.0022;
const TOUCH_LOOK = 0.006;
const MAX_PITCH = 1.3;
const PAD_LOOK = 2.6;
// aplecat dupa colt: cat de departe iti scoti capul si cat de mult se inclina camera
const LEAN = 0.38;
const LEAN_ROLL = 0.14;
// cat poti fugi (secunde) si cat iti trebuie sa-ti revii
const SPRINT = 6;
const RECOVER = 9;

// unde esti si incotro te uiti; un singur jucator pe pagina, deci ajunge un obiect comun
export const player = {
  x: 0,
  z: 4.5,
  yaw: 0,
  pitch: -0.05,
  moving: false,
  crouch: false,
  running: false,
  // sub o cutie, o patura sau crengi: ghemuit, incet, fara zgomot
  covered: false,
  // -1 stanga .. 1 dreapta
  lean: 0,
  // suflul pentru fugit (0..1); cand se termina gafai si nu mai poti fugi o vreme
  stamina: 1,
  winded: false,
};
// butoanele de pe telefon scriu aici (-1..1)
export const touchInput = { forward: 0, strafe: 0, run: false };
// tastele de mers tinute apasate
const held = new Set<string>();

export function resetPlayer() {
  const [x, z] = level.map.start;
  Object.assign(player, { x, z, yaw: 0, pitch: -0.05, moving: false, crouch: false, running: false, covered: false, lean: 0, stamina: 1, winded: false });
  Object.assign(touchInput, { forward: 0, strafe: 0, run: false });
}

export function toggleCrouch() {
  if (!player.covered) player.crouch = !player.crouch;
}

// cat de departe se aud pasii tai acum (0 = stai pe loc)
export function footstepRange() {
  if (!player.moving) return 0;
  if (player.covered) return 0.8;
  return player.crouch ? 1.2 : player.running ? 9 : 4.5;
}

// campul vizual din setari
function setFov(cam: THREE.Camera, fov: number) {
  if (!(cam instanceof THREE.PerspectiveCamera) || Math.abs(cam.fov - fov) < 0.01) return;
  cam.fov = fov;
  cam.updateProjectionMatrix();
}

// cat de mare e camera in care esti (pentru ecou): 0 afara .. 1 sala mare
let nextEcho = 0;
function roomSize(x: number, z: number) {
  let best: (typeof level.map.rooms)[number] | null = null;
  let area = Infinity;
  for (const r of level.map.rooms) {
    const [x0, z0, x1, z1] = r.rect;
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    const a = (x1 - x0) * (z1 - z0);
    if (a < area) [best, area] = [r, a];
  }
  if (!best || best.outdoor) return 0.08;
  return Math.min(1, 0.25 + area / 90);
}

export const isTouch = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
// textul potrivit dispozitivului: tastele pe calculator, butoanele de pe ecran pe telefon
export const onTouch = <T,>(keys: T, touch: T): T => (isTouch() ? touch : keys);

// cere mouse-ul pentru scena; browserul poate refuza (ex: imediat dupa Esc), si atunci se mai incearca la urmatorul click
export function requestLock(canvas: HTMLCanvasElement | null | undefined) {
  if (!canvas) return;
  try {
    const pending = canvas.requestPointerLock?.() as Promise<void> | undefined;
    pending?.catch?.(() => {});
  } catch {
    // refuzat: ramane pauza, cu "Click ca sa continui"
  }
}

const KEYS: Record<string, [number, number]> = {
  KeyW: [1, 0],
  ArrowUp: [1, 0],
  KeyS: [-1, 0],
  ArrowDown: [-1, 0],
  KeyA: [0, -1],
  ArrowLeft: [0, -1],
  KeyD: [0, 1],
  ArrowRight: [0, 1],
};

type Props = {
  // false: stai pe loc (ascuns, pauza, sfarsit de runda), dar te poti uita in jur
  canMove: boolean;
  // Shift = fugi (la Seek, Shift e lanterna concentrata)
  canRun?: boolean;
  // cand esti ascuns, camera sta in ascunzatoare
  anchor?: [number, number, number] | null;
  // cu anchor: camera se uita spre punctul asta, nu dupa mouse (camerele de supraveghere)
  look?: [number, number, number] | null;
  onLockChange?: (locked: boolean) => void;
  // altcineva tine camera (spectator dupa ce te-a prins)
  disabled?: boolean;
};

export function FirstPerson({ canMove, canRun = false, anchor, look, onLockChange, disabled = false }: Props) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const nextStep = useRef(0);
  const eye = useRef(EYE_HEIGHT);
  const lean = useRef(0);
  const rested = useRef(0);

  useEffect(() => {
    const canvas = gl.domElement;
    let touchId: number | null = null;
    let last = { x: 0, y: 0 };

    installInput();
    const look = (dx: number, dy: number, k: number) => {
      const p = prefs();
      player.yaw -= dx * k * p.sensitivity;
      player.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, player.pitch - dy * k * p.sensitivity * (p.invertY ? -1 : 1)));
    };
    const down = (e: KeyboardEvent) => {
      if (e.code === "KeyC" && !e.repeat) toggleCrouch();
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") held.add("Shift");
      if (e.code === "KeyZ" || e.code === "KeyX") held.add(e.code);
      if (KEYS[e.code]) {
        held.add(e.code);
        if (e.code.startsWith("Arrow")) e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      held.delete(e.code);
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") held.delete("Shift");
    };
    const blur = () => held.clear();
    const mouse = (e: MouseEvent) => {
      if (document.pointerLockElement === canvas) look(e.movementX, e.movementY, MOUSE_LOOK);
    };
    // click pe scena: prinde mouse-ul (pe calculator)
    const click = () => {
      if (!isTouch() && document.pointerLockElement !== canvas) requestLock(canvas);
    };
    const lockChange = () => onLockChange?.(document.pointerLockElement === canvas);
    // pe telefon: tragi cu degetul pe ecran ca sa te uiti
    const touchDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || touchId !== null) return;
      touchId = e.pointerId;
      last = { x: e.clientX, y: e.clientY };
    };
    const touchMove = (e: PointerEvent) => {
      if (e.pointerId !== touchId) return;
      look(e.clientX - last.x, e.clientY - last.y, TOUCH_LOOK);
      last = { x: e.clientX, y: e.clientY };
    };
    const touchUp = (e: PointerEvent) => {
      if (e.pointerId === touchId) touchId = null;
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    document.addEventListener("mousemove", mouse);
    document.addEventListener("pointerlockchange", lockChange);
    canvas.addEventListener("click", click);
    canvas.addEventListener("pointerdown", touchDown);
    window.addEventListener("pointermove", touchMove);
    window.addEventListener("pointerup", touchUp);
    window.addEventListener("pointercancel", touchUp);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      document.removeEventListener("mousemove", mouse);
      document.removeEventListener("pointerlockchange", lockChange);
      canvas.removeEventListener("click", click);
      canvas.removeEventListener("pointerdown", touchDown);
      window.removeEventListener("pointermove", touchMove);
      window.removeEventListener("pointerup", touchUp);
      window.removeEventListener("pointercancel", touchUp);
      held.clear();
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    };
  }, [gl, onLockChange]);

  useFrame(({ clock, camera: cam }, delta) => {
    if (disabled) return;
    const dt = Math.min(delta, 0.1);
    const gp = pollGamepad();
    const p = prefs();
    let forward = touchInput.forward + gp.forward;
    let strafe = touchInput.strafe + gp.strafe;
    if (gp.lookX || gp.lookY) {
      player.yaw -= gp.lookX * PAD_LOOK * p.sensitivity * dt;
      player.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, player.pitch - gp.lookY * PAD_LOOK * 0.7 * p.sensitivity * (p.invertY ? -1 : 1) * dt));
    }
    forward = Math.max(-1, Math.min(1, forward));
    strafe = Math.max(-1, Math.min(1, strafe));
    setFov(cam, p.fov);
    for (const code of held) {
      if (!KEYS[code]) continue;
      forward += KEYS[code][0];
      strafe += KEYS[code][1];
    }

    // fugi doar in picioare si doar inainte
    player.running = canRun && !player.crouch && !player.winded && forward > 0 && (held.has("Shift") || touchInput.run);
    // suflul: se termina cand fugi, revine cand mergi sau stai
    if (player.running && canMove && !anchor) {
      player.stamina = Math.max(0, player.stamina - dt / SPRINT);
      rested.current = 0;
      if (player.stamina <= 0) {
        player.winded = true;
        player.running = false;
        gasp();
      }
    } else {
      rested.current += dt;
      if (rested.current > 0.8) player.stamina = Math.min(1, player.stamina + dt / RECOVER);
      if (player.winded && player.stamina > 0.35) player.winded = false;
    }
    player.moving = false;
    if (canMove && !anchor && (forward || strafe)) {
      const len = Math.hypot(forward, strafe);
      const f = forward / len;
      const s = strafe / len;
      const speed = player.covered ? COVERED_SPEED : player.crouch ? CROUCH_SPEED : player.running ? RUN_SPEED : SPEED;
      const step = speed * dt;
      const nx = player.x + (-Math.sin(player.yaw) * f + Math.cos(player.yaw) * s) * step;
      const nz = player.z + (-Math.cos(player.yaw) * f - Math.sin(player.yaw) * s) * step;
      [player.x, player.z] = collide(nx, nz, RADIUS);
      player.moving = true;
    }

    const t = clock.elapsedTime;
    // aplecat dupa colt: Z / X, doar cand nu fugi si nu esti ascuns
    const want = anchor || player.running || player.covered ? 0 : (held.has("KeyX") ? 1 : 0) - (held.has("KeyZ") ? 1 : 0);
    lean.current += (want - lean.current) * Math.min(1, dt * 7);
    if (Math.abs(lean.current) < 0.001) lean.current = 0;
    let side = lean.current * LEAN;
    if (side) {
      // capul nu trece prin perete
      const lx = player.x + Math.cos(player.yaw) * side;
      const lz = player.z - Math.sin(player.yaw) * side;
      if (!clearLine(player.x, player.z, lx, lz, 0.12)) side *= 0.25;
    }
    player.lean = side / LEAN;
    if (anchor) camera.position.set(...anchor);
    else {
      // te lasi in jos sau te ridici usor, nu dintr-odata
      const target = player.covered ? COVERED_HEIGHT : player.crouch ? CROUCH_HEIGHT : EYE_HEIGHT;
      eye.current += (target - eye.current) * Math.min(1, dt * 8);
      // pasii: un leganat mic al capului si podeaua care raspunde
      const pace = player.running ? 12 : player.crouch ? 5 : 8;
      const bob = player.moving ? Math.abs(Math.sin(t * pace)) * (player.running ? 0.07 : 0.04) : 0;
      camera.position.set(player.x + Math.cos(player.yaw) * side, eye.current + bob - Math.abs(side) * 0.12, player.z - Math.sin(player.yaw) * side);
      if (player.moving && t > nextStep.current) {
        nextStep.current = t + (player.running ? 0.3 : player.crouch ? 0.8 : 0.5);
        footstep(player.x, player.z, player.running ? 0.16 : player.crouch ? 0.015 : 0.06);
      }
    }
    if (anchor && look) camera.lookAt(...look);
    else camera.rotation.set(player.pitch, player.yaw, anchor ? 0 : -lean.current * LEAN_ROLL, "YXZ");
    if (!anchor && t > nextEcho) {
      nextEcho = t + 0.5;
      const room = level.map.rooms.length ? roomSize(player.x, player.z) : 0;
      setRoomEcho(room);
    }
    // urechile raman la tine, chiar cand te uiti pe o camera de supraveghere
    setListener(look ? player.x : camera.position.x, look ? player.z : camera.position.z, player.yaw);
  });

  return null;
}
