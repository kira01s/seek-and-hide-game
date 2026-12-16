// progresul jucatorului: experienta, nivelul, ce ai deblocat, provocarile saptamanii si cea mai buna nota pe locatie
// se pastreaza in browser mereu, si in cont (profiles.progress) daca esti logat, ca tinuta
import { create } from "zustand";
import { createClient } from "@/lib/supabase/client";
import { currentAccount } from "@/lib/auth/account";
import { keyFor } from "@/lib/auth/keys";
import type { Difficulty, Grade } from "./hide/rules";
import { MERCY_NIGHTS, type EndingId } from "./story";
import type { T } from "@/lib/i18n";
import { MAX_REPORTS, type PoliceReport } from "./hide/police";

export type Progress = {
  xp: number;
  // cea mai buna nota pe fiecare locatie
  best: Record<string, Grade>;
  // saptamana provocarilor ("2026-46") si cat ai facut din fiecare
  week: string;
  challenges: Record<string, number>;
  // povestea: piesele gasite (pe locatie), semnele citite, finalurile vazute
  story: StoryProgress;
  // insignele castigate (id-uri din BADGES)
  badges: string[];
};

export type StoryProgress = {
  pieces: string[];
  signs: string[];
  endings: EndingId[];
  // ai luat lanterna: cand cauti, esti Paznicul din poveste
  holder: boolean;
  // nopti la rand ca Paznic fara sa gasesti pe nimeni
  mercy: number;
  // te-a prins: numele tau e in registru
  missing: boolean;
  // introducerile deja vazute: "game", "hide", "seek", "chapter:casa"...
  intros: string[];
  // Paznicii pe care i-ai recunoscut la sfarsitul unei runde (jurnalul din dosar)
  watchmen: string[];
  // dosarul politiei: de cate ori te-a scos politia, si de unde (cazul ramane deschis: el n-a fost prins)
  reports: PoliceReport[];
};
const EMPTY_STORY: StoryProgress = { pieces: [], signs: [], endings: [], holder: false, mercy: 0, missing: false, intros: [], watchmen: [], reports: [] };

// ce s-a intamplat intr-o runda, cat sa vedem ce provocari ai avansat
export type RoundSummary = {
  // ai cautat sau te-ai ascuns (fara: te-ai ascuns)
  mode?: "hide" | "seek";
  map: string;
  difficulty: Difficulty;
  won: boolean;
  escaped: boolean;
  alt: boolean;
  rescued: number;
  secret: boolean;
  grade: Grade;
  ran: boolean;
  disarmed: number;
  vents: number;
  // cand cauti: cati ai prins pe hol, cate verificari goale, cate apeluri la politie ai oprit
  hall?: number;
  empty?: number;
  hangUps?: number;
  // runda a fost provocarea zilei
  daily?: boolean;
};

// deblocarile: la ce nivel, si ce primesti
export const PERKS = [
  { level: 2, id: "disguise", name: { en: "+1 disguise per round", ro: "+1 transformare pe rundă" } },
  { level: 3, id: "battery", name: { en: "Camcorder battery lasts 30% longer", ro: "Camera ține cu 30% mai mult" } },
  { level: 5, id: "pills", name: { en: "Start each round with pills", ro: "Începi cu pastile în buzunar" } },
  { level: 7, id: "quiet", name: { en: "Lighter footsteps: he has to be closer to hear you", ro: "Pași mai ușori: te aude de mai aproape" } },
  { level: 10, id: "breath", name: { en: "Hold your breath longer", ro: "Îți ții respirația mai mult" } },
] as const;
export type PerkId = (typeof PERKS)[number]["id"];

// mode: pentru ce fel de runda e provocarea ("any": pentru oricare)
type Challenge = { id: string; text: T; target: number; count: (r: RoundSummary) => number; mode?: "hide" | "seek" | "any" };

