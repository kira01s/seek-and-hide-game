import { create } from "zustand";
import { resetFx } from "../level/fx";
import { KIND } from "../level/kinds";
import { isTouch, player, resetPlayer } from "../player";
import { BOT_NAMES, level, spotById } from "../level/level";
import { pushFeed, uid, type Announcement, type FeedItem, type Phase, type Player } from "../ui";

export type SeekEnd = "all-caught" | "battery" | "touched";

type SeekState = {
  phase: Phase;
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
  setRoom: (room: string) => void;

  start: () => void;
  go: () => void;
  setCount: (left: number) => void;
  setPaused: (paused: boolean) => void;
  setPrompt: (prompt: string | null) => void;
  setLight: (light: Partial<SeekState["light"]>) => void;
  setBattery: (battery: number) => void;
  say: (text: string) => void;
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
    players: BOT_NAMES.map((name) => ({ name, spot: null, caught: false })) as Player[],
    feed: [] as FeedItem[],
    announcement: null,
    toast: null,
    end: null,
    paused: false,
    prompt: null,
    countLeft: 0,
    room: "",
  };
};

export const useSeekStore = create<SeekState>((set, get) => ({
  ...fresh(),
  round: 0,

  // intai numeri cu ochii inchisi; pe calculator, totul asteapta pana prinzi mouse-ul in scena
  start: () => {
    // cu fata la usa de la intrare, spatele spre casa
    player.yaw = level.map.countYaw;
    set({ phase: "prep", paused: !isTouch() });
  },
  go: () => {
    if (get().phase === "prep") set({ phase: "playing" });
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
  say: (text) => set({ toast: { id: uid(), text } }),

  move: (name, spot) =>
    set((s) => ({ players: s.players.map((p) => (p.name === name ? { ...p, spot } : p)) })),

  catchAt: (spot) => {
    const s = get();
    const found = s.players.find((p) => p.spot === spot && !p.caught);
    if (!found) return;
    const players = s.players.map((p) => (p === found ? { ...p, caught: true } : p));
    const left = players.filter((p) => !p.caught).length;
    const where = spotById(spot).label;
    set({
      players,
      feed: pushFeed(s.feed, `${found.name} a fost prinsă ${where}.`, "caught"),
      announcement: {
        id: uid(),
        title: `${found.name} a fost prinsă.`,
        sub: left === 0 ? "Nu mai e nimeni ascuns." : `${left} ${left === 1 ? "mai e ascunsă" : "mai sunt ascunse"}`,
      },
    });
    if (left === 0) set({ phase: "won", end: { reason: "all-caught" } });
  },

  // l-ai prins in lumina cand se muta dintr-o ascunzatoare in alta
  catchInHall: (name, where) => {
    const s = get();
    const players = s.players.map((p) => (p.name === name ? { ...p, caught: true } : p));
    const left = players.filter((p) => !p.caught).length;
    set({
      players,
      feed: pushFeed(s.feed, `${name} a fost prinsă ${where}.`, "caught"),
      announcement: {
        id: uid(),
        title: `${name} a fost prinsă.`,
        sub: left === 0 ? "Nu mai e nimeni ascuns." : `${where}, în lumina ta`,
      },
    });
    if (left === 0) set({ phase: "won", end: { reason: "all-caught" } });
  },

  miss: (spot) =>
    set((s) => {
      const { name, kind } = spotById(spot);
      return { feed: pushFeed(s.feed, `${name}: ${KIND[kind].empty}. Ai pierdut baterie.`, "miss") };
    }),

  lose: (reason, by) => set({ phase: "lost", end: { reason, by }, ...(reason === "battery" ? { battery: 0 } : {}) }),

  restart: () => {
    set((s) => ({ ...fresh(), phase: "prep", paused: !isTouch(), round: s.round + 1 }));
    player.yaw = level.map.countYaw;
  },
  reset: () => set((s) => ({ ...fresh(), round: s.round + 1 })),
}));

export const occupantAt = (players: Player[], spot: string) => players.find((p) => p.spot === spot);
