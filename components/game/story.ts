// povestea: Lanterna. Un felinar care trece din mana in mana; cine il tine devine Paznicul.
// Fiecare locatie e un capitol, cu semnele lasate de cei disparuti: scris pe pereti, dulapuri zgariate, biletele, dosare.
import type { T } from "@/lib/i18n";

export const RULE: T[] = [
  { en: "If you're found, you disappear.", ro: "Cine e găsit, dispare." },
  { en: "If you outlast the light, you go home.", ro: "Cine rezistă până se stinge lumina, pleacă acasă." },
  { en: "If you take the lantern, it takes you.", ro: "Cine ia lanterna, nu mai e el însuși." },
];

// ce lasa in urma cei disparuti
// wall: scris pe perete, il citesti uitandu-te la el; note/file: un bilet sau un dosar pe jos, il citesti cu E;
// scratch: zgarieturi pe dinauntrul unei ascunzatori, le vezi cand intri in ea
export type SignKind = "wall" | "note" | "file" | "scratch";
export type Sign = {
  id: string;
  kind: SignKind;
  // ce scrie (pe perete: scurt, cu majuscule; pe hartie: textul intreg)
  text: T;
  title?: T;
  // unde e (pe perete: punctul de pe perete; pe jos: pe podea sau pe o mobila) si incotro priveste
  at?: [number, number, number];
  yaw?: number;
  size?: number;
  color?: string;
  // zgarieturile: in ce ascunzatoare
  spot?: string;
};

export type Chapter = {
  map: string;
  year: number;
  place: string;
  title: T;
  // cine tinea lanterna atunci
  holder: T;
  summary: T;
  // obiectul secret al locatiei: piesa din poveste
  piece: { name: T; text: T };
  missing: T[];
  signs: Sign[];
};

const RED = "#7a1612";
const BLACK = "#16110e";
const CHALK = "#e6e3da";
const WHITE = "#d8d4ca";

