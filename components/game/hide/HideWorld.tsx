"use client";
import { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Dust, Figure } from "../world";
import LevelView, { ItemModel } from "../level/LevelView";
import { fxOf } from "../level/fx";
import { ITEM_NAME, itemNear, items } from "../level/items";
import { KIND, isWater, spotSound } from "../level/kinds";
import { BOT_NAMES, SPOTS, clearLine, collide, entryPoint, level, planPath, roomAt, spotById, toWorld } from "../level/level";
import { pointIsLit, spotIsLit } from "../level/light";
import type { ItemKind, Spot } from "../level/types";
import { Walkers, startWalk, stepWalk, type Walk } from "../level/walk";
import { FirstPerson, footstepRange, isTouch, player } from "../player";
import { gasp, heartbeat, rustle, sting, thud } from "../audio";
import { useHideStore } from "./store";

// cat tine lanterna Paznicului, in secunde
export const DURATION = 100;
// cat numara Paznicul cu fata la usa: atat ai ca sa te ascunzi
export const PREP = 20;
const HIDERS = BOT_NAMES.slice(0, 2);

const SPEED = 1.15;
// cat se uita la fiecare ascunzatoare cand se opreste
const LOOK_TIME = 1.2;
// cat dureaza o verificare: se uita, deschide, inchide la loc
const CHECK_OPEN = 0.8;
const CHECK_DONE = 2.2;
// cat de departe aude o usa de dulap, un capac, apa
const HEARING = 7;
// cat de aproape trebuie sa fii de o ascunzatoare ca sa intri
const ENTER_RANGE = 1.3;
// cat de repede te observa daca te prinde lumina la vedere (pe secunda, de aproape)
const SEEN_RATE = 2.4;
// cat de departe se uita la ascunzatori cand se opreste
const SWEEP_RANGE = 6;
// cat de des se muta un bot dintr-o ascunzatoare in alta (secunde, aleator intre)
const RELOCATE: [number, number] = [16, 28];
// inapoi in apa doar dupa ce ti-ai tras sufletul
const WATER_REENTRY = 0.5;

type Mode = "walk" | "sweep" | "check" | "listen";

type Seeker = {
  x: number;
  z: number;
  mode: Mode;
  // pe unde merge, si ce verifica cand ajunge
  path: [number, number][];
  goal: string | null;
  queue: string[];
  timer: number;
  checking: string | null;
  // ce a auzit; verifica dupa ce termina ce face acum
  heard: string[];
  // de unde a auzit pasi
  heardAt: [number, number] | null;
  stepAt: number;
  // cand a trecut ultima data pe la fiecare punct de drum
  visited: number[];
  // cand s-a dus ultima data dupa o umbra
  chasedAt: number;
};

const anchor = new THREE.Vector3();
const you = new THREE.Vector3();
const bot = new THREE.Vector3();
const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);

function spotAnchor(id: string) {
  const s = spotById(id);
  return anchor.set(s.position[0], s.anchorY, s.position[2]);
}

// cea mai apropiata ascunzatoare in fata careia stai
function spotNearYou() {
  let best: { id: string; d: number } | null = null;
  for (const spot of SPOTS) {
    const [ex, ez] = entryPoint(spot);
    const d = Math.hypot(ex - player.x, ez - player.z);
    if (d < ENTER_RANGE && (!best || d < best.d)) best = { id: spot.id, d };
  }
  return best?.id ?? null;
}

// cea mai apropiata ascunzatoare libera de un punct
function nearestFree(taken: Set<string | null>, x: number, z: number, maxHop = Infinity, dry = false): Spot | null {
  let best: Spot | null = null;
  let bestD = maxHop;
  for (const s of SPOTS) {
    if (taken.has(s.id) || fxOf(s.id).openTarget !== 0 || (dry && isWater(s.kind))) continue;
    const d = Math.hypot(s.position[0] - x, s.position[2] - z);
    if (d < bestD) [best, bestD] = [s, d];
  }
  return best;
}

// de aproape te vede bine; din capat abia te ghiceste
const reachAt = (distance: number) => THREE.MathUtils.clamp(1 - (distance - 4) / 10, 0.1, 1);

