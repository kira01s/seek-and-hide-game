// introducerea fiecarui capitol, ca un mic film in harta jocului. Fiecare loc e povestit altfel: casa (monitoarele lui
// Walter), scoala (caseta video a lui Kevin), padurea (povestea de la foc), restaurantul (o singura filmare, fara
// taieturi), acasa (mesajele de pe telefon). Finalul depinde de rolul tau: te ascunzi sau tu tii felinarul
import type { Shot, V3 } from "./film";
import type { RenderLook } from "./character/look";


// cine esti tu in film: personajul tau (cu cont) sau un copil la intamplare din grupul capitolului
export type FilmYou = { name: string; hider?: RenderLook; seeker?: RenderLook; kid: string };
export type FilmRole = "hide" | "seek";

// Casa Whitmore, octombrie 1987: Walter la monitoare, patru copii intra pe usa pe care n-o incuie nimeni,
// apoi finalul dupa rolul tau: Tommy numara (dar nu mai e vocea lui), sau tu esti cel cu felinarul
function casaFilm(role: FilmRole, you: FilmYou): Shot[] {
  // copiii au 8-10 ani (Emily 4): in film sunt mai mici decat un adult
  const size = (name: string) => (name === "Emily" ? 0.6 : 0.8);
  const kid = (name: string) =>
    name === you.kid ? { name: you.name, look: you.hider ? undefined : name, render: you.hider, scale: size(name) } : { name, look: name, scale: size(name) };
  const room = {
    map: "casa",
    monitor: { at: [-6.05, 0, 0.4] as [number, number, number], rot: Math.PI / 2 },
  };
  const opening: Shot[] = [
    {
      ...room,
      dur: 8,
      kicker: { en: "Harlow, Pennsylvania · October 1987", ro: "Harlow, Pennsylvania · octombrie 1987" },
      cam: { from: [-3.3, 1.7, 1.7], to: [-3.9, 1.62, 1.15], look: [-6.05, 1.05, 0.4], lookTo: [-6.05, 1.0, 0.4] },
      actors: [{ name: "Walter", from: [-5.25, 0, 0.45], rotY: -Math.PI / 2, action: "idle", lantern: true }],
      sound: "whisper",
      subs: [
        { who: "Walter", text: { en: "Four of them.", ro: "Patru." }, at: 1.2, to: 3.8 },
        { who: "Walter", text: { en: "The little one won't even count.", ro: "Cel mic nici n-o să numere." }, at: 4.2, to: 7.6 },
      ],
    },
    {
      map: "casa",
      dur: 12,
      doorway: [0, 0, 6.43],
      cam: { from: [0.35, 1.5, 0.6], to: [0.2, 1.45, 1.6], look: [0, 1.2, 6.2], lookTo: [0, 1.2, 5.2] },
      actors: [
        { ...kid("Tommy"), from: [-0.15, 0, 6.9], to: [-0.2, 0, 3.6], rotY: Math.PI, action: "walk", pace: 0.42 },
        { ...kid("Lucy"), from: [0.4, 0, 7.7], to: [0.55, 0, 4.4], rotY: Math.PI, action: "walk", pace: 0.42 },
        { ...kid("Danny"), from: [-0.55, 0, 8.4], to: [-0.7, 0, 5.1], rotY: Math.PI, action: "walk", pace: 0.42 },
        { ...kid("Emily"), from: [0.1, 0, 9.1], to: [0.15, 0, 5.8], rotY: Math.PI, action: "walk", pace: 0.42 },
      ],
      cues: [{ at: 0.4, sound: "creak" }],
      subs: [
        { who: you.kid === "Danny" ? you.name : "Danny", text: { en: "Told you the door's never locked.", ro: "Ți-am zis că ușa nu e niciodată încuiată." }, at: 2.4, to: 4.6 },
        { who: you.kid === "Lucy" ? you.name : "Lucy", text: { en: "This is so stupid. Let's just go home.", ro: "E o prostie. Hai acasă." }, at: 4.9, to: 7.3 },
        { who: "Tommy", text: { en: "Scared? Fine. I'll count. You hide.", ro: "Ți-e frică? Bine. Număr eu. Voi vă ascundeți." }, at: 7.6, to: 9.9 },
        { who: "Emily", text: { en: "I wanna hide too!", ro: "Vreau și eu să mă ascund!" }, at: 10.1, to: 11.8 },
      ],
    },
    {
      ...room,
      dur: 6.5,
      dim: 0.75,
      cam: { from: [-4.2, 1.6, -0.5], to: [-4.55, 1.62, -0.1], look: [-5.25, 1.55, 0.45] },
      actors: [{ name: "Walter", from: [-5.25, 0, 0.45], rotY: 2.3, action: "idle", lantern: true }],
      sound: "sting",
      subs: [
        { who: "Walter", text: { en: "No, Tommy.", ro: "Nu, Tommy." }, at: 0.8, to: 3.0 },
        { who: "Walter", text: { en: "I'll count.", ro: "Număr eu." }, at: 3.3, to: 6.2 },
      ],
    },
  ];

  if (role === "hide")
    return [
      ...opening,
      {
        map: "casa",
        dur: 7.5,
        dim: 0.8,
        cam: { from: [1.0, 1.5, 3.4], to: [0.7, 1.45, 4.1], look: [0, 1.4, 6.0] },
        actors: [
          { name: "Tommy", look: "Tommy", scale: 0.8, from: [0, 0, 5.75], rotY: 0, action: "idle" },
          { ...kid("Lucy"), from: [-0.9, 0, 4.5], rotY: 0.5, action: "idle" },
        ],
        cues: [{ at: 0.3, sound: "count" }],
        subs: [
          { who: "Tommy", text: { en: "One… two… three…", ro: "Unu… doi… trei…" }, at: 0.5, to: 3.4 },
          { who: you.kid === "Lucy" ? you.name : "Lucy", text: { en: "Tommy? That's not your voice.", ro: "Tommy? Asta nu e vocea ta." }, at: 3.9, to: 7.2 },
        ],
      },
      {
        map: "casa",
        dur: 4.5,
        big: true,
        dim: 0.05,
        cam: { from: [0, 1.6, 4.5], to: [0, 1.6, 4.0], look: [0, 1.5, -8] },
        sound: "sting",
        subs: [{ text: { en: "…twenty. Ready or not.", ro: "…douăzeci. Gata sau nu, vin." }, at: 0.4, to: 4.4 }],
      },
    ];

  return [
    ...opening,
    {
      map: "casa",
      dur: 7.5,
      dim: 0.6,
      cam: { from: [-0.2, 1.1, -1.6], to: [0.2, 1.05, -2.3], look: [1.25, 0.9, -3.5] },
      actors: [
        { name: "Danny", look: "Danny", scale: 0.8, from: [0.9, 0, -3.5], rotY: Math.PI / 2, action: "crouch" },
        { name: "Lucy", look: "Lucy", scale: 0.8, from: [1.6, 0, -3.5], rotY: -Math.PI / 2, action: "crouch" },
      ],
      cues: [{ at: 0.2, sound: "heartbeat" }],
      subs: [
        { who: "Danny", text: { en: "Did you see the old man? He's got a lantern.", ro: "L-ai văzut pe bătrân? Are un felinar." }, at: 0.6, to: 3.6 },
        { who: "Lucy", text: { en: "He's counting. He's coming to find us.", ro: "Numără. Vine să ne găsească." }, at: 3.9, to: 7.2 },
      ],
    },
    {
      map: "casa",
      dur: 5.5,
      big: true,
      dim: 0.55,
      cam: { from: [0, 1.6, 0.9], to: [0, 1.62, 0.1], look: [0, 1.6, -2.2] },
      actors: [{ name: you.name, render: you.seeker, from: [0, 0, -2.2], rotY: 0, action: "torch", lantern: true }],
      sound: "sting",
      subs: [{ text: { en: "It already has your soul.", ro: "Deja îți are sufletul." }, at: 1.0, to: 5.4 }],
    },
  ];
}

