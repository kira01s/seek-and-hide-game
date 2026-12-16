"use client";
import { Suspense, memo, useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Beam, Dust } from "../world";
import { Character, type Action } from "../character/Character";
import { botLook, lookFor, renderHider } from "../character/look";
import { useMyLook } from "../character/me";
import OwnBody from "../OwnBody";
import LevelView from "../level/LevelView";
import { fxOf } from "../level/fx";
import { ITEM_NAME, itemNear } from "../level/items";
import { KIND, isWater, spotSound } from "../level/kinds";
import { botNames, SPOTS, clearLine, collide, doorNear, entryPoint, behindDoor, level, pathLength, planPath, resetDoor, resetRoomDoors, roomAt, spotById, toWorld, updateDoors } from "../level/level";
import { pointIsLit, spotIsLit } from "../level/light";
import type { ItemKind, Spot } from "../level/types";
import { Walkers, startWalk, stepWalk, type Walk } from "../level/walk";
import { FirstPerson, footstepRange, isTouch, onTouch, player } from "../player";
import { creak, footstep, stopTerror, terror } from "../audio";
import { Bottles, MAX_BOTTLES, THROW_NAME, bottleNear, pickBottle, resetBottles, takeLanded, throwBottle } from "./throwables";
import { SCARE_TIME, SpectatorCam } from "./spectate";
import { coop, humanSeeker, livePeers, runsWatchman, sendEvent, sendState, takeEvents, useCoop } from "../net/coop";
import { updateVoice, voiceLevel } from "../net/voice";
import Peers from "../net/Peers";
import { alarm, beep, breathe, camStatic, caw, clank, crawl, dial, gasp, giggle, heartbeatAt, huntDrone, mutter, rattle, rustle, scream, shatter, siren, snapTrap, stalkerTheme, sting, stopStalkerTheme, thud, unlock, whisper } from "../audio";
import { TRACKER_RANGE, tracker } from "./tracker";
import { addMark, freshestMark, resetMarks } from "../level/marks";
import { mood, resetMood } from "../level/mood";
import { HAZARD_NAME, Hazards, addTrap, hazardSound, resetHazards, stepOn } from "../level/hazards";
import { favorite, remember } from "./habits";
import { micLevel, takeWords } from "./mic";
import {
  CageMarker,
  DISGUISES,
  DISGUISE_NAME,
  ExitMarker,
  FuseBox,
  FuseModel,
  KeyModel,
  doorPoints,
  exitDoor,
  pickMany,
} from "./extras";
import { useHideStore } from "./store";
import { useCut } from "../cutscene";
import { tx } from "@/lib/i18n";
import { WATCHMAN_IDS, WATCHMEN, chapterFor, isFinalNight, type WatchmanId } from "../story";
import { Boards, CAM_DRAIN, Glimpse, DIAL_TIME, FORCE_TIME, HEART_RANGE, Monitor, PEEK_RISK, Phone, WATCHMAN_RULES, securityCams } from "./advanced";
import { DroppedLantern, Signs } from "./signs";
import { extrasFor } from "./maps";
import { MAX_FUSES } from "./rules";
import { hasPerk, useProgressStore } from "../progress";
import { POLICE_TIMES, policeTier } from "./police";
import { prefs } from "../prefs";
import { SEEKER_LOOK, DURATION, PREP, SPEED, LOOK_TIME, CHECK_OPEN, CHECK_DONE, HEARING, SEEN_RATE, SWEEP_RANGE, RELOCATE, SPOOKED, WATER_REENTRY, PACE, HUNT_TIME, HUNT_REST, RETREAT_TIME, CAPTIVE_TIME, NIGHT_TIME, TRAP_HOLD, CRAWL_TIME, ALT_TIME, PILLS, type Seeker, rulesFor, anchor, you, bot, between, spotAnchor, spotNearYou, lockedSpots, nearestFree, routeNear, reachAt, held } from "./seeker";
import { Cover, Captive, snapshot } from "./parts";
import { AltExit, Alarms, BearTraps, ObjectiveItem, Phantom, Pills, Vases, Vents, alarmUntil, bearTraps, vaseBroken, ventStand } from "./objects";

const scareDir = new THREE.Vector3();

// prietenii din camera, verificati de Paznicul gazdei
const peerAt = new THREE.Vector3();
const peerSeen = new Map<string, number>();
const net = { sendAt: 0, runAt: 0, voiceAt: 0 };

