import { create } from "zustand";
import { resetFx } from "../level/fx";
import { resetItems } from "../level/items";
import { isTouch, player, resetPlayer } from "../player";
import { botNames, level, spotById } from "../level/level";
import { humanSeeker } from "../net/coop";
import type { ItemKind } from "../level/types";
import { DISGUISE_USES, type Disguise } from "./extras";
import { tx, type T } from "@/lib/i18n";
import { pushFeed, uid, type Announcement, type FeedItem, type Phase, type Player } from "../ui";
import { hasPerk, useProgressStore } from "../progress";
import { DEFAULT_SETTINGS, DIFFICULTY, NIGHTS, NIGHT_LIVES, loadSettings, saveSettings, type Settings } from "./rules";
import { activeDaily, dailyHideSettings } from "../daily";
import type { WatchmanId } from "../story";
import type { PoliceTier } from "./police";

export const YOU = "Tu";

// heart: cat de tare iti bate inima (0..100); de aproape, el o poate auzi
type Readout = { battery: number; breath: number; exposed: boolean; suspicion: number; prepLeft: number; nerves: number; psychosis: number; heart: number };

// ce cari in mana: o singura mana libera, ca la Granny. O siguranta pentru tablou sau o piesa pentru a doua iesire
export type Carry = { kind: "fuse" | "part"; index: number; name: string };
// ce ramane facut de la o noapte la alta, in modul "5 nopti"
// modul "5 nopti": ce trece dintr-o noapte in alta; survived: noaptea asta ai rezistat (urmeaza alta) sau te-a prins (o reiei)
export type CarryOver = { fuses: number; key: boolean; parts: boolean[]; secret: boolean; lives: number; score: HideScore; survived: boolean };
// ce numaram pentru provocari
export type HideStats = { rescued: number; disarmed: number; vents: number; ran: boolean };

// ce face Paznicul: patruleaza linistit, cauta ceva anume, vaneaza, sau s-a retras sa revina mai tarziu
export type SeekerMood = "calm" | "search" | "hunt" | "retreat" | "gone";

// punctele de la final, pe categorii (ca la Dead by Daylight)
export type HideScore = { objectives: number; survival: number; altruism: number; boldness: number };