// cine joaca in film: copilul in pielea caruia esti apare cu numele si infatisarea ta; ceilalti sunt ei insisi
function castFor(you: FilmYou, size: (name: string) => number) {
  const kid = (name: string) =>
    name === you.kid ? { name: you.name, look: you.hider ? undefined : name, render: you.hider, scale: size(name) } : { name, look: name, scale: size(name) };
  const who = (name: string) => (name === you.kid ? you.name : name);
  return { kid, who };
}

// Scoala Cedar Ridge, octombrie 1994: tot ce vezi e caseta video a lui Kevin
function scoalaFilm(role: FilmRole, you: FilmYou): Shot[] {
  const { kid, who } = castFor(you, (n) => (n === "Emily" ? 0.8 : 0.85));
  const tape = (noise?: number) => ({ date: "OCT 21 1994", clock: [23, 48] as [number, number], noise });
  const opening: Shot[] = [
    {
      map: "scoala",
      dur: 9,
      vhs: tape(),
      kicker: { en: "Cedar Ridge, Iowa · October 1994", ro: "Cedar Ridge, Iowa · octombrie 1994" },
      cam: { from: [0.5, 1.5, -0.2], to: [0.35, 1.45, -2.6], look: [0, 1.3, -8], lookTo: [0.1, 1.25, -9] },
      actors: [
        { ...kid("Sarah"), from: [-0.4, 0, -1.6], to: [-0.5, 0, -4.8], rotY: Math.PI, action: "walk", pace: 0.6 },
        { ...kid("Ben"), from: [0.55, 0, -2.1], to: [0.45, 0, -5.4], rotY: Math.PI, action: "walk", pace: 0.6 },
      ],
      subs: [
        { who: who("Kevin"), text: { en: "We're rolling. Say hi to the ghost.", ro: "Filmăm. Salutați fantoma." }, at: 0.6, to: 3.2 },
        { who: who("Sarah"), text: { en: "Turn that thing off, Kevin.", ro: "Închide chestia aia, Kevin." }, at: 3.5, to: 5.9 },
        { who: "Ben", text: { en: "Shh. Doyle's asleep in his office.", ro: "Șșș. Doyle doarme în birou." }, at: 6.2, to: 8.8 },
      ],
    },
    {
      map: "scoala",
      dur: 9,
      vhs: tape(),
      cam: { from: [0.3, 1.45, -6.2], to: [0.2, 1.42, -8.4], look: [0, 1.0, -17.4] },
      actors: [
        { ...kid("Sarah"), from: [-0.75, 0, -10.2], rotY: Math.PI, action: "idle" },
        { ...kid("Ben"), from: [0.75, 0, -10.6], rotY: Math.PI, action: "idle" },
        { name: "Emily", look: "Emily", scale: 0.8, from: [0, 0, -17.4], rotY: Math.PI, action: "idle", lantern: true },
      ],
      sound: "whisper",
      subs: [
        { who: "Ben", text: { en: "Emily? Emily Carter? What are you doing here?", ro: "Emily? Emily Carter? Ce cauți aici?" }, at: 0.8, to: 4 },
        { who: "Emily", text: { en: "You came to play. I counted already.", ro: "Ați venit să ne jucăm. Am numărat deja." }, at: 4.4, to: 8.6 },
      ],
    },
  ];
  if (role === "hide")
    return [
      ...opening,
      {
        // camera cade pe jos, dar filmeaza mai departe: pasi mici care se apropie, apoi banda se strica
        map: "scoala",
        dur: 7,
        vhs: tape(5),
        roll: [0, 1.35],
        cam: { from: [0.2, 1.42, -8.4], to: [0.1, 0.14, -8.7], look: [0, 1.0, -17.4], lookTo: [-0.6, 0.1, -13] },
        actors: [{ name: "Emily", look: "Emily", scale: 0.8, from: [0, 0, -17.4], to: [0, 0, -11.4], rotY: 0, action: "walk", pace: 0.45, lantern: true }],
        sound: "sting",
        subs: [{ who: who("Sarah"), text: { en: "Kevin? KEVIN!", ro: "Kevin? KEVIN!" }, at: 0.5, to: 2.4 }],
      },
      {
        map: "scoala",
        dur: 4.5,
        big: true,
        dim: 0.05,
        cam: { from: [0, 1.6, -4], to: [0, 1.6, -4.4], look: [0, 1.5, -17] },
        subs: [{ text: { en: "The tape was found seven years later.", ro: "Caseta a fost găsită după șapte ani." }, at: 0.4, to: 4.4 }],
      },
    ];
  return [
    ...opening,
    {
      // ea se intoarce spre camera
      map: "scoala",
      dur: 5,
      vhs: tape(3.6),
      dim: 0.75,
      cam: { from: [0, 1.15, -14.4], to: [0, 1.0, -15.5], look: [0, 0.95, -17.4] },
      actors: [{ name: "Emily", look: "Emily", scale: 0.8, from: [0, 0, -17.4], rotY: 0, action: "idle", lantern: true }],
      sound: "sting",
      subs: [{ who: "Emily", text: { en: "Your turn.", ro: "E rândul tău." }, at: 0.8, to: 3.4 }],
    },
    {
      map: "scoala",
      dur: 5,
      big: true,
      dim: 0.5,
      cam: { from: [0, 1.6, -9.6], to: [0, 1.6, -10.4], look: [0, 1.5, -12.6] },
      actors: [{ name: you.name, render: you.seeker, from: [0, 0, -12.6], rotY: 0, action: "torch", lantern: true }],
      subs: [{ text: { en: "She was four the first time.", ro: "Prima dată avea patru ani." }, at: 0.8, to: 4.9 }],
    },
  ];
}