// memo: fara proprietati, deci nu se mai redeseneaza cand se redeseneaza interfata din jur (orice schimbare din HUD
// reconstruia toata casa in React: o sacadare de cateva sute de ms, din cateva in cateva secunde)
export default memo(HideWorld);
function HideWorld() {
  const light = useRef<THREE.SpotLight>(null);
  const body = useRef<THREE.Group>(null);
  // ce face Paznicul acum: merge, se uita cu lanterna, numara
  const seekerAction = useRef<Action>("idle");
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
    purpose: "patrol",
    followAt: 0,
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
  // cine s-a abatut deja din drum ca sa nu dea de el (o data pe drum, ca sa nu se invarta pe loc)
  const ducked = useRef(new Set<string>());
  // cheia (unde e, daca ai luat-o) si usa de la intrare
  const keyAt = useRef<[number, number] | null>(null);
  const keyTaken = useRef(false);
  const exitShow = useRef(false);
  const exitAt = useMemo(() => exitDoor(), []);
  // descuiatul usii: dureaza, si nu te poti misca
  const unlocking = useRef({ active: false, progress: 0, soundAt: 0 });
  // ascunzatorile in care ai stat runda asta (Paznicul le tine minte pentru data viitoare)
  const remembered = useRef(new Set<string>());
  const micAt = useRef(0);
  // Directorul: cat de presat esti (0..1), si cand l-a trimis ultima data spre tine
  const menace = useRef(0);
  const retreatUntil = useRef(0);
  const nudgeAt = useRef(12);
  // vanatoarea si nervii tai
  const hunt = useRef({ until: 0, rest: 25, checkAt: 10, retargetAt: 0 });
  const nerves = useRef(1);
  // urmele tale cand fugi
  const markAt = useRef(0);
  // ce a invatat in runda asta: apa, ca te muti, ochi la spate
  const learned = useRef(new Set<string>());
  const moves = useRef(0);
  // sigurantele pentru tabloul de la usa
  const fuseAt = useRef<([number, number] | null)[]>(Array.from({ length: MAX_FUSES }, () => null));
  const fuseTaken = useRef<boolean[]>(Array.from({ length: MAX_FUSES }, () => false));
  const fusesPlaced = useRef(0);
  // cusca: unde ii duce pe cei prinsi, si pana cand ii mai poti salva
  const cageAt = useRef<[number, number] | null>(null);
  const captiveUntil = useRef(new Map<string, number>());
  // punctele care se strang pe secunda (supravietuire, curaj), trimise o data pe secunda
  const pending = useRef({ survival: 0, boldness: 0, flushAt: 0 });
  const nearMiss = useRef(false);
  const camBattery = useRef(1);
  const beepAt = useRef(0);
  const breathAt = useRef(0);
  // ceasul ultimului cadru (pentru tastele apasate intre cadre)
  const now = useRef(0);
  // ce are harta asta in plus: a doua iesire, obiectul secret, felul in care vaneaza el, ciori, ventilatie
  const extras = useMemo(() => extrasFor(map.id), [map]);
  // regulile rundei (dificultate, modificatori): le poti schimba in panoul de la inceput, pana intri
  const settings = useHideStore((s) => s.settings);
  const rules = useMemo(() => rulesFor(settings), [settings]);
  const perks = useMemo(() => {
    const p = useProgressStore.getState().progress;
    return { battery: hasPerk(p, "battery"), quiet: hasPerk(p, "quiet"), breath: hasPerk(p, "breath") };
  }, []);
  // piesele pentru a doua iesire: unde sunt, daca le-ai luat, daca le-ai dus
  const partAt = useRef<([number, number] | null)[]>([null, null]);
  const partTaken = useRef([false, false]);
  const partsDone = useRef([false, false]);
  const altUnlock = useRef({ active: false, progress: 0, soundAt: 0 });
  // obiectul secret si pastilele
  const secretAt = useRef<[number, number] | null>(null);
  const secretTaken = useRef(false);
  const pillAt = useRef<([number, number] | null)[]>(Array.from({ length: PILLS }, () => null));
  const pillTaken = useRef<boolean[]>(Array.from({ length: PILLS }, () => false));
  // psihoza: cat de tare iti joaca mintea feste, cand urmeaza urmatoarea naluca, fantoma care apare
  const psych = useRef(0);
  const psychAt = useRef(8);
  const phantom = useRef({ x: 0, z: 0, yaw: 0, until: 0 });
  // panda (Casa, Restaurantul): in ce ascunzatoare sta el, spre care merge, pana cand, cand incearca din nou
  const ambush = useRef<{ spot: string | null; pending: string | null; until: number; nextAt: number; closeId: string | null; closeAt: number }>({
    spot: null,
    pending: null,
    until: 0,
    nextAt: 35,
    closeId: null,
    closeAt: 0,
  });
  const trappedUntil = useRef(0);
  const alarmCool = useRef<number[]>([]);
  const crawlUntil = useRef(0);
  const crawlTo = useRef<[number, number] | null>(null);
  // povestea: capitolul locatiei, semnele deja gasite, felinarul cazut in ultima noapte
  const chapter = useMemo(() => chapterFor(map.id), [map]);
  const seenSigns = useRef(new Set(useProgressStore.getState().progress.story.signs));
  const fallen = useRef({ x: 0, z: 0, on: false, until: 0, done: false });
  // Paznicul noptii: cum vaneaza, si cand se mai aude semnul lui
  const who = useRef<WatchmanId | null>(null);
  const clueAt = useRef(0);
  // telefonul: unde e, daca ai sunat, formarea numarului, cand ajunge politia
  const phoneAt = useRef<[number, number] | null>(null);
  const phoneUsed = useRef(false);
  const dialing = useRef({ active: false, progress: 0 });
  // usa camerei Paznicului: o fortezi, nemiscat; si daca ai intrat deja o data
  const forcing = useRef({ active: false, progress: 0, soundAt: 0, heard: false });
  // a auzit ceva tare (usa fortata): alearga intr-acolo
  const rushUntil = useRef(0);
  // lanterna: cand iti iar oferi ajutorul, pana cand e valabila oferta de acum, pana cand vezi prin pereti
  const lure = useRef({ nextAt: 0, until: 0, reveal: 0 });
  // ceasul jocului, pentru tastele apasate in afara buclei
  const nowRef = useRef(0);
  const officeSeen = useRef(false);
  // cate secunde mai are politia pana ajunge (0: n-ai sunat); scade doar cat se joaca, nu si pe pauza
  const policeLeft = useRef(0);
  // monitorul camerelor de supraveghere
  const monitorAt = useRef<[number, number] | null>(null);
  // muzica lui, inima ta, crapatura usii
  const themeAt = useRef(0);
  const heardHeart = useRef(false);
  const peekWas = useRef(false);
  // camera ta filmeaza: cel mai apropiat cadru cu el, si cand ai facut ultima poza
  const shot = useRef({ best: 0, at: 0 });
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  // momentul in care te prinde: el iti apare in fata, cateva clipe, inainte de rezultat
  const scare = useRef({ on: false, at: 0, done: false });
  const phase = useHideStore((s) => s.phase);
  const paused = useHideStore((s) => s.paused);
  const players = useHideStore((s) => s.players);
  const setPaused = useHideStore((s) => s.setPaused);
  const hiddenIn = players.find((p) => p.you)?.spot ?? null;
  const disguised = useHideStore((s) => s.disguise !== null);
  const trapped = useHideStore((s) => s.trapped);
  const crawling = useHideStore((s) => s.crawling);
  const fusesNeeded = useHideStore((s) => s.fusesNeeded);
  const reading = useHideStore((s) => s.reading !== null);
  const active = phase === "prep" || phase === "playing";
  // vecinul secret: Paznicul e unul dintre prieteni; se ascunde doar celalalt
  const impostor = useHideStore((s) => s.impostor);
  const hiders = useMemo(() => (impostor ? botNames("hide").slice(0, 1) : botNames("hide")), [impostor]);
  const peeking = useHideStore((s) => s.peeking);
  // in filmul de la final (salvarea) ascunzatoarea ta se vede din afara, ca toate celelalte
  const filmOn = useCut((s) => Boolean(s.shots));
  const spectating = useHideStore((s) => s.spectating);
  const room = useCoop((s) => s.room);
  const watching = useHideStore((s) => s.watching);
  const reveal = useHideStore((s) => s.reveal);
  const locked = useHideStore((s) => s.locked);
  const cams = useMemo(() => securityCams(map), [map]);
  const seekerLook = useMemo(() => (impostor ? renderHider(lookFor(impostor)) : SEEKER_LOOK), [impostor]);
  // regulile Paznicului noptii (Walter aude tot, Emily nu vede departe, Jake nu se apropie de apa)
  const trait = () => (who.current ? WATCHMAN_RULES[who.current] : { pace: 1, hearing: 1, farSight: 1, skipWater: false, look: 1 });

  // un bot a ajuns in fata ascunzatorii; daca i-a luat-o cineva (tu?), cauta alta
  function arrive(name: string, w: Walk) {
    const game = useHideStore.getState();
    walks.current.delete(name);
    ducked.current.delete(name);
    const taken = new Set(game.players.map((p) => p.spot));
    if (ambush.current.spot) taken.add(ambush.current.spot);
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
    if (trait().skipWater && isWater(spotById(id).kind)) return;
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
    s.purpose = "investigate";
    s.path = planPath(s.x, s.z, x, z);
  }

  // a auzit ceva tare: vine in fuga, apoi cauta pe acolo
  function comeRunning(x: number, z: number, t: number) {
    investigate(x, z);
    const s = seeker.current;
    rushUntil.current = t + Math.min(8, pathLength(s.x, s.z, s.path) / 2.5);
  }

  // se opreste si se uita la ascunzatorile din jur
  function sweepHere() {
    const s = seeker.current;
    s.mode = "sweep";
    s.timer = 0;
    const water = learned.current.has("water");
    const dryOnly = trait().skipWater;
    s.queue = SPOTS.filter((x) => {
      if (dryOnly && isWater(x.kind)) return false;
      const [ex, ez] = entryPoint(x);
      const range = water && isWater(x.kind) ? SWEEP_RANGE * 1.6 : SWEEP_RANGE;
      return Math.hypot(ex - s.x, ez - s.z) < range && clearLine(s.x, s.z, ex, ez, 0.02);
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
    s.purpose = "patrol";
  }

  function afterCheck(t: number) {
    const s = seeker.current;
    s.checking = null;
    if (trait().skipWater) s.heard = s.heard.filter((id) => !isWater(spotById(id).kind));
    const next = s.heard.shift();
    if (next) goTo(next);
    else if (s.queue.length) s.mode = "sweep";
    else patrol(t);
  }

  // a auzit ceva intr-o ascunzatoare
  function hear(id: string, chance: number) {
    const s = seeker.current;
    const spot = spotById(id);
    if (Math.hypot(spot.position[0] - s.x, spot.position[2] - s.z) > HEARING * trait().hearing || Math.random() > chance * trait().hearing) return;
    if (s.mode === "walk" && !s.goal) goTo(id);
    else if (!s.heard.includes(id)) s.heard.push(id);
    if (learned.current.has("moves")) {
      const around = SPOTS.filter((x) => x.id !== id && !s.heard.includes(x.id))
        .sort((a, b) => Math.hypot(a.position[0] - spot.position[0], a.position[2] - spot.position[2]) - Math.hypot(b.position[0] - spot.position[0], b.position[2] - spot.position[2]))
        .slice(0, 2);
      for (const x of around) s.heard.push(x.id);
    }
  }

  // unde trebuie sa ajungi acum (acolo te asteapta el cand pandeste)
  function nextObjective(): [number, number] | null {
    const game = useHideStore.getState();
    if (game.carry) return game.carry.kind === "fuse" ? exitAt : extras.alt.at;
    const fi = fuseAt.current.findIndex((p, i) => p && !fuseTaken.current[i]);
    if (fi >= 0) return fuseAt.current[fi];
    const pi = partAt.current.findIndex((p, i) => p && !partTaken.current[i]);
    if (pi >= 0) return partAt.current[pi];
    if (keyAt.current && !keyTaken.current) return keyAt.current;
    return exitAt;
  }

  // a auzit ceva de departe (o capcana, o alarma, un tipat): se uita intr-acolo, apoi vine
  function alert(x: number, z: number, range: number) {
    const s = seeker.current;
    if (useHideStore.getState().phase !== "playing" || Math.hypot(x - s.x, z - s.z) > range || s.mode === "check") return;
    s.mode = "listen";
    s.timer = 0;
    s.heardAt = [x, z];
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
    nowRef.current = t;
    const dt = Math.min(delta, 0.1);
    const mine = game.players.find((p) => p.you)?.spot ?? null;
    now.current = t;
    // in Practica nu e niciun Paznic
    const inert = !rules.seeker;

    // cat te ascunzi, e putin luminat, ca sa vezi pe unde mergi
    if (ambient.current) ambient.current.intensity = game.phase === "prep" ? map.theme.ambientPrep : map.theme.ambient;

    if (game.paused) return;

    // usile dintre camere: el si prietenele le deschid cand trec; o usa inchisa de tine il face curios
    if (game.phase === "prep" || game.phase === "playing") {
      const movers = [{ x: s.x, z: s.z, who: "seeker" }, ...[...walks.current.values()].map((w) => ({ x: w.x, z: w.z, who: "bot" }))];
      for (const { door, who } of updateDoors(dt, movers)) {
        creak(door.x, door.z, who === "seeker" ? 0.7 : 0.4);
        if (who === "seeker" && door.byYou && game.phase === "playing" && !inert && Math.random() < 0.5) {
          const len = Math.hypot(door.x - s.x, door.z - s.z) || 1;
          investigate(door.x + ((door.x - s.x) / len) * 2.5, door.z + ((door.z - s.z) / len) * 2.5);
        }
        door.byYou = false;
      }
      // sticla sparta: se duce sa vada ce a fost (si capcanele de langa se declanseaza)
      for (const hit of takeLanded()) {
        for (const tr of bearTraps)
          if (tr.armed && Math.hypot(tr.x - hit.x, tr.z - hit.z) < 1) {
            tr.armed = false;
            snapTrap(tr.x, tr.z, 1);
          }
        if (game.phase === "playing" && !inert) alert(hit.x, hit.z, hit.range);
        if (coop.on && !runsWatchman()) sendEvent({ type: "noise", x: hit.x, z: hit.z, range: hit.range });
      }
    }
    // prins, dar prietenele inca se ascund: tu doar privesti, el nu te mai cauta
    if (game.spectating && !scare.current.on) {
      player.x = level.bounds.maxX + 60;
      player.z = level.bounds.maxZ + 60;
      player.moving = false;
    }

    // ---- jocul cu prietenii: starea ta pleaca la ei, a lor vine la tine ----
    if (coop.on) {
      // ceasul paginii, nu al scenei (scena o ia de la zero la fiecare runda)
      const wall = performance.now() / 1000;
      const meCaught = Boolean(game.players.find((p) => p.you)?.caught);
      const [mx, mz] = mine ? entryPoint(spotById(mine)) : [player.x, player.z];
      updateVoice({ x: mx, z: mz, yaw: player.yaw });
      if (wall > net.sendAt) {
        net.sendAt = wall + 0.125;
        sendState(
          { x: player.x, z: player.z, yaw: player.yaw, crouch: player.crouch, spot: mine, caught: meCaught || game.phase === "lost", out: game.phase === "won", name: useCoop.getState().members.find((m) => m.id === coop.id)?.name ?? "Friend" },
          { x: s.x, z: s.z, ax: aim.x, az: aim.z, phase: game.phase, lit: (l?.intensity ?? 0) > 1 },
        );
      }
      // ce faci tu se aude la Paznicul gazdei
      const shout = (x: number, z: number, range: number) => {
        if (!runsWatchman()) sendEvent({ type: "noise", x, z, range });
        else if (game.phase === "playing") alert(x, z, range);
      };
      if (!mine && player.running && player.moving && wall > net.runAt) {
        net.runAt = wall + 0.6;
        if (!runsWatchman()) shout(player.x, player.z, footstepRange());
      }
      const talk = voiceLevel();
      if (talk > 0.2 && wall > net.voiceAt && !meCaught) {
        net.voiceAt = wall + 1.5;
        shout(mx, mz, 4 + talk * 14);
      }
      for (const ev of takeEvents()) {
        if (ev.type === "noise" && runsWatchman() && game.phase === "playing" && !inert) alert(ev.x, ev.z, ev.range);
        if (ev.type === "caught" && ev.to === coop.id && game.phase === "playing" && !meCaught) {
          sting();
          game.seenInHall();
        }
        if (ev.type === "opened" && mine && ev.spot === mine && game.phase === "playing") {
          sting();
          game.catchAt(mine);
        }
      }
      // gazda: Paznicul ii vede si pe prietenii care umbla prin lumina lui
      if (runsWatchman() && l && game.phase === "playing" && !inert) {
        for (const [id, p] of livePeers()) {
          if (p.spot || p.caught) continue;
          peerAt.set(p.x, p.crouch ? 0.55 : 1.2, p.z);
          const lit = l.intensity > 1 && Math.hypot(p.x - s.x, p.z - s.z) < 14 && clearLine(s.x, s.z, p.x, p.z, 0.05) && pointIsLit(l, peerAt, scene);
          const v = Math.max(0, (peerSeen.get(id) ?? 0) + (lit ? dt * 1.1 * rules.seen : -dt * 0.5));
          peerSeen.set(id, v);
          if (v > 0.35 && t - s.chasedAt > 3 && s.mode !== "check") {
            s.chasedAt = t;
            investigate(p.x, p.z);
          }
          if (v >= 1) {
            peerSeen.set(id, 0);
            sendEvent({ type: "caught", to: id });
          }
        }
      }
      // ceilalti: Paznicul e al gazdei; il urmam lin
      const sk = coop.seeker;
      if (!runsWatchman() && sk) {
        const k = Math.min(1, dt * 10);
        s.x += (sk.x - s.x) * k;
        s.z += (sk.z - s.z) * k;
        aim.set(aim.x + (sk.ax - aim.x) * k, aim.y, aim.z + (sk.az - aim.z) * k);
        s.mode = "walk";
        s.path = [];
        s.goal = null;
        if (sk.phase === "playing" && game.phase === "prep") game.begin();
        // Paznicul e un prieten: i s-a terminat lanterna (sau a renuntat) = ai scapat
        if (humanSeeker() && sk.phase === "lost" && game.phase === "playing" && !game.spectating) {
          game.addScore("survival", 1000);
          game.survive();
        }
      }
    }

    if (!mine && game.peeking) game.setPeeking(false);
    const peekNow = Boolean(mine && game.peeking);
    if (peekNow !== peekWas.current) {
      peekWas.current = peekNow;
      const door = mine ?? null;
      if (door && fxOf(door).openTarget !== 1) fxOf(door).openTarget = peekNow ? 0.22 : 0;
      if (peekNow && door) rustle(...entryPoint(spotById(door)), 0.08);
    }

    // ce poti face aici
    if ((game.phase === "prep" || game.phase === "playing") && !game.spectating) {
      const here = (mine ? roomAt(...entryPoint(spotById(mine))) : roomAt(player.x, player.z))?.name;
      game.setRoom(here ? tx(here) : "");
      const near = mine ? null : spotNearYou();
      const thing = mine || near ? null : itemNear(player.x, player.z);
      const carried = held();
      // pe telefon e buton, pe calculator tasta
      const key = (k: string) => (isTouch() ? "" : `${k} · `);
      const atKey = keyAt.current && !keyTaken.current && Math.hypot(keyAt.current[0] - player.x, keyAt.current[1] - player.z) < 1;
      const nearExit = Math.hypot(exitAt[0] - player.x, exitAt[1] - player.z) < 1.3;
      const atExit = game.hasKey && nearExit;
      const close = (p: [number, number] | null, r = 1) => Boolean(p) && Math.hypot(p![0] - player.x, p![1] - player.z) < r;
      const fuse = fuseAt.current.findIndex((p, i) => !fuseTaken.current[i] && close(p));
      const part = partAt.current.findIndex((p, i) => !partTaken.current[i] && close(p));
      const atAlt = close(extras.alt.at, 1.3);
      const allParts = game.parts.every(Boolean);
      const atSecret = !secretTaken.current && close(secretAt.current);
      const pill = pillAt.current.findIndex((p, i) => !pillTaken.current[i] && close(p));
      const vent = extras.vents.findIndex((v) => close(ventStand(v), 1));
      const trap = player.crouch ? bearTraps.findIndex((b) => b.armed && Math.hypot(b.x - player.x, b.z - player.z) < 0.8) : -1;
      const busy = game.carry;
      const paper = chapter.signs.find((x) => (x.kind === "note" || x.kind === "file") && x.at && close([x.at[0], x.at[2]], 1.1));
      const atLantern = fallen.current.on && close([fallen.current.x, fallen.current.z], 1.5);
      const captive = cageAt.current && Math.hypot(cageAt.current[0] - player.x, cageAt.current[1] - player.z) < 1.4
        ? game.players.find((p) => p.captive)
        : undefined;
      const atMonitor = !mine && close(monitorAt.current, 1.2);
      const atPhone = !mine && close(phoneAt.current, 1.1);
      const bottleHere = !mine && bottleNear(player.x, player.z);
      const doorHere = mine ? null : doorNear(player.x, player.z);
      const shut = level.door;
      const atDoor = !mine && shut && shut.locked && shut.open < 0.5 && close([shut.x, shut.z], 1.2);
      game.setPrompt(
        game.watching !== null
          ? tx(onTouch({ en: "1 · 2 · 3 switch camera · E leave the monitor", ro: "1 · 2 · 3 schimbi camera · E pleci de la monitor" }, { en: "Switch cameras below · Leave when you're done", ro: "Schimbi camera de jos · Pleci când ai terminat" }))
          : dialing.current.active
            ? tx({ en: `Dialing the police… ${Math.round(dialing.current.progress * 100)}% · don't move`, ro: `Suni la poliție… ${Math.round(dialing.current.progress * 100)}% · nu te mișca` })
          : forcing.current.active
            ? tx({ en: `Forcing the lock… ${Math.round(forcing.current.progress * 100)}% · don't move`, ro: `Forțezi încuietoarea… ${Math.round(forcing.current.progress * 100)}% · nu te mișca` })
          : game.reading
          ? `${key("E")}${tx({ en: "close", ro: "închide" })}`
          : !mine && atLantern
            ? `${key("E")}${tx({ en: "take the lantern", ro: "ia felinarul" })}`
          : atMonitor
            ? `${key("E")}${tx({ en: "watch the security cameras", ro: "uită-te pe camerele de supraveghere" })}`
          : atPhone && !phoneUsed.current
            ? `${key("E")}${tx({ en: "call the police", ro: "sună la poliție" })}`
          : atPhone
            ? tx({ en: "You already called. Stay hidden.", ro: "Ai sunat deja. Stai ascuns." })
          : atDoor
            ? `${key("E")}${tx({ en: "force the lock (he'll hear it)", ro: "forțează încuietoarea (o să audă)" })}`
          : !mine && paper
            ? `${key("E")}${tx(paper.kind === "file" ? { en: "read the report", ro: "citește dosarul" } : { en: "read the note", ro: "citește biletul" })}`
          : unlocking.current.active
          ? tx({ en: `Unlocking the door… ${Math.round(unlocking.current.progress * 100)}% · don't move`, ro: `Descui ușa… ${Math.round(unlocking.current.progress * 100)}% · nu te mișca` })
          : altUnlock.current.active
            ? `${tx(extras.alt.name)}… ${Math.round(altUnlock.current.progress * 100)}% · ${tx({ en: "don't move", ro: "nu te mișca" })}`
          : game.trapped
            ? tx({ en: "You're caught in a trap! Pulling free…", ro: "Ești prins în capcană! Smucește-te…" })
          : !mine && busy && busy.kind === "fuse" && nearExit
            ? `${key("E")}${tx({ en: "put the fuse in the box", ro: "pune siguranța în tablou" })}`
          : !mine && busy && busy.kind === "part" && atAlt
            ? `${key("E")}${tx({ en: `drop off ${busy.name} at ${tx(extras.alt.name).toLowerCase()}`, ro: `lasă ${busy.name} la ${tx(extras.alt.name).toLowerCase()}` })}`
          : !mine && trap >= 0
            ? `${key("E")}${tx({ en: "disarm the trap", ro: "dezarmează capcana" })}`
          : !mine && (fuse >= 0 || part >= 0) && busy
            ? tx({ en: `Your hands are full (${busy.name}) · ${key("G")}drop it`, ro: `Ai mâna ocupată cu ${busy.name} · ${key("G")}o lași jos` })
          : !mine && part >= 0
            ? `${key("E")}${tx({ en: "take ", ro: "ia " })}${tx(extras.alt.parts[part].name)}`
          : !mine && atSecret
            ? `${key("E")}${tx({ en: "take ", ro: "ia " })}${tx(extras.secret.name)}`
          : !mine && pill >= 0
            ? `${key("E")}${tx({ en: "take the pills", ro: "ia pastilele" })}`
          : !mine && atAlt && allParts
            ? `${key("E")}${tx(extras.alt.verb)}`
          : !mine && atAlt
            ? `${tx(extras.alt.name)} · ${tx({ en: "parts", ro: "piese" })} ${game.parts.filter(Boolean).length}/${extras.alt.parts.length}`
          : !mine && vent >= 0 && !busy
            ? `${key("E")}${tx({ en: "crawl through the vent", ro: "târăște-te prin ventilație" })}`
          : game.disguise
            ? `${key("T")}${tx({ en: `drop the disguise`, ro: `nu mai fi ${tx(DISGUISE_NAME[game.disguise])}` })}`
            : !mine && atKey
              ? `${key("E")}${tx({ en: "take the key", ro: "ia cheia" })}`
              : !mine && fuse >= 0
                ? `${key("E")}${tx({ en: "take the fuse", ro: "ia siguranța" })}`
                : !mine && captive
                  ? `${key("E")}${tx({ en: `free ${captive.name}`, ro: `eliberează-o pe ${captive.name}` })}`
                  : !mine && atExit
                ? game.fuses < game.fusesNeeded
                  ? tx({ en: `No power to the lock · fuses ${game.fuses}/${game.fusesNeeded}`, ro: `Yala n-are curent · siguranțe ${game.fuses}/${game.fusesNeeded}` })
                  : `${key("E")}${tx({ en: "unlock the door and escape", ro: "descuie ușa și fugi" })}`
                : mine
          ? `${key("E")}${tx({ en: "get out", ro: "ieși" })}`
          : near
            ? game.players.some((p) => p.spot === near)
              ? `${tx(spotById(near).name)}: ${tx({ en: "taken", ro: "ocupat" })}`
              : `${key("E")}${tx({ en: "hide ", ro: "ascunde-te " })}${tx(spotById(near).label)}`
            : thing
              ? `${key("E")}${tx({ en: "take ", ro: "ia " })}${tx(ITEM_NAME[thing.kind].name)}`
              : carried
                ? player.covered
                  ? `${key("Q")}${tx({ en: "come out from ", ro: "ieși de " })}${tx(ITEM_NAME[carried.kind].with)}`
                  : `${key("Q")}${tx({ en: "hide under ", ro: "acoperă-te cu " })}${tx(ITEM_NAME[carried.kind].name)}`
                : bottleHere
                  ? `${key("E")}${tx({ en: "pick up the ", ro: "ia " })}${tx(THROW_NAME[bottleHere.kind])}${tx({ en: " (throw it to fool him)", ro: " (o arunci ca să-l păcălești)" })}`
                  : doorHere
                    ? `${key("E")}${tx(doorHere.target > 0.5 ? { en: "close the door", ro: "închide ușa" } : { en: "open the door", ro: "deschide ușa" })}`
                    : null,
      );
    }

    // ai calcat pe cioburi, pe o scandura, pe crengi
    if ((game.phase === "prep" || game.phase === "playing") && !mine && player.moving) {
      const h = stepOn(player.x, player.z, t);
      if (h) {
        hazardSound(h, player.crouch ? 0.3 : player.running ? 1 : 0.65);
        game.say(HAZARD_NAME[h.kind]);
        const range = player.crouch ? 3 : player.running ? 12 : 8;
        if (game.phase === "playing" && Math.hypot(h.x - s.x, h.z - s.z) < range && s.mode !== "check") {
          s.mode = "listen";
          s.timer = 0;
          s.heardAt = [h.x, h.z];
        }
      }
    }

    // capcana pentru urs: ghemuit o vezi la timp; altfel te prinde si se aude in toata casa
    if ((game.phase === "prep" || game.phase === "playing") && !mine) {
      if (game.trapped && t > trappedUntil.current) game.setTrapped(false);
      if (player.moving && !player.crouch && !game.trapped) {
        const b = bearTraps.find((x) => x.armed && Math.hypot(x.x - player.x, x.z - player.z) < 0.42);
        if (b) {
          b.armed = false;
          trappedUntil.current = t + TRAP_HOLD;
          game.setTrapped(true);
          snapTrap(b.x, b.z, 1);
          gasp();
          game.say({ en: "You stepped into a trap!", ro: "Ai călcat într-o capcană!" });
          alert(b.x, b.z, 25);
        }
      }
      // in fuga darami vazele
      if (player.moving && player.running) {
        extras.vases.forEach(([vx, vz], i) => {
          if (vaseBroken[i] || Math.hypot(vx - player.x, vz - player.z) > 0.9) return;
          vaseBroken[i] = true;
          shatter(vx, vz, 1);
          game.say({ en: "You knocked over a vase!", ro: "Ai dărâmat o vază!" });
          alert(vx, vz, 14);
        });
      }
      // ciorile zboara cand fugi pe sub ele; senzorii te simt cand nu esti ghemuit
      if (player.moving && !inert) {
        extras.alarms.forEach((a, i) => {
          const trigger = a.kind === "crow" ? player.running : !player.crouch;
          if (!trigger || t < (alarmCool.current[i] ?? 0) || Math.hypot(a.at[0] - player.x, a.at[1] - player.z) > a.radius) return;
          alarmCool.current[i] = t + 25;
          alarmUntil[i] = t + (a.kind === "crow" ? 25 : 3);
          (a.kind === "crow" ? caw : alarm)(a.at[0], a.at[1], 1);
          game.say(a.kind === "crow" ? { en: "The crows flew off, cawing!", ro: "Ciorile au zburat croncănind!" } : { en: "A motion sensor caught you!", ro: "Senzorul de mișcare te-a simțit!" });
          alert(a.at[0], a.at[1], 60);
        });
      }
      if (game.phase === "playing" && player.moving && player.running) game.markRan();
    }

    // ---- semnele de pe pereti: le gasesti cand te uiti la ele de aproape ----
    if ((game.phase === "prep" || game.phase === "playing") && !mine) {
      for (const sign of chapter.signs) {
        if (sign.kind !== "wall" || !sign.at || seenSigns.current.has(sign.id)) continue;
        const dx = sign.at[0] - player.x;
        const dz = sign.at[2] - player.z;
        const d = Math.hypot(dx, dz);
        if (d > 3.2 || d < 0.01) continue;
        // te uiti spre el, si esti in fata lui, nu in spatele peretelui
        const looking = (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d;
        const inFront = Math.sin(sign.yaw ?? 0) * -dx + Math.cos(sign.yaw ?? 0) * -dz;
        if (looking < 0.82 || inFront <= 0) continue;
        // nici prin usa inchisa
        if (behindDoor(player.x, player.z, sign.at[0], sign.at[2])) continue;
        seenSigns.current.add(sign.id);
        useProgressStore.getState().addSign(sign.id);
        const found = chapter.signs.filter((x) => seenSigns.current.has(x.id)).length;
        game.say({
          en: `On the wall: "${tx(sign.text).replace(/\n/g, " ")}" · ${found}/${chapter.signs.length} messages`,
          ro: `Scris pe perete: „${tx(sign.text).replace(/\n/g, " ")}” · ${found}/${chapter.signs.length}`,
        });
      }
    }

    // te tarasti prin ventilatie: iesi pe partea cealalta, unde el nu te poate urma
    if (crawlUntil.current && t > crawlUntil.current && crawlTo.current) {
      crawlUntil.current = 0;
      [player.x, player.z] = crawlTo.current;
      crawl(player.x, player.z, 0.2);
      seen.current = 0;
      game.setCrawling(false);
    }

    if (game.phase === "prep") {
      // ceilalti doi fug si ei sa se ascunda, de la usa
      if (prep.current === 0) {
        // obiectele se ascund de fiecare data in alte locuri; ce ai facut in noptile trecute ramane facut
        const carried = game.carryOver;
        const need = game.fusesNeeded;
        const places = pickMany(1 + need + extras.alt.parts.length + 1 + PILLS + 1 + 2, [extras.alt.at, exitAt]);
        let next = 0;
        const take = () => places[next++ % Math.max(1, places.length)] ?? null;
        keyTaken.current = Boolean(carried?.key);
        exitShow.current = keyTaken.current;
        keyAt.current = keyTaken.current ? null : take();
        fusesPlaced.current = carried?.fuses ?? 0;
        for (let i = 0; i < MAX_FUSES; i++) {
          const gone = i < fusesPlaced.current || i >= need;
          fuseTaken.current[i] = gone;
          fuseAt.current[i] = gone ? null : take();
        }
        extras.alt.parts.forEach((_, i) => {
          const done = Boolean(carried?.parts[i]);
          partsDone.current[i] = done;
          partTaken.current[i] = done;
          partAt.current[i] = done ? null : take();
        });
        secretTaken.current = Boolean(carried?.secret);
        secretAt.current = secretTaken.current ? null : take();
        for (let i = 0; i < PILLS; i++) {
          pillTaken.current[i] = false;
          pillAt.current[i] = take();
        }
        cageAt.current = take() ?? keyAt.current;
        phoneAt.current = take();
        monitorAt.current = map.office ? map.office.monitor.at : take();
        resetDoor();
        resetRoomDoors(0.3);
        resetBottles();
        forcing.current.active = false;
        lure.current = { nextAt: 0, until: 0, reveal: 0 };
        officeSeen.current = false;
        phoneUsed.current = false;
        policeLeft.current = 0;
        shot.current = { best: 0, at: 0 };
        // cine tine felinarul in noaptea asta (la vecinul secret e unul dintre voi, iar in Practica nu e nimeni)
        who.current = inert || game.impostor ? null : WATCHMAN_IDS[Math.floor(Math.random() * WATCHMAN_IDS.length)];
        game.setWatchman(who.current);
        clueAt.current = 0;
        // modul "5 nopti": de la o noapte la alta casa se schimba; cateva ascunzatori sunt batute in cuie
        lockedSpots.clear();
        if (game.settings.nights && game.night > 1) {
          for (const sp of [...SPOTS].sort(() => Math.random() - 0.5).slice(0, (game.night - 1) * 2)) lockedSpots.add(sp.id);
          game.say({
            en: `Night ${game.night}. The house has changed: ${lockedSpots.size} hiding spots are nailed shut, and he's faster.`,
            ro: `Noaptea ${game.night}. Casa s-a schimbat: ${lockedSpots.size} ascunzători sunt bătute în cuie, iar el e mai rapid.`,
          });
        } else if (game.settings.nights) {
          game.say({ en: "Night 1 of 5. Last until his lantern dies, and the next night begins.", ro: "Noaptea 1 din 5. Rezistă până i se stinge lanterna și începe noaptea următoare." });
        }
        game.setLocked([...lockedSpots]);
        if (game.impostor)
          game.say({ en: "One of your friends isn't who they seem. Trust no one.", ro: "Una dintre prietenele tale nu e cine pare. Nu te încrede în nimeni." });
        // capcanele pentru urs, prin usile dintre camere (nu langa intrare)
        bearTraps.length = 0;
        vaseBroken.length = 0;
        alarmUntil.length = 0;
        const doors = doorPoints()
          .filter(([x, z]) => Math.hypot(x - map.start[0], z - map.start[1]) > 3)
          .sort(() => Math.random() - 0.5);
        // capcanele de vanatoare au sens doar in padure (langa cabana padurarului); in rest doar cu modificatorul "Double traps"
        const hunting = map.id === "padure";
        const traps = inert ? 0 : hunting ? rules.traps * (rules.mods.has("doubleTraps") ? 2 : 1) + (game.settings.nights ? game.night - 1 : 0) : rules.mods.has("doubleTraps") ? rules.traps : 0;
        for (const [x, z] of doors.slice(0, Math.min(8, traps))) bearTraps.push({ x, z, rot: Math.random() * Math.PI, armed: true });
        resetMarks();
        resetMood();
        resetHazards();
        const claimed = new Set<string | null>();
        const [sx, sz] = map.start;
        // cu un prieten pe post de Paznic nu sunt boti (vezi store)
        if (!(coop.on && humanSeeker())) hiders.forEach((name, i) => {
          const options = SPOTS.filter((x) => !claimed.has(x.id) && !lockedSpots.has(x.id));
          const to = options[Math.floor(Math.random() * options.length)];
          claimed.add(to.id);
          walks.current.set(name, startWalk(sx + (i ? 0.7 : -0.7), sz, to, { wait: 0.6 + i * 1.8, loud: 0.14, pace: "jog" }));
        });
        // impostorul nu numara la usa: pleaca si el, ca si cum s-ar duce sa se ascunda
        if (game.impostor) {
          const far = map.nodes.reduce((a, n) => (Math.hypot(n[0] - sx, n[1] - sz) > Math.hypot(a[0] - sx, a[1] - sz) ? n : a));
          s.x = sx + 0.7;
          s.z = sz;
          investigate(far[0], far[1]);
          s.purpose = "patrol";
        }
      }
      // impostorul fuge prin casa cat numarati voi
      if (game.impostor && s.path.length) {
        const [nx, nz] = s.path[0];
        const d = Math.hypot(nx - s.x, nz - s.z);
        const step = Math.min(d, SPEED * PACE.search * dt);
        if (d > 0.001) {
          s.x += ((nx - s.x) / d) * step;
          s.z += ((nz - s.z) / d) * step;
          aim.set(s.x + ((nx - s.x) / d) * 4, 0.5, s.z + ((nz - s.z) / d) * 4);
        }
        if (d < 0.05) s.path.shift();
      }
      prep.current += dt;
      const left = Math.max(0, Math.ceil(PREP - prep.current));
      // Paznicul numara cu voce tare: o bataie in usa la fiecare secunda
      if (left !== counted.current) {
        counted.current = left;
        if (left > 0 && !game.impostor) thud(s.x, s.z, 0.3);
      }
      game.readout({ battery: 100, breath: 100, exposed: false, suspicion: 0, prepLeft: left, nerves: 100, psychosis: 0, heart: 0 });
      if (left === 0) game.begin();
    }
    // a terminat de numarat (sau ai zis tu "gata"): cine mai fugea intra unde a apucat, iar el porneste prin casa
    if (game.phase === "playing" && played.current === 0 && (game.impostor || (s.mode === "walk" && !s.path.length && !s.goal))) {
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
      if (mine && !remembered.current.has(mine)) {
        remembered.current.add(mine);
        remember(map.id, mine);
      }
      const fav = inert ? null : favorite(map.id);
      if (inert) {
        s.x = 999;
        s.z = 999;
      } else if (fav && SPOTS.some((x) => x.id === fav.id)) {
        game.say({ en: "The Watchman seems to know where you hid last time…", ro: "Paznicul pare să știe unde te-ai ascuns data trecută…" });
        // a lasat si niste sticle in fata, sa auda daca te intorci acolo
        const [ex, ez] = entryPoint(spotById(fav.id));
        addTrap(ex, ez);
        goTo(fav.id);
      } else patrol(t);
    }

    // botii pe drum: cat numara se grabesc, dupa se furiseaza
    for (const [name, w] of walks.current) {
      if (game.phase === "playing" && l && l.intensity > 1) {
        bot.set(w.x, 0.75, w.z);
        const gap = Math.hypot(w.x - s.x, w.z - s.z);
        if (gap < 9 && pointIsLit(l, bot, scene)) {
          walks.current.delete(name);
          sting();
          game.catchInHall(name, tx(roomAt(w.x, w.z)?.name ?? { en: "in the open", ro: "la vedere" }));
          continue;
        }
      }
      // il vede venind: nu-si continua drumul prin fata lui, se baga in prima ascunzatoare libera de langa ea
      if (game.phase === "playing" && w.wait <= 0 && !ducked.current.has(name) && !ambush.current.spot) {
        const gap = Math.hypot(w.x - s.x, w.z - s.z);
        if (gap < 8 && clearLine(w.x, w.z, s.x, s.z, 0.05)) {
          ducked.current.add(name);
          const taken = new Set([...game.players.map((p) => p.spot), ...[...walks.current.entries()].filter(([n]) => n !== name).map(([, x]) => x.to)]);
          const away = SPOTS.filter((x) => {
            if (taken.has(x.id) || lockedSpots.has(x.id) || fxOf(x.id).openTarget !== 0 || lit.current.has(x.id) || isWater(x.kind)) return false;
            const [ex, ez] = entryPoint(x);
            return Math.hypot(ex - w.x, ez - w.z) < 4 && Math.hypot(ex - s.x, ez - s.z) > gap;
          }).sort((a, b) => Math.hypot(a.position[0] - w.x, a.position[2] - w.z) - Math.hypot(b.position[0] - w.x, b.position[2] - w.z))[0];
          if (away) {
            walks.current.set(name, startWalk(w.x, w.z, away, { loud: 0.05, pace: "jog" }));
            continue;
          }
        }
      }
      const crunch = stepOn(w.x, w.z, t);
      if (crunch) {
        hazardSound(crunch, 0.5);
        if (game.phase === "playing" && Math.hypot(w.x - s.x, w.z - s.z) < 8 && s.mode !== "check") {
          s.mode = "listen";
          s.timer = 0;
          s.heardAt = [w.x, w.z];
        }
      }
      if (stepWalk(w, dt, game.phase === "prep" ? 1.9 : 1.2, t)) arrive(name, w);
    }

    // cat numara, sta cu fata la usa de la intrare
    if (game.phase === "prep" && !game.impostor) aim.set(s.x - Math.sin(map.countYaw) * 3, 1.4, s.z - Math.cos(map.countYaw) * 3);
    // numara cu fata la usa, merge greu, sau se opreste si cauta cu lanterna
    seekerAction.current = fallen.current.on
      ? "dead"
      : game.impostor
        ? s.path.length || s.mode === "walk" ? "walk" : "idle"
        : game.phase !== "playing"
          ? "talk"
          : s.mode === "walk"
            ? "walk"
            : // deschide o ascunzatoare: se apleaca la cele joase (sub pat, sub masa), intinde mana la celelalte
              s.mode === "check" && s.checking
              ? spotById(s.checking).anchorY < 0.7
                ? "crouch"
                : "interact"
              : "torch";
    const meCaughtNow = Boolean(game.players.find((p) => p.you)?.caught);
    if (!meCaughtNow) scare.current.done = false;
    else if (!scare.current.on && !scare.current.done && !inert && !game.impostor) {
      scare.current = { on: true, at: t, done: false };
      scream(camera.position.x, camera.position.z, 0.9);
    }
    if (scare.current.on) {
      if (t - scare.current.at > SCARE_TIME) {
        scare.current.on = false;
        scare.current.done = true;
      } else {
        // chiar in fata ta, uitandu-se la tine
        const dir = camera.getWorldDirection(scareDir);
        const len = Math.hypot(dir.x, dir.z) || 1;
        s.x = camera.position.x + (dir.x / len) * 0.85;
        s.z = camera.position.z + (dir.z / len) * 0.85;
        aim.set(camera.position.x, 1.5, camera.position.z);
        seekerAction.current = "interact";
      }
    }
    if (body.current) {
      body.current.visible = !inert && !ambush.current.spot && !useCut.getState().shots;
      body.current.position.set(s.x, 0, s.z);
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
      stopTerror();
      return;
    }

    // bateria lui: cand se stinge, ai scapat (cand Paznicul e un prieten, bateria e a lui: vezi mai sus)
    played.current += dt;
    const human = coop.on && humanSeeker();
    const charge = human ? 1 : Math.max(0, 1 - played.current / DURATION);
    if (charge <= 0) {
      l.intensity = 0;
      const dr = fallen.current;
      // ultima noapte: felinarul cade langa el; ai cateva secunde sa-l iei
      if (!dr.done && !inert && isFinalNight(useProgressStore.getState().progress.story.pieces, map.id)) {
        dr.done = true;
        dr.on = true;
        // 20 de secunde de joc (pe pauza nu se scurg)
        dr.until = 20;
        dr.x = s.x + Math.sin(Math.atan2(aim.x - s.x, aim.z - s.z)) * 0.6;
        dr.z = s.z + Math.cos(Math.atan2(aim.x - s.x, aim.z - s.z)) * 0.6;
        game.setLanternDown(true);
        sting();
        game.say({ en: "His light died. The lantern hit the floor.", ro: "I s-a stins lumina. Felinarul a căzut." });
      }
      if (dr.on && dr.until > 0) {
        dr.until -= dt;
        return;
      }
      if (dr.on) {
        dr.on = false;
        game.setLanternDown(false);
      }
      game.addScore("survival", 1000);
      return game.survive();
    }
    if (t > flicker.current.next) {
      flicker.current.until = t + 0.2 + Math.random() * 0.3;
      flicker.current.next = t + (mood.hunt ? 0.15 + Math.random() * 0.5 : charge < 0.25 ? 0.6 + Math.random() * 1.4 : 5 + Math.random() * 6);
    }
    const base = 200 * (0.55 + 0.45 * charge) * (game.impostor ? 0.5 : 1);
    l.angle = game.impostor ? 0.27 : 0.36;
    l.intensity = t < flicker.current.until && !prefs().reduceFlicker ? base * (0.25 + Math.random() * 0.4) : base;
    // fara lanterna: in Practica, cand pandeste, la pana de curent
    if (inert || ambush.current.spot || mood.blackout) l.intensity = 0;
    // Paznicul-prieten si-a stins lanterna
    if (human && coop.seeker && !coop.seeker.lit) l.intensity = 0;

    const gapToYou = Math.hypot(player.x - s.x, player.z - s.z);
    const huntingNow = hunt.current.until > t;

    // ---- panda: se ascunde intr-o ascunzatoare goala langa ce cauti tu si sare cand treci ----
    const am = ambush.current;
    if (am.closeId && t > am.closeAt) {
      fxOf(am.closeId).openTarget = 0;
      am.closeId = null;
    }
    if (extras.gimmick === "ambush" && !inert) {
      if (am.spot) {
        const [ex, ez] = entryPoint(spotById(am.spot));
        const near = !mine && Math.hypot(ex - player.x, ez - player.z) < 1.7;
        if (near || t > am.until) {
          // iese: usa se deschide brusc
          fxOf(am.spot).openTarget = 1;
          am.closeId = am.spot;
          am.closeAt = t + 1.5;
          thud(ex, ez, 0.9);
          s.x = ex;
          s.z = ez;
          am.spot = null;
          am.nextAt = t + between([40, 60]);
          if (near) {
            sting();
            if (Math.hypot(ex - player.x, ez - player.z) < 1.15) return game.seenInHall();
            seen.current = Math.max(seen.current, 0.8);
            investigate(player.x, player.z);
          } else patrol(t);
        }
      } else if (am.pending) {
        const [px, pz] = entryPoint(spotById(am.pending));
        // l-a trimis Directorul in alta parte: renunta
        if (retreatUntil.current > t || (s.mode === "walk" && !s.path.length && Math.hypot(px - s.x, pz - s.z) > 1.2)) am.pending = null;
        else if (s.mode === "walk" && !s.path.length) {
          // a ajuns: intra si asteapta
          am.spot = am.pending;
          am.pending = null;
          am.until = t + between([16, 22]);
          s.goal = null;
          game.say({ en: "You can't hear his footsteps anymore…", ro: "Nu-i mai auzi pașii…" });
        } else if (s.mode !== "walk" || huntingNow) am.pending = null;
      } else if (t > am.nextAt && !huntingNow && retreatUntil.current < t && s.mode === "walk" && !s.goal && seen.current < 0.2 && t - s.chasedAt > 8) {
        am.nextAt = t + 20;
        const target = nextObjective();
        if (target) {
          const free = SPOTS.filter((x) => !isWater(x.kind) && !game.players.some((p) => p.spot === x.id) && fxOf(x.id).openTarget === 0)
            .sort((a, b) => Math.hypot(a.position[0] - target[0], a.position[2] - target[1]) - Math.hypot(b.position[0] - target[0], b.position[2] - target[1]))[0];
          if (free && Math.hypot(free.position[0] - target[0], free.position[2] - target[1]) < 5) {
            am.pending = free.id;
            const [ex, ez] = entryPoint(free);
            investigate(ex, ez);
            s.purpose = "patrol";
          }
        }
      }
    }

    // ---- ce face Paznicul ----
    if (inert || am.spot) {
      // sta pe loc: nu e (Practica) sau sta ascuns (panda)
    } else if (s.mode === "walk") {
      const next = s.path[0];
      if (next) {
        const dx = next[0] - s.x;
        const dz = next[1] - s.z;
        const d = Math.hypot(dx, dz);
        const pace = hunt.current.until > t || rushUntil.current > t ? PACE.hunt : retreatUntil.current > t ? PACE.retreat : s.purpose === "investigate" ? PACE.search : PACE.calm;
        const faster =
          rules.pace * (rules.mods.has("fastSeeker") ? 1.2 : 1) * (mood.blackout ? 1.15 : 1) * trait().pace * (game.settings.nights ? 1 + 0.06 * (game.night - 1) : 1);
        const step = Math.min(d, SPEED * pace * faster * dt);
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
        // impostorul calca mai greu decat o fata de varsta voastra: e un semn
        footstep(s.x, s.z, game.impostor ? 0.34 : 0.26);
        if (Math.random() < 0.18) (map.rooms[0].outdoor ? rustle : thud)(s.x, s.z, 0.2);
      }
    } else if (s.mode === "sweep") {
      const current = s.queue[0];
      if (current) {
        aim.lerp(spotAnchor(current), 0.08);
        s.timer += dt;
        // cand vaneaza, se uita in graba
        if (s.timer > (hunt.current.until > t ? LOOK_TIME * 0.45 : LOOK_TIME) * trait().look) {
          s.queue.shift();
          s.timer = 0;
        }
      } else {
        // a terminat de privit: poate deschide ceva din reflex
        const near = SPOTS.filter((x) => {
          const [ex, ez] = entryPoint(x);
          return Math.hypot(ex - s.x, ez - s.z) < 4 && fxOf(x.id).openTarget === 0 && clearLine(s.x, s.z, ex, ez, 0.02);
        });
        // ca un om care cauta de-adevaratelea: deschide mai ales ce arata a ascunzatoare buna,
        // si tot mai des pe masura ce trece timpul si nu gaseste pe nimeni
        // la inceput deschide rar (iti lasa timp), spre final aproape tot ce i se pare bun
        const thorough = 0.35 * Math.min(1, played.current / DURATION);
        const pick = near
          .filter((x) => !(trait().skipWater && isWater(x.kind)))
          .sort((a, b) => b.risk - a.risk)
          .find((x) => Math.random() < Math.min(0.75, x.risk * 0.9 + thorough));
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
        if (coop.on && runsWatchman()) sendEvent({ type: "opened", spot: id });
        if (game.players.some((p) => p.spot === id && !p.caught)) {
          sting();
          game.catchAt(id);
          suspicion.current.delete(id);
        }
        // cine se ascunde langa a auzit usa deschizandu-se: cand pleaca el, se muta (daca are curaj)
        for (const p of game.players) {
          if (p.you || p.caught || !p.spot || p.spot === id) continue;
          const near = spotById(p.spot);
          if (Math.hypot(near.position[0] - spot.position[0], near.position[2] - spot.position[2]) < 5 && Math.random() < 0.7)
            relocateAt.current.set(p.name, Math.min(relocateAt.current.get(p.name) ?? Infinity, t + between(SPOOKED)));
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
    if (!mine && !inert && !game.spectating) {
      // ghemuit esti mai mic: te poate acoperi mobila, si te observa mai greu
      you.set(player.x, player.covered ? 0.4 : player.crouch ? 0.55 : 1.2, player.z);
      exposed = pointIsLit(l, you, scene);
      // sub cutie, nemiscat, esti doar o cutie; daca se misca, e alta poveste
      const still = game.disguise
        ? 0.06
        : player.covered
          ? player.moving
            ? 1.4
            : 0.12
          : player.crouch && !player.moving
            ? 0.45
            : 1;
      // daca dai peste el, n-are nevoie de lanterna
      if (gapToYou < 0.9) seen.current = 1;
      else if (exposed) seen.current += dt * SEEN_RATE * rules.seen * reachAt(gapToYou) * still * (gapToYou > 5 ? trait().farSight : 1);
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
      // pe intuneric (pana de curent) aude de mai departe; cu pasi usori (deblocat), de mai aproape
      const earshot = footstepRange() * (perks.quiet ? 0.8 : 1) * (mood.blackout ? 1.6 : 1) * trait().hearing;
      if (!am.spot && gapToYou < earshot && (t > retreatUntil.current || gapToYou < 3) && s.mode !== "check" && s.mode !== "listen") {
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
        const k = p.you ? (game.peeking ? 0.7 * PEEK_RISK : holding || isWater(spot.kind) ? 0.05 : 0.7) : nerve.current.get(p.name)!;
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
      const [ex, ez] = entryPoint(from);
      // se muta doar cand e departe, nu vaneaza si nu se uita spre usa ei
      const far = Math.hypot(from.position[0] - s.x, from.position[2] - s.z) > 6;
      const watched = Math.hypot(ex - s.x, ez - s.z) < 10 && clearLine(ex, ez, s.x, s.z, 0.05);
      if (!drowning && (t < at || !far || watched || hunt.current.until > t || lit.current.has(p.spot) || s.checking === p.spot)) continue;
      relocateAt.current.set(p.name, t + between(RELOCATE));
      const taken = new Set([...game.players.map((x) => x.spot), ...[...walks.current.values()].map((w) => w.to)]);
      taken.add(from.id);
      if (ambush.current.spot) taken.add(ambush.current.spot);
      const dest = drowning
        ? nearestFree(taken, ex, ez, Infinity, true)
        : nearestFree(taken, ex + (Math.random() - 0.5) * 6, ez + (Math.random() - 0.5) * 6, 7);
      if (!dest) continue;
      // un drum pe langa el: mai bine ramane pe loc (sub apa n-are de ales)
      const route = startWalk(ex, ez, dest, { loud: 0.08 });
      if (!drowning && routeNear(route.path, ex, ez, s.x, s.z)) continue;
      wet.current.set(p.name, 0);
      game.move(p.name, null);
      suspicion.current.delete(from.id);
      spotSound(from.kind, from.position[0], from.position[2], drowning ? 0.9 : 0.5);
      if (drowning) gasp();
      walks.current.set(p.name, route);
      // poate a auzit
      hear(from.id, drowning ? 1 : 0.5);
    }

    // ---- tu: respiratia ----
    const mineSpot = mine ? spotById(mine) : null;
    const air = mineSpot ? KIND[mineSpot.kind].air : undefined;
    // sub apa aerul se duce oricum; in rest, doar cand iti tii respiratia
    if (air) breath.current -= dt / air;
    else if (holding) breath.current -= dt / (perks.breath ? 6.5 : 5);
    else breath.current = Math.min(1, breath.current + dt / 4);
    if (breath.current <= 0) {
      breath.current = 0;
      game.windedOut();
      gasp();
      if (mineSpot && air) {
        // iesi la suprafata dupa aer: se aude de departe
        spotSound(mineSpot.kind, mineSpot.position[0], mineSpot.position[2], 1);
        exitSpot(mineSpot);
        game.say({ en: "You came up for air!", ro: "Ai ieșit după aer!" });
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
    // inima bate tot mai tare cu cat e mai aproape de tine (sau de ascunzatoarea ta)
    const hx = mineSpot ? mineSpot.position[0] : player.x;
    const hz = mineSpot ? mineSpot.position[2] : player.z;
    const fear = exposed ? 1 : THREE.MathUtils.clamp(1 - (Math.hypot(hx - s.x, hz - s.z) - 1.5) / 8, 0, 1);
    if (fear > 0.05 && t > beatAt.current) {
      beatAt.current = t + 1.3 - 0.85 * fear;
      heartbeatAt(0.25 + 0.75 * fear);
    }
    // ascuns, cu el chiar in fata usii: daca nu-ti tii respiratia, iti aude inima (ca la Alien: Isolation)
    const outside = Math.hypot(hx - s.x, hz - s.z);
    if (mineSpot && !holding && !exposed && !am.spot && outside < HEART_RANGE && !isWater(mineSpot.kind)) {
      const k = (1 - outside / HEART_RANGE) * (game.peeking ? 2 : 1);
      suspicion.current.set(mineSpot.id, (suspicion.current.get(mineSpot.id) ?? 0) + dt * 0.22 * k);
      if (!heardHeart.current) {
        heardHeart.current = true;
        game.say(onTouch({ en: "He's right outside, and he can hear your heart. Hold your breath (Space)!", ro: "E chiar afară. Îți aude inima: ține-ți respirația (Space)!" }, { en: "He's right outside, and he can hear your heart. Hold Don't breathe!", ro: "E chiar afară. Îți aude inima: ține apăsat Nu respira!" }));
      }
    }

    // usa camerei Paznicului: el are cheia, deci i se deschide cand ajunge langa ea
    const door = level.door;
    // se deschide si cand trece una dintre prietene pe acolo (altfel ar trece prin ea)
    if (door) door.wants = Math.hypot(seeker.current.x - door.x, seeker.current.z - door.z) < 2.2 || [...walks.current.values()].some((w) => Math.hypot(w.x - door.x, w.z - door.z) < 2.2);
    const fo = forcing.current;
    if (door && fo.active) {
      if (player.moving || mine) {
        fo.active = false;
        game.say({ en: "You let go. It's still locked.", ro: "Ai lăsat-o. E tot încuiată." });
      } else {
        fo.progress += dt / FORCE_TIME;
        // zornaitul se aude doar de aproape; daca e prin preajma, vine in fuga si tu ai cateva secunde sa te ascunzi
        const gap = Math.hypot(seeker.current.x - door.x, seeker.current.z - door.z);
        if (t > fo.soundAt) {
          fo.soundAt = t + 0.6;
          rattle(door.x, door.z, 0.6);
          if (!fo.heard && gap < HEARING * trait().hearing && Math.random() < 0.4) {
            fo.heard = true;
            comeRunning(player.x, player.z, t);
            game.say({ en: "He heard the rattling. He's coming. Hide!", ro: "A auzit zornăitul. Vine. Ascunde-te!" });
          }
        }
        if (fo.progress >= 1) {
          fo.active = false;
          door.locked = false;
          thud(door.x, door.z, 0.9);
          if (fo.heard || gap < HEARING * 1.6 * trait().hearing) {
            fo.heard = true;
            comeRunning(player.x, player.z, t);
            game.say({ en: "The lock snaps. That was loud, and he's on his way. Hide, now!", ro: "Încuietoarea a cedat. S-a auzit tare și vine încoace. Ascunde-te, acum!" });
          } else {
            game.say({ en: "The lock snaps. You hold your breath… nothing. He must be too far away to hear.", ro: "Încuietoarea a cedat. Îți ții respirația… nimic. Pare că e prea departe ca să audă." });
          }
        }
      }
    }
    if (map.office && !officeSeen.current && roomAt(player.x, player.z)?.id === map.office.room) {
      officeSeen.current = true;
      game.say(map.office.intro);
    }

    // usa de la intrare: descuiatul tine cateva secunde si se aude in toata casa
    const u = unlocking.current;
    if (u.active) {
      if (player.moving || mine) {
        u.active = false;
        game.say({ en: "You moved. The door's still locked.", ro: "Te-ai mișcat. Ușa e tot încuiată." });
      } else {
        u.progress += dt / 3;
        if (t > u.soundAt) {
          u.soundAt = t + 0.7;
          unlock(exitAt[0], exitAt[1], 0.8);
        }
        if (u.progress >= 1) {
          u.active = false;
          sting();
          game.addScore("objectives", 1500);
          game.addScore("survival", 500);
          return game.escape();
        }
      }
    }

    // telefonul: formezi numarul, nemiscat; se aude, si el vine
    const dl = dialing.current;
    if (dl.active) {
      if (player.moving || mine) {
        dl.active = false;
        game.say({ en: "You moved. The line went dead.", ro: "Te-ai mișcat. S-a întrerupt." });
      } else {
        dl.progress += dt / DIAL_TIME;
        if (dl.progress >= 1) {
          dl.active = false;
          phoneUsed.current = true;
          // cine raspunde si cat dureaza depinde de dosarul tau (vezi police.ts)
          const tier = policeTier(useProgressStore.getState().progress.story.reports, map.id);
          policeLeft.current = POLICE_TIMES[tier];
          game.addScore("objectives", 600);
          game.callPolice(tier, POLICE_TIMES[tier]);
        }
      }
    }
    if (policeLeft.current) {
      policeLeft.current = Math.max(0.0001, policeLeft.current - dt);
      const left = policeLeft.current <= 0.0001 ? 0 : Math.ceil(policeLeft.current);
      game.setPolice(left);
      if (left === 0) {
        policeLeft.current = 0;
        siren();
        stopStalkerTheme();
        game.addScore("objectives", 1200);
        game.addScore("survival", 500);
        return game.policeArrived({ watchman: [seeker.current.x, seeker.current.z], you: [player.x, player.z], phone: phoneAt.current });
      }
    }

    // la monitor: bateria camerei tale se duce
    if (game.watching !== null) {
      camBattery.current = Math.max(0, camBattery.current - dt / (CAM_DRAIN * (perks.battery ? 1.3 : 1)));
      game.setCamBattery(Math.ceil(camBattery.current * 100));
      if (camBattery.current <= 0 || mine) {
        game.setWatching(null);
        if (camBattery.current <= 0) game.say({ en: "The camera battery is dead. The screens go black.", ro: "Bateria camerei s-a terminat. Ecranele s-au stins." });
      }
    }

    // muzica lui: se aude cand se apropie; tace cand pandeste (sau cand e unul dintre voi)
    if (t > themeAt.current) {
      themeAt.current = t + 0.15;
      const closeness = game.impostor || am.spot || game.watching !== null || game.spectating ? 0 : THREE.MathUtils.clamp(1 - (Math.hypot(hx - s.x, hz - s.z) - 3) / 11, 0, 1);
      stalkerTheme(closeness);
      // straturile: corzile cand e aproape, toba cand te-a vazut sau vaneaza
      terror(closeness, !game.spectating && !inert && !game.impostor && (hunt.current.until > t || (seen.current > 0.35 && t - s.chasedAt < 5)));
    }

    // semnul Paznicului noptii: dupa el iti dai seama cine e
    if (who.current) {
      if (!clueAt.current) clueAt.current = t + 12;
      else if (t > clueAt.current) {
        clueAt.current = t + between([25, 35]);
        if (who.current === "emily") giggle(s.x, s.z, 0.45);
        else if (who.current === "walter") mutter(s.x, s.z, 0.5);
        else {
          clank(s.x, s.z, 0.4);
          setTimeout(() => clank(s.x, s.z, 0.3), 260);
        }
        game.say(WATCHMEN[who.current].clue);
      }
    }

    // camera ta filmeaza tot: cu cat e mai aproape de tine, in cadru, cu atat clipul e mai bun
    if (game.watching === null && !inert) {
      const dx = s.x - player.x;
      const dz = s.z - player.z;
      const toHim = Math.atan2(-dx, -dz);
      const off = Math.abs(Math.atan2(Math.sin(toHim - player.yaw), Math.cos(toHim - player.yaw)));
      const lightOn = l.intensity > 1 || game.nightVision;
      if (gapToYou < 7 && off < 0.55 && lightOn && clearLine(player.x, player.z, s.x, s.z, 0.1)) {
        const scare = Math.round((1 - gapToYou / 7) * 100);
        pending.current.boldness += dt * scare * 0.3;
        if (scare > shot.current.best + 8 && t > shot.current.at) {
          shot.current = { best: scare, at: t + 1.2 };
          try {
            game.setClip(snapshot(gl.domElement), scare);
          } catch {
            // fara poza; punctele raman
          }
        }
      }
    }

    const au = altUnlock.current;
    if (au.active) {
      if (player.moving || mine) {
        au.active = false;
        game.say({ en: "You moved. Start over.", ro: "Te-ai mișcat. Trebuie s-o iei de la capăt." });
      } else {
        au.progress += dt / ALT_TIME;
        if (t > au.soundAt) {
          au.soundAt = t + 0.6;
          clank(extras.alt.at[0], extras.alt.at[1], 0.6);
        }
        if (au.progress >= 1) {
          au.active = false;
          sting();
          game.addScore("objectives", 1800);
          game.addScore("survival", 500);
          return game.escapeAlt(extras.alt.name);
        }
      }
    }

    // ---- Directorul: stie mereu unde esti, dar doar il impinge spre tine; cand e prea mult, il retrage ----
    const you2 = Math.hypot(hx - s.x, hz - s.z);
    const hunting = hunt.current.until > t;
    const retreating = retreatUntil.current > t;
    if (retreating) menace.current = Math.max(0, menace.current - dt * 0.1);
    else
      menace.current = Math.max(
        0,
        menace.current +
          // ascuns si nevazut, apropierea lui nu-l mai trimite departe: asta e chiar momentul de tensiune
          dt * ((you2 < 7 && (!mine || exposed) ? (1 - you2 / 7) * 0.16 : 0) + (exposed ? 0.3 : 0) + (seen.current > 0.3 ? 0.2 : 0) - (you2 > 9 ? 0.03 : 0)),
      );
    if (menace.current >= 1 && !hunting) {
      // destul: pleaca in partea cealalta a casei, ca sa-ti tragi sufletul
      retreatUntil.current = t + RETREAT_TIME;
      menace.current = 0.6;
      const far = level.map.nodes.reduce((a, n) => (Math.hypot(n[0] - hx, n[1] - hz) > Math.hypot(a[0] - hx, a[1] - hz) ? n : a));
      investigate(far[0], far[1]);
    } else if (!retreating && !hunting && !am.pending && t > nudgeAt.current && !s.goal && s.mode !== "check" && s.mode !== "listen") {
      nudgeAt.current = t + between([14, 22]);
      // il trimite prin zona ta, nu chiar la tine; uneori se intoarce la cusca, sa vada daca vine cineva
      const captives = game.players.some((p) => p.captive);
      if (captives && cageAt.current && Math.random() < 0.3) investigate(cageAt.current[0] + 1, cageAt.current[1]);
      else {
        const around = level.map.nodes.filter((n) => Math.hypot(n[0] - hx, n[1] - hz) < 6);
        const pick = around[Math.floor(Math.random() * around.length)];
        if (pick) investigate(pick[0], pick[1]);
      }
    }

    // ---- nervii tai: se duc pe intuneric si cand e aproape; sub jumatate, poate porni vanatoarea ----
    nerves.current = THREE.MathUtils.clamp(
      nerves.current -
        dt * (0.004 + (you2 < 6 ? 0.025 * (1 - you2 / 6) : 0) + (exposed ? 0.04 : 0)) +
        (mine && you2 > 10 ? dt * 0.006 : 0),
      0,
      1,
    );
    const h = hunt.current;
    if (!hunting && h.until > 0 && t >= h.until) {
      // s-a terminat vanatoarea
      h.until = 0;
      h.rest = t + HUNT_REST;
      mood.hunt = false;
      mood.blackout = false;
      huntDrone(false);
      nerves.current = Math.min(1, nerves.current + 0.15);
      game.say({ en: "He's backing off. For now.", ro: "S-a liniștit. Pentru moment." });
      game.addScore("boldness", 300);
    }
    if (!hunting && !retreating && t > h.checkAt && t > h.rest) {
      h.checkAt = t + 8;
      const chance = (nerves.current < 0.5 ? 0.1 + (0.5 - nerves.current) * 1.6 : 0) * rules.hunt;
      if (Math.random() < chance && !am.spot) {
        h.until = t + HUNT_TIME;
        h.retargetAt = 0;
        mood.hunt = true;
        huntDrone(true);
        if (extras.gimmick === "blackout") {
          mood.blackout = true;
          game.say({ en: "The power's out! He's hunting by sound.", ro: "S-a tăiat curentul! Te caută după sunet." });
        } else game.say({ en: "He's hunting! Don't move. Don't breathe.", ro: "Vânează! Nu respira, nu te mișca." });
      }
    }
    if (hunting && !game.spectating && t > h.retargetAt && s.mode !== "check") {
      // stie aproximativ unde esti: o camera, nu un dulap
      h.retargetAt = t + 3;
      investigate(hx + (Math.random() - 0.5) * 4, hz + (Math.random() - 0.5) * 4);
    }

    // ---- urmele tale: cand fugi lasi urme; el le vede si se ia dupa ele ----
    if (!mine && player.running && player.moving && t > markAt.current) {
      markAt.current = t + 0.3;
      addMark(player.x, player.z, t, player.yaw);
    }
    if (!retreating && !am.pending && t > s.followAt && s.mode !== "check" && s.purpose === "patrol") {
      const m = freshestMark(s.x, s.z, t, 7, (mk) => clearLine(s.x, s.z, mk.x, mk.z, 0.05));
      if (m) {
        s.followAt = t + 2;
        investigate(m.x, m.z);
      }
    }

    // ---- ce invata in runda asta ----
    if (!learned.current.has("eyes") && played.current > DURATION * 0.5) {
      learned.current.add("eyes");
      game.say({ en: "The Watchman is more alert now. Don't try sneaking up behind him.", ro: "Paznicul pare mai atent. Nu te apropia de el pe la spate." });
    }
    if (learned.current.has("eyes") && !mine && !game.disguise && gapToYou < 1.8) {
      // "ochi la spate": simte cand e cineva chiar langa el, si din spate
      seen.current += dt * 1.2;
    }

    // ---- cusca: cei prinsi asteapta acolo; daca nu-i salvezi la timp, dispar ----
    for (const p of game.players) {
      if (!p.captive) {
        captiveUntil.current.delete(p.name);
        continue;
      }
      const until = captiveUntil.current.get(p.name);
      if (until === undefined) captiveUntil.current.set(p.name, t + CAPTIVE_TIME);
      else if (t > until) {
        captiveUntil.current.delete(p.name);
        game.vanish(p.name);
      }
    }

    // ---- psihoza: langa el, in lumina lui, la vanatoare iti joaca mintea feste; pastilele o alunga ----
    if (!inert) {
      psych.current = THREE.MathUtils.clamp(
        psych.current +
          dt * rules.psychosis * ((you2 < 5 ? 0.05 * (1 - you2 / 5) : 0) + (exposed ? 0.06 : 0) + (hunting ? 0.012 : 0)) -
          (you2 > 10 ? dt * 0.004 : 0),
        0,
        1,
      );
      if (psych.current > 0.5 && t > psychAt.current) {
        psychAt.current = t + between([6, 12]) * (1.4 - psych.current);
        const a = Math.random() * Math.PI * 2;
        // pasi sau o soapta de nicaieri
        if (Math.random() < 0.5) thud(player.x + Math.cos(a) * 5, player.z + Math.sin(a) * 5, 0.35);
        else whisper(player.x + Math.cos(a) * 1.5, player.z + Math.sin(a) * 1.5, 0.35);
        if (psych.current > 0.7 && !mine && Math.random() < 0.6) {
          // il vezi in fata ta, o clipa; nu e acolo
          const ang = player.yaw + (Math.random() - 0.5) * 1.2;
          const d = 4.5 + Math.random() * 2.5;
          const fx = player.x - Math.sin(ang) * d;
          const fz = player.z - Math.cos(ang) * d;
          if (clearLine(player.x, player.z, fx, fz, 0.2)) phantom.current = { x: fx, z: fz, yaw: Math.atan2(player.x - fx, player.z - fz), until: t + 1.3 };
        }
      }
      if (psych.current >= 1) {
        psych.current = 0.7;
        scream(hx, hz, 1);
        nerves.current = Math.max(0, nerves.current - 0.3);
        game.say({ en: "You screamed! He heard you.", ro: "Ai țipat! Te-a auzit." });
        if (mineSpot) hear(mineSpot.id, 1);
        else investigate(player.x, player.z);
      }
    }

    // ---- lanterna: cand ti-e frica, iti sopteste ca te poate ajuta. Te ajuta, de fiecare data, si de fiecare data iei ceva din tine ----
    const lu = lure.current;
    if (!inert && !game.impostor && game.phase === "playing") {
      if (!lu.nextAt) lu.nextAt = t + between([25, 40]);
      if (game.offer === null && psych.current > 0.4 && t > lu.nextAt && you2 > 4 && game.watching === null) {
        lu.until = t + 9;
        whisper(player.x + 0.6, player.z, 0.45);
        game.setOffer(game.given);
      }
      if (game.offer !== null && t > lu.until) {
        game.setOffer(null);
        lu.nextAt = t + between([35, 55]);
        game.say({ en: "The whisper fades. For now.", ro: "Șoapta se stinge. Deocamdată." });
      }
      game.setReveal(t < lu.reveal);
    }

    // ---- punctele: cat ai ramas liber, cat ai stat aproape de el fara sa te vada ----
    const pts = pending.current;
    pts.survival += dt * 4;
    if (you2 < 4) pts.boldness += dt * 12;
    // a fost la un pas sa te vada, si ai scapat
    if (seen.current > 0.5) nearMiss.current = true;
    else if (nearMiss.current && seen.current < 0.1) {
      nearMiss.current = false;
      pts.boldness += 200;
      game.say({ en: "Close call!", ro: "La limită!" });
    }
    if (t > pts.flushAt) {
      pts.flushAt = t + 1;
      if (pts.survival >= 1) game.addScore("survival", Math.floor(pts.survival));
      if (pts.boldness >= 1) game.addScore("boldness", Math.floor(pts.boldness));
      pts.survival %= 1;
      pts.boldness %= 1;
      // cat mai au cei din cusca
      const left: Record<string, number> = {};
      for (const [name, until] of captiveUntil.current) left[name] = Math.max(0, Math.ceil(until - t));
      game.setCaptiveLeft(left);
    }

    // ---- respiratia lui: o auzi cand e aproape, chiar daca nu-l vezi ----
    if (you2 < 12 && t > breathAt.current) {
      breathAt.current = t + 3 + Math.random() * 1.5;
      breathe(s.x, s.z, 0.25 + (1 - you2 / 12) * 0.35);
    }

    // ---- detectorul de miscare: unde e el fata de tine; bipaie cand se misca aproape ----
    Object.assign(tracker, { px: player.x, pz: player.z, yaw: player.yaw, sx: s.x, sz: s.z, moving: s.mode === "walk" });
    if (tracker.active && tracker.moving && gapToYou < TRACKER_RANGE && t > beepAt.current) {
      const close = 1 - gapToYou / TRACKER_RANGE;
      beepAt.current = t + 1.2 - close;
      beep(close);
    }

    // ---- vederea de noapte: se descarca doar cat e pornita ----
    if (game.nightVision) {
      camBattery.current = Math.max(0, camBattery.current - dt / (NIGHT_TIME * (perks.battery ? 1.3 : 1)));
      game.setCamBattery(Math.ceil(camBattery.current * 100));
      if (camBattery.current <= 0) {
        game.setNight(false);
        game.say({ en: "The camera battery is dead.", ro: "Bateria camerei s-a terminat." });
      }
    }

    // cuvintele: "help", numele lui... vine direct la tine, oricat de departe
    const said = game.mic ? takeWords() : [];
    if (said.length && game.phase === "playing" && !inert && !game.spectating && t > micAt.current) {
      micAt.current = t + 4;
      game.say({ en: `He heard you say "${said[0]}". He's coming.`, ro: `Te-a auzit spunând „${said[0]}”. Vine direct la tine.` });
      if (mineSpot) {
        suspicion.current.set(mineSpot.id, (suspicion.current.get(mineSpot.id) ?? 0) + 0.6);
        goTo(mineSpot.id);
      } else comeRunning(player.x, player.z, t);
    }
    // microfonul: daca vorbesti sau tipi, te aude
    if (game.mic && t > micAt.current && !game.spectating) {
      const level = micLevel();
      if (level > 0.18 && Math.hypot(hx - s.x, hz - s.z) < 4 + level * 14) {
        micAt.current = t + 1.5;
        game.say({ en: "He heard you talking!", ro: "Te-a auzit vorbind!" });
        if (mineSpot) suspicion.current.set(mineSpot.id, (suspicion.current.get(mineSpot.id) ?? 0) + 0.25 + level * 0.6);
        else investigate(player.x, player.z);
      }
    }

    game.setMood(inert ? "calm" : am.spot ? "gone" : hunt.current.until > t ? "hunt" : retreatUntil.current > t ? "retreat" : s.purpose === "investigate" || s.mode === "check" ? "search" : "calm");
    game.readout({
      battery: Math.ceil(charge * 100),
      breath: Math.round(breath.current * 100),
      exposed,
      suspicion: Math.round(Math.min(1, mine ? (suspicion.current.get(mine) ?? 0) : seen.current) * 100),
      prepLeft: 0,
      nerves: Math.round(nerves.current * 100),
      psychosis: Math.round(psych.current * 100),
      heart: Math.round(fear * 100),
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
      // la monitor: 1, 2, 3 schimbi camera; E pleci
      if (game.watching !== null && !game.paused) {
        const n = ["Digit1", "Digit2", "Digit3"].indexOf(e.code);
        if (n >= 0 && n < cams.length) {
          camStatic();
          return game.setWatching(n);
        }
        if (e.code === "KeyE" && !e.repeat) return game.setWatching(null);
        return;
      }
      // H: asculti ce iti sopteste lanterna
      if (e.code === "KeyH" && !e.repeat && game.phase === "playing" && game.offer !== null && !game.paused) {
        const given = game.giveIn();
        whisper(player.x, player.z, 0.6);
        if (given >= 3) return game.loseSelf();
        const lu = lure.current;
        lu.reveal = nowRef.current + 7;
        lu.nextAt = nowRef.current + between([30, 45]);
        psych.current = Math.min(0.95, psych.current + 0.2);
        return game.say(
          given === 1
            ? { en: "For a moment you can see him through the walls. Something in your head goes very quiet.", ro: "Pentru o clipă îl vezi prin pereți. Ceva din capul tău amuțește." }
            : { en: "You see him again. You try to remember your friends' names, and you can't.", ro: "Îl vezi din nou. Încerci să-ți amintești cum îi cheamă pe prietenii tăi și nu poți." },
        );
      }
      if (!["KeyE", "KeyQ", "KeyG", "KeyT", "KeyN", "KeyF", "KeyV"].includes(e.code) || e.repeat) return;
      if (game.spectating) return;
      if ((game.phase !== "prep" && game.phase !== "playing") || game.paused || game.crawling) return;
      // ce citesti se inchide cu orice tasta de actiune
      if (game.reading) return game.setReading(null);
      // F: o pastila impotriva psihozei
      if (e.code === "KeyF") {
        if (!game.takePill()) return game.say({ en: "You have no pills.", ro: "N-ai pastile." });
        psych.current = Math.max(0, psych.current - 0.6);
        rattle(player.x, player.z, 0.3);
        return game.say({ en: "You took a pill. Your head clears.", ro: "Ai luat o pastilă. Mintea se limpezește." });
      }
      if (game.trapped) return game.say({ en: "You're caught in a trap!", ro: "Ești prins în capcană!" });
      if (e.code === "KeyN") {
        if (rulesFor(game.settings).mods.has("noNight")) return game.say({ en: "Your camera has no night vision this round.", ro: "Camera n-are vedere de noapte în runda asta." });
        if (game.nightVision) return game.setNight(false);
        if (game.camBattery <= 0) return game.say({ en: "The camera battery is empty.", ro: "Bateria camerei e goală." });
        return game.setNight(true);
      }
      const mine = game.players.find((p) => p.you)?.spot ?? null;

      // V: arunci o sticla unde te uiti; se sparge cu zgomot si el se duce acolo
      if (e.code === "KeyV") {
        if (mine || game.disguise || player.covered) return game.say({ en: "You can't throw from in here.", ro: "De aici nu poți arunca." });
        const eye = player.crouch ? 0.95 : 1.6;
        if (!throwBottle(player.x, eye, player.z, player.yaw, player.pitch))
          return game.say({ en: "Nothing to throw. Look around for bottles, cans or a lamp.", ro: "N-ai ce arunca. Caută sticle, cutii sau o lampă." });
        return rustle(player.x, player.z, 0.15);
      }

      // T: te transformi intr-un obiect de pe jos; nemiscat, nu te deosebeste nimeni de el
      if (e.code === "KeyT") {
        if (mine) return;
        if (game.disguise) {
          player.covered = false;
          game.setDisguise(null);
          rustle(player.x, player.z, 0.3);
          return;
        }
        if (player.covered) return game.say({ en: "Come out from under that first (Q).", ro: "Ieși întâi de sub ce porți (Q)." });
        if (game.disguisesLeft <= 0) return game.say({ en: "No more disguises this round.", ro: "Nu te mai poți transforma în runda asta." });
        const options = DISGUISES[map.id] ?? DISGUISES.casa;
        const kind = options[(options.length * 7 - game.disguisesLeft) % options.length];
        player.covered = true;
        player.crouch = true;
        game.setDisguise(kind);
        rustle(player.x, player.z, 0.3);
        return game.say({ en: `You're ${tx(DISGUISE_NAME[kind])}. Don't move.`, ro: `Ești ${tx(DISGUISE_NAME[kind])}. Nu te mișca.` });
      }
      if (game.disguise && e.code !== "KeyG") return game.say(onTouch({ en: "You're disguised. Press T to drop the disguise.", ro: "Ești un obiect. T ca să revii." }, { en: "You're disguised. Tap Disguise to drop it.", ro: "Ești un obiect. Apasă Obiect ca să revii." }));

      if (e.code === "KeyE" && !mine) {
        const t = now.current;
        const close = (p: [number, number] | null, r = 1) => Boolean(p) && Math.hypot(p![0] - player.x, p![1] - player.z) < r;
        // felinarul cazut: il iei si devii tu Paznicul
        if (fallen.current.on && close([fallen.current.x, fallen.current.z], 1.5)) {
          fallen.current.on = false;
          sting();
          return game.takeLantern();
        }
        // monitorul: te uiti pe camere (si nu mai vezi ce e langa tine)
        if (close(monitorAt.current, 1.2)) {
          if (game.camBattery <= 0) return game.say({ en: "Your camera battery is dead. The monitor needs it.", ro: "Bateria camerei e goală. Monitorul are nevoie de ea." });
          camStatic();
          game.setNight(false);
          return game.setWatching(0);
        }
        // telefonul: chemi politia; formarea numarului se aude in toata casa
        if (close(phoneAt.current, 1.1)) {
          if (phoneUsed.current) return game.say({ en: "You already called. Hold on.", ro: "Ai sunat deja. Rezistă." });
          if (game.phase !== "playing") return game.say({ en: "Not yet. He's still at the door.", ro: "Nu încă. E încă la ușă." });
          dialing.current = { active: true, progress: 0 };
          dial();
          investigate(phoneAt.current![0], phoneAt.current![1]);
          return;
        }
        // usa camerei lui: o fortezi; tine cateva secunde si se aude
        const shut = level.door;
        if (shut && shut.locked && shut.open < 0.5 && close([shut.x, shut.z], 1.2)) {
          if (game.phase !== "playing") return game.say({ en: "Not yet. He'd hear it from the front door.", ro: "Nu încă. Te-ar auzi de la ușă." });
          forcing.current = { active: true, progress: 0, soundAt: 0, heard: false };
          return;
        }
        // un bilet sau un dosar de pe jos
        const paper = chapter.signs.find((x) => (x.kind === "note" || x.kind === "file") && x.at && close([x.at[0], x.at[2]], 1.1));
        if (paper) {
          rustle(player.x, player.z, 0.15);
          if (!seenSigns.current.has(paper.id)) {
            seenSigns.current.add(paper.id);
            useProgressStore.getState().addSign(paper.id);
          }
          return game.setReading({ title: tx(paper.title ?? { en: "A note", ro: "Un bilet" }), text: tx(paper.text) });
        }
        const busy = game.carry;
        // ce ai in mana il duci unde trebuie: siguranta in tablou, piesa la a doua iesire
        if (busy?.kind === "fuse" && close(exitAt, 1.3)) {
          fusesPlaced.current += 1;
          game.addFuse();
          game.setCarry(null);
          game.addScore("objectives", 250);
          clank(exitAt[0], exitAt[1], 0.3);
          return game.say({ en: `Fuse installed (${fusesPlaced.current}/${game.fusesNeeded}).`, ro: `Siguranța e în tablou (${fusesPlaced.current}/${game.fusesNeeded}).` });
        }
        if (busy?.kind === "part" && close(extras.alt.at, 1.3)) {
          partsDone.current[busy.index] = true;
          game.deliverPart(busy.index);
          game.addScore("objectives", 300);
          clank(extras.alt.at[0], extras.alt.at[1], 0.3);
          const left = useHideStore.getState().parts.filter((p) => !p).length;
          return game.say(
            left
              ? { en: `You dropped off ${busy.name}. ${left === 1 ? "One more part" : left + " more parts"} to go.`, ro: `Ai lăsat ${busy.name}. Mai lipsește ${left === 1 ? "o piesă" : left + " piese"}.` }
              : { en: `That's everything! Now ${tx(extras.alt.verb)}.`, ro: `Gata! Acum poți: ${tx(extras.alt.verb)}.` },
          );
        }
        // capcana pentru urs, dezarmata ghemuit
        const trap = player.crouch ? bearTraps.find((b) => b.armed && Math.hypot(b.x - player.x, b.z - player.z) < 0.8) : undefined;
        if (trap) {
          trap.armed = false;
          game.bump("disarmed");
          game.addScore("boldness", 150);
          clank(trap.x, trap.z, 0.15);
          return game.say({ en: "You disarmed the trap.", ro: "Ai dezarmat capcana." });
        }
        // ce iei in mana: o singura mana libera
        const fi = fuseAt.current.findIndex((p, i) => !fuseTaken.current[i] && close(p));
        const pi = partAt.current.findIndex((p, i) => !partTaken.current[i] && close(p));
        if ((fi >= 0 || pi >= 0) && busy) return game.say(onTouch({ en: `Your hands are full (${busy.name}). Press G to drop it.`, ro: `Ai mâna ocupată cu ${busy.name}. G ca s-o lași jos.` }, { en: `Your hands are full (${busy.name}). Tap Drop first.`, ro: `Ai mâna ocupată cu ${busy.name}. Apasă Lasă jos.` }));
        if (fi >= 0 || pi >= 0) {
          // ce aveai (o cutie, o patura) ramane jos
          if (held()) drop();
          if (fi >= 0) {
            fuseTaken.current[fi] = true;
            game.setCarry({ kind: "fuse", index: fi, name: tx({ en: "the fuse", ro: "siguranța" }) });
            clank(player.x, player.z, 0.15);
            return game.say({ en: "Got a fuse. Take it to the fuse box by the front door.", ro: "Ai luat o siguranță. Du-o la tabloul de lângă intrare." });
          }
          partTaken.current[pi] = true;
          const part = extras.alt.parts[pi];
          game.setCarry({ kind: "part", index: pi, name: tx(part.name) });
          rustle(player.x, player.z, 0.2);
          return game.say({ en: `Got ${tx(part.name)}. Take it to ${tx(extras.alt.name).toLowerCase()}.`, ro: `Ai luat ${tx(part.name)}. Du-l la ${tx(extras.alt.name).toLowerCase()}.` });
        }
        // obiectul secret si pastilele intra in buzunar
        if (!secretTaken.current && close(secretAt.current)) {
          secretTaken.current = true;
          game.findSecret();
          useProgressStore.getState().addPiece(map.id);
          game.setReading({ title: tx(extras.secret.name), text: tx(extras.secret.text) });
          game.addScore("objectives", 800);
          unlock(player.x, player.z, 0.2);
          return game.say({ en: `You found ${tx(extras.secret.name)}.`, ro: `Ai găsit ${tx(extras.secret.name)}.` });
        }
        const pl = pillAt.current.findIndex((p, i) => !pillTaken.current[i] && close(p));
        if (pl >= 0) {
          pillTaken.current[pl] = true;
          game.addPill();
          rattle(player.x, player.z, 0.3);
          return game.say(onTouch({ en: "Got some pills. Press F to take one when you start seeing things.", ro: "Ai luat pastile. F ca să iei una când vezi lucruri." }, { en: "Got some pills. Tap Pill when you start seeing things.", ro: "Ai luat pastile. Apasă Pastilă când vezi lucruri." }));
        }
        // a doua iesire: cand ai adus toate piesele, dureaza si se aude
        if (close(extras.alt.at, 1.3) && game.parts.every(Boolean)) {
          if (game.phase !== "playing") return game.say({ en: "Wait for him to leave the doorway.", ro: "Așteaptă să plece de la intrare." });
          altUnlock.current = { active: true, progress: 0, soundAt: 0 };
          investigate(extras.alt.at[0], extras.alt.at[1]);
          return;
        }
        // ventilatia: te tarasti pe partea cealalta
        const vent = extras.vents.findIndex((v) => close(ventStand(v), 1));
        if (vent >= 0) {
          if (busy) return game.say({ en: "You can't fit through the vent with your hands full.", ro: "Cu mâna plină nu încapi prin ventilație." });
          crawlTo.current = ventStand(extras.vents[1 - vent]);
          crawlUntil.current = t + CRAWL_TIME;
          game.setCrawling(true);
          game.bump("vents");
          crawl(player.x, player.z, 0.25);
          return;
        }
        // cheia de la usa din fata
        const k = keyAt.current;
        if (k && !keyTaken.current && Math.hypot(k[0] - player.x, k[1] - player.z) < 1) {
          keyTaken.current = true;
          exitShow.current = true;
          game.setKey(true);
          game.addScore("objectives", 400);
          unlock(player.x, player.z, 0.2);
          return game.say({ en: "You have the front door key! Get to the entrance.", ro: "Ai cheia de la ușa din față! Fugi la intrare." });
        }
        // pe cei prinsi ii eliberezi din cusca; lanturile se aud
        const cage = cageAt.current;
        const captive = cage && Math.hypot(cage[0] - player.x, cage[1] - player.z) < 1.4 ? game.players.find((p) => p.captive) : undefined;
        if (cage && captive) {
          game.rescue(captive.name);
          game.bump("rescued");
          game.addScore("altruism", 600);
          captiveUntil.current.delete(captive.name);
          clank(cage[0], cage[1], 0.7);
          const taken = new Set(useHideStore.getState().players.map((p) => p.spot));
          const to = nearestFree(taken, cage[0], cage[1]);
          if (to) walks.current.set(captive.name, startWalk(cage[0], cage[1], to, { loud: 0.12, pace: "jog" }));
          const sk = seeker.current;
          if (Math.hypot(cage[0] - sk.x, cage[1] - sk.z) < HEARING * 1.5) investigate(cage[0], cage[1]);
          return;
        }
        // usa: o descui, dar dureaza si se aude
        if (game.hasKey && Math.hypot(exitAt[0] - player.x, exitAt[1] - player.z) < 1.3) {
          if (game.phase !== "playing") return game.say({ en: "The Watchman is standing right at the door. Wait for him to leave.", ro: "Paznicul stă chiar la ușă. Așteaptă să plece." });
          if (game.fuses < game.fusesNeeded) return game.say({ en: `The lock has no power. You need ${game.fusesNeeded - game.fuses} more fuses.`, ro: `Yala electrică n-are curent. Mai trebuie ${game.fusesNeeded - game.fuses} siguranțe.` });
          unlocking.current = { active: true, progress: 0, soundAt: 0 };
          // se aude in toata casa: vine intr-acolo
          investigate(exitAt[0], exitAt[1]);
          return;
        }
      }

      if (e.code === "KeyG") {
        if (mine) return;
        const c = game.carry;
        if (c) {
          // cade pe jos cu zgomot; ramane unde l-ai lasat
          const at: [number, number] = [player.x, player.z];
          if (c.kind === "fuse") {
            fuseAt.current[c.index] = at;
            fuseTaken.current[c.index] = false;
          } else {
            partAt.current[c.index] = at;
            partTaken.current[c.index] = false;
          }
          game.setCarry(null);
          thud(player.x, player.z, 0.6);
          alert(player.x, player.z, 10);
          return game.say({ en: `You dropped ${c.name}. That was loud.`, ro: `Ai lăsat ${c.name} jos. S-a auzit.` });
        }
        drop();
        return;
      }
      if (e.code === "KeyQ") {
        const it = held();
        if (mine) return;
        if (!it) return game.say({ en: "You have nothing to hide under. Find a box or a blanket.", ro: "N-ai nimic cu care să te acoperi. Caută o cutie, o pătură." });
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
      {
        const d = doorNear(player.x, player.z, 0.75);
        if (d) {
          d.target = d.target > 0.5 ? 0 : 1;
          d.byYou = d.target === 0;
          creak(d.x, d.z, 0.35);
          if (game.phase === "playing") alert(d.x, d.z, 5);
          if (coop.on && !runsWatchman()) sendEvent({ type: "noise", x: d.x, z: d.z, range: 5 });
          return;
        }
      }
      const near = spotNearYou();
      if (!near) {
        const bottle = bottleNear(player.x, player.z);
        if (bottle) {
          if (!pickBottle(bottle)) return game.say({ en: `Your hands are full (${MAX_BOTTLES} things).`, ro: `Ai mâinile pline (${MAX_BOTTLES} lucruri).` });
          clank(player.x, player.z, 0.1);
          const what = tx(THROW_NAME[bottle.kind]);
          return game.say(
            onTouch(
              { en: `Picked up the ${what}. Press V to throw it. On a hard floor glass breaks loudly; on grass it doesn't.`, ro: `Ai luat ${what}. V ca s-o arunci. Pe podea tare sticla se sparge cu zgomot; în iarbă, nu.` },
              { en: `Picked up the ${what}. Tap Throw to throw it.`, ro: `Ai luat ${what}. Apasă Aruncă.` },
            ),
          );
        }
        const d = doorNear(player.x, player.z, 1.3);
        if (d) {
          d.target = d.target > 0.5 ? 0 : 1;
          d.byYou = d.target === 0;
          creak(d.x, d.z, 0.35);
          if (game.phase === "playing") alert(d.x, d.z, 5);
          if (coop.on && !runsWatchman()) sendEvent({ type: "noise", x: d.x, z: d.z, range: 5 });
          return;
        }
        const thing = itemNear(player.x, player.z);
        if (!thing) return game.say({ en: "There's nothing here to hide in.", ro: "Nu e nimic aici în care să te ascunzi." });
        // ce aveai in mana ramane in locul lui
        drop();
        thing.held = true;
        rustle(player.x, player.z, 0.2);
        return setItem(thing.kind);
      }
      if (game.players.some((p) => p.spot === near)) return game.say({ en: "Someone's already in there.", ro: "E ocupat." });
      if (lockedSpots.has(near)) return game.say({ en: "It's nailed shut.", ro: "E bătut în cuie." });
      if (ambush.current.spot === near) {
        sting();
        game.say({ en: "He was waiting inside.", ro: "Era chiar el înăuntru." });
        return game.seenInHall();
      }
      const spot = spotById(near);
      if (isWater(spot.kind) && breath.current < WATER_REENTRY) return game.say({ en: "You're still gasping. Catch your breath first.", ro: "Încă gâfâi. Trage-ți sufletul." });
      if (player.covered) uncover();
      // te uiti afara
      player.yaw = spot.rotationY + Math.PI;
      player.pitch = 0;
      game.hideIn(near);
      spotSound(spot.kind, spot.position[0], spot.position[2], 0.5);
      const scratch = chapter.signs.find((x) => x.kind === "scratch" && x.spot === near);
      if (scratch) {
        if (!seenSigns.current.has(scratch.id)) {
          seenSigns.current.add(scratch.id);
          useProgressStore.getState().addSign(scratch.id);
        }
        game.setReading({ title: tx({ en: "Scratches", ro: "Zgârieturi" }), text: tx(scratch.text) });
      }
      if (game.phase === "playing") {
        moves.current += 1;
        if (moves.current >= 3 && !learned.current.has("moves")) {
          learned.current.add("moves");
          game.say({ en: "The Watchman has noticed you keep moving.", ro: "Paznicul a prins de veste că te muți." });
        }
        if (isWater(spot.kind) && !learned.current.has("water")) learned.current.add("water");
      }
      if (game.phase === "playing" && !remembered.current.has(near)) {
        remembered.current.add(near);
        remember(map.id, near);
      }
      // usa unui dulap, apa, frunzele se aud
      if (game.phase === "playing") hear(near, 0.6);
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      huntDrone(false);
      stopStalkerTheme();
      stopTerror();
      resetMood();
    };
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
  // tu: cu cont, personajul tau; fara, copilul in pielea caruia esti (vezi character/me). Ceilalti, fiecare altfel
  const mineLook = useMyLook().hider;
  const lookOf = (id: string) => {
    const p = players.find((x) => x.spot === id);
    return p ? (p.you ? mineLook : botLook(p.name)) : null;
  };
  // ascuns: camera sta in ascunzatoare; prin crapatura, aproape de usa
  const view = (() => {
    if (!hiddenIn) return null;
    const k = KIND[spotById(hiddenIn).kind];
    const v = k.view;
    return toWorld(spotById(hiddenIn), peeking ? [v[0] + (k.entry[0] - v[0]) * 0.45, v[1], v[2] + (k.entry[1] - v[2]) * 0.45] : v);
  })();
  const cam = watching !== null ? cams[watching] : null;

  return (
    <>
      <color attach="background" args={[map.theme.background]} />
      <fog attach="fog" args={[map.theme.background, ...map.theme.fog]} />
      <ambientLight ref={ambient} intensity={map.theme.ambientPrep} />

      {spectating && <SpectatorCam seeker={seeker} />}
      <FirstPerson
        disabled={spectating}
        canMove={active && !paused && !hiddenIn && !disguised && !trapped && !crawling && !reading && !cam}
        canRun
        anchor={cam ? cam.pos : view}
        look={cam ? cam.look : null}
        onLockChange={onLockChange}
      />
      {/* tu, cand te uiti in jos; nu si cand stai ascuns, deghizat, in tunel, la camere sau te uiti la altii */}
      <OwnBody look={mineLook} show={active && !hiddenIn && !disguised && !crawling && !cam && !spectating} />
      <Walkers names={hiders} walks={walks} />
      <Bottles />
      {room && <Peers />}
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
      <Beam light={light} />
      <group ref={body}>
        <Suspense fallback={null}>
          <Character look={seekerLook} actionRef={seekerAction} flashlight={!impostor} speed={impostor ? 1 : 0.85} />
        </Suspense>
      </group>

      <LevelView
        occupied={occupied}
        inside={filmOn ? null : hiddenIn}
        shell={Boolean(hiddenIn) && !peeking && !filmOn}
        rings={active && !hiddenIn && !rules.mods.has("noRings") ? (id) => !occupied(id) && !locked.includes(id) : undefined}
        pickups
        lookOf={lookOf}
      />
      <Hazards />
      <KeyModel at={keyAt} taken={keyTaken} />
      {Array.from({ length: MAX_FUSES }, (_, i) => (
        <FuseModel key={i} at={{ get current() { return fuseAt.current[i]; } }} taken={{ get current() { return fuseTaken.current[i]; } }} />
      ))}
      <FuseBox at={exitAt} placed={fusesPlaced} count={fusesNeeded} />
      {extras.alt.parts.map((p, i) => (
        <ObjectiveItem key={i} kind={p.kind} at={{ get current() { return partAt.current[i]; } }} show={{ get current() { return !partTaken.current[i]; } }} />
      ))}
      <ObjectiveItem kind={extras.secret.kind} at={secretAt} show={{ get current() { return !secretTaken.current; } }} />
      {Array.from({ length: PILLS }, (_, i) => (
        <Pills key={i} at={{ get current() { return pillAt.current[i]; } }} show={{ get current() { return !pillTaken.current[i]; } }} />
      ))}
      <AltExit at={extras.alt.at} parts={extras.alt.parts.length} done={partsDone} />
      <BearTraps />
      <Vases list={extras.vases} />
      <Alarms list={extras.alarms} />
      <Vents list={extras.vents} />
      <Phantom look={SEEKER_LOOK} at={phantom} />
      <Signs chapter={chapter} />
      <DroppedLantern at={fallen} />
      <CageMarker at={cageAt} />
      <Monitor at={monitorAt} rot={map.office?.monitor.rot} />
      <Glimpse at={seeker} on={reveal} />
      <Phone at={phoneAt} used={phoneUsed} />
      <Boards ids={locked} />
      {hiders.map((name, i) => (
        <Captive key={name} name={name} slot={i} cage={cageAt} />
      ))}
      <ExitMarker at={exitAt} show={exitShow} />
      <Dust follow />
    </>
  );
}