const CHALLENGES: Challenge[] = [
  { id: "alt", text: { en: "Escape through the second exit", ro: "Scapă pe a doua ieșire" }, target: 1, count: (r) => (r.alt ? 1 : 0) },
  { id: "rescue", text: { en: "Free 3 friends from the cage", ro: "Scoate 3 colegi din cușcă" }, target: 3, count: (r) => r.rescued },
  { id: "secret", text: { en: "Find 3 story items", ro: "Găsește piesa din poveste de 3 ori" }, target: 3, count: (r) => (r.secret ? 1 : 0) },
  { id: "gradeA", text: { en: "Earn an A", ro: "Ia nota A" }, target: 1, count: (r) => (r.grade === "A" ? 1 : 0), mode: "any" },
  { id: "nightmare", text: { en: "Win a round on Nightmare", ro: "Câștigă o rundă la Coșmar" }, target: 1, count: (r) => (r.won && r.difficulty === "nightmare" ? 1 : 0) },
  { id: "disarm", text: { en: "Disarm 3 traps", ro: "Dezarmează 3 capcane" }, target: 3, count: (r) => r.disarmed },
  { id: "noRun", text: { en: "Win a round without ever running", ro: "Câștigă o rundă fără să fugi deloc" }, target: 1, count: (r) => (r.won && !r.ran ? 1 : 0) },
  { id: "vents", text: { en: "Crawl through a vent 5 times", ro: "Târăște-te prin ventilație de 5 ori" }, target: 5, count: (r) => r.vents },
  { id: "door", text: { en: "Escape through the front door twice", ro: "Scapă pe ușa din față de 2 ori" }, target: 2, count: (r) => (r.escaped && !r.alt ? 1 : 0) },
  // cand esti Paznicul
  { id: "seekHall", text: { en: "As the Watchman, catch 3 hiders out in the open", ro: "Ca Paznic, prinde 3 pe hol, în lumină" }, target: 3, count: (r) => r.hall ?? 0, mode: "seek" },
  { id: "seekClean", text: { en: "As the Watchman, find everyone without a single empty search", ro: "Ca Paznic, găsește-i pe toți fără nicio verificare goală" }, target: 1, count: (r) => (r.won && !r.empty ? 1 : 0), mode: "seek" },
  { id: "seekNightmare", text: { en: "As the Watchman, find everyone on Nightmare", ro: "Ca Paznic, găsește-i pe toți la Coșmar" }, target: 1, count: (r) => (r.won && r.difficulty === "nightmare" ? 1 : 0), mode: "seek" },
  { id: "seekHangUp", text: { en: "As the Watchman, cut 2 police calls", ro: "Ca Paznic, oprește 2 apeluri la poliție" }, target: 2, count: (r) => r.hangUps ?? 0, mode: "seek" },
];