type HideState = Readout & {
  phase: Phase;
  round: number;
  // spot = unde esti ascuns; null = umbli pe hol
  players: Player[];
  // tii Space apasat; dupa ce ramai fara aer trebuie sa-l eliberezi si sa-l apesi din nou
  holding: boolean;
  winded: boolean;
  feed: FeedItem[];
  announcement: Announcement | null;
  toast: { id: number; text: string } | null;
  // mouse-ul a iesit din joc (Esc): totul sta pe loc
  paused: boolean;
  // ce poti face aici ("E · intră în dulap")
  prompt: string | null;
  // camera in care esti
  room: string;
  // ce ai in mana si daca esti sub el
  item: ItemKind | null;
  covered: boolean;
  // cheia de la usa de intrare, si daca ai iesit pe acolo
  hasKey: boolean;
  escaped: boolean;
  // sigurantele gasite, pentru tabloul de langa usa
  fuses: number;
  mood: SeekerMood;
  score: HideScore;
  // cate secunde mai are fiecare din cusca
  captiveLeft: Record<string, number>;
  // camera ta, ca la Outlast: vedere de noapte cu baterie proprie
  nightVision: boolean;
  camBattery: number;
  // in ce obiect te-ai transformat, si de cate ori mai poti
  disguise: Disguise | null;
  disguisesLeft: number;
  // microfonul pornit: Paznicul te aude cand vorbesti
  mic: boolean;
  settings: Settings;
  carry: Carry | null;
  fusesNeeded: number;
  // piesele duse la a doua iesire, si daca ai iesit pe acolo
  parts: boolean[];
  altEscaped: boolean;
  // obiectul secret al locatiei
  secret: boolean;
  // pastile in buzunar, impotriva psihozei
  pills: number;
  // prins intr-o capcana pentru urs
  trapped: boolean;
  // te tarasti prin ventilatie
  crawling: boolean;
  // modul "5 nopti": a cata noapte, daca s-a terminat noaptea asta, si ce ai facut pana acum
  night: number;
  nightOver: boolean;
  carryOver: CarryOver | null;
  stats: HideStats;
  // ce citesti acum: un bilet, un dosar, zgarieturile dintr-un dulap
  reading: { title: string; text: string } | null;
  // ultima noapte: i s-a stins lumina si felinarul e pe jos; si daca l-ai luat
  lanternDown: boolean;
  tookLantern: boolean;
  // lanterna iti sopteste si iti ofera ajutor: a cata oferta e pe ecran acum (null: niciuna),
  // de cate ori ai ascultat-o, daca vezi prin pereti acum, si daca te-a luat de tot
  offer: number | null;
  given: number;
  reveal: boolean;
  lostSelf: boolean;
  // ascuns, te uiti prin crapatura usii (vezi mai mult, dar te poate vedea si el)
  peeking: boolean;
  // camera de supraveghere la care te uiti (null: nu esti la monitor)
  watching: number | null;
  // politia: cate secunde mai sunt pana ajunge (-1: n-ai sunat), si daca ai scapat asa
  police: number;
  rescuedByPolice: boolean;
  // convorbirea cu dispeceratul: id-ul ei cand s-a facut legatura (null: nu vorbesti cu nimeni)
  policeCall: number | null;
  // cine a raspuns (dupa dosarul tau) si in cate secunde au zis ca vin
  policeTier: PoliceTier;
  policeTotal: number;
  // unde erau toti cand au intrat politistii: filmul salvarii porneste de acolo
  // taken: te prinsese deja (priveai restul rundei); politia ii scoate pe ceilalti, pe tine nu te mai gaseste
  rescueScene: { watchman: [number, number]; you: [number, number]; spot: string | null; phone: [number, number] | null; taken: boolean } | null;
  // modul "5 nopti": ascunzatorile batute in cuie in noaptea asta
  locked: string[];
  // cine tine felinarul in noaptea asta (null: Practica sau vecinul secret)
  watchman: WatchmanId | null;
  // vecinul secret: care dintre prieteni e de fapt Paznicul
  impostor: string | null;
  // cel mai infricosator cadru filmat cu camera ta, si cat de aproape a fost (0..100)
  clip: string | null;
  footage: number;
  // te-a prins, dar prietenele inca se ascund: privesti restul rundei (ca la Dead by Daylight)
  spectating: boolean;

  endSpectate: () => void;
  setSettings: (s: Settings) => void;
  setPeeking: (on: boolean) => void;
  setWatching: (cam: number | null) => void;
  setPolice: (seconds: number) => void;
  callPolice: (tier: PoliceTier, seconds: number) => void;
  policeArrived: (at: { watchman: [number, number]; you: [number, number]; phone: [number, number] | null }) => void;
  setLocked: (ids: string[]) => void;
  setWatchman: (id: WatchmanId | null) => void;
  setClip: (clip: string, footage: number) => void;
  setReading: (r: { title: string; text: string } | null) => void;
  setLanternDown: (on: boolean) => void;
  takeLantern: () => void;
  setOffer: (offer: number | null) => void;
  giveIn: () => number;
  setReveal: (on: boolean) => void;
  loseSelf: () => void;
  setCarry: (c: Carry | null) => void;
  deliverPart: (index: number) => void;
  findSecret: () => void;
  addPill: () => void;
  takePill: () => boolean;
  setTrapped: (on: boolean) => void;
  setCrawling: (on: boolean) => void;
  bump: (stat: "rescued" | "disarmed" | "vents") => void;
  markRan: () => void;
  escapeAlt: (name: T) => void;
  nextNight: () => void;

  start: () => void;
  setRoom: (room: string) => void;
  setItem: (item: ItemKind | null, covered: boolean) => void;
  setKey: (hasKey: boolean) => void;
  addFuse: () => void;
  addScore: (category: keyof HideScore, points: number) => void;
  setCaptiveLeft: (left: Record<string, number>) => void;
  setNight: (on: boolean) => void;
  setCamBattery: (value: number) => void;
  setMood: (mood: SeekerMood) => void;
  // un bot prins e dus in cusca; il poti elibera, sau dispare dupa o vreme
  rescue: (name: string) => void;
  vanish: (name: string) => void;
  escape: () => void;
  setDisguise: (d: Disguise | null) => void;
  setMic: (on: boolean) => void;
  begin: () => void;
  hideIn: (spot: string | null) => void;
  move: (name: string, spot: string | null) => void;
  catchInHall: (name: string, where: string) => void;
  setHolding: (holding: boolean) => void;
  windedOut: () => void;
  readout: (values: Readout) => void;
  say: (text: T | string) => void;
  setPaused: (paused: boolean) => void;
  setPrompt: (prompt: string | null) => void;
  catchAt: (spot: string) => void;
  seenInHall: () => void;
  survive: () => void;
  restart: () => void;
  reset: () => void;
};