// Padurea Black Creek, 2003: noaptea, doar lumina focului; fara taieturi bruste
function padureFilm(role: FilmRole, you: FilmYou): Shot[] {
  const { kid, who } = castFor(you, () => 0.95);
  const fire: V3 = [3, 0, -9];
  const circle = [
    { ...kid("Chris"), from: [2.0, 0, -8.1] as V3, rotY: 2.3, action: "talk" as const },
    { ...kid("Megan"), from: [4.0, 0, -8.3] as V3, rotY: -2.3, action: "idle" as const },
    { ...kid("Tyler"), from: [3.1, 0, -10.1] as V3, rotY: 0.1, action: "idle" as const },
  ];
  const opening: Shot[] = [
    {
      map: "padure",
      dur: 12,
      kicker: { en: "Black Creek, Oregon · 2003", ro: "Black Creek, Oregon · 2003" },
      fire,
      dim: 0.7,
      cam: { from: [0.4, 1.55, -3.6], to: [1.5, 1.45, -5.4], look: [3, 1.0, -8.8], lookTo: [3.1, 1.0, -9.0] },
      actors: [...circle, { name: "Jake", look: "Jake", from: [4.0, 0, -9.8], rotY: -0.8, action: "idle" }],
      cues: [{ at: 0.4, sound: "whisper" }],
      subs: [
        { who: who("Chris"), text: { en: "They say a girl walks these woods with a lantern.", ro: "Se zice că prin pădurea asta umblă o fată cu un felinar." }, at: 0.8, to: 4.2 },
        { who: who("Chris"), text: { en: "If you see the light, you're it.", ro: "Dacă vezi lumina, tu ești cel care caută." }, at: 4.5, to: 7.6 },
        { who: who("Megan"), text: { en: "That's the dumbest story I've ever heard.", ro: "E cea mai proastă poveste pe care am auzit-o." }, at: 8, to: 11.7 },
      ],
    },
    {
      map: "padure",
      dur: 7.5,
      fire,
      dim: 0.7,
      cam: { from: [3.2, 1.4, -6.6], to: [3.0, 1.35, -7.3], look: [0.8, 1.2, -13], lookTo: [0.7, 1.15, -13.6] },
      actors: [
        ...circle,
        { name: "Jake", look: "Jake", from: [4.0, 0, -9.8], rotY: -2.4, action: "idle" },
        { name: "Emily", look: "Emily", scale: 0.95, from: [0.6, 0, -14.5], rotY: 0.3, action: "idle", lantern: true },
      ],
      subs: [
        { who: "Tyler", text: { en: "…Guys.", ro: "…Băieți." }, at: 1.2, to: 3.4 },
        { who: "Jake", text: { en: "Stay here. I'll go look.", ro: "Stați aici. Mă duc eu să văd." }, at: 3.8, to: 7.2 },
      ],
    },
    {
      // Jake merge singur spre lumina; ea ii da felinarul si se destrama
      map: "padure",
      dur: 10,
      dim: 0.6,
      cam: { from: [2.4, 1.5, -10.0], to: [2.0, 1.45, -10.8], look: [0.6, 1.3, -14.2] },
      actors: [
        { name: "Jake", look: "Jake", from: [1.45, 0, -12.1], to: [0.95, 0, -13.5], rotY: -2.8, action: "walk", pace: 0.45, until: 7.6 },
        { name: "Jake", look: "Jake", from: [0.95, 0, -13.5], rotY: -2.8, action: "idle", lantern: true, at: 7.6 },
        { name: "Emily", look: "Emily", scale: 0.95, from: [0.6, 0, -14.5], rotY: 0.35, action: "idle", lantern: true, until: 7.6 },
      ],
      sound: "whisper",
      cues: [{ at: 7.6, sound: "sting" }],
      subs: [
        { who: "Emily", text: { en: "Take it. Please.", ro: "Ia-l. Te rog." }, at: 1.4, to: 4.2 },
        { who: "Emily", text: { en: "I can't hold it anymore.", ro: "Nu-l mai pot ține." }, at: 4.5, to: 7.5 },
      ],
    },
  ];
  if (role === "hide")
    return [
      ...opening,
      {
        map: "padure",
        dur: 6.5,
        fire,
        dim: 0.65,
        cam: { from: [1.8, 1.5, -7.6], to: [1.9, 1.45, -8.1], look: [3.6, 1.4, -9.6] },
        actors: [...circle, { name: "Jake", look: "Jake", from: [3.7, 0, -9.7], rotY: -2.2, action: "idle", lantern: true }],
        cues: [{ at: 0.4, sound: "count" }],
        subs: [{ who: "Jake", text: { en: "Twenty seconds. Run.", ro: "Douăzeci de secunde. Fugiți." }, at: 0.8, to: 6.2 }],
      },
    ];
  return [
    ...opening,
    {
      map: "padure",
      dur: 5.5,
      big: true,
      fire,
      dim: 0.6,
      cam: { from: [3.0, 1.6, -5.4], to: [3.0, 1.6, -6.2], look: [3, 1.4, -9] },
      actors: [{ name: you.name, render: you.seeker, from: [3, 0, -9.9], rotY: 0, action: "torch", lantern: true }],
      sound: "sting",
      subs: [{ text: { en: "It needed someone new.", ro: "Avea nevoie de altcineva." }, at: 0.8, to: 5.4 }],
    },
  ];
}

