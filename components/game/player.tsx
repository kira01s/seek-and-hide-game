"use client";
// tu, la persoana intai: WASD / sageti ca sa mergi, mouse-ul ca sa te uiti in jur
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { collide, level } from "./level/level";
import { setListener, thud } from "./audio";

export const EYE_HEIGHT = 1.6;
// ghemuit: mai jos, mai incet, aproape fara zgomot
export const CROUCH_HEIGHT = 0.95;
// sub cutie sau patura: aproape de podea
const COVERED_HEIGHT = 0.5;
const RADIUS = 0.3;
const SPEED = 2.2;
const CROUCH_SPEED = 1;
const RUN_SPEED = 3.8;
const COVERED_SPEED = 0.6;
const MOUSE_LOOK = 0.0022;
const TOUCH_LOOK = 0.006;
const MAX_PITCH = 1.3;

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
};
// butoanele de pe telefon scriu aici (-1..1)
export const touchInput = { forward: 0, strafe: 0, run: false };
// tastele de mers tinute apasate
const held = new Set<string>();

export function resetPlayer() {
  const [x, z] = level.map.start;
  Object.assign(player, { x, z, yaw: 0, pitch: -0.05, moving: false, crouch: false, running: false, covered: false });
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

export const isTouch = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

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
  onLockChange?: (locked: boolean) => void;
};

export function FirstPerson({ canMove, canRun = false, anchor, onLockChange }: Props) {
  const { camera, gl } = useThree();
  const nextStep = useRef(0);
  const eye = useRef(EYE_HEIGHT);

  useEffect(() => {
    const canvas = gl.domElement;
    let touchId: number | null = null;
    let last = { x: 0, y: 0 };

    const look = (dx: number, dy: number, k: number) => {
      player.yaw -= dx * k;
      player.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, player.pitch - dy * k));
    };
    const down = (e: KeyboardEvent) => {
      if (e.code === "KeyC" && !e.repeat) toggleCrouch();
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") held.add("Shift");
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

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    let forward = touchInput.forward;
    let strafe = touchInput.strafe;
    for (const code of held) {
      if (!KEYS[code]) continue;
      forward += KEYS[code][0];
      strafe += KEYS[code][1];
    }

    // fugi doar in picioare si doar inainte
    player.running = canRun && !player.crouch && forward > 0 && (held.has("Shift") || touchInput.run);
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
    if (anchor) camera.position.set(...anchor);
    else {
      // te lasi in jos sau te ridici usor, nu dintr-odata
      const target = player.covered ? COVERED_HEIGHT : player.crouch ? CROUCH_HEIGHT : EYE_HEIGHT;
      eye.current += (target - eye.current) * Math.min(1, dt * 8);
      // pasii: un leganat mic al capului si podeaua care raspunde
      const pace = player.running ? 12 : player.crouch ? 5 : 8;
      const bob = player.moving ? Math.abs(Math.sin(t * pace)) * (player.running ? 0.07 : 0.04) : 0;
      camera.position.set(player.x, eye.current + bob, player.z);
      if (player.moving && t > nextStep.current) {
        nextStep.current = t + (player.running ? 0.3 : player.crouch ? 0.8 : 0.5);
        thud(player.x, player.z, player.running ? 0.16 : player.crouch ? 0.015 : 0.06);
      }
    }
    camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");
    setListener(camera.position.x, camera.position.z, player.yaw);
  });

  return null;
}
