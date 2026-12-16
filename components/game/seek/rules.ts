// cat de greu e cand cauti tu: cat tine lanterna, cat de des se muta, cat de repede formeaza la telefon,
// daca se sperie si fug cand stai langa ei, de cate ori arunca ceva ca sa te traga in alta parte
// alegerea ramane in browser pana o schimbi
import type { T } from "@/lib/i18n";
import { myKey } from "@/lib/auth/keys";

export type SeekDifficulty = "easy" | "normal" | "nightmare";

export type SeekLevel = {
  name: T;
  text: T;
  // cat tine bateria, in secunde
  battery: number;
  // cat stau pe intuneric pana se muta (secunde, aleator intre)
  delay: [number, number];
  // cat de repede se furiseaza
  sneak: number;
  // cat dureaza sa formeze la telefon; de cand pot incerca; de cate ori
  dial: number;
  dialFrom: number;
  tries: number;
  // puterile tale se reincarca de atatea ori mai incet
  cooldown: number;
  // cat de repede ii apuca frica cand stai langa ascunzatoarea lor; daca fug cand nu mai rezista
  nerves: number;
  bolt: boolean;
  // de cate ori arunca ceva intr-o runda, ca sa te traga in alta parte
  decoys: number;
  xp: number;
};

export const SEEK_LEVELS: Record<SeekDifficulty, SeekLevel> = {
  easy: {
    name: { en: "Easy", ro: "Ușor" },
    text: { en: "Your lantern lasts longer and they move less. No tricks.", ro: "Lanterna ține mai mult, ei se mută mai rar. Fără păcăleli." },
    battery: 160,
    delay: [11, 17],
    sneak: 1.1,
    dial: 11,
    dialFrom: 45,
    tries: 1,
    cooldown: 0.75,
    nerves: 0.7,
    bolt: false,
    decoys: 0,
    xp: 0.7,
  },
  normal: {
    name: { en: "Normal", ro: "Normal" },
    text: { en: "Stand next to someone too long and they'll bolt. Once a round, someone throws something to lure you away.", ro: "Stai prea mult lângă cineva și fuge. O dată pe rundă, cineva aruncă ceva ca să te tragă în altă parte." },
    battery: 120,
    delay: [8, 13],
    sneak: 1.3,
    dial: 8,
    dialFrom: 30,
    tries: 2,
    cooldown: 1,
    nerves: 1,
    bolt: true,
    decoys: 1,
    xp: 1,
  },
  nightmare: {
    name: { en: "Nightmare", ro: "Coșmar" },
    text: { en: "Less light, bolder and faster hiders, quicker calls, slower powers, and more tricks.", ro: "Mai puțină lumină, ei sunt mai curajoși și mai rapizi, sună mai repede, puterile se încarcă mai greu, mai multe păcăleli." },
    battery: 100,
    delay: [6, 10],
    sneak: 1.5,
    dial: 6,
    dialFrom: 22,
    tries: 3,
    cooldown: 1.3,
    nerves: 1.4,
    bolt: true,
    decoys: 3,
    xp: 1.6,
  },
};
export const SEEK_DIFFICULTIES = Object.keys(SEEK_LEVELS) as SeekDifficulty[];

const KEY = "seek-and-hide:seek-difficulty";

export function loadSeekDifficulty(): SeekDifficulty {
  try {
    const raw = window.localStorage.getItem(myKey(KEY));
    return raw && raw in SEEK_LEVELS ? (raw as SeekDifficulty) : "normal";
  } catch {
    return "normal";
  }
}

export function saveSeekDifficulty(d: SeekDifficulty) {
  try {
    window.localStorage.setItem(myKey(KEY), d);
  } catch {}
}