// insignele: se castiga o data, pentru totdeauna; test primeste runda si progresul de dupa ea
type Badge = { id: string; name: T; text: T; test: (r: RoundSummary, p: Progress) => boolean };
const seekRound = (r: RoundSummary) => r.mode === "seek";
export const BADGES: Badge[] = [
  { id: "door", name: { en: "Front door", ro: "Ușa din față" }, text: { en: "Escape through the front door.", ro: "Scapă pe ușa din față." }, test: (r) => !seekRound(r) && r.escaped && !r.alt },
  { id: "alt", name: { en: "Back way out", ro: "Pe din dos" }, text: { en: "Escape through the second exit.", ro: "Scapă pe a doua ieșire." }, test: (r) => !seekRound(r) && r.alt },
  { id: "rescuer", name: { en: "No one left behind", ro: "Nu las pe nimeni" }, text: { en: "Free 3 friends from the cage in one round.", ro: "Scoate 3 prieteni din cușcă într-o rundă." }, test: (r) => !seekRound(r) && r.rescued >= 3 },
  { id: "ghost", name: { en: "Ghost", ro: "Fantomă" }, text: { en: "Win a round as a hider without ever running.", ro: "Câștigă o rundă ascuns fără să fugi deloc." }, test: (r) => !seekRound(r) && r.won && !r.ran },
  { id: "nightmareHide", name: { en: "Survived the nightmare", ro: "Am supraviețuit coșmarului" }, text: { en: "Win a round as a hider on Nightmare.", ro: "Câștigă o rundă ascuns, la Coșmar." }, test: (r) => !seekRound(r) && r.won && r.difficulty === "nightmare" },
  { id: "hunter", name: { en: "Found them all", ro: "I-am găsit pe toți" }, text: { en: "As the Watchman, find everyone.", ro: "Ca Paznic, găsește-i pe toți." }, test: (r) => seekRound(r) && r.won },
  { id: "clean", name: { en: "Never wrong", ro: "Fără greș" }, text: { en: "As the Watchman, find everyone without a single empty search.", ro: "Ca Paznic, găsește-i pe toți fără nicio verificare goală." }, test: (r) => seekRound(r) && r.won && !r.empty },
  { id: "nightmareSeek", name: { en: "The nightmare", ro: "Coșmarul" }, text: { en: "As the Watchman, find everyone on Nightmare.", ro: "Ca Paznic, găsește-i pe toți la Coșmar." }, test: (r) => seekRound(r) && r.won && r.difficulty === "nightmare" },
  { id: "spotlight", name: { en: "Spotlight", ro: "În lumină" }, text: { en: "As the Watchman, catch 2 hiders out in the open in one round.", ro: "Ca Paznic, prinde 2 pe hol într-o rundă." }, test: (r) => seekRound(r) && (r.hall ?? 0) >= 2 },
  { id: "operator", name: { en: "Line's dead", ro: "Linia e moartă" }, text: { en: "As the Watchman, cut a police call.", ro: "Ca Paznic, oprește un apel la poliție." }, test: (r) => seekRound(r) && (r.hangUps ?? 0) >= 1 },
  { id: "gradeA", name: { en: "Top marks", ro: "Nota maximă" }, text: { en: "Earn an A.", ro: "Ia nota A." }, test: (r) => r.grade === "A" },
  { id: "daily", name: { en: "Every day", ro: "În fiecare zi" }, text: { en: "Finish a daily challenge.", ro: "Termină o provocare a zilei." }, test: (r) => Boolean(r.daily) },
  { id: "tour", name: { en: "Everywhere", ro: "Peste tot" }, text: { en: "Get a grade in all five locations.", ro: "Ia o notă în toate cele cinci locuri." }, test: (_, p) => ["casa", "scoala", "padure", "restaurant", "acasa"].every((m) => p.best[m] || p.best[`seek:${m}`]) },
  { id: "veteran", name: { en: "Regular", ro: "Obișnuit al casei" }, text: { en: "Reach level 5.", ro: "Ajungi la nivelul 5." }, test: (_, p) => levelOf(p.xp) >= 5 },
];

const GRADE_XP: Record<Grade, number> = { A: 300, B: 200, C: 120, D: 60, E: 30, F: 0 };
const CHALLENGE_XP = 500;

// nivelul n incepe de la 150 * n * (n - 1) experienta
export const xpForLevel = (level: number) => 150 * level * (level - 1);
export function levelOf(xp: number) {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return level;
}
export const hasPerk = (p: Progress, id: PerkId) => levelOf(p.xp) >= PERKS.find((x) => x.id === id)!.level;