// ce ai in mana
function held() {
  for (const it of items.values()) if (it.held) return it;
  return null;
}

// ce porti peste tine, la pozitia ta
function Cover() {
  const group = useRef<THREE.Group>(null);
  const covered = useHideStore((s) => s.covered);
  const kind = useHideStore((s) => s.item);
  useFrame(() => {
    if (!group.current) return;
    group.current.position.set(player.x, 0, player.z);
    group.current.rotation.y = player.yaw;
  });
  if (!covered || !kind) return null;
  return (
    <group ref={group}>
      <ItemModel kind={kind} />
    </group>
  );
}

export default function HideWorld() {
  const light = useRef<THREE.SpotLight>(null);
  const body = useRef<THREE.Group>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const map = level.map;
  const aim = useMemo(() => new THREE.Vector3(map.seekerStart[0], 0.5, map.seekerStart[1] - 2), [map]);
  const seeker = useRef<Seeker>({
    x: map.seekerStart[0],
    z: map.seekerStart[1],
    mode: "walk",
    path: [],
    goal: null,
    queue: [],
    timer: 0,
    checking: null,
    heard: [],
    heardAt: null,
    stepAt: 0,
    visited: map.nodes.map(() => 0),
    chasedAt: -10,
  });
  const played = useRef(0);
  const prep = useRef(0);
  const breath = useRef(1);
  const suspicion = useRef(new Map<string, number>());
  // cat de aproape e sa te vada la vedere
  const seen = useRef(0);
  // cat de bine isi tine fiecare bot respiratia, cat a stat sub apa, cand se muta
  const nerve = useRef(new Map<string, number>());
  const wet = useRef(new Map<string, number>());
  const relocateAt = useRef(new Map<string, number>());
  const lit = useRef(new Set<string>());
  const flicker = useRef({ next: 3, until: 0 });
  const beatAt = useRef(0);
  const counted = useRef(0);
  // botii pe drum: la numaratoare spre ascunzatori, apoi cand se muta
  const walks = useRef(new Map<string, Walk>());

  const { scene } = useThree();
  const phase = useHideStore((s) => s.phase);
  const paused = useHideStore((s) => s.paused);
  const players = useHideStore((s) => s.players);
  const setPaused = useHideStore((s) => s.setPaused);
  const hiddenIn = players.find((p) => p.you)?.spot ?? null;
  const active = phase === "prep" || phase === "playing";

  // un bot a ajuns in fata ascunzatorii; daca i-a luat-o cineva (tu?), cauta alta
  function arrive(name: string, w: Walk) {
    const game = useHideStore.getState();
    walks.current.delete(name);
    const taken = new Set(game.players.map((p) => p.spot));
    if (!taken.has(w.to) && fxOf(w.to).openTarget === 0) return game.move(name, w.to);
    const other = nearestFree(taken, w.x, w.z);
    if (other) walks.current.set(name, startWalk(w.x, w.z, other, { loud: w.loud }));
  }

  // ---- Paznicul ----
  function startCheck(id: string) {
    const s = seeker.current;
    if (s.mode === "check" && s.checking === id) return;
    s.mode = "check";
    s.checking = id;
    s.goal = null;
    s.timer = 0;
  }

  // merge pana in fata ascunzatorii, apoi o deschide
  function goTo(id: string) {
    const s = seeker.current;
    if (s.checking === id || s.goal === id) return;
    const [ex, ez] = entryPoint(spotById(id));
    if (Math.hypot(ex - s.x, ez - s.z) < 1.2) return startCheck(id);
    s.mode = "walk";
    s.goal = id;
    s.path = planPath(s.x, s.z, ex, ez);
  }

  // merge spre un loc unde a vazut sau a auzit ceva
  function investigate(x: number, z: number) {
    const s = seeker.current;
    s.mode = "walk";
    s.goal = null;
    s.path = planPath(s.x, s.z, x, z);
  }

  // se opreste si se uita la ascunzatorile din jur
  function sweepHere() {
    const s = seeker.current;
    s.mode = "sweep";
    s.timer = 0;
    s.queue = SPOTS.filter((x) => {
      const [ex, ez] = entryPoint(x);
      return Math.hypot(ex - s.x, ez - s.z) < SWEEP_RANGE && clearLine(s.x, s.z, ex, ez, 0.02);
    })
      .sort(() => Math.random() - 0.5)
      .map((x) => x.id);
  }

  // pleaca spre un loc pe unde n-a mai fost de mult
  function patrol(t: number) {
    const s = seeker.current;
    const nodes = level.map.nodes;
    let best = 0;
    let bestScore = -Infinity;
    nodes.forEach(([x, z], i) => {
      const d = Math.hypot(x - s.x, z - s.z);
      if (d < 3) return;
      const score = t - s.visited[i] + Math.random() * 10 - d * 0.3;
      if (score > bestScore) [best, bestScore] = [i, score];
    });
    s.visited[best] = t;
    investigate(nodes[best][0], nodes[best][1]);
  }

  function afterCheck(t: number) {
    const s = seeker.current;
    s.checking = null;
    const next = s.heard.shift();
    if (next) goTo(next);
    else if (s.queue.length) s.mode = "sweep";
    else patrol(t);
  }

  // a auzit ceva intr-o ascunzatoare
  function hear(id: string, chance: number) {
    const s = seeker.current;
    const spot = spotById(id);
    if (Math.hypot(spot.position[0] - s.x, spot.position[2] - s.z) > HEARING || Math.random() > chance) return;
    if (s.mode === "walk" && !s.goal) goTo(id);
    else if (!s.heard.includes(id)) s.heard.push(id);
  }

  // iesi din ascunzatoare, in fata ei
  function exitSpot(spot: Spot) {
    const game = useHideStore.getState();
    [player.x, player.z] = collide(...entryPoint(spot), 0.3);
    player.yaw = spot.rotationY + Math.PI;
    game.hideIn(null);
  }

  useFrame(({ clock }, delta) => {
    const game = useHideStore.getState();
    const l = light.current;
    const s = seeker.current;
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 0.1);
    const mine = game.players.find((p) => p.you)?.spot ?? null;

    // cat te ascunzi, e putin luminat, ca sa vezi pe unde mergi
    if (ambient.current) ambient.current.intensity = game.phase === "prep" ? map.theme.ambientPrep : map.theme.ambient;

    if (game.paused) return;

    // ce poti face aici
    if (game.phase === "prep" || game.phase === "playing") {
      game.setRoom((mine ? roomAt(...entryPoint(spotById(mine))) : roomAt(player.x, player.z))?.name ?? "");
      const near = mine ? null : spotNearYou();
      const thing = mine || near ? null : itemNear(player.x, player.z);
      const carried = held();
      // pe telefon e buton, pe calculator tasta
      const key = (k: string) => (isTouch() ? "" : `${k} · `);
      game.setPrompt(
        mine
          ? `${key("E")}ieși`
          : near
            ? game.players.some((p) => p.spot === near)
              ? `${spotById(near).name}: ocupat`
              : `${key("E")}ascunde-te ${spotById(near).label}`
            : thing
              ? `${key("E")}ia ${ITEM_NAME[thing.kind].name}`
              : carried
                ? player.covered
                  ? `${key("Q")}ieși de ${ITEM_NAME[carried.kind].with}`
                  : `${key("Q")}acoperă-te cu ${ITEM_NAME[carried.kind].name}`
                : null,
      );
    }

    if (game.phase === "prep") {
      // ceilalti doi fug si ei sa se ascunda, de la usa
      if (prep.current === 0) {
        const claimed = new Set<string | null>();
        const [sx, sz] = map.start;
        HIDERS.forEach((name, i) => {
          const options = SPOTS.filter((x) => !claimed.has(x.id));
          const to = options[Math.floor(Math.random() * options.length)];
          claimed.add(to.id);
          walks.current.set(name, startWalk(sx + (i ? 0.7 : -0.7), sz, to, { wait: 0.6 + i * 1.8, loud: 0.14 }));
        });
      }
      prep.current += dt;
      const left = Math.max(0, Math.ceil(PREP - prep.current));
      // Paznicul numara cu voce tare: o bataie in usa la fiecare secunda
      if (left !== counted.current) {
        counted.current = left;
        if (left > 0) thud(s.x, s.z, 0.3);
      }
      game.readout({ battery: 100, breath: 100, exposed: false, suspicion: 0, prepLeft: left });
      if (left === 0) game.begin();
    }
    // a terminat de numarat (sau ai zis tu "gata"): cine mai fugea intra unde a apucat, iar el porneste prin casa
    if (game.phase === "playing" && played.current === 0 && s.mode === "walk" && !s.path.length && !s.goal) {
      for (const [name, w] of walks.current) {
        w.path = [];
        arrive(name, w);
        const still = walks.current.get(name);
        if (still) {
          walks.current.delete(name);
          const taken = new Set(useHideStore.getState().players.map((p) => p.spot));
          const spot = nearestFree(taken, w.x, w.z);
          if (spot) game.move(name, spot.id);
        }
      }
      patrol(t);
    }

    // botii pe drum: cat numara se grabesc, dupa se furiseaza
    for (const [name, w] of walks.current) {
      if (game.phase === "playing" && l && l.intensity > 1) {
        bot.set(w.x, 0.75, w.z);
        const gap = Math.hypot(w.x - s.x, w.z - s.z);
        if (gap < 9 && pointIsLit(l, bot, scene)) {
          walks.current.delete(name);
          sting();
          game.catchInHall(name, roomAt(w.x, w.z)?.name ?? "la vedere");
          continue;
        }
      }
      if (stepWalk(w, dt, game.phase === "prep" ? 1.9 : 1.2, t)) arrive(name, w);
    }

    // cat numara, sta cu fata la usa de la intrare
    if (game.phase === "prep") aim.set(s.x - Math.sin(map.countYaw) * 3, 1.4, s.z - Math.cos(map.countYaw) * 3);
    if (body.current) {
      const walking = game.phase === "playing" && s.mode === "walk";
      body.current.position.set(s.x, walking ? Math.abs(Math.sin(t * 6)) * 0.03 : 0, s.z);
      body.current.rotation.y = Math.atan2(aim.x - s.x, aim.z - s.z);
    }
    if (!l) return;
    // lanterna e in mana, in fata corpului, nu in el
    const facing = Math.atan2(aim.x - s.x, aim.z - s.z);
    l.position.set(s.x + Math.sin(facing) * 0.4, 1.35, s.z + Math.cos(facing) * 0.4);
    l.target.position.copy(aim);
    l.target.updateMatrixWorld();

    if (game.phase !== "playing") {
      l.intensity = 0;
      return;
    }

    // bateria lui: cand se stinge, ai scapat
    played.current += dt;
    const charge = Math.max(0, 1 - played.current / DURATION);
    if (charge <= 0) {
      l.intensity = 0;
      return game.survive();
    }
    if (t > flicker.current.next) {
      flicker.current.until = t + 0.2 + Math.random() * 0.3;
      flicker.current.next = t + (charge < 0.25 ? 0.6 + Math.random() * 1.4 : 5 + Math.random() * 6);
    }
    const base = 200 * (0.55 + 0.45 * charge);
    l.intensity = t < flicker.current.until ? base * (0.25 + Math.random() * 0.4) : base;

    const gapToYou = Math.hypot(player.x - s.x, player.z - s.z);

    // ---- ce face Paznicul ----
    if (s.mode === "walk") {
      const next = s.path[0];
      if (next) {
        const dx = next[0] - s.x;
        const dz = next[1] - s.z;
        const d = Math.hypot(dx, dz);
        const step = Math.min(d, SPEED * dt);
        if (d > 0.001) {
          s.x += (dx / d) * step;
          s.z += (dz / d) * step;
          // se uita in fata, cu lanterna dintr-o parte in alta
          const side = Math.sin(t * 0.7) * 1.4;
          aim.lerp(anchor.set(s.x + (dx / d) * 4 + (dz / d) * side, 0.5, s.z + (dz / d) * 4 - (dx / d) * side), 0.05);
        }
        if (d < 0.05) s.path.shift();
      } else if (s.goal) startCheck(s.goal);
      else sweepHere();
      // pasii lui grei, ii auzi cum se apropie
      if (t > s.stepAt) {
        s.stepAt = t + 0.62;
        thud(s.x, s.z, 0.26);
        if (Math.random() < 0.18) (map.rooms[0].outdoor ? rustle : thud)(s.x, s.z, 0.2);
      }
    } else if (s.mode === "sweep") {
      const current = s.queue[0];
      if (current) {
        aim.lerp(spotAnchor(current), 0.08);
        s.timer += dt;
        if (s.timer > LOOK_TIME) {
          s.queue.shift();
          s.timer = 0;
        }
      } else {
        // a terminat de privit: poate deschide ceva din reflex
        const near = SPOTS.filter((x) => {
          const [ex, ez] = entryPoint(x);
          return Math.hypot(ex - s.x, ez - s.z) < 4 && fxOf(x.id).openTarget === 0 && clearLine(s.x, s.z, ex, ez, 0.02);
        });
        const pick = near.find((x) => Math.random() < x.risk);
        if (pick) goTo(pick.id);
        else patrol(t);
      }
    } else if (s.mode === "listen") {
      // a auzit pasi: se intoarce cu lanterna intr-acolo, apoi vine sa vada
      const [hx, hz] = s.heardAt ?? [player.x, player.z];
      aim.lerp(anchor.set(hx, 1.1, hz), 0.1);
      s.timer += dt;
      if (s.timer > 1.2) investigate(hx, hz);
    } else if (s.mode === "check" && s.checking) {
      const id = s.checking;
      aim.lerp(spotAnchor(id), 0.12);
      const before = s.timer;
      s.timer += dt;
      if (before < CHECK_OPEN && s.timer >= CHECK_OPEN) {
        const spot = spotById(id);
        fxOf(id).openTarget = 1;
        thud(spot.position[0], spot.position[2], 0.7);
        if (game.players.some((p) => p.spot === id && !p.caught)) {
          sting();
          game.catchAt(id);
          suspicion.current.delete(id);
        }
      }
      if (s.timer >= CHECK_DONE) {
        if (!game.players.some((p) => p.spot === id && p.caught)) fxOf(id).openTarget = 0;
        afterCheck(t);
      }
    }
    if (useHideStore.getState().phase !== "playing") return;

    // ---- tu, la vedere ----
    let exposed = false;
    if (!mine) {
      // ghemuit esti mai mic: te poate acoperi mobila, si te observa mai greu
      you.set(player.x, player.covered ? 0.4 : player.crouch ? 0.55 : 1.2, player.z);
      exposed = pointIsLit(l, you, scene);
      // sub cutie, nemiscat, esti doar o cutie; daca se misca, e alta poveste
      const still = player.covered ? (player.moving ? 1.4 : 0.12) : player.crouch && !player.moving ? 0.45 : 1;
      // daca dai peste el, n-are nevoie de lanterna
      if (gapToYou < 0.9) seen.current = 1;
      else if (exposed) seen.current += dt * SEEN_RATE * reachAt(gapToYou) * still;
      else seen.current = Math.max(0, seen.current - dt * 0.5);
      if (seen.current >= 1) {
        sting();
        return game.seenInHall();
      }
      // a vazut ceva: vine sa se uite mai de aproape
      if (seen.current > 0.35 && t - s.chasedAt > 3 && s.mode !== "check") {
        s.chasedAt = t;
        investigate(player.x, player.z);
      }
      // pasii tai: ghemuit abia se aud, in fuga se aud de departe
      if (gapToYou < footstepRange() && s.mode !== "check" && s.mode !== "listen") {
        s.mode = "listen";
        s.timer = 0;
        s.heardAt = [player.x, player.z];
      }
    } else seen.current = 0;

    // ---- cine e in lumina, in ascunzatori ----
    lit.current.clear();
    for (const spot of SPOTS) if (spotIsLit(l, spot.id, scene, 0.9)) lit.current.add(spot.id);

    const holding = game.holding;
    for (const p of game.players) {
      if (p.caught || !p.spot) continue;
      const spot = spotById(p.spot);
      if (!nerve.current.has(p.name)) nerve.current.set(p.name, 0.2 + Math.random() * 0.25);
      const key = p.spot;
      let doubt = suspicion.current.get(key) ?? 0;
      if (lit.current.has(key)) {
        // sub apa respiratia nu se aude; doar bulele, cand se termina aerul
        const k = p.you ? (holding || isWater(spot.kind) ? 0.05 : 0.7) : nerve.current.get(p.name)!;
        const distance = Math.hypot(spot.position[0] - s.x, spot.position[2] - s.z);
        doubt += dt * k * spot.exposure * reachAt(distance);
        fxOf(key).tell = Math.min(1, fxOf(key).tell + dt);
      } else {
        doubt = Math.max(0, doubt - dt * 0.12);
        fxOf(key).tell = Math.max(0, fxOf(key).tell - dt);
      }
      suspicion.current.set(key, doubt);
      if (doubt >= 1 && s.checking !== key) {
        suspicion.current.set(key, 0.6);
        goTo(key);
      }
    }
    if (mine) exposed = lit.current.has(mine);

    // ---- ceilalti: ies dupa aer, sau isi schimba ascunzatoarea cand e departe ----
    for (const p of game.players) {
      if (p.you || p.caught || !p.spot || walks.current.has(p.name)) continue;
      const from = spotById(p.spot);
      const air = KIND[from.kind].air;
      const soaked = air ? (wet.current.get(p.name) ?? 0) + dt : 0;
      wet.current.set(p.name, soaked);
      const at = relocateAt.current.get(p.name);
      if (at === undefined) {
        relocateAt.current.set(p.name, t + between(RELOCATE));
        continue;
      }
      const drowning = air !== undefined && soaked > air;
      const far = Math.hypot(from.position[0] - s.x, from.position[2] - s.z) > 6;
      if (!drowning && (t < at || !far || lit.current.has(p.spot) || s.checking === p.spot)) continue;
      relocateAt.current.set(p.name, t + between(RELOCATE));
      wet.current.set(p.name, 0);
      const taken = new Set([...game.players.map((x) => x.spot), ...[...walks.current.values()].map((w) => w.to)]);
      taken.add(from.id);
      const [ex, ez] = entryPoint(from);
      const dest = drowning
        ? nearestFree(taken, ex, ez, Infinity, true)
        : nearestFree(taken, ex + (Math.random() - 0.5) * 6, ez + (Math.random() - 0.5) * 6, 7);
      if (!dest) continue;
      game.move(p.name, null);
      suspicion.current.delete(from.id);
      spotSound(from.kind, from.position[0], from.position[2], drowning ? 0.9 : 0.5);
      if (drowning) gasp();
      walks.current.set(p.name, startWalk(ex, ez, dest, { loud: 0.08 }));
      // poate a auzit
      hear(from.id, drowning ? 1 : 0.5);
    }

    // ---- tu: respiratia ----
    const mineSpot = mine ? spotById(mine) : null;
    const air = mineSpot ? KIND[mineSpot.kind].air : undefined;
    // sub apa aerul se duce oricum; in rest, doar cand iti tii respiratia
    if (air) breath.current -= dt / air;
    else if (holding) breath.current -= dt / 5;
    else breath.current = Math.min(1, breath.current + dt / 4);
    if (breath.current <= 0) {
      breath.current = 0;
      game.windedOut();
      gasp();
      if (mineSpot && air) {
        // iesi la suprafata dupa aer: se aude de departe
        spotSound(mineSpot.kind, mineSpot.position[0], mineSpot.position[2], 1);
        exitSpot(mineSpot);
        game.say("Ai ieșit după aer!");
        hear(mineSpot.id, 1);
        if (gapToYou < HEARING * 1.5) investigate(player.x, player.z);
      } else if (mineSpot) {
        const close = Math.hypot(mineSpot.position[0] - s.x, mineSpot.position[2] - s.z) < 6;
        const bump = exposed ? 0.6 : close ? 0.35 : 0;
        suspicion.current.set(mineSpot.id, (suspicion.current.get(mineSpot.id) ?? 0) + bump);
      } else if (gapToYou < 6) {
        seen.current += 0.3;
      }
    }
    if (exposed && t > beatAt.current) {
      beatAt.current = t + 0.85;
      heartbeat();
    }

    game.readout({
      battery: Math.ceil(charge * 100),
      breath: Math.round(breath.current * 100),
      exposed,
      suspicion: Math.round(Math.min(1, mine ? (suspicion.current.get(mine) ?? 0) : seen.current) * 100),
      prepLeft: 0,
    });
  });

  // E: intri sau iesi din ascunzatoare, sau iei ce e pe jos; Q: te acoperi; G: lasi jos
  useEffect(() => {
    const setItem = (kind: ItemKind | null) => useHideStore.getState().setItem(kind, player.covered);
    const uncover = () => {
      player.covered = false;
      setItem(held()?.kind ?? null);
    };
    const drop = () => {
      const it = held();
      if (!it) return;
      Object.assign(it, { held: false, x: player.x, z: player.z, yaw: player.yaw });
      player.covered = false;
      setItem(null);
    };

    const key = (e: KeyboardEvent) => {
      const game = useHideStore.getState();
      // Enter in pregatire: esti gata, poate intra Paznicul
      if (e.code === "Enter" && game.phase === "prep" && game.players.find((p) => p.you)?.spot) return game.begin();
      if (!["KeyE", "KeyQ", "KeyG"].includes(e.code) || e.repeat) return;
      if ((game.phase !== "prep" && game.phase !== "playing") || game.paused) return;
      const mine = game.players.find((p) => p.you)?.spot ?? null;

      if (e.code === "KeyG") {
        if (!mine) drop();
        return;
      }
      if (e.code === "KeyQ") {
        const it = held();
        if (mine) return;
        if (!it) return game.say("N-ai nimic cu care să te acoperi. Caută o cutie, o pătură.");
        if (player.covered) return uncover();
        player.covered = true;
        player.crouch = true;
        rustle(player.x, player.z, 0.3);
        return setItem(it.kind);
      }

      if (mine) {
        const spot = spotById(mine);
        exitSpot(spot);
        spotSound(spot.kind, spot.position[0], spot.position[2], 0.5);
        return;
      }
      const near = spotNearYou();
      if (!near) {
        const thing = itemNear(player.x, player.z);
        if (!thing) return game.say("Nu e nimic aici în care să te ascunzi.");
        // ce aveai in mana ramane in locul lui
        drop();
        thing.held = true;
        rustle(player.x, player.z, 0.2);
        return setItem(thing.kind);
      }
      if (game.players.some((p) => p.spot === near)) return game.say("E ocupat.");
      const spot = spotById(near);
      if (isWater(spot.kind) && breath.current < WATER_REENTRY) return game.say("Încă gâfâi. Trage-ți sufletul.");
      if (player.covered) uncover();
      // te uiti afara
      player.yaw = spot.rotationY + Math.PI;
      player.pitch = 0;
      game.hideIn(near);
      spotSound(spot.kind, spot.position[0], spot.position[2], 0.5);
      // usa unui dulap, apa, frunzele se aud
      if (game.phase === "playing") hear(near, 0.6);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Esc in timpul rundei: pauza, pana dai click inapoi in scena
  const onLockChange = useCallback(
    (locked: boolean) => {
      const p = useHideStore.getState().phase;
      if ((p === "prep" || p === "playing") && !isTouch()) setPaused(!locked);
    },
    [setPaused],
  );

  const occupied = (id: string) => players.some((p) => p.spot === id);
  const view = hiddenIn ? toWorld(spotById(hiddenIn), KIND[spotById(hiddenIn).kind].view) : null;

  return (
    <>
      <color attach="background" args={[map.theme.background]} />
      <fog attach="fog" args={[map.theme.background, ...map.theme.fog]} />
      <ambientLight ref={ambient} intensity={map.theme.ambientPrep} />

      <FirstPerson canMove={active && !paused && !hiddenIn} canRun anchor={view} onLockChange={onLockChange} />
      <Walkers names={HIDERS} walks={walks} />
      <Cover />

      <spotLight
        ref={light}
        color="#ffe7b0"
        intensity={0}
        angle={0.36}
        penumbra={0.7}
        decay={2}
        distance={20}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <group ref={body}>
        <Figure position={[0, 0, 0]} rotationY={0} />
        {/* lanterna din mana */}
        <mesh position={[0.22, 1.3, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.03, 0.22, 10]} />
          <meshStandardMaterial color="#111" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>

      <LevelView occupied={occupied} inside={hiddenIn} rings={active && !hiddenIn ? (id) => !occupied(id) : undefined} pickups />
      <Dust />
    </>
  );
}
