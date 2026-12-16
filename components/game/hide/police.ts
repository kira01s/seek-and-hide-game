// politia: te poate scoate din casa, dar nu-l poate prinde. Cine tine felinarul nu e un om pe care il gasesti cu lanterna.
// Fiecare salvare intra in dosarul politiei (progresul tau, vezi progress.ts) si dosarul schimba urmatorul apel:
// - primul apel: te cred, vin in 45 de secunde
// - a doua oara la aceeasi adresa: "data trecuta n-am gasit nimic", vin mai greu (55)
// - dupa trei salvari, oriunde: detectiva Alvarez a citit toate dosarele vechi si te crede; vine ea, mai repede (40)
import type { T } from "@/lib/i18n";
import { CHAPTERS } from "../story";

// o salvare, in dosar: unde, cand, cati au mai scapat si cati lipsesc
export type PoliceReport = { map: string; at: string; saved: number; missing: number };
export const MAX_REPORTS = 20;

export type PoliceTier = "first" | "doubt" | "detective";
export const DETECTIVE_AFTER = 3;
export const POLICE_TIMES: Record<PoliceTier, number> = { first: 45, doubt: 55, detective: 40 };

export function policeTier(reports: PoliceReport[], map: string): PoliceTier {
  if (reports.length >= DETECTIVE_AFTER) return "detective";
  if (reports.some((r) => r.map === map)) return "doubt";
  return "first";
}

// cum se spune locul, in replici si subtitrari (padurea nu e o casa, restaurantul nu are "camere")
export type PlaceWords = { back: T; clear: T; deep: T; door: T; inside: T };
const HOUSE: PlaceWords = {
  back: { en: "In the back of the house", ro: "În fundul casei" },
  clear: { en: "the house is clear", ro: "casa e goală" },
  deep: { en: "Deep in the house", ro: "În fundul casei" },
  door: { en: "At the door", ro: "În ușă" },
  inside: { en: "in the house", ro: "în casă" },
};
export const PLACE_WORDS: Record<string, PlaceWords> = {
  casa: HOUSE,
  acasa: { ...HOUSE, door: { en: "At the gate", ro: "La poartă" }, inside: { en: "in my house", ro: "în casa mea" } },
  scoala: {
    back: { en: "At the far end of the school", ro: "În capătul celălalt al școlii" },
    clear: { en: "the school is clear", ro: "școala e goală" },
    deep: { en: "Far down the hallway", ro: "În capătul holului" },
    door: { en: "At the door", ro: "În ușă" },
    inside: { en: "in the school", ro: "în școală" },
  },
  restaurant: {
    back: { en: "In the kitchen", ro: "În bucătărie" },
    clear: { en: "the diner is clear", ro: "restaurantul e gol" },
    deep: { en: "At the back of the diner", ro: "În fundul restaurantului" },
    door: { en: "At the door", ro: "În ușă" },
    inside: { en: "in the diner", ro: "în restaurant" },
  },
  padure: {
    back: { en: "Deeper in the woods", ro: "Mai adânc în pădure" },
    clear: { en: "the woods are clear", ro: "în pădure nu e nimeni" },
    deep: { en: "Between the trees", ro: "Printre copaci" },
    door: { en: "At the patrol car", ro: "La mașina poliției" },
    inside: { en: "in the woods", ro: "în pădure" },
  },
};
export const placeWords = (map: string) => PLACE_WORDS[map] ?? HOUSE;

export type CallLine = { at: number; who: "dispatch" | "you" | "detective"; text: T };
export type CallScript = { lines: CallLine[]; end: number };

export function callScript(tier: PoliceTier, seconds: number, map: string): CallScript {
  const w = placeWords(map);
  if (tier === "doubt")
    return {
      end: 15,
      lines: [
        { at: 0, who: "dispatch", text: { en: "911, what's your emergency?", ro: "112, care e urgența?" } },
        { at: 2, who: "you", text: { en: `He's back. The man with the lantern. Please, he's ${w.inside.en}.`, ro: `S-a întors. Omul cu felinarul. Vă rog, e ${w.inside.ro}.` } },
        { at: 5, who: "dispatch", text: { en: "This address again? We sent a car last time. They searched all night and found nobody.", ro: "Iar adresa asta? Data trecută am trimis o mașină. Au căutat toată noaptea și n-au găsit pe nimeni." } },
        { at: 10, who: "dispatch", text: { en: `…Fine. A car is on the way: ${seconds} seconds. Don't make me regret it.`, ro: `…Bine. Vine o mașină: ${seconds} de secunde. Să nu-mi pară rău.` } },
      ],
    };
  if (tier === "detective")
    return {
      end: 14,
      lines: [
        { at: 0, who: "dispatch", text: { en: "911, what's your—", ro: "112, care e—" } },
        { at: 1.5, who: "detective", text: { en: "This is Detective Alvarez. I'm taking this call. Where are you?", ro: "Sunt detectiva Alvarez. Preiau eu apelul. Unde ești?" } },
        { at: 4, who: "you", text: { en: "Hiding. He has the lantern. He's close.", ro: "Ascuns. Are felinarul. E aproape." } },
        { at: 6.5, who: "detective", text: { en: `I believe you. I've read every report, five towns, same lantern. I'm ${seconds} seconds out. Stay out of his light.`, ro: `Te cred. Am citit toate dosarele: cinci orașe, același felinar. Ajung în ${seconds} de secunde. Ferește-te de lumina lui.` } },
      ],
    };
  return {
    end: 13,
    lines: [
      { at: 0, who: "dispatch", text: { en: "911, what's your emergency?", ro: "112, care e urgența?" } },
      { at: 2, who: "you", text: { en: `There's a man ${w.inside.en}… he has a lantern. He's looking for us.`, ro: `E un bărbat ${w.inside.ro}… are un felinar. Ne caută.` } },
      { at: 5, who: "dispatch", text: { en: `Okay. Stay hidden and don't make a sound. A patrol car is on the way: ${seconds} seconds.`, ro: `Bine. Rămâi ascuns și nu scoate niciun sunet. O patrulă e pe drum: ${seconds} de secunde.` } },
      { at: 9, who: "dispatch", text: { en: "Don't come out until you hear the sirens.", ro: "Nu ieși până nu auzi sirenele." } },
    ],
  };
}

// politia locului: "Harlow", "Cedar Ridge"... (din dosarele capitolelor)
export function townOf(map: string) {
  const c = CHAPTERS.find((x) => x.map === map) ?? CHAPTERS[0];
  return c.place.split(",")[0];
}

// numarul dosarului: acelasi pentru acelasi loc, ca sa se vada ca e acelasi caz, redeschis
export function caseNumber(map: string) {
  let h = 7;
  for (const ch of map) h = (h * 31 + ch.charCodeAt(0)) % 9000;
  return `${new Date().getFullYear() % 100}-${String(1000 + h).padStart(4, "0")}`;
}