// Rosie's Diner, 2011: o singura filmare, fara taieturi, care merge incet prin restaurant; finalul e in aceeasi filmare
function restaurantFilm(role: FilmRole, you: FilmYou): Shot[] {
  const { kid, who } = castFor(you, () => 1);
  const seek = role === "seek";
  const jake: Shot["actors"] = seek
    ? [
        { name: you.name, render: you.seeker, from: [4.5, 0, -8.35], rotY: -Math.PI / 2, action: "idle", lantern: true, until: 22.5 },
        // ridica privirea din registru, spre camera
        { name: you.name, render: you.seeker, from: [4.5, 0, -8.35], rotY: -2.05, action: "torch", lantern: true, at: 22.5 },
      ]
    : [{ name: "Jake", look: "Jake", from: [4.5, 0, -8.35], rotY: -Math.PI / 2, action: "idle", lantern: true }];
  return [
    {
      map: "restaurant",
      dur: 27,
      kicker: { en: "Ashford, Nevada · 2011", ro: "Ashford, Nevada · 2011" },
      cam: { from: [-0.4, 1.5, -6.5], to: [2.1, 1.4, -8.2], look: [2.8, 1.2, -2.4] },
      path: {
        at: [
          [-0.4, 1.5, -6.5],
          [0.1, 1.5, -5.4],
          [0.5, 1.5, -6.4],
          [1.2, 1.47, -7.7],
          [2.0, 1.42, -8.15],
          [2.3, 1.38, -8.25],
        ],
        look: [
          [2.8, 1.25, -2.3],
          [2.8, 1.2, -2.2],
          [3.3, 1.2, -4.8],
          [4.4, 1.25, -8.2],
          [4.5, 1.1, -8.35],
          [4.5, 1.25, -8.35],
        ],
      },
      actors: [
        { ...kid("Linda"), from: [2.2, 0, -2.4], rotY: -2.2, action: "talk" },
        { ...kid("Marcus"), from: [3.4, 0, -2.6], rotY: -2.6, action: "idle" },
        { name: "Rosie", look: "Rosie", from: [2.9, 0, -1.6], rotY: Math.PI, action: "idle" },
        ...(jake ?? []),
      ],
      // luminile se sting una cate una (cand te ascunzi); cand tu esti Jake, ridici privirea
      blackout: seek ? undefined : [21.4, 22.3, 23.2, 24.4],
      cues: seek ? [{ at: 22.5, sound: "sting" }] : [{ at: 21.4, sound: "creak" }, { at: 24.4, sound: "sting" }],
      subs: [
        { who: who("Linda"), text: { en: "Jake, you're closing tonight.", ro: "Jake, tu închizi în seara asta." }, at: 0.8, to: 3.6 },
        { who: who("Marcus"), text: { en: "He doesn't talk anymore. He just writes in that book.", ro: "Nu mai vorbește. Doar scrie în cartea aia." }, at: 4.2, to: 8 },
        { who: "Rosie", text: { en: "Who's that book for, Jake? We don't take reservations.", ro: "Pentru cine e cartea, Jake? Noi nu facem rezervări." }, at: 9, to: 13.2 },
        ...(seek ? [] : [{ who: who("Marcus"), text: { en: "Jake? Jake, the lights—", ro: "Jake? Jake, luminile…" }, at: 22, to: 25.5 }]),
      ],
    },
    {
      // registrul, de aproape: un nume pentru fiecare an, din 1988
      map: "restaurant",
      dur: 7,
      dim: seek ? 0.7 : 0.15,
      cam: { from: [3.6, 1.5, -8.3], to: [3.8, 1.45, -8.35], look: [4.5, 1.0, -8.35] },
      paper: {
        at: 0.3,
        title: { en: "Reservations", ro: "Rezervări" },
        lines: [
          { en: "Oct 1988 · Whitmore · table 4", ro: "oct. 1988 · Whitmore · masa 4" },
          { en: "Oct 1994 · Carter · table 4", ro: "oct. 1994 · Carter · masa 4" },
          { en: "Oct 2003 · Black Creek · table 4", ro: "oct. 2003 · Black Creek · masa 4" },
          { en: "Oct 2007 · Ashford · table 4", ro: "oct. 2007 · Ashford · masa 4" },
          { en: "Table 4. Tonight.", ro: "Masa 4. În seara asta." },
        ],
      },
      sound: "heartbeat",
      subs: [],
    },
  ];
}