export const CHAPTERS: Chapter[] = [
  {
    map: "casa",
    year: 1987,
    place: "Harlow, Pennsylvania",
    title: { en: "The Whitmore House", ro: "Casa Whitmore" },
    holder: { en: "Walter Hayes, the collector", ro: "Walter Hayes, colecționarul" },
    summary: {
      en: "Walter Hayes collected old, valuable things. In the fall of 1987 he slipped into the empty Whitmore house on Elm Street, looking for one more. Upstairs, he found a book about a brass lantern. It said the lantern takes your soul and controls you until someone else takes your place, and then you disappear for good. The lantern was in the storage room. He touched it anyway. A few nights later, three kids from the street snuck in on a dare to play hide-and-seek in the dark. Their friend never got to count. He did. None of them came home.",
      ro: "Walter Hayes colecționa lucruri vechi și scumpe. În toamna lui 1987 a intrat în casa goală Whitmore de pe Elm Street, după încă una. Sus, a găsit o carte despre un felinar de alamă. Scria că felinarul îți ia sufletul și te controlează până îți ia altcineva locul, iar atunci dispari definitiv. Felinarul era în debara. L-a atins oricum. Câteva nopți mai târziu, trei copii de pe stradă s-au strecurat înăuntru, din teribilism, să se joace de-a v-ați ascunselea pe întuneric. Prietenul lor n-a mai apucat să numere. A numărat el. Niciunul nu s-a mai întors acasă.",
    },
    piece: {
      name: { en: "Walter Hayes's diary", ro: "jurnalul lui Walter Hayes" },
      text: {
        en: "\"October 3rd, 1987. Thirty years of collecting, and I've never held anything like it. The book warned me. It takes your soul and keeps it until someone takes your place. I touched it anyway. Now it does the talking. Tonight three children came through the front door, giggling, to play hide-and-seek in this house. Nobody asked them to. The little one turned to the wall to count, so I counted for him. I told them the rule: outlast the light and you can go home. None of them did.\" The handwriting shrinks with every line. The last page has been torn out.",
        ro: "«3 octombrie 1987. Treizeci de ani de colecționat și n-am ținut niciodată în mână așa ceva. Cartea m-a avertizat: îți ia sufletul și îl ține până îți ia altcineva locul. L-am atins oricum. Acum vorbește el. Diseară trei copii au intrat pe ușa din față, chicotind, să se joace de-a v-ați ascunselea în casa asta. Nu i-a chemat nimeni. Cel mic s-a întors cu fața la perete să numere, așa că am numărat eu pentru el. Le-am spus regula: dacă rezistă până se stinge lumina, pleacă acasă. N-a rezistat niciunul.» Scrisul e tot mai mărunt. Ultima pagină e ruptă.",
      },
    },
    missing: [
      { en: "Tommy Reed, age 9", ro: "Tommy Reed, 9 ani" },
      { en: "Lucy Bell, age 8", ro: "Lucy Bell, 8 ani" },
      { en: "Danny Ortiz, age 10", ro: "Danny Ortiz, 10 ani" },
      { en: "Officer Dale Pruitt, never found", ro: "Agentul Dale Pruitt, negăsit niciodată" },
    ],
    signs: [
      { id: "casa-tommy", kind: "wall", text: { en: "TOMMY, AGE 9\nI COUNTED TOO", ro: "TOMMY, 9 ANI\nAM NUMĂRAT ȘI EU" }, at: [-2.39, 1.55, -8.5], yaw: Math.PI / 2, color: RED },
      { id: "casa-lumina", kind: "wall", text: { en: "DON'T LOOK\nINTO THE LIGHT", ro: "NU TE UITA\nÎN LUMINĂ" }, at: [2.39, 1.9, 0.8], yaw: -Math.PI / 2, color: BLACK },
      { id: "casa-walter", kind: "wall", text: { en: "IT TALKS\nIT WANTS TO PLAY", ro: "VORBEȘTE\nVREA SĂ SE JOACE" }, at: [3.4, 1.7, -5.39], yaw: 0, color: BLACK, size: 0.2 },
      { id: "casa-lucy", kind: "wall", text: { en: "LUCY\nLUCY\nLUCY", ro: "LUCY\nLUCY\nLUCY" }, at: [4.5, 1.4, -12.89], yaw: 0, color: WHITE, size: 0.32 },
      {
        id: "casa-danny",
        kind: "scratch",
        spot: "dulap-dormitor",
        text: {
          en: "Fingernail scratches cover the inside of the door: \"DANNY O. — AGE 10 — HE FOUND ME\"",
          ro: "Pe dinăuntru, ușa e zgâriată cu unghiile: «DANNY O. — 10 ANI — M-A GĂSIT»",
        },
      },
      {
        id: "casa-bilet",
        kind: "note",
        title: { en: "A child's note", ro: "Un bilet de copil" },
        text: {
          en: "Danny dared us to go in the Whitmore house tonight. Tommy says the watchman is crazy and talks to the walls. We're gonna play hide and seek in there, in the dark. If Mom asks, I'm sleeping over at Danny's. — Lucy",
          ro: "Danny ne-a provocat să intrăm diseară în casa Whitmore. Tommy zice că paznicul e nebun și vorbește cu pereții. O să ne jucăm de-a v-ați ascunselea acolo, pe întuneric. Dacă întreabă mama, dorm la Danny. — Lucy",
        },
        at: [-5, 0.01, -5.4],
        yaw: 0.4,
      },
      {
        id: "casa-dosar",
        kind: "file",
        title: { en: "Harlow Police Department, PA · Case #87-114", ro: "Poliția Harlow, PA · dosarul #87-114" },
        text: {
          en: "Missing person: Thomas \"Tommy\" Reed, age 9. Last seen at the Whitmore house on Elm Street, 9:40 p.m. Witness: Walter Hayes, antiques collector, found inside the house without permission. The witness was holding a lit lantern even though the house had power, and kept repeating, \"He hid well. He hid well.\" Lucy Bell and Danny Ortiz were later reported missing. Walter Hayes was never located. Addendum, Oct. 19: Officer Dale Pruitt entered the house alone to search the storage room. His last radio transmission: \"I can hear them counting. They're counting for me.\" His flashlight was recovered from the floor, still on. Officer Pruitt was never found. Case remains open.",
          ro: "Persoană dispărută: Thomas «Tommy» Reed, 9 ani. Văzut ultima dată: casa Whitmore, Elm Street, ora 21:40. Martor: Walter Hayes, colecționar de antichități, găsit în casă fără permisiune. Notă: martorul ținea un felinar aprins, deși în casă era curent, și repeta întruna «s-a ascuns bine, s-a ascuns bine». Ulterior dispăruți: Lucy Bell, Danny Ortiz. Walter Hayes nu a mai fost găsit. Adăugat pe 19 octombrie: agentul Dale Pruitt a intrat singur în casă să cerceteze debaraua. Ultimul lui apel prin stație: «Îi aud cum numără. Numără pentru mine.» Lanterna lui a fost găsită pe jos, încă aprinsă. Agentul Pruitt nu a fost găsit niciodată. Cazul rămâne deschis.",
        },
        at: [2.1, 1.22, -5.6],
        yaw: -Math.PI / 2,
      },
      // camera paznicului
      { id: "casa-gata", kind: "wall", text: { en: "READY OR NOT\nHERE I COME", ro: "CINE NU-I GATA\nÎL IAU CU LOPATA" }, at: [-4.5, 1.7, -0.89], yaw: 0, color: BLACK, size: 0.2 },
      {
        id: "casa-registru",
        kind: "note",
        title: { en: "Walter's notebook", ro: "Carnetul lui Walter" },
        text: {
          en: "Oct 2: Third night in the house. Still no sign of the good pieces. Kids on the porch again, daring each other to touch the door. I didn't chase them off. Oct 9: Ran wires to every room. Now I can see all of them from this chair. The lantern likes to watch with me. Oct 16: Tommy picked the hallway closet. They always pick the closet. Oct 19: A police officer came by asking about the storage room. I gave him the tour.",
          ro: "2 oct.: a treia noapte în casă. Încă nicio urmă de piesele bune. Iar copii pe verandă, se provocau unii pe alții să atingă ușa. Nu i-am alungat. 9 oct.: am tras fire în fiecare cameră. Acum îi văd pe toți de pe scaunul ăsta. Felinarului îi place să se uite cu mine. 16 oct.: Tommy a ales dulapul de pe hol. Toți aleg dulapul. 19 oct.: a venit un polițist să întrebe de debara. I-am arătat casa.",
        },
        at: [-5.95, 0.54, 2.2],
        yaw: 0.2,
      },
    ],
  },
  {
    map: "scoala",
    year: 1994,
    place: "Cedar Ridge, Iowa",
    title: { en: "Cedar Ridge Elementary", ro: "Școala din Cedar Ridge" },
    holder: { en: "Emily Carter, age 11", ro: "Emily Carter, 11 ani" },
    summary: {
      en: "Emily Carter was four years old, the youngest of the Elm Street kids, and the only one Walter Hayes never found. When his light died, she took the lantern. Seven years later, three people vanished from her school in a single night.",
      ro: "Emily Carter era singura care nu fusese găsită de Walter Hayes. Când lumina lui s-a stins, a luat ea felinarul. Șapte ani mai târziu, în școala ei, trei oameni au dispărut în aceeași noapte.",
    },
    piece: {
      name: { en: "the fifth-grade attendance book", ro: "catalogul clasei a V-a" },
      text: {
        en: "On one page, \"Emily Carter\" has been crossed out in red. Beside it, in pencil, in a child's handwriting: \"It's not mine anymore. I passed it on.\"",
        ro: "Pe o pagină, numele «Emily Carter» e tăiat cu roșu. Lângă el, cu creionul, un scris de copil: «Nu mai e la mine. Am dat-o mai departe.»",
      },
    },
    missing: [
      { en: "Kevin Shaw, age 11", ro: "Kevin Shaw, 11 ani" },
      { en: "Sarah Lin, age 11", ro: "Sarah Lin, 11 ani" },
      { en: "Robert Doyle, custodian", ro: "Robert Doyle, îngrijitor" },
      { en: "Detective Ray Holloway, never found", ro: "Detectivul Ray Holloway, negăsit niciodată" },
    ],
    signs: [
      { id: "scoala-tabla", kind: "wall", text: { en: "WHERE IS\nEMILY CARTER?", ro: "EMILY CARTER\nNU A MAI VENIT LA ORE" }, at: [-6, 1.55, -8.84], yaw: 0, color: CHALK, size: 0.24 },
      { id: "scoala-numara", kind: "wall", text: { en: "HE COUNTS TO 20\nAND NEVER MISSES", ro: "NUMĂRĂ LA 20\nȘI NU GREȘEȘTE NICIODATĂ" }, at: [-1.89, 1.7, -7.2], yaw: Math.PI / 2, color: RED, size: 0.24 },
      { id: "scoala-kevin", kind: "wall", text: { en: "KEVIN HID\nIN STALL 3", ro: "KEVIN A FOST\nÎN CABINA 3" }, at: [5, 1.6, -7.89], yaw: 0, color: BLACK, size: 0.26 },
      {
        id: "scoala-sarah",
        kind: "scratch",
        spot: "dulap-3",
        text: {
          en: "Someone scratched a message into the inside of the locker with a paperclip: \"SARAH L. — AGE 11 — DON'T BREATHE\"",
          ro: "Pe dinăuntru, cineva a zgâriat tabla cu o agrafă: «SARAH L. — 11 ANI — NU RESPIRA»",
        },
      },
      {
        id: "scoala-bilet",
        kind: "note",
        title: { en: "A note from the custodian", ro: "Un bilet al îngrijitorului" },
        text: {
          en: "Found a lantern in the gym storage room by the mats. Still warm, even though it wasn't lit. The Carter girl says it's hers and nobody else can touch it. Taking it to the police in the morning. — R. Doyle, custodian",
          ro: "Am găsit un felinar în magazie, lângă saltele. Era cald, deși era stins. Copila Carter zice că e al ei și că nu trebuie atins. Mâine îl duc la poliție. — R. Doyle, îngrijitor",
        },
        at: [3.6, 0.01, -14.4],
        yaw: -0.3,
      },
      {
        id: "scoala-dosar",
        kind: "file",
        title: { en: "Cedar Ridge Police Department, IA · Case #94-207", ro: "Poliția Cedar Ridge, IA · dosarul #94-207" },
        text: {
          en: "Reported missing the same night: Kevin Shaw (11), Sarah Lin (11) and custodian Robert Doyle (58). The only witness, Emily Carter (11), has not spoken since. She clutches a brass lantern and refuses to let go of it. She was transferred to a clinic in Des Moines but never arrived. Attached: the class photo taken that Monday. The attendance book lists 23 students. There are 24 children in the photo. No one, not even the teacher, can identify the child in the back row. Detective Ray Holloway took the photo home to study it. He didn't show up for work the next day, or ever again.",
          ro: "Dispăruți în aceeași noapte: Kevin Shaw (11), Sarah Lin (11), Robert Doyle (58), îngrijitor. Singura martoră, Emily Carter (11), nu mai vorbește. Ține în brațe un felinar de alamă și nu-l lasă din mână. Transferată la o clinică din Des Moines. Nu a ajuns niciodată acolo. Anexă: poza clasei din lunea aceea. În catalog sunt 23 de elevi. În poză sunt 24 de copii. Nimeni, nici măcar învățătoarea, nu poate spune cine e copilul din ultimul rând. Detectivul Ray Holloway a luat poza acasă ca s-o studieze. A doua zi nu a mai venit la serviciu. Nici altă dată.",
        },
        at: [-6, 0.77, -8.4],
        yaw: 0,
      },
      // biroul ingrijitorului
      { id: "scoala-zambeste", kind: "wall", text: { en: "SMILE\nYOU'RE ON CAMERA", ro: "ZÂMBEȘTE\nEȘTI FILMAT" }, at: [7.89, 1.8, -9.2], yaw: -Math.PI / 2, color: BLACK, size: 0.18 },
      {
        id: "scoala-registru",
        kind: "note",
        title: { en: "Robert Doyle's logbook", ro: "Registrul lui Robert Doyle" },
        text: {
          en: "Nov 3: Found the Carter girl in the gym storage room after hours again. Says she's waiting for her friends. Drove her home. Nov 7: Somebody keeps switching the hall cameras back on after I shut them off. Nov 9: 2 a.m. Someone counting in the restrooms. Nobody in there. Nov 10: Kevin Shaw and Sarah Lin never came home from the science fair. The police want to talk to me. The last line is in pencil, in a child's handwriting: \"Mr. Doyle is hiding now. He isn't very good at it.\"",
          ro: "3 nov.: am găsit-o iar pe fata Carter în magazia sălii, după program. Zice că își așteaptă prietenii. Am dus-o acasă. 7 nov.: cineva tot pornește camerele de pe hol după ce le opresc. 9 nov.: ora 2 noaptea. Cineva numără la toalete. Nu era nimeni. 10 nov.: Kevin Shaw și Sarah Lin nu s-au mai întors de la expoziția de științe. Poliția vrea să vorbească cu mine. Ultimul rând e scris cu creionul, cu scris de copil: «Domnul Doyle se ascunde acum. Nu se pricepe prea bine.»",
        },
        at: [4.8, 0.01, -11.2],
        yaw: -0.3,
      },
    ],
  },
  {
    map: "padure",
    year: 2003,
    place: "Black Creek, Oregon",
    title: { en: "The Black Creek Cabin", ro: "Cabana din Black Creek" },
    holder: { en: "Emily Carter, then Jake Morrison", ro: "Emily Carter, apoi Jake Morrison" },
    summary: {
      en: "Four teenagers drove out to the ranger's cabin to film a local legend about a girl with a lantern. Emily found three of them. The fourth, Jake Morrison, tore the lantern out of her hand.",
      ro: "Patru adolescenți au venit la cabana pădurarului să filmeze o legendă despre o fată cu un felinar. Emily i-a găsit pe trei. Al patrulea, Jake Morrison, i-a smuls felinarul din mână.",
    },
    piece: {
      name: { en: "the camcorder", ro: "aparatul de filmat" },
      text: {
        en: "The tape is still in the camcorder: four teenagers laughing around the fire. Then a light moving between the trees. In the last shot, a hand rips the lantern out of a girl's grip, and she vanishes from the frame. The hand is Jake's.",
        ro: "Banda din aparat: patru adolescenți râd la foc. Apoi o lumină printre copaci. La final, o mână smulge felinarul din mâna unei fete. Fata dispare din cadru. Mâna e a lui Jake.",
      },
    },
    missing: [
      { en: "Chris Dalton, age 17", ro: "Chris Dalton, 17 ani" },
      { en: "Megan Price, age 16", ro: "Megan Price, 16 ani" },
      { en: "Tyler Brooks, age 17", ro: "Tyler Brooks, 17 ani" },
      { en: "Ranger Tom Ellis, never found", ro: "Pădurarul Tom Ellis, negăsit niciodată" },
    ],
    signs: [
      { id: "padure-cm", kind: "wall", text: { en: "C + M\n2003", ro: "C + M\n2003" }, at: [-1.5, 1.6, -6.82], yaw: 0, color: BLACK, size: 0.2 },
      { id: "padure-intoarceti", kind: "wall", text: { en: "TURN BACK", ro: "ÎNTOARCEȚI-VĂ" }, at: [-4.89, 1.5, -15.5], yaw: Math.PI / 2, color: WHITE, size: 0.34 },
      { id: "padure-tyler", kind: "wall", text: { en: "TYLER HID\nIN THE HOLLOW LOG", ro: "TYLER S-A ASCUNS\nÎN SCORBURĂ" }, at: [-9.5, 1.5, -19.89], yaw: 0, color: RED, size: 0.26 },
      {
        id: "padure-megan",
        kind: "scratch",
        spot: "dulap-cabana",
        text: {
          en: "Deep scratches gouge the inside of the door: \"MEGAN P. — HE FOUND ME FIRST\"",
          ro: "Pe dinăuntru, lemnul e zgâriat adânc: «MEGAN P. — M-A GĂSIT PRIMA»",
        },
      },
      {
        id: "padure-bilet",
        kind: "note",
        title: { en: "A page torn from a notebook", ro: "O pagină ruptă dintr-un caiet" },
        text: {
          en: "Jake says it's just a campfire story. We brought the camera to prove it. If anyone finds this: don't play. Don't count. And don't look into the light. — Chris D.",
          ro: "Jake zice că e doar o poveste de tabără. Am adus camera ca să dovedim. Dacă găsește cineva asta: nu vă jucați. Nu numărați. Și nu vă uitați la lumină. — Chris D.",
        },
        at: [1.6, 0.01, 0.4],
        yaw: 1.1,
      },
      {
        id: "padure-dosar",
        kind: "file",
        title: { en: "Black Creek County Sheriff's Office, OR · Case #03-588", ro: "Biroul șerifului, Black Creek, OR · dosarul #03-588" },
        text: {
          en: "Missing: Chris Dalton (17), Megan Price (16) and Tyler Brooks (17). Their car was found beside the ranger's cabin with the headlights still on. The fourth, Jake Morrison (17), turned up the next morning on the side of the road, holding a brass lantern. He claims he remembers nothing. Ranger Tom Ellis led the search party into the woods that night. The search party came back. He didn't. For three days his radio kept transmitting from somewhere near the creek: no words, just slow breathing, and every few minutes, someone whispering numbers. The radio was never recovered.",
          ro: "Dispăruți: Chris Dalton (17), Megan Price (16), Tyler Brooks (17). Mașina lor, găsită lângă cabana pădurarului cu farurile aprinse. Al patrulea, Jake Morrison (17), găsit a doua zi la marginea drumului, cu un felinar de alamă. Spune că nu-și amintește nimic. Pădurarul Tom Ellis a condus echipa de căutare în pădure în noaptea aceea. Echipa s-a întors. El nu. Trei zile, stația lui a transmis de undeva de lângă pârâu: niciun cuvânt, doar o respirație înceată și, din câteva în câteva minute, cineva care șoptea numere. Stația nu a fost găsită niciodată.",
        },
        at: [-7, 0.01, -14.6],
        yaw: 0.2,
      },
      // pivnita din spatele cabanei
      { id: "padure-tom", kind: "wall", text: { en: "TOM BRINGS FOOD\nTOM DOESN'T ASK", ro: "TOM ADUCE MÂNCARE\nTOM NU ÎNTREABĂ" }, at: [-9.8, 1.4, -22.69], yaw: 0, color: CHALK, size: 0.16 },
      {
        id: "padure-registru",
        kind: "note",
        title: { en: "A notebook in the cellar", ro: "Un caiet din pivniță" },
        text: {
          en: "I've been down here since spring. The ranger leaves food by the door and never asks questions. I put cameras in the trees so I can see who comes up the trail. Most people turn back at the sign. Aug 14: Four of them, with a video camera. They want to film the girl with the lantern. Fine. Let them. Aug 15: The tall one, Jake, isn't scared of the light. I don't like that. — E.",
          ro: "Stau aici de primăvară. Pădurarul îmi lasă mâncare la ușă și nu pune întrebări. Am pus camere în copaci, ca să văd cine urcă pe potecă. Cei mai mulți se întorc de la semn. 14 aug.: patru, cu o cameră video. Vor s-o filmeze pe fata cu felinarul. Bine. Să vină. 15 aug.: cel înalt, Jake, nu se teme de lumină. Asta nu-mi place. — E.",
        },
        at: [-9.2, 0.01, -22.3],
        yaw: 0.5,
      },
    ],
  },
  {
    map: "restaurant",
    year: 2011,
    place: "Ashford, Nevada",
    title: { en: "Rosie's Diner", ro: "Rosie's Diner" },
    holder: { en: "Jake Morrison, line cook", ro: "Jake Morrison, bucătar" },
    summary: {
      en: "Eight years later, Jake Morrison was working the grill at Rosie's Diner. One night after closing, the whole staff disappeared. The walk-in cooler was locked from the inside. Jake was never seen again, and neither was the lantern.",
      ro: "Opt ani mai târziu, Jake Morrison gătea la Rosie's Diner. Într-o noapte, după închidere, personalul a dispărut. Camera frigorifică era încuiată pe dinăuntru. Jake nu a mai fost văzut. Lanterna e încă la el.",
    },
    piece: {
      name: { en: "the reservation book", ro: "registrul de rezervări" },
      text: {
        en: "Jake's reservation book. One name for every year, all in the same hand. The last reservation: table 4, under your name, for tonight.",
        ro: "Registrul lui Jake. Câte un nume pentru fiecare an, scris de aceeași mână. Ultima rezervare: masa 4, pe numele tău, pentru noaptea asta.",
      },
    },
    missing: [
      { en: "Rosie Alvarez, owner", ro: "Rosie Alvarez, proprietară" },
      { en: "Linda Moore, waitress", ro: "Linda Moore, ospătăriță" },
      { en: "Marcus Hill, dishwasher", ro: "Marcus Hill, spălător de vase" },
      { en: "Inspector Karen Webb, never found", ro: "Inspectoarea Karen Webb, negăsită niciodată" },
    ],
    signs: [
      { id: "restaurant-linda", kind: "wall", text: { en: "LINDA", ro: "LINDA" }, at: [3.11, 1.5, -12], yaw: Math.PI / 2, color: WHITE, size: 0.36 },
      { id: "restaurant-86", kind: "wall", text: { en: "ORDER 86:\nMARCUS", ro: "COMANDA 86:\nMARCUS" }, at: [-2.5, 1.6, -16.89], yaw: 0, color: RED, size: 0.26 },
      { id: "restaurant-inchis", kind: "wall", text: { en: "ROSIE'S\nCLOSED FOREVER", ro: "ROSIE'S\nÎNCHIS PENTRU TOTDEAUNA" }, at: [6.89, 1.7, -2.2], yaw: -Math.PI / 2, color: BLACK, size: 0.24 },
      {
        id: "restaurant-marcus",
        kind: "scratch",
        spot: "vestiar",
        text: {
          en: "Someone scratched a message into the inside of the locker with a fork: \"MARCUS H. — 19 — HE LOCKED THE DOOR\"",
          ro: "Pe dinăuntru, cineva a zgâriat tabla cu o furculiță: «MARCUS H. — 19 ANI — A ÎNCUIAT UȘA»",
        },
      },
      {
        id: "restaurant-bilet",
        kind: "note",
        title: { en: "An order ticket", ro: "Un bon de comandă" },
        text: {
          en: "Table 4, reserved. Name: yours. Time: when the light goes out. No dessert. — J.",
          ro: "Masa 4, rezervată. Nume: al tău. Ora: când se stinge lumina. Fără desert. — J.",
        },
        at: [4.1, 0.94, -0.8],
        yaw: 0.3,
      },
      {
        id: "restaurant-dosar",
        kind: "file",
        title: { en: "Ashford Police Department, NV · Case #11-042", ro: "Poliția Ashford, NV · dosarul #11-042" },
        text: {
          en: "Missing: owner Rosie Alvarez (54), waitress Linda Moore (31) and dishwasher Marcus Hill (19). The walk-in cooler was locked from the inside. The cook, Jake Morrison, has not been seen since. Found in his drawer: a reservation book filled in for the next thirteen years. Nov. 2: health inspector Karen Webb arrived to seal the building. A week later her car was still in the lot. Inside, table 4 had been set for one more guest, and the cooler was locked from the inside again. Karen Webb has never been found.",
          ro: "Dispăruți: Rosie Alvarez (54), proprietară; Linda Moore (31), ospătăriță; Marcus Hill (19), spălător. Camera frigorifică, încuiată pe dinăuntru. Bucătarul, Jake Morrison, nu a mai fost văzut. În sertarul lui: un registru cu rezervări pentru următorii treisprezece ani. 2 noiembrie: inspectoarea sanitară Karen Webb a venit să sigileze clădirea. Mașina ei era încă în parcare după o săptămână. Înăuntru, la masa 4 era pus un tacâm în plus, iar camera frigorifică era din nou încuiată pe dinăuntru. Karen Webb nu a fost găsită niciodată.",
        },
        at: [-2.8, 0.94, -13.6],
        yaw: 0,
      },
      // biroul lui Rosie
      { id: "restaurant-masa", kind: "wall", text: { en: "TABLE 4\nIS READY", ro: "MASA 4\nE GATA" }, at: [-10.49, 1.7, -15.8], yaw: Math.PI / 2, color: RED, size: 0.2 },
      {
        id: "restaurant-registru",
        kind: "note",
        title: { en: "A note on Rosie's desk", ro: "Un bilet pe biroul lui Rosie" },
        text: {
          en: "Jake, I watched the tapes. Three nights in a row you're here at 3 a.m., sitting in the dark with that lamp, talking to it. I don't care what it is. Leave it at home or don't come back. And stop setting table 4. — Rosie",
          ro: "Jake, m-am uitat pe casete. Trei nopți la rând ești aici la 3 dimineața, stai pe întuneric cu lampa aia și vorbești cu ea. Nu mă interesează ce e. Las-o acasă sau nu mai veni. Și nu mai pune masa 4. — Rosie",
        },
        at: [-8, 1.31, -13.4],
        yaw: 0.3,
      },
    ],
  },
  {
    map: "acasa",
    year: 2026,
    place: "Maple Grove, Minnesota",
    title: { en: "Home", ro: "Acasă" },
    holder: { en: "Jake Morrison", ro: "Jake Morrison" },
    summary: {
      en: "Your house. The power is out, and it isn't coming back. Jake Morrison is here for his reservation. You're next on the list. If you've read everything the others left behind, you know what was on the last page of Walter Hayes's diary.",
      ro: "Casa ta. Luminile s-au stins de tot. Jake Morrison a venit să-și onoreze rezervarea. Ești următorul pe listă. Dacă ai citit tot ce au lăsat ceilalți, știi și ce scria pe ultima pagină din jurnalul lui Walter Hayes.",
    },
    piece: {
      name: { en: "the family video camera", ro: "camera video a familiei" },
      text: {
        en: "The last recording is from last night: you, asleep. In the corner of the room, a light is watching you. A voice counts to twenty. Then someone holds the missing page of Hayes's diary up to the lens: \"When his light dies, the lantern falls. Whoever is closest can take it.\"",
        ro: "Ultima înregistrare e de azi-noapte: tu, dormind. În colțul camerei, o lumină care te privește. Pe bandă se aude o voce care numără până la 20. Apoi, ultima pagină din jurnalul lui Hayes, ținută în fața obiectivului: «Când i se stinge lumina, felinarul cade. Cine e lângă el îl poate lua.»",
      },
    },
    missing: [{ en: "One name for every year since 1988", ro: "Câte un nume pentru fiecare an din 1988" }],
    signs: [
      { id: "acasa-randul", kind: "wall", text: { en: "IT'S YOUR TURN", ro: "E RÂNDUL TĂU" }, at: [-5.89, 1.6, -10], yaw: Math.PI / 2, color: RED, size: 0.3 },
      { id: "acasa-oglinda", kind: "wall", text: { en: "DON'T OPEN YOUR EYES", ro: "NU DESCHIDE OCHII" }, at: [3.2, 1.62, -10.84], yaw: 0, color: WHITE, size: 0.12 },
      { id: "acasa-nopti", kind: "wall", text: { en: "IIII IIII IIII\nIIII IIII IIII I\nNIGHTS", ro: "IIII IIII IIII\nIIII IIII IIII I\nNOPȚI" }, at: [5.89, 1.6, -4.2], yaw: -Math.PI / 2, color: BLACK, size: 0.22 },
      {
        id: "acasa-dulap",
        kind: "scratch",
        spot: "dulap-dormitor",
        text: { en: "On the inside, in your own handwriting: \"I'VE BEEN HERE BEFORE\"", ro: "Pe dinăuntru, cu scrisul tău: «AM MAI FOST AICI»" },
      },
      {
        id: "acasa-bilet",
        kind: "note",
        title: { en: "A note on the counter", ro: "Un bilet pe blat" },
        text: {
          en: "Sweetie, last night I heard someone counting in the backyard. All the way to twenty. I left the hall light on for you. Please lock the door. Love, Mom",
          ro: "Iubire, azi-noapte am auzit pe cineva numărând în curte. Până la 20. Ți-am lăsat lumina aprinsă pe hol. Te rog, încuie ușa. — Mama",
        },
        at: [1.6, 0.94, -5.55],
        yaw: -0.2,
      },
      {
        id: "acasa-dosar",
        kind: "file",
        title: { en: "Maple Grove Police Department, MN · Case #26-0311", ro: "Poliția Maple Grove, MN · dosarul #26-0311" },
        text: {
          en: "Missing person: you. Date of disappearance: tomorrow. Reported by: unknown. Note: this file was found on your living room coffee table before anyone had opened it. The handwriting matches the reservation book from Rosie's Diner. Records show the same report has been filed every year since 1988, each time under a different name. All of them are still missing. Attached: a photo of this house, taken from inside, tonight. Someone is standing behind you.",
          ro: "Persoană dispărută: tu. Data dispariției: mâine. Reclamant: necunoscut. Notă: dosarul a fost găsit pe măsuța din sufragerie înainte să fie deschis. Scrisul se potrivește cu cel din registrul de rezervări de la Rosie's Diner. Arhiva arată că același raport a fost depus în fiecare an din 1988, de fiecare dată cu alt nume. Toți acei oameni sunt încă dispăruți. Anexă: o fotografie a casei, făcută din interior, în noaptea asta. În ea, cineva stă în spatele tău.",
        },
        at: [-4.6, 0.43, -1.75],
        yaw: 0.1,
      },
      // camera de oaspeti
      { id: "acasa-casa", kind: "wall", text: { en: "HOME\nSWEET HOME", ro: "ACASĂ\nDULCE ACASĂ" }, at: [-9.49, 1.7, -7.6], yaw: Math.PI / 2, color: RED, size: 0.2 },
      {
        id: "acasa-registru",
        kind: "note",
        title: { en: "A notebook by the monitor", ro: "Un caiet lângă monitor" },
        text: {
          en: "Night 1: The family goes to bed at 11. The kid sleeps with the hall light on. Night 9: The mother heard me counting in the yard. She locked the back door. As if that matters. Night 30: Cameras in every room now. I know which closet you like. Night 31: Reservation for one. Tonight.",
          ro: "Noaptea 1: familia se culcă la 11. Copilul doarme cu lumina de pe hol aprinsă. Noaptea 9: mama m-a auzit numărând în curte. A încuiat ușa din spate. Ca și cum ar conta. Noaptea 30: acum am camere video peste tot. Știu ce dulap îți place. Noaptea 31: rezervare pentru o persoană. Diseară.",
        },
        at: [-7.3, 0.71, -9.7],
        yaw: 0.2,
      },
    ],
  },
];

