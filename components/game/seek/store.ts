import { create } from "zustand";
import { resetFx } from "../level/fx";
import { KIND } from "../level/kinds";
import { isTouch, player, resetPlayer } from "../player";
import { botNames, level, spotById } from "../level/level";
import { tx, type T } from "@/lib/i18n";
import { pushFeed, uid, type Announcement, type FeedItem, type Phase, type Player } from "../ui";
import { NO_POWERS, type PowerState } from "./powers";
import { SEEK_LEVELS, loadSeekDifficulty, saveSeekDifficulty, type SeekDifficulty, type SeekLevel } from "./rules";
import { activeDaily } from "../daily";
import { coop } from "../net/coop";

// escaped: cu prietenii, toti cei ramasi au scapat (pe usa, pe a doua iesire, cu politia)
export type SeekEnd = "all-caught" | "battery" | "touched" | "police" | "escaped";

// un prieten din camera, vazut de Paznic: unde e, daca l-a prins, daca a scapat
export type NetHider = { id: string; name: string; spot: string | null; caught: boolean; out: boolean };

// cat ii ia politiei sa ajunga dupa apel: atat ai sa-i gasesti pe ceilalti
export const POLICE_TIME = 45;

// punctele de la final: cati ai prins, cat de precis, cat de repede, cat ai pandit pe intuneric
export type SeekScore = { hunt: number; precision: number; speed: number; stealth: number };

// ce s-a intamplat in runda, pentru provocari: cati prinsi pe hol, cate verificari goale, cate apeluri oprite
export type SeekStats = { hall: number; empty: number; hangUps: number };

type SeekState = {
  phase: Phase;
  // dificultatea aleasa (ramane de la o runda la alta)
  difficulty: SeekDifficulty;
  setDifficulty: (d: SeekDifficulty) => void;
  stats: SeekStats;
  // creste la fiecare runda noua; scena se remonteaza pe el, ca sa porneasca de la zero
  round: number;
  // 0..100, cat arata HUD-ul
  battery: number;
  light: { on: boolean; focus: boolean };
  players: Player[];
  feed: FeedItem[];
  announcement: Announcement | null;
  toast: { id: number; text: string } | null;
  end: { reason: SeekEnd; by?: string } | null;
  // mouse-ul a iesit din joc (Esc): totul sta pe loc
  paused: boolean;
  // ce poti face cu ce ai in fata ("Click · verifică dulapul")
  prompt: string | null;
  // cat mai ai de numarat cu ochii inchisi
  countLeft: number;
  // camera in care esti ("în bucătărie")
  room: string;
  score: SeekScore;
  // puterile tale: cat mai e pana le poti folosi, ce e pornit
  powers: PowerState;
  // telefonul vechi: unde e (si in ce camera), cine suna acum si cat a format, cat mai e pana vine politia (-1: n-a sunat nimeni)
  phone: { at: [number, number]; room: string } | null;
  dialing: { name: string; progress: number } | null;
  police: number;
  setPhone: (phone: SeekState["phone"]) => void;
  setDialing: (dialing: SeekState["dialing"]) => void;
  callPolice: (name: string) => void;
  hangUp: (name: string) => void;
  setPolice: (left: number) => void;
  setPowers: (p: PowerState) => void;
  addScore: (category: keyof SeekScore, points: number) => void;
  setRoom: (room: string) => void;
  // cu prietenii: cei ascunsi sunt ei, nu botii (vin din camera, de cateva ori pe secunda)
  syncHiders: (hiders: NetHider[]) => void;

  start: () => void;
  go: () => void;
  setCount: (left: number) => void;
  setPaused: (paused: boolean) => void;
  setPrompt: (prompt: string | null) => void;
  setLight: (light: Partial<SeekState["light"]>) => void;
  setBattery: (battery: number) => void;
  say: (text: T | string) => void;
  move: (name: string, spot: string | null) => void;
  catchAt: (spot: string) => void;
  catchInHall: (name: string, where: string) => void;
  miss: (spot: string) => void;
  lose: (reason: Exclude<SeekEnd, "all-caught">, by?: string) => void;
  restart: () => void;
  reset: () => void;
};


const fresh = () => {
  // ascunzatorile se inchid la loc si tu o iei de la usa, pentru runda noua
  resetFx();
  resetPlayer();
  return {
    phase: "ready" as Phase,
    battery: 100,
    light: { on: true, focus: false },
    // cat numeri tu, ei se duc sa se ascunda (spot = null cat merg pe hol)
    players: botNames("seek").map((name) => ({ name, spot: null, caught: false })) as Player[],
    feed: [] as FeedItem[],
    announcement: null,
    toast: null,
    end: null,
    paused: false,
    prompt: null,
    countLeft: 0,
    room: "",
    // precizia porneste plina si scade la fiecare verificare gresita
    score: { hunt: 0, precision: 1500, speed: 0, stealth: 0 } as SeekScore,
    powers: NO_POWERS,
    phone: null as SeekState["phone"],
    dialing: null as SeekState["dialing"],
    police: -1,
    stats: { hall: 0, empty: 0, hangUps: 0 } as SeekStats,
  };
};

