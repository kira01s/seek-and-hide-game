"use client";
import { Suspense, memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import OwnBody from "../OwnBody";
import { useMyLook } from "../character/me";
import { useFrame, useThree } from "@react-three/fiber";
import { Dust, Flashlight, type FlashlightMode } from "../world";
import LevelView from "../level/LevelView";
import { fxOf } from "../level/fx";
import { KIND, isWater, spotSound } from "../level/kinds";
import { botNames, SPOTS, clearLine, collide, entryPoint, level, planPath, resetDoor, resetRoomDoors, roomAt, spotById } from "../level/level";
import { pointIsLit, spotInView, spotIsLit } from "../level/light";
import type { Spot } from "../level/types";
import { Walkers, startWalk, stepWalk, type Walk } from "../level/walk";
import { FirstPerson, isTouch, player } from "../player";
import { dial, footstep, gasp, siren, sting, thud, whisper } from "../audio";
import { coop, livePeers, sendEvent, sendState, takeEvents, useCoop } from "../net/coop";
import Peers from "../net/Peers";
import { POWERS, POWER_IDS, type PowerId } from "./powers";
import { POLICE_TIME, occupantAt, seekLevel, useSeekStore } from "./store";
import type { SeekLevel } from "./rules";
import { pickMany } from "../hide/extras";
import { Phone } from "../hide/advanced";
import { botLook } from "../character/look";
import { Character } from "../character/Character";
import { Hazards, hazardSound, resetHazards, stepOn } from "../level/hazards";
import { Marks, addMark, resetMarks } from "../level/marks";
import { tx } from "@/lib/i18n";

// cat numeri cu ochii inchisi, cat se ascund ei
export const COUNT = 20;
// lanterna concentrata consuma de atatea ori mai mult
const FOCUS_DRAIN = 2.5;
// o verificare gresita costa atat din baterie
const MISS_COST = 0.06;
// de cat de aproape poti verifica o ascunzatoare
const REACH = 2.6;
// cat de aproape trebuie sa ajunga un bot ca sa te atinga
const TOUCH_RANGE = 2;
// cat de repede merg: la numaratoare se grabesc, in joc se furiseaza
const HIDE_SPEED = 1.5;
// cine fuge din ascunzatoare (l-ai speriat) alearga, nu se furiseaza
const BOLT_SPEED = 2.4;
// de la cat de aproape ii apuca frica; de cand se aude ceva din ascunzatoare (0..1)
const NERVE_RANGE = 3.5;
const NERVE_TELL = 0.35;
// de la cat de departe ii vezi in lumina cand se muta
const SPOT_RANGE = 7;
// cat de departe se muta dintr-o data
const HOP = 7;
// cat de larg vezi (jumatate din unghi) si cat de departe: in afara lui, botii se pot furisa
const VIEW_COS = Math.cos(1.05);
const VIEW_RANGE = 14;
// telefonul: "to" al celui care se duce la el (nu e o ascunzatoare)
const PHONE = "__phone";
// cate secunde dupa dialFrom incearca oricum la telefon, chiar daca n-ai prins pe nimeni
// (cat dureaza sa formeze, de cand si de cate ori: dupa dificultate, in rules.ts)
const DIAL_ANYWAY = 25;

// te uiti spre punctul asta si nimic nu-l acopera? (pe intuneric tot vezi o umbra care se misca)
function inYourView(x: number, z: number) {
  const dx = x - player.x;
  const dz = z - player.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.5) return true;
  if (d > VIEW_RANGE) return false;
  const dot = (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d;
  return dot > VIEW_COS && clearLine(player.x, player.z, x, z, 0.05);
}
// tot drumul de la a la b ramane in afara privirii tale?
function unseenRoute(ax: number, az: number, bx: number, bz: number) {
  const route = [[ax, az] as [number, number], ...planPath(ax, az, bx, bz)];
  for (let i = 0; i < route.length; i++) {
    const [x, z] = route[i];
    if (inYourView(x, z)) return false;
    const next = route[i + 1];
    if (next && inYourView((x + next[0]) / 2, (z + next[1]) / 2)) return false;
  }
  return true;
}

const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);
const distanceToYou = (spot: Spot) => Math.hypot(spot.position[0] - player.x, spot.position[2] - player.z);