export const chapterFor = (map: string) => CHAPTERS.find((c) => c.map === map) ?? CHAPTERS[0];
export const ALL_SIGNS = CHAPTERS.flatMap((c) => c.signs);

// finalurile: cele trei cand te ascunzi, cele doua dupa ce ai luat lanterna
export const ENDINGS = [
  {
    id: "next",
    title: { en: "Next", ro: "Următorul" },
    text: { en: "He found you. Your name has been crossed out in red, just below the others.", ro: "Te-a găsit. Numele tău a fost tăiat cu roșu în registru, sub al celorlalți." },
    how: { en: "Get caught.", ro: "Lasă-te prins." },
  },
  {
    id: "home",
    title: { en: "Home", ro: "Acasă" },
    text: { en: "You got away. But the lantern is still out there, already looking for someone new. The list goes on.", ro: "Ai scăpat. Lanterna a rămas la el și caută deja pe altcineva. Lista continuă." },
    how: { en: "Escape, or outlast his light.", ro: "Scapă pe o ieșire sau rezistă până se stinge lumina." },
  },
  {
    id: "police",
    title: { en: "Sirens", ro: "Sirene" },
    text: {
      en: "Red and blue light through the boarded windows. The police found you shaking in the dark and searched until dawn. No watchman. No lantern. Just your friends' names on a list nobody can explain. The case stays open, and somewhere the lantern is already lit again.",
      ro: "Lumini roșii și albastre prin scândurile de la geamuri. Polițiștii te-au găsit tremurând în întuneric și au căutat până dimineață. Niciun paznic. Niciun felinar. Doar numele prietenilor tăi, pe o listă pe care n-o poate explica nimeni. Cazul rămâne deschis, iar undeva felinarul arde deja din nou.",
    },
    how: { en: "Call the police from the old phone, then stay out of his light until they arrive.", ro: "Sună la poliție de la telefonul vechi, apoi ferește-te de lumina lui până ajung." },
  },
  {
    id: "lantern",
    title: { en: "The Lantern", ro: "Lanterna" },
    text: {
      en: "His light died and the lantern fell at your feet. You picked it up, sure it would light your way out. It was warm. It was kind. By morning you couldn't remember who you'd been. Now you hunt.",
      ro: "I s-a stins lumina și felinarul a căzut lângă tine. L-ai ridicat, sigur că o să-ți lumineze drumul afară. Era cald. Era blând. Până dimineață nu-ți mai aminteai cine fuseseși. Acum tu cauți.",
    },
    how: {
      en: "Find all five story items, then be right beside him on the final night, at Home, when his light dies.",
      ro: "Adună toate cele cinci piese, apoi fii lângă el în ultima noapte, Acasă, când i se stinge lumina.",
    },
  },
  {
    id: "lost",
    title: { en: "Not Yourself", ro: "Nu mai ești tu" },
    text: {
      en: "It said it would help, and it did. It showed you where he was. Then it showed you where your friends were hiding, and you started walking toward them. You don't remember picking the lantern up. You don't remember your own name.",
      ro: "A spus că te ajută și chiar te-a ajutat. Ți-a arătat unde e el. Apoi ți-a arătat unde se ascund prietenii tăi, și ai pornit spre ei. Nu-ți amintești când ai ridicat lanterna. Nu-ți mai amintești nici cum te cheamă.",
    },
    how: { en: "Listen to the lantern's whispers three times in one round.", ro: "Ascultă de trei ori, în aceeași rundă, ce-ți șoptește lanterna." },
  },
  {
    id: "became",
    title: { en: "You Became What You Hunted", ro: "Ai devenit ce ai vânat" },
    text: { en: "You found them all. The lantern is yours now, forever, and the book already holds the next name.", ro: "I-ai găsit pe toți. Felinarul e al tău pentru totdeauna, iar registrul are deja următorul nume." },
    how: { en: "Once you hold the lantern, find everyone.", ro: "După ce ai luat lanterna, găsește-i pe toți." },
  },
  {
    id: "last-light",
    title: { en: "The Last Light", ro: "Ultima lumină" },
    text: {
      en: "Three nights without finding anyone. The lantern finally went dark, and took its holder with it. Everyone else went home.",
      ro: "N-ai găsit pe nimeni trei nopți la rând. Felinarul s-a stins definitiv și a luat cu el pe cel care îl ținea. Ceilalți au plecat acasă.",
    },
    how: { en: "Once you hold the lantern, find no one for three nights in a row.", ro: "După ce ai luat lanterna, nu găsi pe nimeni, trei nopți la rând." },
  },
] as const;
export type EndingId = (typeof ENDINGS)[number]["id"];