const fresh = (settings: Settings, night = 1, carryOver: CarryOver | null = null) => {
  // ascunzatorile se inchid la loc si tu o iei de la usa, pentru runda noua
  resetFx();
  resetPlayer();
  resetItems();
  const progress = useProgressStore.getState().progress;
  return {
    phase: "ready" as Phase,
    battery: 100,
    breath: 100,
    exposed: false,
    suspicion: 0,
    prepLeft: 0,
    nerves: 100,
    // la vecinul secret, al doilea prieten nu se ascunde: el e Paznicul
    // cu un prieten pe post de Paznic nu sunt boti: ei n-ar exista decat la tine, iar el n-ar avea cum sa-i gaseasca
    players: [
      { name: YOU, you: true, spot: null, caught: false },
      ...(humanSeeker() ? [] : botNames("hide").map((name, i) => ({ name, spot: null, caught: false, impostor: settings.impostor && i === 1 }))),
    ] as Player[],
    holding: false,
    winded: false,
    feed: [] as FeedItem[],
    announcement: null,
    toast: null,
    paused: false,
    prompt: null,
    room: "",
    item: null as ItemKind | null,
    covered: false,
    hasKey: false,
    escaped: false,
    fuses: 0,
    mood: "calm" as SeekerMood,
    // in modul "5 nopti" punctele se aduna de la o noapte la alta
    score: (carryOver?.score ?? { objectives: 0, survival: 0, altruism: 0, boldness: 0 }) as HideScore,
    captiveLeft: {} as Record<string, number>,
    nightVision: false,
    camBattery: 100,
    disguise: null as Disguise | null,
    disguisesLeft: DISGUISE_USES + (hasPerk(progress, "disguise") ? 1 : 0),
    psychosis: 0,
    carry: null as Carry | null,
    fusesNeeded: DIFFICULTY[settings.difficulty].fuses,
    parts: carryOver?.parts ?? [false, false],
    altEscaped: false,
    secret: carryOver?.secret ?? false,
    pills: hasPerk(progress, "pills") ? 1 : 0,
    trapped: false,
    crawling: false,
    night,
    nightOver: false,
    carryOver,
    stats: { rescued: 0, disarmed: 0, vents: 0, ran: false } as HideStats,
    reading: null as { title: string; text: string } | null,
    lanternDown: false,
    tookLantern: false,
    offer: null as number | null,
    given: 0,
    reveal: false,
    lostSelf: false,
    heart: 0,
    peeking: false,
    watching: null as number | null,
    police: -1,
    rescuedByPolice: false,
    policeCall: null as number | null,
    policeTier: "first" as PoliceTier,
    policeTotal: 45,
    rescueScene: null as HideState["rescueScene"],
    locked: [] as string[],
    watchman: null as WatchmanId | null,
    impostor: settings.impostor && !humanSeeker() ? botNames("hide")[1] : null,
    clip: null as string | null,
    footage: 0,
    spectating: false,
    // ce ai facut in noptile trecute ramane facut
    ...(carryOver ? { fuses: carryOver.fuses, hasKey: carryOver.key } : {}),
  };
};

// te-a prins: in modul "5 nopti" se termina doar noaptea asta (ce ai facut ramane), altfel runda
// te-a prins, dar mai e cineva ascuns (si nu e modul "5 nopti" sau vecinul secret): privesti mai departe
function canSpectate(s: HideState) {
  return !s.settings.nights && !s.impostor && s.phase === "playing" && s.players.some((p) => !p.you && !p.caught);
}

