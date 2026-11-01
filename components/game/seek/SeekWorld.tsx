"use client";
import { useCallback, useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Dust, Flashlight, type FlashlightMode } from "../world";
import LevelView from "../level/LevelView";
import { fxOf } from "../level/fx";
import { KIND, isWater, spotSound } from "../level/kinds";
import { BOT_NAMES, SPOTS, clearLine, entryPoint, level, roomAt, spotById } from "../level/level";
import { pointIsLit, spotInView, spotIsLit } from "../level/light";
import type { Spot } from "../level/types";
import { Walkers, startWalk, stepWalk, type Walk } from "../level/walk";
import { FirstPerson, isTouch, player } from "../player";
import { gasp, sting, thud } from "../audio";
import { occupantAt, useSeekStore } from "./store";

// cat numeri cu ochii inchisi, cat se ascund ei
export const COUNT = 20;
// cat tine bateria la consum normal, in secunde
export const DURATION = 120;
// lanterna concentrata consuma de atatea ori mai mult
const FOCUS_DRAIN = 2.5;
// o verificare gresita costa atat din baterie
const MISS_COST = 0.06;
// cat sta un bot in intuneric pana se muta (secunde, aleator intre)
const MOVE_DELAY: [number, number] = [8, 13];
// de cat de aproape poti verifica o ascunzatoare
const REACH = 2.6;
// cat de aproape trebuie sa ajunga un bot ca sa te atinga
const TOUCH_RANGE = 2;
// cat de repede merg: la numaratoare se grabesc, in joc se furiseaza
const HIDE_SPEED = 1.5;
const SNEAK_SPEED = 1.3;
// de la cat de departe ii vezi in lumina cand se muta
const SPOT_RANGE = 7;
// cat de departe se muta dintr-o data
const HOP = 7;

const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);
const distanceToYou = (spot: Spot) => Math.hypot(spot.position[0] - player.x, spot.position[2] - player.z);

// dark: cat a stat neluminat; wet: cat a stat sub apa
type BotMind = { dark: number; delay: number; wet: number };

const body = new THREE.Vector3();

// o ascunzatoare libera pentru cine vine, cat mai departe in casa
function freeSpot(taken: Set<string | null>, min = 0, near?: [number, number]) {
  const options = SPOTS.filter((s) => !taken.has(s.id) && s.rank >= min && fxOf(s.id).openTarget === 0);
  if (near) options.sort((a, b) => dist(a, near) - dist(b, near));
  else options.sort(() => Math.random() - 0.5);
  return options[0] ?? null;
}
const dist = (s: Spot, [x, z]: [number, number]) => Math.hypot(s.position[0] - x, s.position[2] - z);