// Acasa, in noaptea asta: incepe pe ecranul telefonului, intr-un grup, apoi in sufragerie
function acasaFilm(role: FilmRole, you: FilmYou): Shot[] {
  const { kid, who } = castFor(you, () => 0.95);
  const lantern: V3 = [0, 0, 7.75];
  const girls = [
    { ...kid("Maya"), from: [-1, 0, 7.2] as V3, rotY: 2.5, action: "idle" as const },
    { ...kid("Lily"), from: [1, 0, 7.4] as V3, rotY: -2.6, action: "talk" as const },
  ];
  const nora = { name: "Nora", look: "Nora", scale: 0.95, from: [0, 0, 8.3] as V3, rotY: Math.PI };
  const opening: Shot[] = [
    {
      map: "acasa",
      dur: 10,
      kicker: { en: "Maple Grove, Minnesota · tonight", ro: "Maple Grove, Minnesota · în noaptea asta" },
      cam: { from: [0.4, 1.5, 4.3], to: [0.4, 1.5, 4.3], look: [0, 1.2, 7.8] },
      chat: {
        title: "the girls 🖤",
        lines: [
          { who: who("Maya"), me: you.kid === "Maya", text: { en: "ok who left a lantern on my porch 💀", ro: "ok cine mi-a lăsat un felinar pe verandă 💀" }, at: 0.8 },
          { who: who("Lily"), me: you.kid === "Lily", text: { en: "not funny", ro: "nu e amuzant" }, at: 3 },
          { who: "Nora", text: { en: "it's still lit??", ro: "încă arde??" }, at: 5 },
          { who: who("Maya"), me: you.kid === "Maya", text: { en: "come over. now.", ro: "veniți. acum." }, at: 7.2 },
        ],
      },
      subs: [],
    },
    {
      map: "acasa",
      dur: 10.5,
      lantern,
      dim: 0.8,
      cam: { from: [0.4, 1.5, 4.3], to: [0.25, 1.45, 5.2], look: [0, 1.0, 7.8] },
      actors: [...girls, { ...nora, action: "idle" }],
      sound: "whisper",
      subs: [
        { who: who("Lily"), text: { en: "Don't touch it. I read about this thing.", ro: "Nu-l atinge. Am citit despre chestia asta." }, at: 0.6, to: 4.2 },
        { who: "Nora", text: { en: "It's warm.", ro: "E cald." }, at: 4.8, to: 6.8 },
        { who: "Nora", text: { en: "It's like… it knows me.", ro: "E ca și cum… m-ar cunoaște." }, at: 7.1, to: 10.2 },
      ],
    },
  ];
  if (role === "hide")
    return [
      ...opening,
      {
        // Nora il ia; vocea ei nu mai e a ei
        map: "acasa",
        dur: 6.5,
        dim: 0.65,
        cam: { from: [0.25, 1.4, 6.4], to: [0.12, 1.35, 7.1], look: [0, 1.3, 8.3] },
        actors: [...girls, { ...nora, action: "torch", lantern: true }],
        sound: "sting",
        subs: [{ who: "Nora", text: { en: "Let's play a game.", ro: "Hai să ne jucăm." }, at: 1.2, to: 6.2 }],
      },
    ];
  return [
    ...opening,
    {
      // tu l-ai luat; pe telefon, un mesaj de la un numar necunoscut
      map: "acasa",
      dur: 6.5,
      dim: 0.6,
      cam: { from: [0.3, 1.5, 4.6], to: [0.2, 1.5, 5.4], look: [0, 1.4, 7.75] },
      actors: [{ name: you.name, render: you.seeker, from: [0, 0, 7.75], rotY: Math.PI, action: "torch", lantern: true }],
      notify: { from: "Unknown", text: { en: "Your turn.", ro: "E rândul tău." }, at: 1.2 },
      sound: "sting",
      subs: [],
    },
  ];
}

// filmul capitolului, pentru rolul tau
export function chapterFilm(map: string, role: FilmRole = "hide", you: FilmYou = { name: "Danny", kid: "Danny" }) {
  if (map === "casa") return casaFilm(role, you);
  if (map === "scoala") return scoalaFilm(role, you);
  if (map === "padure") return padureFilm(role, you);
  if (map === "restaurant") return restaurantFilm(role, you);
  if (map === "acasa") return acasaFilm(role, you);
  return null;
}