// cine tine felinarul in noaptea asta: fiecare are felul lui de a vana, o slabiciune si un semn dupa care il recunosti
// (ca fantomele din Phasmophobia). La final ghicesti cine a fost; cei recunoscuti apar in dosar
export type WatchmanId = "walter" | "emily" | "jake";
export const WATCHMEN: Record<WatchmanId, { name: T; trait: T; tell: T; clue: T }> = {
  walter: {
    name: { en: "Walter Hayes", ro: "Walter Hayes" },
    trait: {
      en: "He hears everything: your footsteps carry further and every noise brings him running. But he walks slowly.",
      ro: "Aude tot: pașii tăi se aud de mai departe și orice zgomot îl aduce în fugă. În schimb, merge încet.",
    },
    tell: { en: "He counts under his breath in the dark.", ro: "Numără în șoaptă, în întuneric." },
    clue: { en: "Somewhere in the dark, someone is counting under their breath…", ro: "Undeva în întuneric, cineva numără în șoaptă…" },
  },
  emily: {
    name: { en: "Emily Carter", ro: "Emily Carter" },
    trait: {
      en: "Small and quick, but she can't see far. Up close her light is deadly; from across a room she barely notices you.",
      ro: "Mică și rapidă, dar nu vede departe. De aproape, lumina ei e mortală; din capătul camerei abia te observă.",
    },
    tell: { en: "A little girl giggles somewhere down the hall.", ro: "Undeva pe hol chicotește o fetiță." },
    clue: { en: "A little girl's giggle, somewhere down the hall…", ro: "Chicotul unei fetițe, undeva pe hol…" },
  },
  jake: {
    name: { en: "Jake Morrison", ro: "Jake Morrison" },
    trait: {
      en: "He hasn't gone near water since Black Creek: he never checks it. Everywhere else, he searches slowly and thoroughly.",
      ro: "N-a mai stat lângă apă de la Black Creek încoace: n-o verifică niciodată. În rest, caută încet și cu grijă.",
    },
    tell: { en: "Pots and pans clatter, like a kitchen at closing time.", ro: "Zornăie oale și tigăi, ca într-o bucătărie la închidere." },
    clue: { en: "Metal clatters somewhere, like pans in a kitchen…", ro: "Undeva zornăie metal, ca tigăile într-o bucătărie…" },
  },
};
export const WATCHMAN_IDS = Object.keys(WATCHMEN) as WatchmanId[];

