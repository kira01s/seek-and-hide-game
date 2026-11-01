import { create } from "zustand";
import { resetFx } from "../level/fx";
import { resetItems } from "../level/items";
import { isTouch, player, resetPlayer } from "../player";
import { BOT_NAMES, level, spotById } from "../level/level";
import type { ItemKind } from "../level/types";
import { pushFeed, uid, type Announcement, type FeedItem, type Phase, type Player } from "../ui";

export const YOU = "Tu";

type Readout = { battery: number; breath: number; exposed: boolean; suspicion: number; prepLeft: number };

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

  start: () => void;
  setRoom: (room: string) => void;
  setItem: (item: ItemKind | null, covered: boolean) => void;
  begin: () => void;
  hideIn: (spot: string | null) => void;
  move: (name: string, spot: string | null) => void;
  catchInHall: (name: string, where: string) => void;
  setHolding: (holding: boolean) => void;
  windedOut: () => void;
  readout: (values: Readout) => void;
  say: (text: string) => void;
  setPaused: (paused: boolean) => void;
  setPrompt: (prompt: string | null) => void;
  catchAt: (spot: string) => void;
  seenInHall: () => void;
  survive: () => void;
  restart: () => void;
  reset: () => void;
};

const fresh = () => {
  // ascunzatorile se inchid la loc si tu o iei de la usa, pentru runda noua
  resetFx();
  resetPlayer();
  resetItems();
  return {
    phase: "ready" as Phase,
    battery: 100,
    breath: 100,
    exposed: false,
    suspicion: 0,
    prepLeft: 0,
    players: [
      { name: YOU, you: true, spot: null, caught: false },
      ...BOT_NAMES.slice(0, 2).map((name) => ({ name, spot: null, caught: false })),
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
  };
};

export const useHideStore = create<HideState>((set, get) => ({
  ...fresh(),
  round: 0,

  // pe calculator, runda asteapta pana prinzi mouse-ul in scena; botii pleaca si ei de la usa
  start: () => {
    // cu spatele la usa, cu fata spre casa
    player.yaw = level.map.countYaw + Math.PI;
    set({ phase: "prep", paused: !isTouch() });
  },
  setRoom: (room) => {
    if (get().room !== room) set({ room });
  },
  setItem: (item, covered) => set({ item, covered }),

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
    const players = s.players.map((p) => (p.name === name ? { ...p, caught: true } : p));
    const left = players.filter((p) => !p.caught).length;
    set({
      players,
      feed: pushFeed(s.feed, `${name} a fost prinsă ${where}.`, "caught"),
      announcement: { id: uid(), title: `${name} a fost prinsă.`, sub: `${left} mai sunteți ascunși` },
    });
  },

  setHolding: (holding) => {
    if (!holding) set({ holding: false, winded: false });
    else if (!get().winded) set({ holding: true });
  },
  windedOut: () => set({ holding: false, winded: true }),

  // apelat din bucla de randare: scrie doar cand se schimba ceva vizibil
  readout: (values) => {
    const s = get();
    const changed = (Object.keys(values) as (keyof Readout)[]).some((k) => s[k] !== values[k]);
    if (changed) set(values);
  },
  say: (text) => set({ toast: { id: uid(), text } }),
  setPaused: (paused) => set({ paused }),
  setPrompt: (prompt) => {
    if (get().prompt !== prompt) set({ prompt });
  },

  catchAt: (spot) => {
    const s = get();
    const found = s.players.find((p) => p.spot === spot && !p.caught);
    if (!found) return;
    const players = s.players.map((p) => (p === found ? { ...p, caught: true } : p));
    const where = spotById(spot).label;

    if (found.you) {
      set({
        players,
        phase: "lost",
        feed: pushFeed(s.feed, `Te-a găsit ${where}.`, "danger"),
        announcement: { id: uid(), title: "Te-a găsit.", sub: where },
      });
      return;
    }
    const left = players.filter((p) => !p.caught).length;
    set({
      players,
      feed: pushFeed(s.feed, `${found.name} a fost prinsă ${where}.`, "caught"),
      announcement: { id: uid(), title: `${found.name} a fost prinsă.`, sub: `${left} mai sunteți ascunși` },
    });
  },

  // te-a prins lumina lui in timp ce umblai pe hol
  seenInHall: () => {
    const s = get();
    set({
      phase: "lost",
      players: s.players.map((p) => (p.you ? { ...p, caught: true } : p)),
      feed: pushFeed(s.feed, `Te-a văzut ${s.room || "pe hol"}.`, "danger"),
      announcement: { id: uid(), title: "Te-a văzut.", sub: `${s.room || "pe hol"}, în lumina lanternei` },
    });
  },

  survive: () => set({ phase: "won", battery: 0 }),

  restart: () => {
    set((s) => ({ ...fresh(), round: s.round + 1, phase: "prep", paused: !isTouch() }));
    player.yaw = level.map.countYaw + Math.PI;
  },
  reset: () => set((s) => ({ ...fresh(), round: s.round + 1 })),
}));