// saptamana ISO, ca toti sa aiba aceleasi provocari in aceeasi saptamana
export function weekId(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const start = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - start.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-${week}`;
}

// cele trei provocari ale saptamanii, mereu aceleasi pentru aceeasi saptamana
export function weeklyChallenges(week = weekId()) {
  let h = 0;
  for (const c of week) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pool = [...CHALLENGES];
  const out: Challenge[] = [];
  while (out.length < 3) {
    h = (h * 1103515245 + 12345) >>> 0;
    out.push(pool.splice(h % pool.length, 1)[0]);
  }
  return out;
}

const KEY = "seek-and-hide:progress";
const EMPTY: Progress = { xp: 0, best: {}, week: "", challenges: {}, story: EMPTY_STORY, badges: [] };
const RANK = "FEDCBA";

function normalize(raw: unknown): Progress {
  const p = (raw && typeof raw === "object" ? raw : {}) as Partial<Progress>;
  return {
    xp: Math.max(0, Number(p.xp) || 0),
    best: p.best && typeof p.best === "object" ? p.best : {},
    week: typeof p.week === "string" ? p.week : "",
    challenges: p.challenges && typeof p.challenges === "object" ? p.challenges : {},
    story: normalizeStory(p.story),
    badges: Array.isArray(p.badges) ? p.badges.filter((b): b is string => typeof b === "string") : [],
  };
}

function normalizeStory(raw: unknown): StoryProgress {
  const s = (raw && typeof raw === "object" ? raw : {}) as Partial<StoryProgress>;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  return {
    pieces: list(s.pieces),
    signs: list(s.signs),
    endings: list(s.endings) as EndingId[],
    holder: Boolean(s.holder),
    mercy: Math.max(0, Number(s.mercy) || 0),
    missing: Boolean(s.missing),
    intros: list(s.intros),
    watchmen: list(s.watchmen),
    reports: Array.isArray(s.reports)
      ? s.reports
          .filter((r): r is PoliceReport => Boolean(r) && typeof r === "object" && typeof r.map === "string" && typeof r.at === "string")
          .map((r) => ({ map: r.map, at: r.at, saved: Math.max(0, Number(r.saved) || 0), missing: Math.max(0, Number(r.missing) || 0) }))
          .slice(-MAX_REPORTS)
      : [],
  };
}

// copia din browser e doar ca progresul sa apara imediat; adevarul e in cont (profiles.progress)
function loadLocal(account: string | null): Progress {
  try {
    return normalize(JSON.parse(window.localStorage.getItem(keyFor(KEY, account)) ?? "{}"));
  } catch {
    return EMPTY;
  }
}
function saveLocal(p: Progress, account: string | null) {
  try {
    window.localStorage.setItem(keyFor(KEY, account), JSON.stringify(p));
  } catch {}
}
async function saveRemote(account: string, p: Progress) {
  const { error } = await createClient().from("profiles").update({ progress: p }).eq("id", account);
  return !error;
}

// ce ai primit dupa o runda
export type Reward = {
  gained: number;
  levelBefore: number;
  levelAfter: number;
  completed: T[];
  unlocked: T[];
  newBest: boolean;
  // insignele castigate in runda asta
  badges: T[];
};

type ProgressState = {
  progress: Progress;
  account: string | null;
  ready: boolean;
  // progresul din cont a sosit (sau nu e cont): abia atunci stim sigur ce s-a vazut deja, de exemplu filmul
  synced: boolean;
  hydrate: () => Promise<void>;
  record: (round: RoundSummary, total: number, factor: number) => Reward;
  // povestea
  addPiece: (map: string) => void;
  addSign: (id: string) => boolean;
  addEnding: (id: EndingId) => void;
  setHolder: (holder: boolean) => void;
  setMissing: () => void;
  markIntro: (id: string) => void;
  // ai ghicit cine a fost Paznicul: intra in jurnal
  addWatchman: (id: string) => void;
  // te-a scos politia: o pagina noua in dosarul lor
  addReport: (report: PoliceReport) => void;
  // experienta in plus, dupa ce runda a fost deja inregistrata (ghicitul de la final)
  bonusXp: (xp: number) => void;
  // o noapte ca Paznic: cati ai gasit; intoarce finalul, daca s-a ajuns la unul
  seekNight: (caught: number, all: boolean) => EndingId | null;
};

// combina progresul vechi cu o schimbare in poveste, si il salveaza
function withStory(get: () => ProgressState, set: (s: Partial<ProgressState>) => void, change: (s: StoryProgress) => StoryProgress) {
  const before = get().progress;
  const progress = { ...before, story: change(before.story) };
  const account = get().account;
  saveLocal(progress, account);
  set({ progress });
  if (account) void saveRemote(account, progress);
}

let hydrating: Promise<void> | null = null;
// contul pentru care s-a citit progresul (undefined: inca pentru niciunul)
let hydratedFor: string | null | undefined;

export const useProgressStore = create<ProgressState>((set, get) => ({
  progress: EMPTY,
  account: null,
  ready: false,
  synced: false,

  // o data pe cont; daca in acelasi tab intra alt cont (logout, apoi login fara reincarcare), se citeste din nou
  hydrate: async () => {
    const account = await currentAccount();
    if (hydrating && account === hydratedFor) return hydrating;
    hydratedFor = account;
    hydrating = (async () => {
      set({ progress: loadLocal(account), account, ready: true, synced: !account });
      if (!account) return;
      const { data } = await createClient().from("profiles").select("progress").eq("id", account).maybeSingle();
      const remote = normalize(data?.progress);
      const local = get().progress;
      // copia din browser e a aceluiasi cont; e inainte doar daca ultima salvare in cont n-a reusit
      const pick = remote.xp >= local.xp ? remote : local;
      saveLocal(pick, account);
      set({ progress: pick, synced: true });
      if (pick !== remote) await saveRemote(account, pick);
    })().catch(() => set({ synced: true }));
    return hydrating;
  },

  record: (round, total, factor) => {
    const before = get().progress;
    const week = weekId();
    const challenges = before.week === week ? { ...before.challenges } : {};
    const completed: T[] = [];
    for (const c of weeklyChallenges(week)) {
      const had = challenges[c.id] ?? 0;
      if (had >= c.target) continue;
      if (c.mode !== "any" && (c.mode ?? "hide") !== (round.mode ?? "hide")) continue;
      const now = Math.min(c.target, had + c.count(round));
      challenges[c.id] = now;
      if (now >= c.target) completed.push(c.text);
    }
    const gained = Math.round((total / 20) * factor + GRADE_XP[round.grade] * factor + completed.length * CHALLENGE_XP);
    // nota cea mai buna: separat cand cauti ("seek:casa")
    const bestKey = round.mode === "seek" ? `seek:${round.map}` : round.map;
    const prevBest = before.best[bestKey];
    const newBest = factor > 0 && (!prevBest || RANK.indexOf(round.grade) > RANK.indexOf(prevBest));
    const progress: Progress = {
      ...before,
      xp: before.xp + (factor > 0 ? gained : 0),
      best: newBest ? { ...before.best, [bestKey]: round.grade } : before.best,
      week,
      challenges,
    };
    // insignele noi (fara Practica: acolo nu e niciun Paznic)
    const earned = factor > 0 ? BADGES.filter((b) => !before.badges.includes(b.id) && b.test(round, progress)) : [];
    if (earned.length) progress.badges = [...before.badges, ...earned.map((b) => b.id)];
    const levelBefore = levelOf(before.xp);
    const levelAfter = levelOf(progress.xp);
    const unlocked = PERKS.filter((p) => p.level > levelBefore && p.level <= levelAfter).map((p) => p.name);
    const account = get().account;
    saveLocal(progress, account);
    set({ progress });
    if (account) void saveRemote(account, progress);
    return { gained: factor > 0 ? gained : 0, levelBefore, levelAfter, completed, unlocked, newBest, badges: earned.map((b) => b.name) };
  },

  addPiece: (map) => {
    if (get().progress.story.pieces.includes(map)) return;
    withStory(get, set, (s) => ({ ...s, pieces: [...s.pieces, map] }));
  },
  addSign: (id) => {
    if (get().progress.story.signs.includes(id)) return false;
    withStory(get, set, (s) => ({ ...s, signs: [...s.signs, id] }));
    return true;
  },
  addEnding: (id) => {
    if (get().progress.story.endings.includes(id)) return;
    withStory(get, set, (s) => ({ ...s, endings: [...s.endings, id] }));
  },
  setHolder: (holder) => withStory(get, set, (s) => ({ ...s, holder, mercy: 0 })),
  setMissing: () => withStory(get, set, (s) => ({ ...s, missing: true })),
  markIntro: (id) => {
    if (get().progress.story.intros.includes(id)) return;
    withStory(get, set, (s) => ({ ...s, intros: [...s.intros, id] }));
  },
  addWatchman: (id) => {
    if (get().progress.story.watchmen.includes(id)) return;
    withStory(get, set, (s) => ({ ...s, watchmen: [...s.watchmen, id] }));
  },
  addReport: (report) => withStory(get, set, (s) => ({ ...s, reports: [...s.reports, report].slice(-MAX_REPORTS) })),
  bonusXp: (xp) => {
    const progress = { ...get().progress, xp: get().progress.xp + xp };
    const account = get().account;
    saveLocal(progress, account);
    set({ progress });
    if (account) void saveRemote(account, progress);
  },
  seekNight: (caught, all) => {
    const s = get().progress.story;
    if (!s.holder) return null;
    if (all) {
      withStory(get, set, (x) => ({ ...x, mercy: 0, endings: x.endings.includes("became") ? x.endings : [...x.endings, "became"] }));
      return "became";
    }
    if (caught > 0) {
      withStory(get, set, (x) => ({ ...x, mercy: 0 }));
      return null;
    }
    const mercy = s.mercy + 1;
    if (mercy >= MERCY_NIGHTS) {
      // lanterna s-a stins de tot: blestemul s-a rupt
      withStory(get, set, (x) => ({ ...x, mercy: 0, holder: false, endings: x.endings.includes("last-light") ? x.endings : [...x.endings, "last-light"] }));
      return "last-light";
    }
    withStory(get, set, (x) => ({ ...x, mercy }));
    return null;
  },
}));
