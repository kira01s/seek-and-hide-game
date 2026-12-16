// ce are fiecare locatie in plus cand te ascunzi: a doua iesire, obiectul secret, felul in care vaneaza Paznicul acolo,
// ce te poate da de gol (ciori, senzori) si ventilatia pe unde el nu te poate urma
import type { T } from "@/lib/i18n";
import { chapterFor } from "../story";

export type PartKind = "hammer" | "crowbar" | "cutters" | "key" | "map" | "torch";
export type SecretKind = "notebook" | "camera";

export type AltEscape = {
  name: T;
  // ce scrie cand ajungi acolo cu toate piesele
  verb: T;
  at: [number, number];
  parts: { kind: PartKind; name: T }[];
};

// cum vaneaza Paznicul pe harta asta, peste ce face peste tot
// ambush: se ascunde el intr-o ascunzatoare goala langa un obiectiv si sare cand treci
// blackout: la vanatoare se sting toate luminile si vaneaza dupa sunet
// alarm: ciori / senzori care il cheama cand treci in fuga pe langa ei
export type Gimmick = "ambush" | "blackout" | "alarm";

export type HideMapExtras = {
  alt: AltEscape;
  secret: { kind: SecretKind; name: T; text: T };
  gimmick: Gimmick;
  gimmickText: T;
  // ciorile sau senzorii: unde stau si cat de departe te simt
  alarms: { at: [number, number]; radius: number; kind: "crow" | "sensor" }[];
  // gurile de ventilatie: intri pe una, iesi pe cealalta
  vents: [[number, number], [number, number]];
  // vazele de pe mobila: daca fugi pe langa ele, cad
  vases: [number, number][];
};