// ultima noapte: toate piesele din poveste gasite, si esti Acasa
export function isFinalNight(pieces: string[], mapId: string) {
  return mapId === "acasa" && CHAPTERS.every((c) => pieces.includes(c.map));
}

// cate nopti fara sa gasesti pe nimeni, ca sa se stinga lanterna de tot
export const MERCY_NIGHTS = 3;

// introducerile: cartonase care apar pe rand, pe negru, cu lumina lanternei
// big: randurile mari, ca regula de pe maner; voice: gandurile nebunului, la persoana intai
// scene: captura din joc din spatele textului; mai multe imagini se succed, ca un montaj
export type IntroCard = { kicker?: T; lines: T[]; big?: boolean; voice?: boolean; scene?: string | string[] };

export const INTROS: Record<"game" | "hide" | "seek", IntroCard[]> = {
  // prima data cand intri in joc
  game: [
    {
      kicker: { en: "Harlow, Pennsylvania · 1987", ro: "Harlow, Pennsylvania · 1987" },
      scene: "/site/loc-casa.jpg",
      lines: [
        { en: "Walter Hayes collected old, valuable things.", ro: "Walter Hayes colecționa lucruri vechi și scumpe." },
        { en: "One night, he slipped into the empty Whitmore house, looking for one more.", ro: "Într-o noapte, a intrat în casa goală Whitmore, după încă una." },
        { en: "Upstairs, he found an old book about a brass lantern.", ro: "Sus, a găsit o carte veche despre un felinar de alamă." },
      ],
    },
    {
      kicker: { en: "The book", ro: "Cartea" },
      lines: [
        { en: "It said the lantern takes your soul, and controls you until someone takes your place.", ro: "Spunea că felinarul îți ia sufletul și te controlează până îți ia altcineva locul." },
        { en: "Then you disappear for good.", ro: "Apoi dispari definitiv." },
        { en: "The lantern was in the storage room. He touched it anyway.", ro: "Felinarul era în debara. L-a atins oricum." },
      ],
    },
    {
      kicker: { en: "Three rules were scratched into the handle", ro: "Pe mâner sunt scrijelite trei rânduri" },
      lines: RULE,
      big: true,
    },
    {
      kicker: { en: "1987 · 1994 · 2003 · 2011", ro: "1987 · 1994 · 2003 · 2011" },
      scene: ["/site/loc-scoala.jpg", "/site/loc-padure.jpg", "/site/loc-restaurant.jpg"],
      lines: [
        { en: "Since then, the lantern has passed from hand to hand.", ro: "De atunci, felinarul a trecut din mână în mână." },
        { en: "Five towns. Everyone it found disappeared.", ro: "Cinci locuri. Toți cei găsiți au dispărut." },
        { en: "The ones it couldn't find picked up the lantern. And started hunting.", ro: "Cei care n-au fost găsiți au luat felinarul. Și au început să caute." },
      ],
    },
    {
      kicker: { en: "Maple Grove, Minnesota · tonight", ro: "Maple Grove, Minnesota · în noaptea asta" },
      scene: "/site/loc-acasa.jpg",
      lines: [
        { en: "There's a reservation in your name.", ro: "Există o rezervare pe numele tău." },
        { en: "Someone is counting to twenty.", ro: "Cineva numără până la douăzeci." },
      ],
    },
    {
      lines: [
        { en: "Hide. Read what the missing left behind.", ro: "Ascunde-te. Citește ce au lăsat în urmă cei dispăruți." },
        { en: "Or take the lantern for yourself.", ro: "Sau ia felinarul pentru tine." },
      ],
      big: true,
    },
  ],
  // prima data cand te ascunzi
  hide: [
    {
      kicker: { en: "The dare", ro: "Provocarea" },
      scene: "/site/loc-casa.jpg",
      lines: [
        { en: "Everyone has heard the story. Nobody believes it.", ro: "Toată lumea a auzit povestea. Nimeni n-o crede." },
        { en: "So you and your friends decide to play hide-and-seek in the one place you shouldn't.", ro: "Așa că tu și prietenii tăi hotărâți să vă jucați de-a v-ați ascunselea exact acolo unde n-ar trebui." },
        { en: "Somewhere inside, a lantern is still burning. Whoever picks it up isn't your friend anymore.", ro: "Undeva înăuntru arde încă un felinar. Cine îl ridică nu mai e prietenul vostru." },
      ],
    },
    {
      kicker: { en: "The hider", ro: "Te ascunzi" },
      scene: "/site/g-storage.jpg",
      lines: [
        { en: "You're not alone. Two of your friends are hiding too.", ro: "Nu ești singur. Încă doi prieteni se ascund." },
        { en: "The one with the lantern counts to twenty, facing the door. That's all the time you get.", ro: "Cel cu felinarul numără până la douăzeci, cu fața la ușă. Atât ai." },
      ],
    },
    {
      kicker: { en: "How to survive", ro: "Cum supraviețuiești" },
      scene: "/site/g-cabin.jpg",
      lines: [
        { en: "Outlast his lantern.", ro: "Rezistă până i se stinge lanterna." },
        { en: "Or escape. The front door needs the key and working fuses, and every place has a second way out.", ro: "Sau fugi: ușa din față cere cheia și siguranțele. Fiecare loc are și o a doua ieșire." },
        { en: "Anyone he catches ends up in the cage. You have thirty seconds to free them.", ro: "Pe cine prinde, ajunge în cușcă. Ai treizeci de secunde să-l eliberezi." },
      ],
    },
    {
      kicker: { en: "The missing", ro: "Cei dispăruți" },
      scene: "/site/g-lantern.jpg",
      lines: [
        { en: "Those who hid here before you left messages behind.", ro: "Cei care s-au ascuns aici înaintea ta au lăsat mesaje." },
        { en: "On the walls. Inside the closets. On the floor.", ro: "Pe pereți. Pe dinăuntrul dulapurilor. Pe jos." },
        { en: "Read them. One of them knew how to take the lantern.", ro: "Citește-le. Unul dintre ei știe cum se ia felinarul." },
      ],
    },
  ],
  // prima data cand cauti
  seek: [
    {
      kicker: { en: "You picked up the lantern", ro: "Ai ridicat felinarul" },
      scene: "/site/g-lantern.jpg",
      lines: [
        { en: "Strangers again.", ro: "Iar străini." },
        { en: "In my house. In my closets. Breathing in my dark.", ro: "În casa mea. În dulapurile mele. Respiră în întunericul meu." },
        { en: "They don't belong here. I'll find every one of them.", ro: "N-au ce căuta aici. O să-i găsesc pe fiecare." },
      ],
      voice: true,
    },
    {
      kicker: { en: "Every Watchman was once a hider", ro: "Fiecare Paznic a fost cândva cineva care s-a ascuns" },
      scene: "/site/char-seeker.jpg",
      lines: [
        { en: "Walter Hayes, the collector, found the lantern. Emily Carter took it from him. Jake Morrison tore it out of her hand.", ro: "Walter Hayes, colecționarul, a găsit felinarul. Emily Carter i l-a luat. Jake Morrison i l-a smuls din mână." },
        { en: "Whoever picks up the lantern starts to hear their voices. Before long, they think the way they did.", ro: "Cine ridică felinarul începe să le audă vocile. Și, în scurt timp, gândește ca ei." },
        { en: "Tonight, that's you.", ro: "În noaptea asta, acela ești tu." },
      ],
    },
    {
      kicker: { en: "How to hunt", ro: "Cum cauți" },
      scene: "/site/loc-restaurant.jpg",
      lines: [
        { en: "Count with your eyes shut and listen to where they go.", ro: "Numeri cu ochii închiși. Asculți pe unde se duc." },
        { en: "Your light gives them away: a breath, a bubble, a trembling leaf.", ro: "Lumina ta îi trădează: o respirație, bule, frunze care tremură." },
        { en: "Every empty hiding spot you open drains your lantern. When it dies, they win.", ro: "Fiecare ascunzătoare goală pe care o deschizi te costă baterie. Când se stinge, au câștigat ei." },
      ],
    },
  ],
};