// cate prinderi mai poti avea in modul "5 nopti"
export const livesLeft = (s: Pick<HideState, "carryOver">) => s.carryOver?.lives ?? NIGHT_LIVES;

const carry = (s: HideState, lives: number, survived: boolean): CarryOver => ({
  fuses: s.fuses,
  key: s.hasKey,
  parts: s.parts,
  secret: s.secret,
  lives,
  score: s.score,
  survived,
});

// te-a prins: in modul "5 nopti", cat mai ai vieti, reiei noaptea (ce ai facut ramane); altfel s-a terminat
function caughtYou(s: HideState) {
  const lives = livesLeft(s) - 1;
  const more = s.settings.nights && lives > 0;
  return {
    phase: "lost" as Phase,
    nightOver: more,
    carryOver: s.settings.nights ? carry(s, Math.max(0, lives), false) : s.carryOver,
  };
}

export const useHideStore = create<HideState>((set, get) => ({
  ...fresh(DEFAULT_SETTINGS),
  round: 0,
  mic: false,
  settings: DEFAULT_SETTINGS,

  setSettings: (settings) => {
    // provocarea zilei are setarile ei, fixe
    if (activeDaily()) return;
    saveSettings(settings);
    set({ settings, fusesNeeded: DIFFICULTY[settings.difficulty].fuses });
  },
  setPeeking: (peeking) => {
    if (get().peeking !== peeking) set({ peeking });
  },
  setWatching: (watching) => set({ watching }),
  setPolice: (police) => {
    if (get().police !== police) set({ police });
  },
  // s-a facut legatura: dispeceratul raspunde (replicile le arata PoliceCall)
  callPolice: (policeTier, policeTotal) => set({ policeCall: uid(), policeTier, policeTotal }),
  // au ajuns: sirene afara, usa sparta, esti salvat
  policeArrived: (at) => {
    const s = get();
    // te prinsese deja: politia vine la apelul tau si ii scoate pe ceilalti, dar tu ramai disparut
    if (s.spectating) {
      set({
        ...caughtYou(s),
        spectating: false,
        rescueScene: { ...at, spot: null, taken: true },
        watching: null,
        feed: pushFeed(s.feed, tx({ en: "The police are here. Too late for you.", ro: "A venit poliția. Prea târziu pentru tine." }), "move"),
      });
      return;
    }
    set({
      rescueScene: { ...at, spot: s.players.find((p) => p.you)?.spot ?? null, taken: false },
      phase: "won",
      escaped: true,
      rescuedByPolice: true,
      nightOver: false,
      watching: null,
      feed: pushFeed(s.feed, tx({ en: "The police are here.", ro: "A venit poliția." }), "move"),
      announcement: { id: uid(), title: tx({ en: "Sirens outside.", ro: "Sirene afară." }), sub: tx({ en: "the police broke down the door", ro: "polițiștii au spart ușa" }) },
    });
  },
  setLocked: (locked) => set({ locked }),
  setWatchman: (watchman) => set({ watchman }),
  setClip: (clip, footage) => set({ clip, footage }),
  setCarry: (carry) => set({ carry }),
  setReading: (reading) => set({ reading }),
  setLanternDown: (lanternDown) => set({ lanternDown }),
  takeLantern: () => {
    const s = get();
    set({
      phase: "won",
      tookLantern: true,
      lanternDown: false,
      nightOver: false,
      feed: pushFeed(s.feed, tx({ en: "You took the lantern.", ro: "Ai luat felinarul." }), "move"),
      announcement: { id: uid(), title: tx({ en: "You took the lantern.", ro: "Ai luat lanterna." }), sub: tx({ en: "now you hunt", ro: "acum tu cauți" }) },
    });
  },
  setOffer: (offer) => {
    if (get().offer !== offer) set({ offer });
  },
  giveIn: () => {
    const given = get().given + 1;
    set({ given, offer: null });
    return given;
  },
  setReveal: (reveal) => {
    if (get().reveal !== reveal) set({ reveal });
  },
  // a treia oara: nu te-a gasit el, te-a luat ea
  loseSelf: () => {
    const s = get();
    set({
      phase: "lost",
      lostSelf: true,
      offer: null,
      reveal: false,
      watching: null,
      feed: pushFeed(s.feed, tx({ en: "You listened to the lantern.", ro: "Ai ascultat lanterna." }), "danger"),
      announcement: { id: uid(), title: tx({ en: "You're not you anymore.", ro: "Nu mai ești tu." }), sub: tx({ en: "the lantern has you now", ro: "acum lanterna te are pe tine" }) },
    });
  },
  deliverPart: (index) => set((s) => ({ parts: s.parts.map((p, i) => (i === index ? true : p)), carry: null })),
  findSecret: () => set({ secret: true }),
  addPill: () => set((s) => ({ pills: s.pills + 1 })),
  takePill: () => {
    if (get().pills <= 0) return false;
    set((s) => ({ pills: s.pills - 1 }));
    return true;
  },
  setTrapped: (trapped) => {
    if (get().trapped !== trapped) set({ trapped });
  },
  setCrawling: (crawling) => set({ crawling }),
  bump: (stat) => set((s) => ({ stats: { ...s.stats, [stat]: s.stats[stat] + 1 } })),
  markRan: () => {
    if (!get().stats.ran) set((s) => ({ stats: { ...s.stats, ran: true } }));
  },
  escapeAlt: (name) => {
    const s = get();
    set({
      phase: "won",
      escaped: true,
      altEscaped: true,
      nightOver: false,
      feed: pushFeed(s.feed, tx({ en: `You got out through ${tx(name).toLowerCase()}.`, ro: `Ai ieșit pe la ${tx(name).toLowerCase()}.` }), "move"),
      announcement: { id: uid(), title: tx({ en: "You got away.", ro: "Ai scăpat." }), sub: tx(name).toLowerCase() },
    });
  },
  nextNight: () => {
    const s = get();
    // ai rezistat: noaptea urmatoare, mai grea; te-a prins: aceeasi noapte, de la capat
    const night = s.carryOver?.survived ? s.night + 1 : s.night;
    set({ ...fresh(s.settings, night, s.carryOver), round: s.round + 1, phase: "prep", paused: !isTouch() });
    player.yaw = level.map.countYaw + Math.PI;
  },

  // pe calculator, runda asteapta pana prinzi mouse-ul in scena; botii pleaca si ei de la usa
  start: () => {
    // cu spatele la usa, cu fata spre casa
    player.yaw = level.map.countYaw + Math.PI;
    // a intrat intre timp un prieten ca Paznic: botii pleaca
    if (humanSeeker()) set((s) => ({ players: s.players.filter((p) => p.you), impostor: null }));
    set({ phase: "prep", paused: !isTouch() });
  },
  setRoom: (room) => {
    if (get().room !== room) set({ room });
  },
  setItem: (item, covered) => set({ item, covered }),
  setKey: (hasKey) => set({ hasKey }),
  addFuse: () => set((s) => ({ fuses: s.fuses + 1 })),
  addScore: (category, points) => set((s) => ({ score: { ...s.score, [category]: s.score[category] + points } })),
  setCaptiveLeft: (left) => {
    if (JSON.stringify(get().captiveLeft) !== JSON.stringify(left)) set({ captiveLeft: left });
  },
  setNight: (nightVision) => set({ nightVision }),
  setCamBattery: (camBattery) => {
    if (get().camBattery !== camBattery) set({ camBattery });
  },
  setMood: (mood) => {
    if (get().mood !== mood) set({ mood });
  },
  rescue: (name) => {
    const s = get();
    set({
      players: s.players.map((p) => (p.name === name ? { ...p, caught: false, captive: false, spot: null } : p)),
      feed: pushFeed(s.feed, tx({ en: `You freed ${name}.`, ro: `Ai eliberat-o pe ${name}.` }), "move"),
      announcement: { id: uid(), title: tx({ en: `You saved ${name}.`, ro: `Ai salvat-o pe ${name}.` }), sub: tx({ en: "they're running to hide again", ro: "fuge să se ascundă din nou" }) },
    });
  },
  vanish: (name) => {
    const s = get();
    set({
      players: s.players.map((p) => (p.name === name ? { ...p, captive: false } : p)),
      feed: pushFeed(s.feed, tx({ en: `${name} vanished from the cage.`, ro: `${name} a dispărut din cușcă.` }), "danger"),
    });
  },
  // ai descuiat usa de la intrare si ai iesit: ai castigat, oricat i-ar mai fi ramas lui din baterie
  escape: () => {
    const s = get();
    set({
      phase: "won",
      escaped: true,
      nightOver: false,
      feed: pushFeed(s.feed, tx({ en: "You got out the front door.", ro: "Ai ieșit pe ușa din față." }), "move"),
      announcement: { id: uid(), title: tx({ en: "You got away.", ro: "Ai scăpat." }), sub: tx({ en: "out the front door, with his own key", ro: "pe ușa din față, cu cheia lui" }) },
    });
  },
  setDisguise: (disguise) =>
    set((s) => ({ disguise, disguisesLeft: disguise ? s.disguisesLeft - 1 : s.disguisesLeft })),
  setMic: (mic) => set({ mic }),

  // gata timpul de ascuns (sau ai zis tu "gata"): intra Paznicul, oriunde ai fi
  begin: () => {
    if (get().phase === "prep") set({ phase: "playing" });
  },

  hideIn: (spot) => {
    const s = get();
    if (spot && s.players.some((p) => !p.you && p.spot === spot)) return;
    set({ players: s.players.map((p) => (p.you ? { ...p, spot } : p)) });
  },
  move: (name, spot) =>
    set((s) => ({ players: s.players.map((p) => (p.name === name ? { ...p, spot } : p)) })),

  // l-a prins cu lanterna pe un bot care se muta
  catchInHall: (name, where) => {
    const s = get();
    const players = s.players.map((p) => (p.name === name ? { ...p, caught: true, captive: true } : p));
    const left = players.filter((p) => !p.caught).length;
    set({
      players,
      feed: pushFeed(s.feed, tx({ en: `${name} was caught ${where}.`, ro: `${name} a fost prinsă ${where}.` }), "caught"),
      announcement: { id: uid(), title: tx({ en: `${name} was caught.`, ro: `${name} a fost prinsă.` }), sub: tx({ en: `${left} still hiding`, ro: `${left} mai sunteți ascunși` }) },
    });
    if (get().spectating && !get().players.some((p) => !p.you && !p.caught)) get().endSpectate();
  },

  setHolding: (holding) => {
    if (!holding) set({ holding: false, winded: false });
    else if (!get().winded && !get().spectating) set({ holding: true });
  },
  windedOut: () => set({ holding: false, winded: true }),

  // apelat din bucla de randare: scrie doar cand se schimba ceva vizibil
  readout: (values) => {
    const s = get();
    const changed = (Object.keys(values) as (keyof Readout)[]).some((k) => s[k] !== values[k]);
    if (changed) set(values);
  },
  say: (text) => set({ toast: { id: uid(), text: tx(text) } }),
  setPaused: (paused) => set({ paused }),
  setPrompt: (prompt) => {
    if (get().prompt !== prompt) set({ prompt });
  },

  catchAt: (spot) => {
    const s = get();
    const found = s.players.find((p) => p.spot === spot && !p.caught);
    if (!found) return;
    // un bot prins iese din ascunzatoare si e dus la cusca (altfel ar ramane desenat in ambele locuri, iar ascunzatoarea ar ramane ocupata)
    const players = s.players.map((p) => (p === found ? { ...p, caught: true, captive: !p.you, spot: p.you ? p.spot : null } : p));
    const where = tx(spotById(spot).label);

    if (found.you && canSpectate(s)) {
      set({
        players: s.players.map((p) => (p.you ? { ...p, caught: true, spot: null } : p)),
        spectating: true,
        holding: false,
        peeking: false,
        watching: null,
        feed: pushFeed(s.feed, tx({ en: `He found you ${where}.`, ro: `Te-a găsit ${where}.` }), "danger"),
        announcement: { id: uid(), title: tx({ en: "He found you.", ro: "Te-a găsit." }), sub: tx({ en: "see if your friends make it out", ro: "vezi dacă prietenele tale scapă" }) },
      });
      return;
    }
    if (found.you) {
      set({
        players,
        ...caughtYou(s),
        peeking: false,
        watching: null,
        feed: pushFeed(s.feed, tx({ en: `He found you ${where}.`, ro: `Te-a găsit ${where}.` }), "danger"),
        announcement: s.impostor
          ? { id: uid(), title: tx({ en: `It was ${s.impostor}.`, ro: `Era ${s.impostor}.` }), sub: tx({ en: `your friend opened the door ${where}`, ro: `prietena ta a deschis ușa ${where}` }) }
          : { id: uid(), title: tx({ en: "He found you.", ro: "Te-a găsit." }), sub: where },
      });
      return;
    }
    const left = players.filter((p) => !p.caught).length;
    set({
      players,
      feed: pushFeed(s.feed, tx({ en: `${found.name} was caught ${where}.`, ro: `${found.name} a fost prinsă ${where}.` }), "caught"),
      announcement: { id: uid(), title: tx({ en: `${found.name} was caught.`, ro: `${found.name} a fost prinsă.` }), sub: tx({ en: `${left} still hiding`, ro: `${left} mai sunteți ascunși` }) },
    });
    if (get().spectating && !get().players.some((p) => !p.you && !p.caught)) get().endSpectate();
  },

  // te-a prins lumina lui in timp ce umblai pe hol
  seenInHall: () => {
    const s = get();
    if (s.spectating) return;
    if (canSpectate(s)) {
      set({
        players: s.players.map((p) => (p.you ? { ...p, caught: true, spot: null } : p)),
        spectating: true,
        holding: false,
        watching: null,
        feed: pushFeed(s.feed, tx({ en: `He saw you ${s.room || "in the open"}.`, ro: `Te-a văzut ${s.room || "la vedere"}.` }), "danger"),
        announcement: { id: uid(), title: tx({ en: "He saw you.", ro: "Te-a văzut." }), sub: tx({ en: "see if your friends make it out", ro: "vezi dacă prietenele tale scapă" }) },
      });
      return;
    }
    set({
      ...caughtYou(s),
      watching: null,
      players: s.players.map((p) => (p.you ? { ...p, caught: true } : p)),
      feed: pushFeed(s.feed, tx({ en: `He saw you ${s.room || "in the open"}.`, ro: `Te-a văzut ${s.room || "la vedere"}.` }), "danger"),
      announcement: s.impostor
        ? { id: uid(), title: tx({ en: `It was ${s.impostor}.`, ro: `Era ${s.impostor}.` }), sub: tx({ en: "your friend was the Watchman all along", ro: "prietena ta era Paznicul de la bun început" }) }
        : { id: uid(), title: tx({ en: "He saw you.", ro: "Te-a văzut." }), sub: tx({ en: `${s.room || "in the open"}, in his light`, ro: `${s.room || "la vedere"}, în lumina lanternei` }) },
    });
  },

  // lanterna lui s-a stins: ai rezistat noaptea; in modul "5 nopti" urmeaza noaptea urmatoare (pana la a cincea)
  survive: () => {
    const s = get();
    if (s.spectating) return s.endSpectate();
    const more = s.settings.nights && s.night < NIGHTS;
    set({ phase: "won", battery: 0, nightOver: more, carryOver: s.settings.nights ? carry(s, livesLeft(s), true) : s.carryOver });
  },
  // gata cu privitul: runda se termina (pentru tine, pierduta)
  endSpectate: () => {
    const s = get();
    if (!s.spectating) return;
    set({ ...caughtYou(s), spectating: false });
  },

  restart: () => {
    set((s) => ({ ...fresh(s.settings), round: s.round + 1, phase: "prep", paused: !isTouch() }));
    player.yaw = level.map.countYaw + Math.PI;
  },
  // la intrarea pe pagina: setarile tale din browser
  reset: () =>
    set((s) => {
      const daily = activeDaily();
      const settings = typeof window === "undefined" ? s.settings : daily ? dailyHideSettings(daily) : loadSettings();
      return { ...fresh(settings), settings, round: s.round + 1 };
    }),
}));