export const HIDE_EXTRAS: Record<string, HideMapExtras> = {
  casa: {
    alt: {
      name: { en: "The bedroom window", ro: "Fereastra din dormitor" },
      verb: { en: "pry the boards off the window and climb out", ro: "scoate scândurile de pe fereastră și sari" },
      at: [6.6, -2.6],
      parts: [
        { kind: "hammer", name: { en: "the hammer", ro: "ciocanul" } },
        { kind: "crowbar", name: { en: "the crowbar", ro: "ranga" } },
      ],
    },
    secret: { kind: "notebook", name: { en: "", ro: "" }, text: { en: "", ro: "" } },
    gimmick: "ambush",
    gimmickText: {
      en: "Sometimes he disappears. He hides in an empty closet near whatever you're after and waits for you to walk past.",
      ro: "Uneori dispare. Stă ascuns într-un dulap gol de lângă ce cauți tu și așteaptă să treci.",
    },
    alarms: [],
    vents: [
      [-6.3, -8.2],
      [6.25, -10.6],
    ],
    vases: [
      [1.9, -6.5],
      [-2.1, 0.2],
      [4.3, -0.4],
    ],
  },
  acasa: {
    alt: {
      name: { en: "The backyard fence", ro: "Gardul din curte" },
      verb: { en: "cut the wire and climb over the fence", ro: "taie sârma și sari gardul" },
      at: [5.3, 5.6],
      parts: [
        { kind: "cutters", name: { en: "the wire cutters", ro: "cleștele" } },
        { kind: "key", name: { en: "the shed key", ro: "cheia de la magazie" } },
      ],
    },
    secret: { kind: "camera", name: { en: "", ro: "" }, text: { en: "", ro: "" } },
    gimmick: "alarm",
    gimmickText: {
      en: "The house has motion sensors. Walk past one without crouching and the alarm will bring him running from anywhere.",
      ro: "Casa are senzori de mișcare. Dacă treci prin dreptul lor fără să fii ghemuit, alarma îl cheamă de oriunde.",
    },
    alarms: [
      { at: [-0.3, -2.8], radius: 2.2, kind: "sensor" },
      { at: [3.3, -3.3], radius: 2, kind: "sensor" },
      { at: [-3, -7.6], radius: 2, kind: "sensor" },
    ],
    vents: [
      [5.75, -0.5],
      [-5.75, -10.6],
    ],
    vases: [
      [-5.4, -2.2],
      [0.6, -5.6],
      [5.5, -4.2],
    ],
  },
  scoala: {
    alt: {
      name: { en: "The fire exit in the gym storage room", ro: "Ieșirea de incendiu din magazie" },
      verb: { en: "cut the chain and push open the fire exit", ro: "taie lanțul și deschide ieșirea de incendiu" },
      at: [4.6, -12.7],
      parts: [
        { kind: "cutters", name: { en: "the bolt cutters", ro: "foarfeca de lanț" } },
        { kind: "key", name: { en: "the padlock key", ro: "cheia lacătului" } },
      ],
    },
    secret: { kind: "notebook", name: { en: "", ro: "" }, text: { en: "", ro: "" } },
    gimmick: "blackout",
    gimmickText: {
      en: "When he hunts, the whole school loses power. In the dark, he tracks you by sound.",
      ro: "Când vânează, se taie curentul în toată școala. Fără lanternă, te caută după sunet.",
    },
    alarms: [],
    vents: [
      [-9.75, -8.6],
      [7.75, -7.6],
    ],
    vases: [
      [-9.6, -10.6],
      [-2.6, -6.6],
    ],
  },
  padure: {
    alt: {
      name: { en: "The trail to the road", ro: "Poteca spre drum" },
      verb: { en: "switch on the flashlight, follow the map and run for the road", ro: "aprinde lanterna, urmează harta și fugi pe potecă" },
      at: [1, -20.5],
      parts: [
        { kind: "map", name: { en: "the ranger's map", ro: "harta pădurarului" } },
        { kind: "torch", name: { en: "the flashlight", ro: "lanterna" } },
      ],
    },
    secret: { kind: "camera", name: { en: "", ro: "" }, text: { en: "", ro: "" } },
    gimmick: "alarm",
    gimmickText: {
      en: "Crows roost in the trees. Run underneath them and they'll scatter, cawing, and he'll come to see why.",
      ro: "Ciorile dorm prin copaci. Dacă fugi pe sub ele, zboară croncănind și el vine să vadă.",
    },
    alarms: [
      { at: [-6, -3.5], radius: 2.6, kind: "crow" },
      { at: [7, -14.2], radius: 2.6, kind: "crow" },
      { at: [-2.2, -12.4], radius: 2.6, kind: "crow" },
      { at: [8.4, -4.2], radius: 2.6, kind: "crow" },
    ],
    vents: [
      [-5.4, -19.6],
      [11.2, -3.4],
    ],
    vases: [],
  },
  restaurant: {
    alt: {
      name: { en: "The service door", ro: "Ușa de serviciu" },
      verb: { en: "pry the bar off the handle and slip out the back", ro: "scoate ranga din clanță și ieși prin spate" },
      at: [-5.5, -11.8],
      parts: [
        { kind: "crowbar", name: { en: "the crowbar", ro: "ranga" } },
        { kind: "key", name: { en: "the service door key", ro: "cheia ușii de serviciu" } },
      ],
    },
    secret: { kind: "notebook", name: { en: "", ro: "" }, text: { en: "", ro: "" } },
    gimmick: "ambush",
    gimmickText: {
      en: "Sometimes he disappears. He hides under an empty table or in the walk-in cooler and waits for you to walk past.",
      ro: "Uneori dispare. Stă ascuns sub o masă goală sau în camera frigorifică și așteaptă să treci.",
    },
    alarms: [],
    vents: [
      [2.7, -16.7],
      [-6.75, -6.2],
    ],
    vases: [
      [-6.6, -3.9],
      [6.6, -6.4],
      [2.9, -9.6],
    ],
  },
};

// obiectul secret al fiecarei locatii e piesa ei din poveste (story.ts)
for (const [id, e] of Object.entries(HIDE_EXTRAS)) {
  const piece = chapterFor(id).piece;
  e.secret = { ...e.secret, name: piece.name, text: piece.text };
}

// cel mult doua vaze pe harta: altfel casa pare minata, nu locuita
const trimmed = new Map<string, HideMapExtras>();
export const extrasFor = (mapId: string) => {
  const base = HIDE_EXTRAS[mapId] ?? HIDE_EXTRAS.casa;
  let out = trimmed.get(mapId);
  if (!out) {
    out = { ...base, vases: base.vases.slice(0, 2) };
    trimmed.set(mapId, out);
  }
  return out;
};
