// cum arata un personaj: corpul, parul, hainele; separat pentru cel care se ascunde si pentru Paznic
// modelele sunt Universal Base Characters (Quaternius, CC0), in public/characters
import { keyFor } from "@/lib/auth/keys";
import { defaultSeekerPreset, presetForBot } from "./presets";

export type Body = "male" | "female";
// "shoulder": parul lung taiat la umeri (pachetul de modele nu are o tunsoare de lungimea asta)
export const HAIRS = ["none", "buzzed", "buzzedfemale", "simpleparted", "long", "buns", "shoulder"] as const;
export type Hair = (typeof HAIRS)[number];

// zipup: hanoracul larg, cu fermoarul deschis; dedesubt se vede maioul sau tricoul (vezi "under")
export type TopStyle = "tshirt" | "longsleeve" | "tank" | "hoodie" | "jacket" | "zipup";
// cargo: pantaloni largi, cu buzunare pe laterale
export type BottomStyle = "jeans" | "wide" | "shorts" | "cargo";
// ce porti sub hanoracul deschis
export type Under = "none" | "tank" | "tshirt";
// cat de purtate sunt hainele: 0 curate, 1 murdare si rupte, 2 si cu sange
export type Wear = 0 | 1 | 2;
export type Weapon = "none" | "machete" | "axe";
export type ShoeStyle = "sneakers" | "boots";
export type Build = "slim" | "normal" | "heavy";

export type HiderLook = {
  body: Body;
  skin: string;
  hair: Hair;
  hairColor: string;
  beard: boolean;
  topStyle: TopStyle;
  top: string;
  bottomStyle: BottomStyle;
  bottom: string;
  shoeStyle: ShoeStyle;
  shoes: string;
  build: Build;
  // 0.92 (scund) .. 1.08 (inalt)
  height: number;
  under: Under;
  underColor: string;
  wear: Wear;
  // un personaj gata facut (vezi presets.ts) in loc de cel construit din optiunile de mai sus
  preset?: string | null;
  // botul al carui model gata facut il poarta, daca are unul (se cauta cand se deseneaza: lista de modele vine mai tarziu)
  bot?: string;
};

// porcelain: masca alba, neteda, crapata, cu lacrimi de sange
export const MASKS = ["porcelain", "hockey", "sack", "gas", "none"] as const;
export type Mask = (typeof MASKS)[number];

export type SeekerLook = {
  body: Body;
  // pielea Paznicului e intotdeauna mai stearsa decat a unui om viu
  skin: string;
  mask: Mask;
  // haina lunga peste tot; null = fara
  coat: string | null;
  // haina rupta in fasii la poale
  ragged: boolean;
  outfit: string;
  shoes: string;
  eyes: "red" | "white" | "none";
  // cat de mult mai inalt decat un om obisnuit
  height: number;
  // om obisnuit, sau "slabanogul": slab, lung, cu capul aplecat
  frame: "human" | "gaunt";
  // gluga trasa peste masca, curelele de piele de pe piept, ce tine in mana
  hood: boolean;
  straps: boolean;
  weapon: Weapon;
  // un Paznic gata facut; neales (undefined) = primul din lista, daca exista; null = cel construit din optiuni
  preset?: string | null;
};

export type Appearance = { hider: HiderLook; seeker: SeekerLook };

// o haina 3D: ce bucata de corp acopera e stabilit in Character (dupa fel)
// "straight": blugii barbatului, drepti si mai largi (ai femeii raman pe picior)
export type GarmentKind = TopStyle | BottomStyle | ShoeStyle | "jumpsuit" | "straight";
export type Garment = { kind: GarmentKind; color: string };

// ce deseneaza scena: amandoua se reduc la asta
export type RenderLook = {
  body: Body;
  skin: string;
  hair: Hair;
  hairColor: string;
  beard: boolean;
  // culoarea pictata pe fiecare regiune a corpului, sub haine; null = piele
  regions: {
    top: string | null;
    upperarm: string | null;
    lowerarm: string | null;
    hips: string | null;
    thigh: string | null;
    calf: string | null;
    feet: string | null;
  };
  // hainele 3D, peste corp
  garments: Garment[];
  // incaltarile, construite separat (nu din corp); high: bocancii urca pe gamba (nu sunt pantaloni lungi peste ei)
  shoes?: { style: ShoeStyle; color: string; high: boolean };
  mask: Mask;
  // gluga Paznicului, trasa peste masca
  hood?: boolean;
  coat: string | null;
  ragged: boolean;
  eyes: "normal" | "red" | "white" | "none";
  // inaltimea si latimea fata de un om obisnuit
  scale: number;
  width: number;
  // cat de subtiri sunt bratele si picioarele (1 = ca modelul)
  limbs?: number;
  // silueta: cat de lati sunt umerii si cat de ingusta e talia (1 = ca modelul)
  shoulders?: number;
  waist?: number;
  // capul aplecat, mers ciudat (Paznicul slabanog)
  gaunt: boolean;
  // tinuta de manechin: fara par, fara ochi, plastic
  mannequin?: boolean;
  // murdarie, rupturi, sange pe haine
  wear?: Wear;
  weapon?: Weapon;
  straps?: boolean;
  // uniforma de politist: insigna, ecusonul, statia pe umar, centura cu tocul, "POLICE" pe spate
  police?: boolean;
  preset?: string | null;
  bot?: string;
};