export default function SeekWorld() {
  const light = useRef<THREE.SpotLight>(null);
  const power = useRef(1);
  const mode = useRef<FlashlightMode>({ on: true, focus: false });
  const played = useRef(0);
  const lit = useRef(new Set<string>());
  const minds = useRef(new Map<string, BotMind>());
  const closeAt = useRef(new Map<string, number>());
  const lastCheck = useRef(0);
  const counted = useRef(0);
  // cine e pe drum
  const walks = useRef(new Map<string, Walk>());

  const { scene, camera, gl } = useThree();
  const players = useSeekStore((s) => s.players);
  const phase = useSeekStore((s) => s.phase);
  const paused = useSeekStore((s) => s.paused);
  const setPaused = useSeekStore((s) => s.setPaused);
  const theme = level.map.theme;

  // ajunge in fata ascunzatorii: intra, daca nu i-a luat-o altcineva intre timp
  function arrive(name: string, w: Walk) {
    const game = useSeekStore.getState();
    const taken = new Set([...game.players.map((p) => p.spot), ...[...walks.current.values()].map((x) => x.to)]);
    taken.delete(w.to);
    walks.current.delete(name);
    if (!game.players.some((p) => p.spot === w.to) && fxOf(w.to).openTarget === 0) return game.move(name, w.to);
    const other = freeSpot(taken, 0, [w.x, w.z]);
    if (other) walks.current.set(name, startWalk(w.x, w.z, other, { loud: w.loud }));
  }

  // iese din ascunzatoare si se furiseaza pana la alta
  function leave(name: string, from: Spot, to: Spot) {
    const game = useSeekStore.getState();
    fxOf(from.id).tell = 0;
    game.move(name, null);
    spotSound(from.kind, from.position[0], from.position[2], 0.6);
    const [ex, ez] = entryPoint(from);
    walks.current.set(name, startWalk(ex, ez, to, { loud: 0.09 }));
  }

  useFrame(({ clock }, delta) => {
    const game = useSeekStore.getState();
    const l = light.current;
    // cat numeri, lanterna e stinsa
    mode.current = game.phase === "prep" ? { on: false, focus: false } : game.light;
    if ((game.phase !== "playing" && game.phase !== "prep") || game.paused || !l) return;

    // dupa un tab ascuns, delta poate fi urias; nu vrem sa sara bateria dintr-odata
    const dt = Math.min(delta, 0.1);
    const t = clock.elapsedTime;
    game.setRoom(roomAt(player.x, player.z)?.name ?? "");

    // ---- numaratoarea: tu stai cu fata la usa, ei se duc sa se ascunda ----
    if (game.phase === "prep") {
      if (counted.current === 0) {
        const claimed = new Set<string | null>();
        const [sx, sz] = level.map.start;
        BOT_NAMES.forEach((name, i) => {
          const to = freeSpot(claimed, 2)!;
          claimed.add(to.id);
          // pleaca pe rand, din spatele tau
          walks.current.set(name, startWalk(sx - 0.6 + i * 0.6, sz - 0.6, to, { wait: i * 2.2 + Math.random(), loud: 0.16 }));
        });
      }
      counted.current += dt;
      for (const [name, w] of walks.current) if (stepWalk(w, dt, HIDE_SPEED, t)) arrive(name, w);
      game.setCount(Math.max(0, Math.ceil(COUNT - counted.current)));
      if (counted.current < COUNT) return;
      // gata: cine n-a ajuns, intra pe loc unde voia
      for (const [name, w] of walks.current) {
        walks.current.delete(name);
        useSeekStore.getState().move(name, w.to);
      }
      return game.go();
    }

    const { on, focus } = game.light;
    played.current += dt * (on ? (focus ? FOCUS_DRAIN : 1) : 0);
    const charge = Math.max(0, 1 - played.current / DURATION);
    power.current = charge;
    game.setBattery(Math.ceil(charge * 100));
    if (charge <= 0) return game.lose("battery");

    lit.current.clear();
    for (const spot of SPOTS) if (spotIsLit(l, spot.id, scene)) lit.current.add(spot.id);

    // ce ai in fata: aproape = poti verifica
    const view = spotInView(camera);
    game.setPrompt(
      view && view.distance <= REACH
        ? `${isTouch() ? "Atinge" : "Click"} · verifică ${spotById(view.id).name.toLowerCase()}`
        : null,
    );

    // cine e in lumina incepe sa se tradeze; lanterna concentrata scoate detaliile mai repede
    for (const spot of SPOTS) {
      const f = fxOf(spot.id);
      const occupant = occupantAt(game.players, spot.id);
      const hidden = occupant?.caught === false;
      // sub apa, aerul se termina: bulele urca singure, si mai tare spre final
      const wet = occupant ? (minds.current.get(occupant.name)?.wet ?? 0) : 0;
      const gasping = hidden && isWater(spot.kind) && wet > KIND[spot.kind].air! * 0.6;
      f.tell =
        hidden && (lit.current.has(spot.id) || gasping)
          ? Math.min(1, f.tell + dt * (focus ? 1.3 : 0.6))
          : Math.max(0, f.tell - dt * 1.5);
    }

    // ascunzatorile verificate si goale se inchid la loc
    const now = performance.now();
    for (const [id, at] of closeAt.current) {
      if (now < at) continue;
      fxOf(id).openTarget = 0;
      closeAt.current.delete(id);
    }

    // ---- cine se muta: il auzi, si daca-l prinzi in lumina, e al tau ----
    for (const [name, w] of walks.current) {
      body.set(w.x, 0.75, w.z);
      const gap = Math.hypot(w.x - player.x, w.z - player.z);
      if (on && gap < SPOT_RANGE && pointIsLit(l, body, scene)) {
        walks.current.delete(name);
        sting();
        game.catchInHall(name, roomAt(w.x, w.z)?.name ?? "la vedere");
        continue;
      }
      // a dat peste tine pe intuneric
      if (gap < 0.7) {
        sting();
        return game.lose("touched", name);
      }
      if (stepWalk(w, dt, SNEAK_SPEED, t)) arrive(name, w);
    }
    if (useSeekStore.getState().phase !== "playing") return;

    // botii se misca doar cat nu-i vezi, si mereu spre tine
    for (const name of game.players.filter((p) => !p.caught).map((p) => p.name)) {
      const current = useSeekStore.getState().players;
      const me = current.find((p) => p.name === name)!;
      if (!me.spot || walks.current.has(name)) continue;
      let mind = minds.current.get(name);
      if (!mind) {
        mind = { dark: 0, delay: between(MOVE_DELAY), wet: 0 };
        minds.current.set(name, mind);
      }
      const from = spotById(me.spot);
      const air = KIND[from.kind].air;
      mind.wet = air ? mind.wet + dt : 0;
      const taken = new Set([...current.map((p) => p.spot), ...[...walks.current.values()].map((w) => w.to)]);

      // sub apa nu poate sta la nesfarsit: iese dupa aer, chiar daca il luminezi
      if (air && mind.wet > air) {
        mind.wet = 0;
        // iese din apa dupa aer: se aude de departe
        spotSound(from.kind, from.position[0], from.position[2], 0.9);
        gasp();
        const away = SPOTS.filter((s) => !taken.has(s.id) && !lit.current.has(s.id) && !isWater(s.kind) && fxOf(s.id).openTarget === 0)
          .sort((a, b) => dist(a, [from.position[0], from.position[2]]) - dist(b, [from.position[0], from.position[2]]))[0];
        if (away) leave(name, from, away);
        continue;
      }

      if (lit.current.has(me.spot)) {
        mind.dark = 0;
        continue;
      }
      // pe intuneric total se misca mai curajos
      mind.dark += dt * (on ? 1 : 1.6);
      if (mind.dark < mind.delay) continue;

      const gap = distanceToYou(from);
      // ai ramas langa el fara sa-l luminezi
      if (gap < TOUCH_RANGE && clearLine(from.position[0], from.position[2], player.x, player.z, 0)) {
        sting();
        return game.lose("touched", name);
      }

      const options = SPOTS.filter((s) => {
        if (taken.has(s.id) || lit.current.has(s.id) || fxOf(s.id).openTarget !== 0) return false;
        const hop = dist(s, [from.position[0], from.position[2]]);
        const closer = distanceToYou(s);
        return hop < HOP && closer < gap - 0.8 && closer > 1.2;
      });
      if (options.length === 0) {
        mind.dark = mind.delay * 0.6;
        continue;
      }
      leave(name, from, options[Math.floor(Math.random() * options.length)]);
      mind.dark = 0;
      mind.delay = between(MOVE_DELAY);
    }
  });

  // click (sau atingere) pe ce ai in centrul privirii
  useEffect(() => {
    const canvas = gl.domElement;
    const click = () => {
      const game = useSeekStore.getState();
      if (game.phase !== "playing" || game.paused) return;
      // primul click doar prinde mouse-ul
      if (!isTouch() && document.pointerLockElement !== canvas) return;

      const view = spotInView(camera);
      if (!view) return;
      if (view.distance > REACH) return game.say("Prea departe. Apropie-te.");
      if (!game.light.on) return game.say("Lanterna e stinsă. Apasă F.");
      if (!lit.current.has(view.id)) {
        const side = KIND[spotById(view.id).kind].litFrom;
        if (side === "around") return game.say("Nu vezi în spatele lui. Dă ocol.");
        if (side === "front") return game.say("Nu vezi înăuntru. Luminează în deschizătură.");
        return game.say("Prea întuneric. Luminează întâi.");
      }

      const now = performance.now();
      const f = fxOf(view.id);
      if (now - lastCheck.current < 700 || f.openTarget === 1) return;
      lastCheck.current = now;

      const spot = spotById(view.id);
      f.openTarget = 1;
      thud(spot.position[0], spot.position[2], 0.7);

      const found = occupantAt(game.players, view.id);
      if (found && !found.caught) {
        sting();
        game.catchAt(view.id);
        return;
      }
      played.current += MISS_COST * DURATION;
      game.miss(view.id);
      closeAt.current.set(view.id, now + 1600);
    };
    canvas.addEventListener("click", click);
    return () => canvas.removeEventListener("click", click);
  }, [camera, gl]);

  // Esc in timpul rundei: pauza, pana dai click inapoi in scena
  const onLockChange = useCallback(
    (locked: boolean) => {
      const p = useSeekStore.getState().phase;
      if ((p === "prep" || p === "playing") && !isTouch()) setPaused(!locked);
    },
    [setPaused],
  );

  return (
    <>
      <color attach="background" args={[theme.background]} />
      <fog attach="fog" args={[theme.background, ...theme.fog]} />
      <ambientLight intensity={theme.ambient} />

      <FirstPerson canMove={phase === "playing" && !paused} onLockChange={onLockChange} />
      <Walkers names={BOT_NAMES} walks={walks} />
      <Flashlight lightRef={light} autoSearch={false} power={power} mode={mode} centered />
      <LevelView occupied={(id) => players.some((p) => p.spot === id)} />
      <Dust />
    </>
  );
}
