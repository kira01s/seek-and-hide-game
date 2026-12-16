// scenariul filmului de la inceput: cadre filmate chiar in hartile jocului
// fiecare subtitrare are cadrul ei: ce se spune e ce se vede. [cuvintele intre paranteze] se evidentiaza
import type { T } from "@/lib/i18n";
import type { Action } from "./character/Character";
import type { RenderLook } from "./character/look";

export type V3 = [number, number, number];
// o replica: de la secunda `at` la `to`, in interiorul cadrului
// who: cine vorbeste (apare inaintea replicii); fara, e naratorul
export type Sub = { text: T; at: number; to: number; who?: string };
// Paznicul in cadru: sta sau merge de la `from` la `to` cat tine cadrul
// look: numele unui prieten (fiecare arata altfel, mereu la fel); fara, e Paznicul
// pace: cat de repede merg picioarele (1 = normal); cine merge incet si cu grija are pasi mai rari, nu aluneca
// name: cum il cheama in dialog (camera se apropie de el cand vorbeste); render: o infatisare gata facuta (personajul tau)
// scale: copiii sunt mai mici (1 = adult)
// at / until: apare abia la secunda asta / dispare la secunda asta (se destrama in ceata, ia felinarul)
// torch: o lanterna electrica in mana (politistii)
// moveAt: pleaca de la `from` abia la secunda asta (coboara din masina, apoi merge)
// beam: fasciculul lanternei in ceata (doar afara; inauntru ar trece prin pereti)
export type Actor = { from: V3; to?: V3; rotY: number; action: Action; lantern?: boolean; torch?: boolean; beam?: boolean; look?: string; pace?: number; name?: string; render?: RenderLook; scale?: number; at?: number; until?: number; moveAt?: number };
// masina politiei: vine de la `from`, franeaza si se opreste la `to` (in `arrive` secunde), cu fata spre `rot`;
// la secunda `doors` se deschid usile din dreapta. Girofarul lumineaza spre `aim` (casa). label: scris pe usi
// cladirea vazuta de pe strada: fata ei (z: linia peretelui din fata, x0-x1, inaltimea), usa, ferestrele (x),
// felul ei (casa parasita, acasa, scoala, restaurantul; vecinii). lit: fereastra care se aprinde la secunda litAt
export type Facade = {
  kind: "abandoned" | "home" | "neighbor" | "school" | "diner";
  z: number;
  x0: number;
  x1: number;
  h: number;
  door: { x: number; width: number; open: boolean };
  windows: number[];
  lit?: number;
  litAt?: number;
  name?: string;
};
export type PoliceCarShot = { from: V3; to: V3; rot: number; arrive: number; doors: number; aim: V3; label: string };
// un mesaj pe telefon: who scrie (me: tu, in dreapta), la secunda at
export type ChatLine = { who: string; text: T; at: number; me?: boolean };
export type Shot = {
  map: string;
  // secunde
  dur: number;
  kicker?: T;
  // camera aluneca de la `from` la `to`, privind de la `look` spre `lookTo`
  cam: { from: V3; to: V3; look: V3; lookTo?: V3; fov?: number };
  subs: Sub[];
  // textul mare, in mijloc (regula, finalul); replicile raman pe ecran una sub alta
  big?: boolean;
  actors?: Actor[];
  // ascunzatorile scoase din cadru (dupa id)
  hide?: string[];
  // un foc de tabara aprins
  fire?: V3;
  // felinarul aprins, pe jos
  lantern?: V3;
  // cat de intunecat e cadrul fata de harta (1 = ca in joc)
  dim?: number;
  // usa de la intrare, deschisa spre noapte (jos, la mijlocul ei): de acolo intra cineva din intuneric
  doorway?: V3;
  // girofarul politiei, afara: lumina usii devine rosie si albastra (si marginile imaginii palpaie)
  siren?: boolean;
  // usa e dubla (scoala, restaurantul): cat de lata e; fara usa (afara): doorFrame false
  doorWidth?: number;
  doorFrame?: boolean;
  sound?: Cue;
  // sunete la secunda lor, in timpul cadrului (usa care scartaie cand intra cineva, numaratoarea in soapta)
  cues?: { at: number; sound: Cue }[];
  // cat de tare umple lumina de langa camera (implicit 8); afara, langa pereti albi, mai putin
  fill?: number;
  // un monitor vechi pe o masuta (camera Paznicului): pe ecran palpaie imaginea camerelor
  monitor?: { at: V3; rot: number };
  // cadru fara harta, desenat peste negru: inceputul, afisul cu disparutii, titlul de la final
  card?: "open" | "missing" | "title";
  // filmat cu o camera video veche: dungi, data si ora in colt (date, ora si minutul de la inceputul filmului),
  // banda care se strica (noise: de la secunda asta)
  vhs?: { date: string; clock: [number, number]; noise?: number };
  // filmare continua: camera trece prin toate punctele (si se uita, pe rand, la fiecare look); inlocuieste from/to
  path?: { at: V3[]; look: V3[] };
  // camera se rasuceste (cade pe o parte): de la / pana la, in radiani
  roll?: [number, number];
  // ecranul unui telefon, peste tot cadrul: conversatia unui grup
  chat?: { title: string; lines: ChatLine[] };
  // o notificare sus, peste imagine (un mesaj de la un numar necunoscut)
  notify?: { from: string; text: T; at: number };
  // o pagina, de aproape (registrul de rezervari): apare la secunda at
  paper?: { at: number; title: T; lines: T[] };
  // luminile se sting una cate una: la fiecare secunda din lista, imaginea se intuneca o treapta
  blackout?: number[];
  // afara, in fata casei: strada (z: mijlocul ei) si iarba pana la perete (from: unde se termina casa)
  // door: usa casei pe fatada (si ferestrele, pe x), daca e o casa adevarata
  // afara: strada (z: mijlocul ei), de la `from` (peretele din fata) incolo; cladirea vazuta din fata, sau panoul potecii
  street?: { from: number; z: number; x: number; facade?: Facade; trail?: string };
  car?: PoliceCarShot;
  // camera nu se apropie de cine vorbeste (cineva care se departeaza, cu spatele: i-am vedea doar ceafa)
  noZoom?: boolean;
};