export const SKINS = ["#f1d3bd", "#e0b394", "#c68e68", "#a0694a", "#6f4630", "#4a2f22"];
export const PALE_SKINS = ["#c9c6bd", "#a9aca4", "#8f9690", "#b8a99c", "#7c7f7a"];
export const HAIR_COLORS = ["#1b1612", "#3b2618", "#6b4424", "#a97a46", "#d8bf8a", "#8a8a88", "#7a2a1e"];
export const CLOTHES = [
  "#1d1f24",
  "#3a3f46",
  "#7a7d80",
  "#d8d4ca",
  "#2b3a5a",
  "#4a5d3a",
  "#6b2a2a",
  "#8a6a3a",
  "#2f5d6b",
  "#5a3a5d",
  "#c99a2e",
  "#9a3d1e",
];
export const SEEKER_CLOTHES = ["#1a1a18", "#2a2620", "#3b3a2e", "#4a3326", "#28302e", "#5a1e1a"];

// constitutia: latimea corpului si grosimea membrelor. Modelul feminin de baza e un corp de supererou
// (umeri lati, brate musculoase), asa ca la femei si "normal" e mai suplu decat modelul
// modelul masculin de baza e un culturist (brate si umeri enormi): si "normal" e mai suplu, ca un om obisnuit
const WIDTH: Record<Body, Record<Build, number>> = {
  male: { slim: 0.83, normal: 0.92, heavy: 1.1 },
  female: { slim: 0.8, normal: 0.92, heavy: 1.12 },
};
// silueta: barbatul in V (umeri lati, talie ingusta), femeia cu talia marcata
const SHOULDERS: Record<Body, Record<Build, number>> = {
  male: { slim: 1.14, normal: 1.26, heavy: 1.2 },
  female: { slim: 1.03, normal: 1.05, heavy: 1.05 },
};
const WAIST: Record<Body, Record<Build, number>> = {
  male: { slim: 0.8, normal: 0.82, heavy: 1.04 },
  female: { slim: 0.74, normal: 0.77, heavy: 0.98 },
};
const LIMBS: Record<Body, Record<Build, number>> = {
  male: { slim: 0.7, normal: 0.82, heavy: 0.98 },
  female: { slim: 0.72, normal: 0.86, heavy: 1.1 },
};

export const DEFAULT_LOOK: Appearance = {
  hider: {
    body: "male",
    skin: SKINS[1],
    hair: "simpleparted",
    hairColor: HAIR_COLORS[1],
    beard: false,
    topStyle: "hoodie",
    top: "#2b3a5a",
    bottomStyle: "jeans",
    bottom: "#2f3a4a",
    shoeStyle: "sneakers",
    shoes: "#d8d4ca",
    build: "normal",
    height: 1,
    under: "tank",
    underColor: "#d8d4ca",
    wear: 1,
  },
  seeker: {
    body: "male",
    skin: PALE_SKINS[1],
    mask: "porcelain",
    coat: "#2a2620",
    ragged: true,
    outfit: "#1a1a18",
    shoes: "#1a1a18",
    eyes: "red",
    height: 1.14,
    frame: "gaunt",
    hood: true,
    straps: true,
    weapon: "machete",
  },
};