// regulile rundei; cu prietenii, mereu Normal (ei n-au ales nimic)
export function seekLevel(): SeekLevel {
  return SEEK_LEVELS[coop.on && coop.role === "seek" ? "normal" : useSeekStore.getState().difficulty];
}

export const useSeekStore = create<SeekState>((set, get) => ({
  ...fresh(),
  round: 0,
  difficulty: "normal",
  setDifficulty: (difficulty) => {
    // provocarea zilei are dificultatea ei, fixa
    if (activeDaily()) return;
    saveSeekDifficulty(difficulty);
    set({ difficulty });
  },

  // intai numeri cu ochii inchisi; pe calculator, totul asteapta pana prinzi mouse-ul in scena
  start: () => {
    // cu fata la usa de la intrare, spatele spre casa
    player.yaw = level.map.countYaw;
    set({ phase: "prep", paused: !isTouch() });
  },
  go: () => {
    if (get().phase === "prep") set({ phase: "playing" });
  },
  setPowers: (powers) => {
    const p = get().powers;
    if (p.sense !== powers.sense || p.stalk !== powers.stalk || p.warp !== powers.warp || p.sensing !== powers.sensing || p.stalking !== powers.stalking) set({ powers });
  },
  addScore: (category, points) =>
    set((s) => ({ score: { ...s.score, [category]: Math.max(0, s.score[category] + points) } })),
  setPhone: (phone) => set({ phone }),

  syncHiders: (hiders) => {
    const s = get();
    if (s.phase !== "prep" && s.phase !== "playing") return;
    const before = new Map(s.players.map((p) => [p.name, p]));
    const players: Player[] = hiders.map((h) => ({ name: h.name, spot: h.caught ? null : h.spot, caught: h.caught }));
    const same = players.length === s.players.length && players.every((p) => {
      const b = before.get(p.name);
      return b && b.spot === p.spot && b.caught === p.caught;
    });
    if (!same) {
      let feed = s.feed;
      let announcement = s.announcement;
      const left = players.filter((p) => !p.caught).length;
      for (const p of players)
        if (p.caught && before.get(p.name)?.caught === false) {
          feed = pushFeed(feed, tx({ en: `${p.name} was caught.`, ro: `${p.name} a fost prins.` }), "caught");
          announcement = {
            id: uid(),
            title: tx({ en: `${p.name} was caught.`, ro: `${p.name} a fost prins.` }),
            sub: left === 0 ? tx({ en: "No one left to find.", ro: "Nu mai e nimeni ascuns." }) : tx({ en: `${left} still hiding`, ro: `${left} ${left === 1 ? "mai e ascuns" : "mai sunt ascunși"}` }),
          };
        }
      set({ players, feed, announcement });
    }
    if (s.phase !== "playing" || !hiders.length) return;
    // i-ai prins pe toti; sau toti cei ramasi au scapat
    if (hiders.every((h) => h.caught)) set((x) => ({ phase: "won", end: { reason: "all-caught" }, score: { ...x.score, speed: x.battery * 15 } }));
    else if (hiders.every((h) => h.caught || h.out)) get().lose("escaped");
  },
  // apelat din bucla de randare: scrie doar cand se schimba procentul
  setDialing: (dialing) => {
    const d = get().dialing;
    if (d?.name !== dialing?.name || d?.progress !== dialing?.progress) set({ dialing });
  },
  callPolice: (name) =>
    set((s) => ({
      dialing: null,
      police: POLICE_TIME,
      feed: pushFeed(s.feed, tx({ en: `${name} called the police.`, ro: `${name} a sunat la poliție.` }), "caught"),
      announcement: {
        id: uid(),
        title: tx({ en: "Someone called the police.", ro: "Cineva a sunat la poliție." }),
        sub: tx({ en: `Find the rest in ${POLICE_TIME} seconds.`, ro: `Găsește-i pe ceilalți în ${POLICE_TIME} de secunde.` }),
      },
    })),
  // l-ai prins cu lumina cat forma numarul
  hangUp: (name) =>
    set((s) => ({ dialing: null, stats: { ...s.stats, hangUps: s.stats.hangUps + 1 }, feed: pushFeed(s.feed, tx({ en: `${name}'s call never went through.`, ro: `Apelul lui ${name} n-a mai ajuns nicăieri.` }), "miss") })),
  setPolice: (police) => {
    if (get().police !== police) set({ police });
  },
  setRoom: (room) => {
    if (get().room !== room) set({ room });
  },
  setCount: (countLeft) => {
    if (get().countLeft !== countLeft) set({ countLeft });
  },
  setPaused: (paused) => set({ paused }),
  setPrompt: (prompt) => {
    if (get().prompt !== prompt) set({ prompt });
  },
  setLight: (light) => set((s) => ({ light: { ...s.light, ...light } })),
  // apelat din bucla de randare: scrie doar cand se schimba procentul, ca HUD-ul sa nu se rerandeze la fiecare cadru
  setBattery: (battery) => {
    if (get().battery !== battery) set({ battery });
  },
  say: (text) => set({ toast: { id: uid(), text: tx(text) } }),

  move: (name, spot) =>
    set((s) => ({ players: s.players.map((p) => (p.name === name ? { ...p, spot } : p)) })),

  catchAt: (spot) => {
    const s = get();
    const found = s.players.find((p) => p.spot === spot && !p.caught);
    if (!found) return;
    const players = s.players.map((p) => (p === found ? { ...p, caught: true } : p));
    const left = players.filter((p) => !p.caught).length;
    const where = tx(spotById(spot).label);
    set({
      players,
      feed: pushFeed(s.feed, tx({ en: `${found.name} was caught ${where}.`, ro: `${found.name} a fost prinsă ${where}.` }), "caught"),
      announcement: {
        id: uid(),
        title: tx({ en: `${found.name} was caught.`, ro: `${found.name} a fost prinsă.` }),
        sub: left === 0 ? tx({ en: "No one left to find.", ro: "Nu mai e nimeni ascuns." }) : tx({ en: `${left} still hiding`, ro: `${left} ${left === 1 ? "mai e ascunsă" : "mai sunt ascunse"}` }),
      },
    });
    if (left === 0) set((x) => ({ phase: "won", end: { reason: "all-caught" }, score: { ...x.score, speed: x.battery * 15 } }));
  },

  // l-ai prins in lumina cand se muta dintr-o ascunzatoare in alta
  catchInHall: (name, where) => {
    const s = get();
    const players = s.players.map((p) => (p.name === name ? { ...p, caught: true } : p));
    const left = players.filter((p) => !p.caught).length;
    set({
      players,
      stats: { ...s.stats, hall: s.stats.hall + 1 },
      feed: pushFeed(s.feed, tx({ en: `${name} was caught ${where}.`, ro: `${name} a fost prinsă ${where}.` }), "caught"),
      announcement: {
        id: uid(),
        title: tx({ en: `${name} was caught.`, ro: `${name} a fost prinsă.` }),
        sub: left === 0 ? tx({ en: "No one left to find.", ro: "Nu mai e nimeni ascuns." }) : tx({ en: `${where}, caught in your light`, ro: `${where}, în lumina ta` }),
      },
    });
    if (left === 0) set((x) => ({ phase: "won", end: { reason: "all-caught" }, score: { ...x.score, speed: x.battery * 15 } }));
  },

  miss: (spot) =>
    set((s) => {
      const { name, kind } = spotById(spot);
      return { stats: { ...s.stats, empty: s.stats.empty + 1 }, feed: pushFeed(s.feed, tx({ en: `${tx(name)}: ${tx(KIND[kind].empty)}. Your lantern dims.`, ro: `${tx(name)}: ${tx(KIND[kind].empty)}. Ai pierdut baterie.` }), "miss") };
    }),

  // precizia se castiga doar cu cine ai prins: fara nicio prindere nu primesti puncte pentru ca n-ai gresit
  lose: (reason, by) =>
    set((x) => {
      const caught = x.players.filter((p) => p.caught).length;
      const precision = x.players.length ? Math.round((x.score.precision * caught) / x.players.length) : 0;
      return { phase: "lost", end: { reason, by }, score: { ...x.score, precision }, ...(reason === "battery" ? { battery: 0 } : {}) };
    }),

  restart: () => {
    set((s) => ({ ...fresh(), phase: "prep", paused: !isTouch(), round: s.round + 1 }));
    player.yaw = level.map.countYaw;
  },
  // la intrarea pe pagina: dificultatea aleasa data trecuta (sau a provocarii zilei)
  reset: () =>
    set((s) => ({
      ...fresh(),
      round: s.round + 1,
      difficulty: typeof window === "undefined" ? s.difficulty : (activeDaily()?.difficulty ?? loadSeekDifficulty()),
    })),
}));

export const occupantAt = (players: Player[], spot: string) => players.find((p) => p.spot === spot);