export type Cue = "heartbeat" | "whisper" | "sting" | "creak" | "giggle" | "count" | "siren" | "radio" | "car" | "slam";

export const FILM: Shot[] = [
  {
    map: "casa",
    dur: 4.5,
    card: "open",
    big: true,
    cam: { from: [0, 1.6, 6], to: [0, 1.6, 6], look: [0, 1.5, -8] },
    cues: [{ at: 0.3, sound: "count" }],
    subs: [
      { text: { en: "…eighteen.", ro: "…optsprezece." }, at: 0.4, to: 1.5 },
      { text: { en: "Nineteen.", ro: "Nouăsprezece." }, at: 1.6, to: 2.6 },
      { text: { en: "Twenty.", ro: "Douăzeci." }, at: 2.7, to: 3.4 },
      { text: { en: "Ready or not, here I come.", ro: "Gata sau nu, vin." }, at: 3.5, to: 4.5 },
    ],
  },
  {
    map: "casa",
    dur: 6.5,
    // cearsaful din fata, bej si plat, fura privirea de la hol
    hide: ["cearsaf-intrare"],
    kicker: { en: "Harlow, Pennsylvania · 1987", ro: "Harlow, Pennsylvania · 1987" },
    cam: { from: [0, 1.6, 6], to: [0, 1.55, 3], look: [0, 1.5, -8], lookTo: [0, 1.4, -8] },
    subs: [{ text: { en: "Walter Hayes collected [old, valuable things].", ro: "Walter Hayes colecționa [lucruri vechi și scumpe]." }, at: 0.8, to: 6.2 }],
  },
  {
    map: "casa",
    dur: 7,
    hide: ["cearsaf-intrare"],
    cam: { from: [0.5, 1.7, 5.5], to: [0.4, 1.65, 2.6], look: [0, 1.2, -2], lookTo: [0, 1.2, -6] },
    actors: [{ from: [0, 0, 1.5], to: [0, 0, -5], rotY: Math.PI, action: "walk", lantern: true }],
    subs: [
      {
        text: { en: "One night, he slipped into the empty Whitmore house, [looking for one more].", ro: "Într-o noapte, a intrat în casa goală Whitmore, [după încă una]." },
        at: 0.5,
        to: 6.7,
      },
    ],
  },
  {
    map: "casa",
    dur: 5.5,
    cam: { from: [-0.9, 1.7, -3.2], to: [-0.2, 1.68, -4.3], look: [2.3, 1.6, -5.4], lookTo: [2.3, 1.65, -5.6] },
    actors: [{ from: [1.45, 0, -5.6], rotY: Math.PI / 2, action: "idle", lantern: true }],
    subs: [{ text: { en: "Upstairs, he found an old book about [a brass lantern].", ro: "Sus, a găsit o carte veche despre [un felinar de alamă]." }, at: 0.6, to: 5.2 }],
  },
  {
    map: "casa",
    dur: 9,
    cam: { from: [4.0, 1.35, -8.4], to: [4.4, 0.55, -10.0], look: [4.6, 0.45, -11], lookTo: [4.6, 0.22, -10.8] },
    lantern: [4.6, 0, -10.8],
    subs: [
      { text: { en: "The book said the lantern [takes your soul].", ro: "Cartea spunea că felinarul [îți ia sufletul]." }, at: 0.5, to: 4.8 },
      { text: { en: "That it controls you [until someone takes your place].", ro: "Că te controlează [până îți ia altcineva locul]." }, at: 5, to: 8.7 },
    ],
  },
  {
    map: "casa",
    dur: 9.5,
    cam: { from: [5.1, 1.45, -8.5], to: [5.25, 1.6, -10.5], look: [5.3, 1.5, -12.1], lookTo: [5.3, 1.6, -12.1] },
    actors: [{ from: [5.3, 0, -12.1], rotY: 0, action: "idle", lantern: true }],
    sound: "whisper",
    subs: [
      { text: { en: "And then [you disappear for good].", ro: "Și atunci [dispari definitiv]." }, at: 0.4, to: 3.2 },
      { text: { en: "The lantern was [right there], in the storage room.", ro: "Felinarul era [chiar acolo], în debara." }, at: 3.4, to: 6.2 },
      { text: { en: "He [touched it] anyway.", ro: "L-a [atins] oricum." }, at: 6.4, to: 9.3 },
    ],
  },
  {
    map: "casa",
    dur: 7.5,
    // nu i-a chemat nimeni: au venit singuri, pe usa lasata deschisa, unul dupa altul, cu grija
    doorway: [0, 0, 6.43],
    cam: { from: [0.35, 1.5, 0.4], to: [0.15, 1.45, 1.5], look: [0, 1.2, 6.2], lookTo: [0, 1.15, 5.6] },
    actors: [
      { look: "Tommy", from: [-0.12, 0, 6.9], to: [-0.12, 0, 3.9], rotY: Math.PI, action: "walk", pace: 0.42 },
      { look: "Lucy", from: [0.18, 0, 7.9], to: [0.18, 0, 4.9], rotY: Math.PI, action: "walk", pace: 0.42 },
      { look: "Danny", from: [-0.02, 0, 8.9], to: [-0.02, 0, 5.9], rotY: Math.PI, action: "walk", pace: 0.42 },
    ],
    cues: [
      { at: 0.4, sound: "creak" },
      { at: 4.6, sound: "giggle" },
    ],
    subs: [
      { text: { en: "One night, three kids from Elm Street [snuck in] to play hide-and-seek.", ro: "Într-o noapte, trei copii de pe Elm Street [s-au strecurat înăuntru] să se joace de-a v-ați ascunselea." }, at: 0.5, to: 3.9 },
      { text: { en: "He watched them from the dark. [The lantern wanted someone new.]", ro: "El i-a privit din întuneric. [Felinarul voia pe altcineva.]" }, at: 4.1, to: 7.3 },
    ],
  },
  {
    map: "casa",
    dur: 6,
    sound: "heartbeat",
    // a luat locul celui care trebuia sa numere: cu fata la perete, in timp ce ei fug sa se ascunda
    cues: [{ at: 0.4, sound: "count" }],
    cam: { from: [1.1, 1.6, 1.6], to: [0.6, 1.55, 0.7], look: [-2.0, 1.35, -1.4], lookTo: [-2.05, 1.4, -1.5] },
    actors: [
      { from: [-2.0, 0, -1.4], rotY: -Math.PI / 2, action: "idle", lantern: true },
      // in spatele lui, una dintre ei se strecoara spre baie
      { look: "Lucy", from: [-0.3, 0, -3.4], to: [-2.3, 0, -5.8], rotY: -2.45, action: "crouchWalk", pace: 0.7 },
    ],
    subs: [
      { text: { en: "Their friend was supposed to count.", ro: "Trebuia să numere prietenul lor." }, at: 0.5, to: 2.9 },
      { text: { en: "[He counted instead.]", ro: "[A numărat el în locul lui.]" }, at: 3.1, to: 5.8 },
    ],
  },
  {
    map: "casa",
    dur: 8.5,
    big: true,
    dim: 0.45,
    kicker: { en: "Three rules were scratched into the handle", ro: "Pe mâner sunt scrijelite trei rânduri" },
    cam: { from: [4.3, 0.5, -10.2], to: [4.45, 0.42, -10.45], look: [4.6, 0.3, -10.8] },
    lantern: [4.6, 0, -10.8],
    sound: "heartbeat",
    subs: [
      { text: { en: "If you're found, you disappear.", ro: "Cine e găsit, dispare." }, at: 0.6, to: 8.5 },
      { text: { en: "If you outlast the light, you go home.", ro: "Cine rezistă până se stinge lumina, pleacă acasă." }, at: 2.8, to: 8.5 },
      { text: { en: "If you take the lantern, it takes you.", ro: "Cine ia felinarul, nu mai e el însuși." }, at: 5, to: 8.5 },
    ],
  },  {
    map: "casa",
    dur: 5,
    card: "missing",
    sound: "sting",
    cam: { from: [0, 1.6, 6], to: [0, 1.6, 6], look: [0, 1.5, -8] },
    subs: [],
  },

  {
    map: "scoala",
    dur: 5.5,
    kicker: { en: "Cedar Ridge, Iowa · 1994", ro: "Cedar Ridge, Iowa · 1994" },
    cam: { from: [0.5, 1.6, -1.6], to: [0.2, 1.6, -3.6], look: [0, 1.3, -15] },
    actors: [
      { look: "Kevin", from: [0.4, 0, -5], to: [0.2, 0, -9.5], rotY: Math.PI, action: "jog" },
      { look: "Sarah", from: [-0.5, 0, -4.4], to: [-0.6, 0, -8.6], rotY: Math.PI, action: "jog" },
      { from: [0, 0, -18.3], rotY: 0, action: "idle", lantern: true },
    ],
    subs: [{ text: { en: "Since then, the lantern has passed [from hand to hand].", ro: "De atunci, felinarul a trecut [din mână în mână]." }, at: 0.5, to: 5.2 }],
  },
  {
    map: "padure",
    dur: 5.5,
    kicker: { en: "Black Creek, Oregon · 2003", ro: "Black Creek, Oregon · 2003" },
    cam: { from: [0.4, 1.55, -3.6], to: [1.5, 1.45, -5.4], look: [3, 1.0, -8.8], lookTo: [3.1, 1.0, -9.0] },
    fire: [3, 0, -9],
    actors: [
      { look: "Chris", from: [2.0, 0, -8.1], rotY: 2.3, action: "talk" },
      { look: "Megan", from: [4.0, 0, -8.3], rotY: -2.3, action: "idle" },
      { look: "Tyler", from: [3.1, 0, -10.1], rotY: 0.1, action: "idle" },
    ],
    subs: [{ text: { en: "Five towns. Everyone it found [disappeared].", ro: "Cinci locuri. Toți cei găsiți [au dispărut]." }, at: 0.5, to: 5.2 }],
  },
  {
    map: "restaurant",
    dur: 6.5,
    kicker: { en: "Ashford, Nevada · 2011", ro: "Ashford, Nevada · 2011" },
    cam: { from: [0, 1.6, -1], to: [0, 1.5, -2.8], look: [-1, 1.2, -7], lookTo: [1.5, 1.2, -7] },
    actors: [{ from: [-4.5, 0, -7.5], to: [2.5, 0, -6.5], rotY: 1.43, action: "walk", lantern: true }],
    subs: [
      {
        text: { en: "The ones it couldn't find picked up the lantern. It promised to help. [It hollowed them out instead.]", ro: "Cei pe care nu i-a găsit au luat felinarul. Le-a promis ajutor. În schimb, [i-a golit pe dinăuntru]." },
        at: 0.5,
        to: 6.2,
      },
    ],
  },
  {
    map: "acasa",
    dur: 5,
    kicker: { en: "Maple Grove, Minnesota · tonight", ro: "Maple Grove, Minnesota · în noaptea asta" },
    dim: 0.5,
    // afara, peretii albi ai casei ard in lumina de langa camera: aici doar o urma de umplere
    fill: 2,
    hide: ["prosop"],
    // din fundul curtii: piscina aprinsa in fata, fereastra sufrageriei in mijloc
    cam: { from: [2.6, 1.3, 9.3], to: [1.0, 1.25, 7.3], look: [-1.0, 1.0, 0], lookTo: [-0.8, 1.1, 0] },
    subs: [{ text: { en: "Tonight, the lantern found [your house].", ro: "În noaptea asta, felinarul a găsit [casa ta]." }, at: 0.5, to: 4.8 }],
  },
  {
    map: "acasa",
    dur: 6,
    cam: { from: [-1.6, 1.6, 5.4], to: [-2.3, 1.6, 3.3], look: [-2.6, 1.4, 0.4] },
    actors: [{ from: [-2.6, 0, 0.7], rotY: Math.PI, action: "idle" }],
    fill: 2.5,
    dim: 0.7,
    sound: "heartbeat",
    cues: [{ at: 0.8, sound: "count" }],
    subs: [{ text: { en: "Someone is [counting to twenty].", ro: "Cineva [numără până la douăzeci]." }, at: 0.6, to: 5.7 }],
  },
  {
    map: "acasa",
    dur: 7,
    big: true,
    dim: 0.6,
    fill: 2.5,
    cam: { from: [0.6, 0.7, 7.2], to: [1.0, 0.45, 6.3], look: [1.2, 0.3, 5.5] },
    lantern: [1.2, 0, 5.5],
    sound: "sting",
    subs: [
      { text: { en: "Hide. Read what the missing left behind.", ro: "Ascunde-te. Citește ce au lăsat în urmă cei dispăruți." }, at: 0.5, to: 7 },
      { text: { en: "Or take the lantern, and lose yourself.", ro: "Sau ia felinarul, și pierde-te pe tine." }, at: 3.2, to: 7 },
    ],
  },
  {
    map: "acasa",
    dur: 5,
    card: "title",
    cam: { from: [0.6, 0.7, 7.2], to: [0.6, 0.7, 7.2], look: [1.2, 0.3, 5.5] },
    subs: [],
  },
];