export function renderHider(look: HiderLook): RenderLook {
  const l = look;
  const long = l.bottomStyle !== "shorts";
  return {
    body: l.body,
    skin: l.skin,
    hair: l.hair,
    hairColor: l.hairColor,
    beard: l.body === "male" && l.beard,
    regions: {
      // trunchiul ramane piele: haina 3D il acopera singura, iar la gat si la decolteu trebuie sa se vada pielea
      top: null,
      // si bratele: manecile 3D se termina neted, iar sub ele ramane pielea
      upperarm: null,
      lowerarm: null,
      hips: l.bottom,
      // la pantalonii scurti, sub tivul lor (taiat drept, deasupra genunchiului) e piele
      thigh: long ? l.bottom : null,
      // gamba: sub pantaloni lungi, culoarea lor; altfel piele (carambul bocancului e un obiect separat)
      calf: long ? l.bottom : null,
      feet: l.shoes,
    },
    garments: [
      // sub hanoracul deschis: maioul sau tricoul, care se vede prin fermoar; geaca e mereu deschisa, deci are ceva dedesubt
      ...(l.topStyle === "zipup" && l.under !== "none" ? [{ kind: l.under, color: l.underColor } as Garment] : []),
      ...(l.topStyle === "jacket" ? [{ kind: l.under === "none" ? "tshirt" : l.under, color: l.underColor } as Garment] : []),
      { kind: l.topStyle, color: l.top },
      { kind: l.bottomStyle === "jeans" && l.body === "male" ? "straight" : l.bottomStyle, color: l.bottom },
    ],
    shoes: { style: l.shoeStyle, color: l.shoes, high: !long },
    mask: "none",
    coat: null,
    ragged: false,
    eyes: "normal",
    scale: l.height,
    width: WIDTH[l.body][l.build],
    limbs: LIMBS[l.body][l.build],
    shoulders: SHOULDERS[l.body][l.build],
    waist: WAIST[l.body][l.build],
    gaunt: false,
    wear: l.wear,
    preset: l.preset ?? null,
    bot: l.bot,
  };
}

export function renderSeeker(l: SeekerLook): RenderLook {
  const gaunt = l.frame === "gaunt";
  return {
    body: l.body,
    skin: l.skin,
    // sub masca nu se vede parul; fara masca, chel
    hair: "none",
    hairColor: "#000",
    beard: false,
    regions: {
      top: l.outfit,
      upperarm: l.outfit,
      lowerarm: l.outfit,
      hips: l.outfit,
      thigh: l.outfit,
      calf: l.shoes,
      feet: l.shoes,
    },
    garments: [
      { kind: "jumpsuit", color: l.outfit },
      { kind: "boots", color: l.shoes },
    ],
    mask: l.mask,
    hood: l.hood,
    coat: l.coat,
    ragged: l.ragged,
    eyes: l.eyes,
    scale: l.height,
    width: gaunt ? 0.84 : 1,
    gaunt,
    wear: 2,
    weapon: l.weapon,
    straps: l.straps,
    preset: l.preset === undefined ? defaultSeekerPreset() : l.preset,
  };
}

// manechinele din casa: plastic deschis, fara par si fara haine
export const MANNEQUIN: RenderLook = {
  body: "male",
  skin: "#cfc8bb",
  hair: "none",
  hairColor: "#000",
  beard: false,
  regions: { top: null, upperarm: null, lowerarm: null, hips: null, thigh: null, calf: null, feet: null },
  garments: [],
  mask: "none",
  coat: null,
  ragged: false,
  eyes: "none",
  scale: 1,
  width: 1,
  gaunt: false,
  mannequin: true,
};

// numele din joc si din filme: prietenele care se ascund sunt fete, si fiecare personaj din film e cine spune numele lui
// (inainte se alegea la intamplare si Nora iesea cu barba)
const FEMALE = new Set(["Maya", "Lily", "Nora", "Megan", "Sarah", "Linda", "Rosie", "Emily", "Lucy", "Dana"]);
const MALE = new Set(["Chris", "Tyler", "Jake", "Kevin", "Marcus", "Walter", "Tommy", "Danny", "Ben"]);

// prietenele care se ascund, alese de mana: la intamplare ieseau prea asemanatoare (amandoua cu caciula si bluza rosie)
// (toate trei sunt construite din aceleasi piese: acelasi stil, aceleasi animatii)
const BOT_LOOKS: Record<string, Partial<HiderLook>> = {
  Maya: { skin: "#e0b394", hair: "long", hairColor: "#1b1612", topStyle: "zipup", top: "#1d1f24", under: "tank", underColor: "#d8d4ca", bottomStyle: "cargo", bottom: "#3a3f46", shoeStyle: "sneakers", shoes: "#d8d4ca", build: "slim" },
  // roscata, slaba, hanorac verde, blugi, fara nimic pe cap
  Lily: { skin: "#f1d3bd", hair: "long", hairColor: "#7a2a1e", topStyle: "hoodie", top: "#4a5d3a", bottomStyle: "jeans", bottom: "#2b3a5a", shoeStyle: "sneakers", shoes: "#d8d4ca", build: "slim", height: 0.96 },
  // piele inchisa, coc, geaca mustar, pantaloni largi, bocanci
  Nora: { skin: "#6f4630", hair: "buns", hairColor: "#1b1612", topStyle: "jacket", top: "#c99a2e", bottomStyle: "wide", bottom: "#1d1f24", shoeStyle: "boots", shoes: "#3a3f46", build: "normal", height: 1.02 },
};

