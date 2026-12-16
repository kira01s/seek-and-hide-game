// Paznicul tine minte unde te-ai ascuns in rundele trecute si se uita acolo primul
// pastrat in browser, pentru fiecare cont, pe locatie: { casa: { dulap: 3, pat: 1 }, ... }
import { myKey } from "@/lib/auth/keys";
const KEY = "seek-and-hide:habits";
// dupa cate runde in acelasi loc devine "locul tau"
export const HABIT = 2;

type Habits = Record<string, Record<string, number>>;

function read(): Habits {
  try {
    return JSON.parse(window.localStorage.getItem(myKey(KEY)) ?? "{}") as Habits;
  } catch {
    return {};
  }
}

export function habitsFor(mapId: string): Record<string, number> {
  return read()[mapId] ?? {};
}

// te-ai ascuns aici o data in runda asta; restul locurilor se uita incet (scad cu cate putin)
export function remember(mapId: string, spotId: string) {
  const all = read();
  const mine = all[mapId] ?? {};
  for (const id of Object.keys(mine)) mine[id] = Math.max(0, mine[id] - 0.25);
  mine[spotId] = Math.min(6, (mine[spotId] ?? 0) + 1);
  all[mapId] = mine;
  try {
    window.localStorage.setItem(myKey(KEY), JSON.stringify(all));
  } catch {
    // fara stocare: Paznicul nu invata nimic de la o runda la alta
  }
}

// locul in care te ascunzi cel mai des, daca a devenit un obicei
export function favorite(mapId: string): { id: string; count: number } | null {
  const entries = Object.entries(habitsFor(mapId)).sort((a, b) => b[1] - a[1]);
  const top = entries[0];
  return top && top[1] >= HABIT ? { id: top[0], count: top[1] } : null;
}