// aceeasi noapte, din doua parti: prietenii care vin sa se joace aici (dare)
// si nebunul care ii aude intrand (madman), vorbind la persoana intai
export type Tale = { dare: T[]; madman: T[] };

export const TALES: Record<string, Tale> = {
  casa: {
    dare: [
      { en: "October 1987. Kids on Elm Street dare each other to go into the Whitmore house.", ro: "Octombrie 1987. Copiii de pe Elm Street se provoacă unii pe alții să intre în casa Whitmore." },
      { en: "Four of them walk in through the front door. Nobody ever locks it.", ro: "Patru dintre ei intră pe ușa din față. N-o încuie nimeni niciodată." },
      { en: "In the back, a light is on. Someone in there is already counting.", ro: "În spate arde o lumină. Cineva de acolo numără deja." },
    ],
    madman: [
      { en: "Children again. Running through my halls. Giggling in my closets.", ro: "Iar copii. Aleargă pe holurile mele. Chicotesc în dulapurile mele." },
      { en: "They think this is a game.", ro: "Cred că e un joc." },
      { en: "They want someone to count? I'll count. And I'll teach them a lesson. One by one.", ro: "Vor pe cineva care să numere? Număr eu. Și le dau o lecție. Unul câte unul." },
    ],
  },
  scoala: {
    dare: [
      { en: "Three people vanished from Cedar Ridge Elementary in a single night. That was years ago.", ro: "Trei oameni au dispărut din școala din Cedar Ridge într-o singură noapte. Asta a fost acum mulți ani." },
      { en: "You and your friends wait for the janitor to leave, then slip in through the gym doors.", ro: "Tu și prietenii tăi așteptați să plece paznicul, apoi vă strecurați pe ușa sălii de sport." },
      { en: "Someone finds an old lantern in the gym storage room. It's still warm.", ro: "Cineva găsește un felinar vechi în magazia sălii de sport. Încă e cald." },
    ],
    madman: [
      { en: "The bell rang hours ago. Class is over.", ro: "Clopoțelul a sunat de mult. Orele s-au terminat." },
      { en: "And still, footsteps in my hallway. Lockers creaking.", ro: "Și totuși, pași pe holul meu. Dulapuri care scârțâie." },
      { en: "Strangers in my school again. Nobody leaves until I've found every last one.", ro: "Iar străini în școala mea. Nimeni nu pleacă până nu-i găsesc pe toți." },
    ],
  },
  padure: {
    dare: [
      { en: "There's a story about a girl with a lantern in the Black Creek woods.", ro: "Se spune că în pădurea de la Black Creek umblă o fată cu un felinar." },
      { en: "You and your friends drive out to the ranger's cabin to see for yourselves. The campfire is already burning.", ro: "Tu și prietenii tăi mergeți cu mașina până la cabana pădurarului, să vedeți cu ochii voștri. Focul arde deja." },
      { en: "There's a lantern on the hood of the abandoned car. It's still burning.", ro: "Pe capota mașinii abandonate e un felinar. Încă arde." },
    ],
    madman: [
      { en: "Car doors. Flashlights. Laughter in my woods.", ro: "Uși de mașină. Lanterne. Râsete în pădurea mea." },
      { en: "They came here to film a ghost story. They'll end up in one.", ro: "Au venit să filmeze o poveste cu fantome. O să ajungă într-una." },
      { en: "Every twig they snap tells me where they are.", ro: "Fiecare crenguță ruptă îmi spune unde sunt." },
    ],
  },
  restaurant: {
    dare: [
      { en: "Rosie's Diner has been closed since the night the whole staff disappeared.", ro: "Rosie's Diner e închis din noaptea în care a dispărut tot personalul." },
      { en: "The back door was never locked. You and your friends slip inside. The tables are still set.", ro: "Ușa din spate n-a mai fost încuiată niciodată. Tu și prietenii tăi intrați. Mesele sunt încă puse." },
      { en: "An old lantern sits on table 4, like it's waiting for someone.", ro: "Un felinar vechi stă pe masa 4, de parcă așteaptă pe cineva." },
    ],
    madman: [
      { en: "We're closed. Didn't they read the sign?", ro: "E închis. N-au citit afișul?" },
      { en: "They're touching my plates. Hiding under my tables. Breathing in my kitchen.", ro: "Îmi ating farfuriile. Se ascund sub mesele mele. Respiră în bucătăria mea." },
      { en: "Every one of them has a reservation. Time to seat them.", ro: "Fiecare are o rezervare. E timpul să-i așez la masă." },
    ],
  },
  acasa: {
    dare: [
      { en: "This time, you didn't go looking for it. It came to you.", ro: "De data asta, n-ai căutat-o tu. A venit ea la tine." },
      { en: "The power went out, so your friends came over to keep you company. Someone suggested a game.", ro: "S-a luat curentul, așa că prietenii au venit să-ți țină de urât. Cineva a propus un joc." },
      { en: "Then you found a lantern on your doorstep, still burning. None of you brought it.", ro: "Apoi ați găsit un felinar pe prag, încă aprins. Niciunul dintre voi nu l-a adus." },
    ],
    madman: [
      { en: "This house used to be quiet.", ro: "Casa asta era liniștită." },
      { en: "Now there are voices in every room.", ro: "Acum sunt voci în fiecare cameră." },
      { en: "I'll find them all before the light goes out.", ro: "O să-i găsesc pe toți până se stinge lumina." },
    ],
  },
};

export const taleFor = (map: string) => TALES[map] ?? TALES.casa;

// cartonasele de capitol, la prima vizita intr-o locatie, din partea rolului ales
export function chapterIntro(map: string, role: "hide" | "seek"): IntroCard[] {
  const c = chapterFor(map);
  const tale = taleFor(map);
  const scene = `/site/loc-${c.map}.jpg`;
  const title: IntroCard = {
    kicker: { en: `${c.place} · ${c.year}`, ro: `${c.place} · ${c.year}` },
    lines: [c.title],
    big: true,
  };
  if (role === "seek") {
    return [title, { kicker: { en: "The holder", ro: "Cel cu felinarul" }, lines: tale.madman, voice: true, scene }];
  }
  return [
    title,
    { kicker: { en: "The dare", ro: "Provocarea" }, lines: tale.dare, scene },
    { kicker: { en: `Lantern holder: ${c.holder.en}`, ro: `Lanterna: ${c.holder.ro}` }, lines: [c.summary] },
  ];
}