// dark: cat a stat neluminat; wet: cat a stat sub apa; nerves: cat de speriat e ca stai langa el (0..1);
// tellAt: cand se mai aude ceva din ascunzatoarea lui
type BotMind = { dark: number; delay: number; wet: number; nerves: number; tellAt: number };

const body = new THREE.Vector3();

// o ascunzatoare libera pentru cine vine, cat mai departe in casa
function freeSpot(taken: Set<string | null>, min = 0, near?: [number, number]) {
  const options = SPOTS.filter((s) => !taken.has(s.id) && s.rank >= min && fxOf(s.id).openTarget === 0);
  if (near) options.sort((a, b) => dist(a, near) - dist(b, near));
  else options.sort(() => Math.random() - 0.5);
  return options[0] ?? null;
}
const dist = (s: Spot, [x, z]: [number, number]) => Math.hypot(s.position[0] - x, s.position[2] - z);

// memo: fara proprietati, deci nu se mai redeseneaza cand se redeseneaza interfata din jur (orice schimbare din HUD
// reconstruia toata casa in React: o sacadare de cateva sute de ms, din cateva in cateva secunde)
export default memo(SeekWorld);
function SeekWorld() {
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
  const myLook = useMyLook().seeker;
  // cand a lasat fiecare bot ultima urma
  const markAt = useRef(new Map<string, number>());
  // punctele de pânda, strânse pe secunda
  const stealth = useRef(0);
  // puterile: cand le poti folosi din nou, pana cand tin; si ceasul ultimului cadru (pentru taste)
  const abilities = useRef<Record<PowerId, { ready: number; until: number }>>({ sense: { ready: 0, until: 0 }, stalk: { ready: 0, until: 0 }, warp: { ready: 0, until: 0 } });
  const clockNow = useRef(0);
  // telefonul: unde e, daca s-a sunat deja, cine formeaza acum, cate incercari, cat a trecut din runda, cat mai e pana la politie
  const phoneAt = useRef<[number, number] | null>(null);
  // cu prietenii: pe cine ai prins deja in lumina (sa nu-i spui de zece ori), si cand trimiti / citesti camera
  const caughtSent = useRef(new Set<string>());
  // unde sta cine a fost prins: iese din ascunzatoare (sau ramane unde l-ai prins pe hol), cu fata spre tine
  const [caughtAt, setCaughtAt] = useState<Record<string, { x: number; z: number; yaw: number }>>({});
  const standAt = (name: string, x: number, z: number) =>
    setCaughtAt((m) => ({ ...m, [name]: { x, z, yaw: Math.atan2(player.x - x, player.z - z) } }));
  const netAt = useRef({ send: 0, sync: 0 });
  const inRoom = useCoop((s) => s.room !== "");
  // tu, Paznicul, la ei: pozitia, unde bate lanterna, daca e aprinsa, in ce faza e runda; ei, la tine: cine unde e
  function netTick(game: ReturnType<typeof useSeekStore.getState>, l: THREE.SpotLight | null) {
    const wall = performance.now() / 1000;
    const members = useCoop.getState().members;
    if (wall > netAt.current.send) {
      netAt.current.send = wall + 0.125;
      const aimAt = l?.target.position;
      sendState(
        { x: player.x, z: player.z, yaw: player.yaw, crouch: player.crouch, spot: null, caught: false, name: members.find((m) => m.id === coop.id)?.name ?? "Watchman" },
        { x: player.x, z: player.z, ax: aimAt?.x ?? player.x, az: aimAt?.z ?? player.z, phase: game.phase, lit: game.phase === "playing" && game.light.on },
      );
    }
    if (wall > netAt.current.sync) {
      netAt.current.sync = wall + 0.25;
      game.syncHiders(
        livePeers().map(([id, p]) => ({ id, name: members.find((m) => m.id === id)?.name ?? p.name, spot: p.spot, caught: p.caught, out: Boolean(p.out) })),
      );
    }
    // ce fac ei se aude la tine: pasi in fuga, o sticla sparta, vorba la microfon
    for (const ev of takeEvents()) if (ev.type === "noise" && game.phase === "playing") footstep(ev.x, ev.z, Math.min(0.5, 0.08 + ev.range / 30));
  }
  const phoneUsed = useRef(false);
  const dialer = useRef<{ name: string; progress: number; ringAt: number } | null>(null);
  const tries = useRef(0);
  const playTime = useRef(0);
  const policeLeft = useRef(-1);
  // regulile rundei (dificultatea), citite la inceputul numaratorii
  const rules = useRef<SeekLevel>(seekLevel());
  // pacalelile: cate mai are de aruncat runda asta, si cand e voie la urmatoarea
  const decoys = useRef(0);
  const decoyAt = useRef(0);

  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const players = useSeekStore((s) => s.players);
  const phase = useSeekStore((s) => s.phase);
  const paused = useSeekStore((s) => s.paused);
  const setPaused = useSeekStore((s) => s.setPaused);
  const theme = level.map.theme;
  // fiecare bot arata altfel, mereu la fel pentru acelasi nume
  const lookOf = (id: string) => {
    const p = players.find((x) => x.spot === id);
    return p ? botLook(p.name) : null;
  };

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

  // iese din ascunzatoare si se furiseaza pana la alta (sau fuge, daca l-ai speriat)
  function leave(name: string, from: Spot, to: Spot, bolt = false) {
    const game = useSeekStore.getState();
    fxOf(from.id).tell = 0;
    game.move(name, null);
    spotSound(from.kind, from.position[0], from.position[2], bolt ? 0.9 : 0.6);
    const [ex, ez] = entryPoint(from);
    walks.current.set(name, startWalk(ex, ez, to, bolt ? { loud: 0.22, pace: "jog" } : { loud: 0.09 }));
  }

  useFrame(({ clock }, delta) => {
    const game = useSeekStore.getState();
    const l = light.current;
    // cu prietenii: tu esti Paznicul lor (si dupa final, ca sa afle cum s-a terminat)
    const net = coop.on && coop.role === "seek";
    if (net) netTick(game, l);
    // cat numeri, lanterna e stinsa
    mode.current = game.phase === "prep" ? { on: false, focus: false } : game.light;
    if ((game.phase !== "playing" && game.phase !== "prep") || game.paused || !l) return;

    // dupa un tab ascuns, delta poate fi urias; nu vrem sa sara bateria dintr-odata
    const dt = Math.min(delta, 0.1);
    const t = clock.elapsedTime;
    clockNow.current = t;
    const sensing = t < abilities.current.sense.until;
    const stalking = t < abilities.current.stalk.until;
    game.setPowers({
      sense: Math.max(0, Math.ceil(abilities.current.sense.ready - t)),
      stalk: Math.max(0, Math.ceil(abilities.current.stalk.ready - t)),
      warp: Math.max(0, Math.ceil(abilities.current.warp.ready - t)),
      sensing,
      stalking,
    });
    const here = roomAt(player.x, player.z)?.name;
    game.setRoom(here ? tx(here) : "");
    // camera ta, a Paznicului: ai cheia, usa ti se deschide cand ajungi la ea
    // si cand trece unul dintre ei pe acolo (altfel ar trece prin usa inchisa)
    if (level.door) {
      const d = level.door;
      d.wants = Math.hypot(player.x - d.x, player.z - d.z) < 2 || [...walks.current.values()].some((w) => Math.hypot(w.x - d.x, w.z - d.z) < 2.2);
    }

    // ---- numaratoarea: tu stai cu fata la usa, ei se duc sa se ascunda ----
    if (game.phase === "prep") {
      if (counted.current === 0) {
        rules.current = seekLevel();
        decoys.current = net ? 0 : rules.current.decoys;
        decoyAt.current = 0;
        resetDoor();
        // la Seek, toate usile dintre camere stau deschise
        resetRoomDoors(0);
        resetHazards();
        resetMarks();
        // cu prietenii: ei se ascund singuri, iar telefonul e al lor (in jocul lor)
        if (net) {
          game.setPhone(null);
          caughtSent.current.clear();
        }
        // telefonul vechi: departe de usa de la intrare, de fiecare data in alt loc
        const [px, pz] = net ? level.map.start : (pickMany(1, [level.map.start])[0] ?? level.map.start);
        phoneAt.current = collide(px, pz, 0.35);
        const phoneRoom = roomAt(phoneAt.current[0], phoneAt.current[1])?.name;
        if (!net) game.setPhone({ at: phoneAt.current, room: phoneRoom ? tx(phoneRoom) : "" });
        else phoneAt.current = null;
        phoneUsed.current = false;
        dialer.current = null;
        setCaughtAt({});
        tries.current = 0;
        playTime.current = 0;
        policeLeft.current = -1;
        const claimed = new Set<string | null>();
        const [sx, sz] = level.map.start;
        if (!net) botNames("seek").forEach((name, i) => {
          const to = freeSpot(claimed, 2)!;
          claimed.add(to.id);
          // pleaca pe rand, din spatele tau
          walks.current.set(name, startWalk(sx - 0.6 + i * 0.6, sz - 0.6, to, { wait: i * 2.2 + Math.random(), loud: 0.16, pace: "jog" }));
        });
      }
      counted.current += dt;
      for (const [name, w] of walks.current) {
        // cat numeri, ii auzi cand calca pe cioburi: indiciu unde s-au dus
        const crunch = stepOn(w.x, w.z, t);
        if (crunch) hazardSound(crunch, 0.8);
        if (stepWalk(w, dt, HIDE_SPEED, t)) arrive(name, w);
      }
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
    if (!on) stealth.current += dt * 3;
    if (stealth.current >= 10) {
      game.addScore("stealth", Math.floor(stealth.current));
      stealth.current %= 1;
    }
    const L = rules.current;
    const charge = Math.max(0, 1 - played.current / L.battery);
    power.current = charge;
    game.setBattery(Math.ceil(charge * 100));
    if (charge <= 0) return game.lose("battery");
    playTime.current += dt;
    // politia e pe drum: cand ajunge, runda s-a terminat
    if (policeLeft.current >= 0) {
      policeLeft.current -= dt;
      game.setPolice(Math.max(0, Math.ceil(policeLeft.current)));
      if (policeLeft.current <= 0) {
        siren();
        return game.lose("police");
      }
    }

    lit.current.clear();
    for (const spot of SPOTS) if (spotIsLit(l, spot.id, scene)) lit.current.add(spot.id);

    // ce ai in fata: aproape = poti verifica
    const view = spotInView(camera);
    game.setPrompt(
      view && view.distance <= REACH
        ? `${isTouch() ? tx({ en: "Tap", ro: "Atinge" }) : "Click"} · ${tx({ en: "search", ro: "verifică" })} ${tx(spotById(view.id).name).toLowerCase()}`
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
      if (sensing && hidden && distanceToYou(spot) < 14) f.tell = 1;
    }

    // ascunzatorile verificate si goale se inchid la loc
    const now = performance.now();
    for (const [id, at] of closeAt.current) {
      if (now < at) continue;
      fxOf(id).openTarget = 0;
      closeAt.current.delete(id);
    }

    // cu prietenii: cine umbla prin lumina ta e prins (el afla, si iti spune inapoi); restul e jocul lor
    if (net) {
      if (!on) return;
      for (const [id, p] of livePeers()) {
        if (p.spot || p.caught || p.out || caughtSent.current.has(id)) continue;
        body.set(p.x, p.crouch ? 0.55 : 0.9, p.z);
        if (Math.hypot(p.x - player.x, p.z - player.z) < SPOT_RANGE && clearLine(player.x, player.z, p.x, p.z, 0.05) && pointIsLit(l, body, scene)) {
          caughtSent.current.add(id);
          sting();
          game.addScore("hunt", 1200);
          useSeekStore.setState((s) => ({ stats: { ...s.stats, hall: s.stats.hall + 1 } }));
          sendEvent({ type: "caught", to: id });
        }
      }
      return;
    }

    // ---- cine se muta: il auzi, si daca-l prinzi in lumina, e al tau ----
    // cel de la telefon a fost prins (lumina l-a scos din drum): apelul se opreste
    if (dialer.current && !walks.current.has(dialer.current.name)) {
      game.hangUp(dialer.current.name);
      dialer.current = null;
    }
    for (const [name, w] of walks.current) {
      body.set(w.x, 0.75, w.z);
      const gap = Math.hypot(w.x - player.x, w.z - player.z);
      if (on && gap < SPOT_RANGE && pointIsLit(l, body, scene)) {
        walks.current.delete(name);
        standAt(name, w.x, w.z);
        sting();
        game.addScore("hunt", 1200);
        game.catchInHall(name, tx(roomAt(w.x, w.z)?.name ?? { en: "in the open", ro: "la vedere" }));
        continue;
      }
      // a dat peste tine pe intuneric (cine fuge speriat de tine nu te ataca, doar trece pe langa)
      if (gap < 0.7 && !stalking && w.pace !== "jog") {
        sting();
        return game.lose("touched", name);
      }
      // lasa urme cand se furiseaza: proaspete, iti arata pe unde a luat-o
      const last = markAt.current.get(name) ?? 0;
      if (t - last > 0.35 && w.wait <= 0) {
        markAt.current.set(name, t);
        const next = w.path[0];
        addMark(w.x, w.z, t, next ? Math.atan2(next[0] - w.x, next[1] - w.z) : 0);
      }
      // a calcat pe cioburi sau pe o scandura: il auzi, si stii unde e
      const crunch = stepOn(w.x, w.z, t);
      if (crunch) hazardSound(crunch, 0.7);
      // la telefon: formeaza numarul, pe loc; daca termina, vine politia, iar el se intoarce intr-o ascunzatoare
      const d = dialer.current;
      if (d && d.name === name) {
        d.progress += dt / L.dial;
        if (t > d.ringAt) {
          d.ringAt = t + 4.5;
          dial();
        }
        game.setDialing({ name, progress: Math.min(99, Math.floor(d.progress * 100)) });
        if (d.progress >= 1) {
          dialer.current = null;
          phoneUsed.current = true;
          game.callPolice(name);
          policeLeft.current = POLICE_TIME;
          siren();
          const taken = new Set([...game.players.map((p) => p.spot), ...[...walks.current.values()].map((x) => x.to)]);
          const back = freeSpot(taken, 0, [w.x, w.z]);
          if (back) walks.current.set(name, startWalk(w.x, w.z, back, { loud: 0.12 }));
          else walks.current.delete(name);
        }
        continue;
      }
      // te-ai intors spre el: incremeneste pe loc si asteapta sa te uiti in alta parte (cat il vezi, nu se misca)
      // (cine fuge speriat nu se mai opreste)
      if (game.phase === "playing" && w.pace !== "jog" && w.wait <= 0 && gap > 2.5 && inYourView(w.x, w.z)) w.wait = 0.3;
      if (stepWalk(w, dt, w.pace === "jog" ? BOLT_SPEED : L.sneak, t)) {
        if (w.to !== PHONE) arrive(name, w);
        else if (!phoneUsed.current) {
          // a ajuns la telefon: ridica receptorul
          dialer.current = { name, progress: 0, ringAt: 0 };
          game.say({ en: "Someone is dialing the police!", ro: "Cineva sună la poliție!" });
        } else {
          // altcineva a sunat deja: inapoi, intr-o ascunzatoare
          const taken = new Set([...game.players.map((p) => p.spot), ...[...walks.current.values()].map((x) => x.to)]);
          const back = freeSpot(taken, 0, [w.x, w.z]);
          if (back) walks.current.set(name, startWalk(w.x, w.z, back, { loud: 0.12 }));
        }
      }
    }
    if (useSeekStore.getState().phase !== "playing") return;
    // si tu calci pe ele (doar se aude)
    if (player.moving) {
      const h = stepOn(player.x, player.z, t);
      if (h) hazardSound(h, 0.5);
    }

    // unul dintre ei se furiseaza la telefon: dupa jumatea rundei, sau mai devreme daca i-ai prins deja pe altii
    const goingToPhone = [...walks.current.values()].some((w) => w.to === PHONE) || dialer.current;
    const scared = game.players.some((p) => p.caught);
    if (phoneAt.current && !phoneUsed.current && !goingToPhone && tries.current < L.tries && policeLeft.current < 0 && playTime.current > L.dialFrom && (scared || playTime.current > L.dialFrom + DIAL_ANYWAY) && Math.random() < dt * 0.25) {
      const [px, pz] = phoneAt.current;
      // cel mai departe de tine, care poate ajunge acolo fara sa-l vezi
      const caller = game.players
        .filter((p) => !p.caught && p.spot && !walks.current.has(p.name))
        .map((p) => ({ p, spot: spotById(p.spot!) }))
        .sort((a, b) => distanceToYou(b.spot) - distanceToYou(a.spot))
        .find(({ spot }) => {
          const [ex, ez] = entryPoint(spot);
          return Math.hypot(px - player.x, pz - player.z) > 5 && unseenRoute(ex, ez, px, pz);
        });
      if (caller) {
        tries.current++;
        fxOf(caller.spot.id).tell = 0;
        game.move(caller.p.name, null);
        spotSound(caller.spot.kind, caller.spot.position[0], caller.spot.position[2], 0.6);
        const [ex, ez] = entryPoint(caller.spot);
        walks.current.set(caller.p.name, { x: ex, z: ez, path: planPath(ex, ez, px, pz), to: PHONE, wait: 0, stepAt: 0, loud: 0.09, pace: "sneak" });
      }
    }

    // o pacaleala: unul dintre ei arunca ceva departe, sa sune ca cineva care intra intr-o ascunzatoare acolo
    if (decoys.current > 0 && playTime.current > 15 && t > decoyAt.current && Math.random() < dt * 0.05) {
      const thrower = game.players.find((p) => !p.caught && p.spot && !walks.current.has(p.name) && !lit.current.has(p.spot));
      if (thrower) {
        const from = spotById(thrower.spot!);
        const fromRoom = roomAt(from.position[0], from.position[2]);
        const targets = SPOTS.filter(
          (s) => dist(s, [from.position[0], from.position[2]]) > 6 && distanceToYou(s) > 5 && distanceToYou(s) < 16 && roomAt(s.position[0], s.position[2]) !== fromRoom,
        );
        const target = targets[Math.floor(Math.random() * targets.length)];
        if (target) {
          decoys.current--;
          decoyAt.current = t + 20;
          thud(target.position[0], target.position[2], 0.45);
          spotSound(target.kind, target.position[0], target.position[2], 0.55);
        }
      }
    }

    // botii se misca doar cat nu-i vezi, si mereu spre tine
    for (const name of game.players.filter((p) => !p.caught).map((p) => p.name)) {
      const current = useSeekStore.getState().players;
      const me = current.find((p) => p.name === name)!;
      if (!me.spot || walks.current.has(name)) continue;
      let mind = minds.current.get(name);
      if (!mind) {
        mind = { dark: 0, delay: between(L.delay), wet: 0, nerves: 0, tellAt: 0 };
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

      // stai langa el: il apuca frica (mai tare cand il luminezi); se aude din ascunzatoare, si la un moment dat fuge
      const close = distanceToYou(from);
      if (close < NERVE_RANGE && !stalking) mind.nerves = Math.min(1, mind.nerves + dt * (lit.current.has(me.spot) ? 0.3 : 0.15) * L.nerves);
      else mind.nerves = Math.max(0, mind.nerves - dt * 0.12);
      if (mind.nerves > NERVE_TELL && t > mind.tellAt) {
        mind.tellAt = t + between([2.5, 5]) / (0.5 + mind.nerves);
        spotSound(from.kind, from.position[0], from.position[2], 0.1 + 0.25 * mind.nerves);
      }
      if (L.bolt && mind.nerves >= 1) {
        // fuge cat mai departe de tine, intr-o ascunzatoare libera (nu sub apa)
        const away = SPOTS.filter((s) => !taken.has(s.id) && !isWater(s.kind) && fxOf(s.id).openTarget === 0 && distanceToYou(s) > close + 3 && dist(s, [from.position[0], from.position[2]]) < 10)
          .sort((a, b) => distanceToYou(b) - distanceToYou(a))
          .slice(0, 3);
        const to = away[Math.floor(Math.random() * away.length)];
        mind.nerves = 0;
        if (to) {
          leave(name, from, to, true);
          game.say({ en: "Someone bolted! Catch them in your light.", ro: "Cineva a fugit! Prinde-l în lumină." });
          mind.dark = 0;
          mind.delay = between(L.delay);
          continue;
        }
      }

      if (lit.current.has(me.spot) || stalking) {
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

      // nu iese din ascunzatoare cat te uiti spre ea
      const [fx, fz] = entryPoint(from);
      if (inYourView(fx, fz)) {
        mind.dark = mind.delay * 0.7;
        continue;
      }
      // se muta pe unde nu te uiti: de obicei mai aproape de tine, dar si pe langa, niciodata chiar sub nasul tau
      const options = SPOTS.filter((s) => {
        if (taken.has(s.id) || lit.current.has(s.id) || fxOf(s.id).openTarget !== 0) return false;
        const hop = dist(s, [from.position[0], from.position[2]]);
        const closer = distanceToYou(s);
        if (hop > HOP || closer < 2.5 || closer > gap + 2) return false;
        const [sx, sz] = entryPoint(s);
        return unseenRoute(fx, fz, sx, sz);
      });
      if (options.length === 0) {
        mind.dark = mind.delay * 0.6;
        continue;
      }
      leave(name, from, options[Math.floor(Math.random() * options.length)]);
      mind.dark = 0;
      mind.delay = between(L.delay);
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
      if (view.distance > REACH) return game.say({ en: "Too far. Get closer.", ro: "Prea departe. Apropie-te." });
      if (!game.light.on) return game.say({ en: "Your lantern is off. Press F.", ro: "Lanterna e stinsă. Apasă F." });
      if (!lit.current.has(view.id)) {
        const side = KIND[spotById(view.id).kind].litFrom;
        if (side === "around") return game.say({ en: "You can't see behind it. Walk around it.", ro: "Nu vezi în spatele lui. Dă ocol." });
        if (side === "front") return game.say({ en: "You can't see inside. Shine your light into the opening.", ro: "Nu vezi înăuntru. Luminează în deschizătură." });
        return game.say({ en: "It's too dark. Shine your light on it first.", ro: "Prea întuneric. Luminează întâi." });
      }

      const now = performance.now();
      const f = fxOf(view.id);
      if (now - lastCheck.current < 700 || f.openTarget === 1) return;
      lastCheck.current = now;

      const spot = spotById(view.id);
      f.openTarget = 1;
      thud(spot.position[0], spot.position[2], 0.7);

      const found = occupantAt(game.players, view.id);
      // cu prietenii: ascunzatoarea s-a deschis la ei; cine era inauntru e prins (si iti spune inapoi)
      if (coop.on && coop.role === "seek") sendEvent({ type: "opened", spot: view.id });
      if (found && !found.caught) {
        sting();
        game.addScore("hunt", 800);
        if (!(coop.on && coop.role === "seek")) {
          const [ex, ez] = entryPoint(spot);
          standAt(found.name, ex, ez);
          game.catchAt(view.id);
        }
        else closeAt.current.set(view.id, now + 2500);
        return;
      }
      game.addScore("precision", -200);
      played.current += MISS_COST * rules.current.battery;
      game.miss(view.id);
      // si in mijlocul ecranului: cada (si alte ascunzatori fara capac) nu se misca deloc cand o verifici, iar randul
      // din jurnal se pierdea; parea ca nu s-a intamplat nimic
      // cu numele ascunzatorii in fata (la unele, "gol" e chiar "empty": iesea "Empty: empty.")
      const empty = KIND[spot.kind].empty;
      game.say({ en: `${spot.name.en}: ${empty.en}.`, ro: `${spot.name.ro}: ${empty.ro}.` });
      closeAt.current.set(view.id, now + 1600);
    };
    canvas.addEventListener("click", click);
    return () => canvas.removeEventListener("click", click);
  }, [camera, gl]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const game = useSeekStore.getState();
      if (game.phase !== "playing" || game.paused || e.repeat) return;
      const id = POWER_IDS.find((p) => POWERS[p].code === e.code);
      if (!id) return;
      const t = clockNow.current;
      const p = abilities.current[id];
      if (t < p.ready) return game.say({ en: `${POWERS[id].name.en} is recharging: ${Math.ceil(p.ready - t)}s`, ro: `${POWERS[id].name.ro} se reîncarcă: ${Math.ceil(p.ready - t)}s` });
      p.ready = t + POWERS[id].cooldown * rules.current.cooldown;
      p.until = t + POWERS[id].duration;
      if (id === "sense") {
        whisper(player.x, player.z, 0.4);
        game.say({ en: "You can feel them. Watch for anything that trembles.", ro: "Îi simți. Uită-te după ce tremură." });
      } else if (id === "stalk") {
        game.say({ en: "They can't sense you. Move.", ro: "Nu te simt. Mișcă-te." });
      } else {
        // un loc departe de tine, in alta parte a casei
        const far = level.map.nodes.filter(([x, z]) => Math.hypot(x - player.x, z - player.z) > 6);
        const to = far[Math.floor(Math.random() * far.length)];
        if (!to) return;
        [player.x, player.z] = collide(to[0], to[1], 0.3);
        thud(player.x, player.z, 0.5);
        whisper(player.x, player.z, 0.3);
        game.say({ en: "You step out of the dark somewhere else.", ro: "Ieși din întuneric în altă parte." });
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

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
      {/* tu, Paznicul: cum ti l-ai facut in editor, cu felinarul in mana, cand te uiti in jos */}
      <OwnBody look={myLook} show={phase === "playing"} lantern />
      {inRoom && coop.role === "seek" ? <Peers tags={false} /> : <Walkers names={botNames("seek")} walks={walks} />}
      <Phone at={phoneAt} used={phoneUsed} />
      <Flashlight lightRef={light} autoSearch={false} power={power} mode={mode} centered reach={wallAhead} />
      {/* cine e prins nu mai sta ascuns: e in fata ascunzatorii, la vedere */}
      <LevelView occupied={(id) => players.some((p) => p.spot === id && !p.caught)} lookOf={lookOf} />
      {players.map((p) => {
        const at = p.caught ? caughtAt[p.name] : undefined;
        return at ? <CaughtKid key={p.name} name={p.name} at={at} /> : null;
      })}
      <Hazards />
      <Marks />
      <Dust follow />
    </>
  );
}

// unul prins: sta in picioare, la vedere, cu fata spre tine (inainte disparea din scena)
function CaughtKid({ name, at }: { name: string; at: { x: number; z: number; yaw: number } }) {
  const look = useMemo(() => botLook(name), [name]);
  return (
    <group position={[at.x, 0, at.z]} rotation={[0, at.yaw, 0]}>
      <Suspense fallback={null}>
        <Character look={look} action="idle" />
      </Suspense>
    </group>
  );
}

// cat e pana la primul perete in fata ta (pana la 1.6 m), pentru lanterna din mana
function wallAhead() {
  const dx = -Math.sin(player.yaw);
  const dz = -Math.cos(player.yaw);
  for (let d = 0.25; d <= 1.6; d += 0.25) if (!clearLine(player.x, player.z, player.x + dx * d, player.z + dz * d, 0.02)) return d - 0.25;
  return 1.6;
}