// o infatisare la intamplare, dar mereu aceeasi pentru acelasi nume (botii)
export function lookFor(seed: string): HiderLook {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const pick = <T,>(list: readonly T[]) => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return list[Math.abs(h) % list.length];
  };
  const random = pick<Body>(["male", "female"]);
  const body: Body = FEMALE.has(seed) ? "female" : MALE.has(seed) ? "male" : random;
  const topStyle = pick<TopStyle>(["tshirt", "longsleeve", "hoodie", "jacket", "zipup", "zipup", "hoodie"]);
  // aici se alegeau accesoriile (scoase din joc): tragerile raman, altfel fiecare bot ar primi alta infatisare
  for (let i = topStyle === "hoodie" || topStyle === "zipup" ? 9 : 8; i > 0; i--) pick([0]);
  const skin = pick(SKINS);
  const hair = body === "male" ? pick<Hair>(["buzzed", "simpleparted", "none", "long"]) : pick<Hair>(["long", "buns", "shoulder", "simpleparted"]);
  const hairColor = pick(HAIR_COLORS);
  const beard = body === "male" && pick([true, false]);
  const top = pick(CLOTHES);
  const bottomStyle = pick<BottomStyle>(["jeans", "wide", "cargo", "cargo", "shorts"]);
  const bottom = pick(CLOTHES);
  const shoeStyle = pick<ShoeStyle>(["sneakers", "boots"]);
  const shoes = pick(CLOTHES);
  const build = pick<Build>(["slim", "normal", "normal", "heavy"]);
  const height = 0.94 + (Math.abs(h) % 13) / 100;
  // (culoarea accesoriilor, la fel)
  pick([0]);
  return {
    body,
    skin,
    hair,
    hairColor,
    beard,
    topStyle,
    top,
    bottomStyle,
    bottom,
    shoeStyle,
    shoes,
    build,
    height,
    under: pick<Under>(["tank", "tshirt", "tank"]),
    underColor: pick(["#d8d4ca", "#7a7d80", "#1d1f24", "#c9c3b5"]),
    wear: pick<Wear>([1, 1, 0, 2]),
    preset: presetForBot(seed),
    bot: seed,
    ...BOT_LOOKS[seed],
  };
}

const KEY = "seek-and-hide:appearance";

export function loadLocal(account: string | null): Appearance {
  try {
    const raw = window.localStorage.getItem(keyFor(KEY, account));
    if (raw) return normalize(JSON.parse(raw));
  } catch {
    // privat, sau stocare blocata: ramane infatisarea de baza
  }
  return DEFAULT_LOOK;
}

export function saveLocal(look: Appearance, account: string | null) {
  try {
    window.localStorage.setItem(keyFor(KEY, account), JSON.stringify(look));
  } catch {
    // nu se poate salva in browser; ramane doar pentru sesiunea asta
  }
}

// ce vine din baza de date sau din browser poate fi vechi sau incomplet: completam cu valorile de baza
// (si traducem campurile vechi: "sleeves" si "legs" de dinainte de hainele 3D)
export function normalize(value: unknown): Appearance {
  const v = (value ?? {}) as { hider?: Partial<HiderLook> & { sleeves?: string; legs?: string }; seeker?: Partial<SeekerLook> };
  const old = v.hider ?? {};
  const topStyle: TopStyle | undefined =
    old.topStyle ?? (old.sleeves === "none" ? "tank" : old.sleeves === "short" ? "tshirt" : old.sleeves === "long" ? "longsleeve" : undefined);
  const bottomStyle: BottomStyle | undefined = old.bottomStyle ?? (old.legs === "shorts" ? "shorts" : old.legs === "long" ? "jeans" : undefined);
  const hider = { ...DEFAULT_LOOK.hider, ...old };
  // la femei, "scurt" era tunsoarea aproape rasa; acum e parul pana la umeri
  if (hider.body === "female" && hider.hair === "buzzedfemale") hider.hair = "shoulder";
  delete (hider as { sleeves?: string }).sleeves;
  delete (hider as { legs?: string }).legs;
  delete (hider as { outfit?: unknown }).outfit;
  // accesoriile, scoase din joc
  delete (hider as { accessories?: unknown }).accessories;
  delete (hider as { accent?: unknown }).accent;
  return {
    hider: {
      ...hider,
      topStyle: topStyle ?? DEFAULT_LOOK.hider.topStyle,
      bottomStyle: bottomStyle ?? DEFAULT_LOOK.hider.bottomStyle,
    },
    seeker: { ...DEFAULT_LOOK.seeker, ...(v.seeker ?? {}) },
  };
}

// cum arata un bot, dupa nume: acelasi obiect de fiecare data (un obiect nou la fiecare randare ar reconstrui personajul)
const botLooks = new Map<string, RenderLook>();
export function botLook(name: string): RenderLook {
  let l = botLooks.get(name);
  if (!l) {
    l = renderHider(lookFor(name));
    botLooks.set(name, l);
  }
  return l;
}
