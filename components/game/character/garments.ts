// hainele 3D: facute din corpul insusi. Pastram doar triunghiurile de pe bucatile acoperite (dupa harta regiunilor)
// si le impingem putin in afara, pe normala; tivurile (marginile) raman lipite de corp.
// Sunt pe acelasi schelet ca personajul, deci se misca odata cu el in orice animatie.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { Body, Garment, GarmentKind } from "./look";

// unele haine au un model 3D adevarat (facut in Blender, scripts/garments/build.py), pe acelasi schelet ca personajul:
// hanoracul cade drept, larg, fara sa se vada muschii prin el. Celelalte se fac din corp, ca mai jos
// pantalonii la fel (scripts/garments/pants.py): cracii largi cad drept, blugii largi de femeie au forma de butoi
export const MODELED = new Set<GarmentKind>(["hoodie", "zipup", "jacket", "tshirt", "longsleeve", "tank", "wide", "cargo", "shorts", "jeans", "straight"]);
const LEGS_MODELED = new Set<GarmentKind>(["wide", "cargo", "shorts", "jeans", "straight"]);
// ce parti ale corpului ascunde fiecare haina cu model (biti: 1 trunchi, 2 fata pe mijloc, 4 bratele, 8 soldul de sub
// tiv, 16 / 32 trunchiul / fata pe mijloc sub piept; vezi Character). Maioul lasa liber umerii, subratul si decolteul,
// deci ascunde doar trunchiul de sub piept si soldul. Pantalonii: 8 soldul, 64 coapsa de sus, 128 restul piciorului
// pana la glezna (pantalonii scurti doar coapsa de sus)
const BODY_COVER: Partial<Record<GarmentKind, number>> = {
  hoodie: 55,
  longsleeve: 63,
  zipup: 21,
  jacket: 21,
  tshirt: 59,
  tank: 56,
  shorts: 72,
  wide: 200,
  cargo: 200,
  jeans: 200,
  straight: 200,
};
const OPEN = new Set<GarmentKind>(["zipup", "jacket"]);
// cu banda tricotata (sau tivul gecii) jos, peste sold
const BANDED = new Set<GarmentKind>(["hoodie", "zipup", "jacket"]);
// o bucata de model: geometria, oasele ei (dupa nume) si matricile lor
type Piece = { geometry: THREE.BufferGeometry; bones: string[]; matrix: THREE.Matrix4; inverses: THREE.Matrix4[] };
type Model = { main: Piece; hood: Piece | null };
const modelCache = new Map<string, Promise<Model | null>>();
const modelReady = new Map<string, Model | null>();
const modelKey = (kind: GarmentKind, body: Body) => `${kind}_${body}`;
// cand se refac modelele (build.py), versiunea creste: altfel browserul ar folosi fisierul vechi din cache
const MODEL_VERSION = 31;
let loader: GLTFLoader | null = null;

function loadModel(kind: GarmentKind, body: Body) {
  const key = modelKey(kind, body);
  let p = modelCache.get(key);
  if (!p) {
    if (!loader) {
      loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
    }
    p = loader
      .loadAsync(`/characters/${LEGS_MODELED.has(kind) ? "bottom" : "top"}_${key}.glb?v=${MODEL_VERSION}`)
      .then((gltf) => {
        gltf.scene.updateMatrixWorld(true);
        // haina si (la hanorace) gluga lasata pe spate, ca a doua bucata: cand gluga e trasa pe cap, ea nu se pune
        let body: THREE.SkinnedMesh | null = null;
        let hood: THREE.SkinnedMesh | null = null;
        gltf.scene.traverse((o) => {
          const m = o as THREE.SkinnedMesh;
          if (!m.isSkinnedMesh) return;
          if (m.name === "hood") hood = m;
          else body ??= m;
        });
        if (!body) return null;
        const piece = (m: THREE.SkinnedMesh): Piece => ({
          geometry: m.geometry,
          bones: m.skeleton.bones.map((b) => b.name),
          matrix: m.bindMatrix.clone(),
          inverses: m.skeleton.boneInverses,
        });
        return { main: piece(body), hood: hood ? piece(hood) : null } satisfies Model;
      })
      // fara model, haina se face din corp, ca celelalte
      .catch(() => null);
    p.then((m) => modelReady.set(key, m));
    modelCache.set(key, p);
  }
  return p;
}

// modelele de care e nevoie: gata (sincron) daca s-au mai incarcat, altfel o promisiune
export function garmentModelsReady(body: Body, kinds: GarmentKind[]) {
  return kinds.filter((k) => MODELED.has(k)).every((k) => modelReady.has(modelKey(k, body)));
}
export function loadGarmentModels(body: Body, kinds: GarmentKind[]) {
  return Promise.all(kinds.filter((k) => MODELED.has(k)).map((k) => loadModel(k, body)));
}

// regiunile din regions_*.png: 0 piele, 1 trunchi, 2 brat, 3 antebrat, 4 sold, 5 coapsa, 6 gamba, 7 talpa
type Fabric = "cotton" | "fleece" | "denim" | "leather" | "rubber" | "nylon";
// flare: cat se largeste haina pana jos, de la coapsa la glezna (in metri), pentru blugii largi
// cut: unde se taie haina, ca expresie GLSL pe pozitia de pe corp "b" (in metri: b.x lateral, b.y de la talpi, b.z inainte).
// Se taie la desenare, pixel cu pixel, deci marginea e o curba neteda (triunghiurile corpului sunt prea mari pentru tivuri).
// Hainele de sus coboara si peste solduri, pantalonii urca si peste burta: tivul de la talie e linia taieturii, dreapta.
// dark: unde haina e mai inchisa la culoare (fermoar, tiv), tot ca expresie GLSL pe "b"
// soft: de cate ori se netezeste (hainele largi nu au muschi); legs: pantaloni (rupturile se fac la genunchi)
// drape: cat de drept cade haina de sus de la piept in jos (0 = pe corp, 1 = ca o cutie, ca un hanorac oversize)
// sleeve: cat de larga e maneca fata de brat (in metri), stransa la loc in manseta
// shade: zone putin mai inchise (buzunare, cusaturi), ca [expresie GLSL pe "b", cat de inchis]
type Cover = {
  regions: number[];
  offset: number;
  fabric: Fabric;
  flare?: number;
  cut?: string;
  dark?: string;
  soft?: number;
  legs?: boolean;
  drape?: number;
  sleeve?: number;
  shade?: [string, number][];
};
const TOP_HEM = "b.y < 1.025";
// gatul: decolteu rotund la baza gatului (pe corpul de baza, gatul incepe pe la 1,50), putin mai jos in fata
const CREW = "(abs(b.x) < 0.07 && b.y > (b.z > 0.0 ? 1.49 : 1.51) + 9.0 * b.x * b.x)";
// betelia urca putin peste tivul hainelor de sus (sa nu ramana corp gol intre ele); hainele groase stau peste ea,
// tricoul si maioul intra in blugi
const WAISTBAND = "b.y > 1.045";
// manecile: in poza de baza bratele sunt intinse lateral, deci lungimea manecii e distanta pe x.
// ELBOW si WRIST se masoara pe fiecare corp (vezi garmentMeshes)
const SHORT_SLEEVE = "abs(b.x) > ELBOW - 0.13";
// maneca lunga se opreste chiar inainte de incheietura (WRIST e capatul antebratului, unde incepe mana)
const LONG_SLEEVE = "abs(b.x) > WRIST - 0.035";
const COVER: Record<GarmentKind, Cover> = {
  // maiou: bretele de vreo 5 cm, decolteu rotund in fata si in spate, fara maneci; marginile le face taietura
  tank: {
    regions: [1, 2, 4],
    offset: 0.02,
    fabric: "cotton",
    cut: `${TOP_HEM}
      || abs(b.x) > 0.135 + 0.06 * pow(clamp((1.34 - b.y) / 0.16, 0.0, 1.0), 0.6)
      || (abs(b.x) < 0.085 && b.y > (b.z > 0.0 ? 1.37 : 1.4) + 10.0 * b.x * b.x)
      || (b.y > 1.47 && abs(b.x) < 0.075 + (b.y - 1.47) * 0.45)`,
  },
  tshirt: { regions: [1, 2, 4], offset: 0.01, fabric: "cotton", cut: `${TOP_HEM} || ${CREW} || ${SHORT_SLEEVE}` },
  longsleeve: { regions: [1, 2, 3, 4], offset: 0.01, fabric: "cotton", cut: `${TOP_HEM} || ${CREW} || ${LONG_SLEEVE}` },
  // hanoracul oversize: cade drept de la piept (nu urmareste talia), maneci largi stranse in mansete tricotate,
  // tivul tricotat jos pe sold, buzunarul cangur in fata; gluga lasata si snururile sunt obiecte separate (vezi Character)
  hoodie: {
    regions: [1, 2, 3, 4],
    offset: 0.046,
    fabric: "fleece",
    soft: 24,
    drape: 0.95,
    sleeve: 0.026,
    // gatul hanoracului sta sus, rotund (nu in V): gluga e cusuta chiar la baza gatului
    cut: `b.y < 1.0 || (abs(b.x) < 0.065 && b.y > (b.z > 0.0 ? 1.515 : 1.52) + 8.0 * b.x * b.x) || ${LONG_SLEEVE}`,
    shade: [
      // tivul si mansetele tricotate
      ["b.y < 1.045 || abs(b.x) > WRIST - 0.075", 0.78],
      // buzunarul cangur: marginea lui (sus, laturile, deschiderile oblice), apoi el
      ["b.z > 0.0 && abs(b.x) < 0.125 && b.y > 1.05 && b.y < 1.185 && (abs(b.x) > 0.115 || b.y > 1.176 || abs(abs(b.x) - 0.09 + (b.y - 1.05) * 0.25) < 0.006)", 0.7],
      ["b.z > 0.0 && abs(b.x) < 0.125 && b.y > 1.05 && b.y < 1.185", 0.92],
    ],
  },
  // geaca adevarata (ca o geaca trucker / bomber): deschisa in fata, se vede tricoul de dedesubt, croiala dreapta
  // (nu pe corp, nu cat un hanorac), tivul cu banda pe sold, buzunare la piept si pe laterale;
  // gulerul e un obiect separat (vezi Character), fara gluga
  jacket: {
    regions: [1, 2, 3, 4],
    offset: 0.04,
    fabric: "nylon",
    soft: 16,
    drape: 0.75,
    sleeve: 0.016,
    cut: `b.y < 0.995 || ${CREW} || ${LONG_SLEEVE} || (b.z > 0.0 && abs(b.x) < 0.05 && b.y < 1.5)`,
    shade: [
      // fermoarul pe marginea deschiderii, banda de jos si mansetele
      ["(b.z > 0.0 && abs(b.x) < 0.062) || b.y < 1.04 || abs(b.x) > WRIST - 0.07", 0.6],
      // buzunarele de la piept (clapa) si cele de pe laterale (deschidere oblica)
      ["b.z > 0.0 && abs(b.x) > 0.075 && abs(b.x) < 0.15 && ((b.y > 1.3 && b.y < 1.322) || (b.y > 1.07 && b.y < 1.16 && abs(abs(b.x) - 0.112 + (b.y - 1.07) * 0.2) < 0.007))", 0.62],
    ],
  },
  // blugii largi de femeie (cu model: butoi, cel mai largi la genunchi): betelia si prohabul putin mai inchise (restul
  // detaliilor, la cei cu model, in DENIM_CODE)
  jeans: {
    regions: [1, 4, 5, 6],
    offset: 0.024,
    fabric: "denim",
    cut: WAISTBAND,
    legs: true,
    shade: [
      ["b.y > 1.025", 0.78],
      ["b.z > 0.0 && abs(b.x) < 0.014 && b.y > 0.92", 0.8],
    ],
  },
  // pantalonii largi (cu model: cad drept din sold pana pe pantof): talie inalta, cu betelia si cuta din fata
  // a fiecarui crac (dunga calcata) putin mai inchise
  wide: {
    regions: [1, 4, 5, 6],
    offset: 0.03,
    fabric: "cotton",
    flare: 0.07,
    cut: WAISTBAND,
    legs: true,
    shade: [
      ["b.y > 1.055", 0.8],
      ["b.z > 0.0 && abs(b.x) < 0.012 && b.y > 0.92", 0.84],
      ["b.z > 0.0 && abs(abs(b.x) - 0.118) < 0.0035 && b.y < 0.99", 0.8],
    ],
  },
  // blugii drepti ai barbatului (cu model): betelia si prohabul putin mai inchise (restul in DENIM_CODE)
  straight: {
    regions: [1, 4, 5, 6],
    offset: 0.032,
    fabric: "denim",
    flare: 0.03,
    cut: WAISTBAND,
    legs: true,
    shade: [
      ["b.y > 1.025", 0.78],
      ["b.z > 0.0 && abs(b.x) < 0.014 && b.y > 0.92", 0.8],
    ],
  },
  // pantalonii scurti (cu model): la femei colanti scurti, pe corp, cu talie inalta; la barbati largi, deasupra
  // genunchiului; banda elastica de sus putin mai inchisa
  shorts: { regions: [1, 4, 5], offset: 0.014, fabric: "nylon", cut: `${WAISTBAND} || b.y < 0.64`, legs: true, shade: [["b.y > 1.03", 0.75]] },
  // hanoracul larg, cu fermoarul deschis: mai departe de corp, netezit mult (cade drept, ca o haina groasa),
  // tivul si mansetele tricotate mai inchise, iar in fata o fasie deschisa pe unde se vede ce porti dedesubt
  zipup: {
    regions: [1, 2, 3, 4],
    offset: 0.052,
    fabric: "fleece",
    soft: 16,
    drape: 0.85,
    sleeve: 0.024,
    cut: `b.y < 0.985 || ${CREW} || ${LONG_SLEEVE} || (b.z > 0.0 && abs(b.x) < 0.075 && b.y < 1.5)`,
    dark: "b.y < 1.03 || abs(b.x) > WRIST - 0.08 || (b.z > 0.0 && abs(b.x) < 0.088)",
  },
  // cargo (cu model): drepti si largi, cu buzunare mari cu clapa pe lateralul coapselor; betelia, prohabul si
  // cusatura de la genunchi putin mai inchise
  cargo: {
    regions: [1, 4, 5, 6],
    offset: 0.04,
    fabric: "cotton",
    flare: 0.085,
    soft: 8,
    cut: WAISTBAND,
    legs: true,
    shade: [
      ["b.y > 1.03", 0.78],
      ["b.z > 0.0 && abs(b.x) < 0.014 && b.y > 0.92", 0.8],
      ["abs(b.y - 0.5) < 0.004", 0.8],
    ],
  },
  sneakers: { regions: [7], offset: 0.022, fabric: "rubber" },
  boots: { regions: [6, 7], offset: 0.026, fabric: "leather" },
  // salopeta Paznicului acopera tot, si dungile de "piele" de pe umerii modelului; doar gatul, capul si mainile raman afara
  jumpsuit: { regions: [0, 1, 2, 3, 4, 5, 6], offset: 0.015, fabric: "cotton", cut: `${CREW} || b.y > 1.5 || abs(b.x) > WRIST - 0.02` },
};

// tesatura, aceeasi pentru toate hainele (din public/textures, CC0 ambientCG)
let fabric: { map: THREE.Texture; normal: THREE.Texture } | null = null;
function fabricTextures() {
  if (!fabric) {
    const loader = new THREE.TextureLoader();
    const map = loader.load("/textures/fabric/color.jpg");
    map.colorSpace = THREE.SRGBColorSpace;
    const normal = loader.load("/textures/fabric/normal.jpg");
    for (const t of [map, normal]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(5, 5);
    }
    fabric = { map, normal };
  }
  return fabric;
}

// uzura hainelor: totul din zgomot pe pozitia de pe corp (aceeasi pentru fiecare haina, alt model pentru fiecare om).
// Valorile sunt uniforme, nu cod: toti oamenii impart acelasi program grafic (altfel ar fi zeci de compilari)
const WEAR_GLSL = `
uniform float wear;
uniform vec3 skinTone;
uniform vec3 wearSeed;
float wh(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float wn(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wh(i), wh(i + vec3(1, 0, 0)), f.x), mix(wh(i + vec3(0, 1, 0)), wh(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(wh(i + vec3(0, 0, 1)), wh(i + vec3(1, 0, 1)), f.x), mix(wh(i + vec3(0, 1, 1)), wh(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;
function wearCode(legs: boolean, wrist: number, elbow: number, holes = true) {
  // gaura: la genunchi (pantaloni; la uzura mare si pe coapse) sau la coate (sus, doar la uzura mare)
  const zone = legs
    ? "b.z > 0.01 && ((b.y > 0.45 && b.y < 0.57) || (wear > 1.5 && b.y > 0.7 && b.y < 0.8))"
    : `wear > 1.5 && abs(b.x) > ${(elbow - 0.07).toFixed(3)} && abs(b.x) < ${(elbow + 0.05).toFixed(3)}`;
  return `{
    vec3 b = vBodyPos;
    if (wear > 0.5) {
      float g = wn(b * 7.0 + wearSeed) * 0.6 + wn(b * 19.0 + wearSeed) * 0.4;
      diffuseColor.rgb *= mix(1.0, 0.58, smoothstep(0.42, 0.85, g));
      // praf si noroi spre tivuri
      float low = 1.0 - smoothstep(0.08, 0.32, b.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.12, 0.08), low * 0.55 * wn(b * 11.0 + wearSeed));
      float r = wn(vec3(b.x * 15.0, b.y * 8.0, b.z * 3.0) + wearSeed * 1.7);
      // (purtate: o ruptura mica, rar doua; distruse: mai multe)
      float hole = wear > 1.5 ? 0.74 : 0.84;
      if (${holes ? zone : "false"}) {
        if (r > hole + 0.035) diffuseColor.rgb = skinTone * 0.8;
        else if (r > hole) diffuseColor.rgb = diffuseColor.rgb * 1.5 + 0.06;
      }
    }
    if (wear > 1.5) {
      // pete mici, inchise (sange uscat, nu vopsea): rare, mai multe jos si in fata
      float splat = smoothstep(0.76, 0.8, wn(b * 13.0 + wearSeed + 5.0)) * step(0.55, wn(b * 3.0 + wearSeed));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.006, 0.006), splat * 0.8);
    }
  }`;
}
// fiecare om are alt model de murdarie: din culoarea hainei si a pielii
function seedOf(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return new THREE.Vector3(((h >>> 0) % 997) / 9.7, ((h >>> 10) % 991) / 9.1, ((h >>> 20) % 983) / 8.3);
}

// hidden: unde haina (din corp) e acoperita de o haina cu model: acolo nu se deseneaza (altfel ar iesi prin ea)
// blugii cu model (scripts/garments/pants.py): materialul e o culoare, restul se deseneaza aici, pixel cu pixel.
// vSeam.x = unghiul in jurul piciorului / pi (0 pe cusatura laterala, +-1 pe cea dinauntru, negativ in fata), b = locul
// de pe corp (metri de om de 1,80). Cusaturile duble cu ata galbuie (pe lateral, pe interior, pe mijlocul din spate),
// betelia cu gaicile pentru curea, buzunarele din fata (deschizatura curbata, cu nituri), passe-ul din spate si
// buzunarele din spate, prohabul cusut in J; denimul decolorat pe coapse, pe genunchi si pe fund, cu "mustati" la sold
const DENIM_GLSL = `
varying vec2 vSeam;
float dLine(float d, float w) { float a = fwidth(d) + 1e-5; return 1.0 - smoothstep(w, w + a, abs(d)); }
float dDash(float s) { return step(0.3, fract(s)); }`;
const DENIM_CODE = `{
  vec3 b = vBodyPos;
  // unghiul adus intre -1 si 1 (pe model poate trece de 1 pe fetele de langa cusatura dinauntru)
  float th = mod(vSeam.x + 1.0, 2.0) - 1.0;
  float ax = abs(b.x);
  bool front = b.z > 0.0;
  vec3 c = diffuseColor.rgb;
  // firul neregulat al denimului: dungi verticale fine, mai deschise si mai inchise
  c *= 0.88 + 0.2 * wn(vec3(b.x * 90.0, b.y * 2.5, b.z * 90.0));
  // decolorat unde se freaca: in fata coapselor si pe genunchi, pe fund; mai inchis pe lateral si in cute
  float fr = 1.0 - smoothstep(0.1, 0.42, abs(th + 0.5));
  float bk = 1.0 - smoothstep(0.12, 0.45, abs(th - 0.5));
  float thigh = smoothstep(0.5, 0.64, b.y) * (1.0 - smoothstep(0.8, 0.9, b.y));
  float knee = smoothstep(0.4, 0.45, b.y) * (1.0 - smoothstep(0.52, 0.57, b.y));
  float seat = smoothstep(0.84, 0.9, b.y) * (1.0 - smoothstep(0.96, 1.0, b.y));
  float fade = fr * max(thigh, knee * 0.85) + bk * seat * 0.35;
  fade *= 0.7 + 0.6 * wn(vec3(b.x * 22.0, b.y * 9.0, b.z * 22.0));
  // mustatile: dungi deschise, oblice, in fata soldului spre crotch
  float wz = smoothstep(0.79, 0.83, b.y) * (1.0 - smoothstep(0.9, 0.94, b.y)) * (1.0 - smoothstep(0.08, 0.3, abs(th + 0.66)));
  float wk = pow(max(0.0, sin((b.y + ax * 0.55) * 230.0)), 10.0) * wz * step(0.35, wn(vec3(b.x * 40.0, b.y * 6.0, 1.0)));
  float lift = clamp(fade * 0.6 + wk * 0.55, 0.0, 1.0);
  c = mix(c, c * 1.7 + vec3(0.05, 0.07, 0.11), lift);
  vec3 thread = vec3(0.6, 0.36, 0.1);
  float st = 0.0;
  float dk = 0.0;
  // cusatura laterala (de la betelie in jos) si cea dinauntru (de sub crotch): faltul mai inchis, ata alaturi
  float sd = abs(th);
  float id = 1.0 - abs(th);
  if (b.y < 1.025) {
    // (pe lateral un singur rand, sters: de departe aproape nu se vede)
    dk = max(dk, dLine(sd, 0.005) * 0.5);
    st = max(st, dLine(sd - 0.012, 0.0018) * dDash(b.y * 150.0) * 0.3);
  }
  if (b.y < 0.875) {
    dk = max(dk, dLine(id, 0.005) * 0.6);
    st = max(st, max(dLine(id - 0.012, 0.0018), dLine(id - 0.022, 0.0018)) * dDash(b.y * 150.0) * 0.45);
  }
  // betelia: doua randuri de ata, sus si jos
  st = max(st, max(dLine(b.y - 1.031, 0.0011), dLine(b.y - 1.052, 0.0011)) * dDash((b.x + b.z) * 160.0));
  // gaicile pentru curea: fasii mai deschise peste betelie, cu margini mai inchise
  float lp = front ? abs(ax - 0.088) : min(abs(ax - 0.07), ax);
  float sideLp = abs(th) * 0.18;
  float loopD = min(lp, sideLp);
  if (b.y > 1.016 && b.y < 1.062) {
    c = mix(c, c * 1.18, dLine(loopD, 0.0055));
    dk = max(dk, dLine(loopD - 0.0062, 0.0008));
  }
  if (front) {
    // buzunarul din fata: deschizatura curbata, de la betelie spre cusatura laterala
    float u = clamp(-th / 0.55, 0.0, 1.0);
    float py = 0.948 + 0.077 * u * u;
    if (th < 0.0 && th > -0.6 && b.y < 1.03) {
      dk = max(dk, dLine(b.y - py, 0.0012));
      st = max(st, dLine(b.y - py - 0.006, 0.0011) * dDash(th * 60.0));
    }
    // nituri de arama la colturile buzunarului
    float rv = max(dLine(length(vec2((th + 0.53) * 0.14, b.y - 1.02)), 0.0035), dLine(length(vec2((th + 0.03) * 0.14, b.y - 0.95)), 0.0035));
    c = mix(c, vec3(0.45, 0.25, 0.1), rv);
    // prohabul: cusatura in J, langa mijloc
    if (b.y > 0.93 && b.y < 1.026) {
      float j = b.y > 0.955 ? abs(b.x - 0.03) : abs(length(vec2(b.x, b.y - 0.955)) - 0.03);
      if (b.y > 0.955 || b.x > 0.0) st = max(st, dLine(j, 0.0012) * dDash(b.y * 150.0 + b.x * 150.0));
      dk = max(dk, dLine(b.x, 0.0015) * step(b.y, 1.026));
    }
  } else {
    // passe-ul: linia care urca de la mijlocul din spate spre lateral, cu doua randuri de ata
    float yk = 0.982 + 0.03 * (1.0 - clamp(th / 0.75, 0.0, 1.0));
    if (b.y < 1.026 && th > 0.0) {
      dk = max(dk, dLine(b.y - yk, 0.0012));
      st = max(st, max(dLine(b.y - yk + 0.005, 0.0011), dLine(b.y - yk + 0.011, 0.0011)) * dDash(th * 70.0));
    }
    // cusatura din mijlocul spatelui
    if (b.y > 0.86 && b.y < 1.026) {
      dk = max(dk, dLine(b.x, 0.0015));
      st = max(st, dLine(b.x - 0.007, 0.0011) * dDash(b.y * 150.0) * 0.5);
    }
    // buzunarele din spate: un pentagon cu varful in jos, cusut de jur imprejur, cu un model pe el
    // (mari, cat jumatate de fesa, departe de cusatura din mijloc: sus pe fese, chiar sub passe; jos se opresc mult
    // deasupra crotch-ului)
    float xr = abs(ax - 0.092);
    float bot = 0.886 + 0.014 * (xr / 0.056);
    if (xr < 0.058 && b.y > bot - 0.004 && b.y < 0.994) {
      float e = min(0.056 - xr, min(b.y - bot, 0.992 - b.y));
      dk = max(dk, dLine(e, 0.001) * 0.8);
      st = max(st, dLine(e - 0.005, 0.0011) * dDash((b.y + xr) * 150.0) * 0.8);
      // arcadele (un arc cusut)
      float arc = b.y - (0.952 + 0.01 * sin(xr / 0.056 * 3.14159 + 1.5708));
      st = max(st, dLine(arc, 0.001) * step(xr, 0.048) * 0.7);
    }
  }
  c *= 1.0 - 0.35 * dk;
  c = mix(c, thread, st * 0.6);
  diffuseColor.rgb = c;
}`;
function material(kind: GarmentKind, color: string, arm: { elbow: number; wrist: number }, wear = 0, skin = "#c68e68", modeled = false, hidden?: string) {
  const f = COVER[kind].fabric;
  const tex = fabricTextures();
  // pielea si cauciucul nu au tesatura; restul au, mai fina sau mai groasa
  const woven = f === "cotton" || f === "fleece" || f === "denim";
  const m = new THREE.MeshStandardMaterial({
    color,
    // bumbacul e neted de la distanta: fara harta de culoare (caroiajul tesaturii ar parea rupt pe piept)
    // fleece-ul nici el: pe piept, desenul tesaturii (intins dupa corp) facea cercuri
    map: woven && f === "denim" ? tex.map : null,
    normalMap: woven ? tex.normal : null,
    normalScale: new THREE.Vector2(f === "fleece" ? 0.55 : f === "cotton" ? 0.3 : 0.6, f === "fleece" ? 0.55 : f === "cotton" ? 0.3 : 0.6),
    roughness: f === "leather" ? 0.68 : f === "rubber" ? 0.7 : f === "nylon" ? 0.82 : 0.95,
    metalness: 0,
    // prin taieturi (decolteu, geaca deschisa) se vede si interiorul hainei
    // (modelul e o singura foaie: pe dinauntru, prin gat si tiv, se vede fata ei din spate)
    side: COVER[kind].cut || modeled ? THREE.DoubleSide : THREE.FrontSide,
  });
  // modelul are deja deschiderile (gat, tiv, mansete) in forma lui
  const own = modeled ? undefined : COVER[kind].cut?.replace(/ELBOW/g, arm.elbow.toFixed(3)).replace(/WRIST/g, arm.wrist.toFixed(3));
  const cut = hidden ? `${own ?? "false"} || ${hidden}` : own;
  const dark = (COVER[kind].dark ?? "false").replace(/WRIST/g, arm.wrist.toFixed(3));
  // zonele mai inchise: prima care se potriveste (ordinea conteaza: marginea buzunarului inaintea buzunarului)
  const shade = (COVER[kind].shade ?? [])
    .map(([expr, f], k) => `${k ? "else " : ""}if (${expr.replace(/WRIST/g, arm.wrist.toFixed(3)).replace(/\s+/g, " ")}) diffuseColor.rgb *= ${f.toFixed(2)};`)
    .join(" ");
  const uniforms = { wear: { value: wear }, skinTone: { value: new THREE.Color(skin) }, wearSeed: { value: seedOf(color + skin) } };
  const legs = Boolean(COVER[kind].legs);
  const worn = kind !== "sneakers" && kind !== "boots";
  // salopeta Paznicului: murdara si patata, dar fara gauri pe maneci
  const holes = kind !== "jumpsuit";
  const denim = modeled && legs && f === "denim";
  {
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 bodyPos;\nvarying vec3 vBodyPos;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBodyPos = bodyPos;");
      if (denim)
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec2 vSeam;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSeam = uv1;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 vBodyPos;\n${WEAR_GLSL}${denim ? DENIM_GLSL : ""}`)
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n{ vec3 b = vBodyPos; if (${(cut ?? "false").replace(/\s+/g, " ")}) discard; }`)
        .replace("#include <map_fragment>", `#include <map_fragment>\n{ vec3 b = vBodyPos; if (${dark}) diffuseColor.rgb *= 0.45; ${shade} }\n${denim ? DENIM_CODE : ""}\n{ if (!gl_FrontFacing) diffuseColor.rgb *= 0.45; }\n${worn ? wearCode(legs, arm.wrist, arm.elbow, holes) : ""}`);
    };
    // cheia programului contine chiar codul adaugat: haine diferite nu au voie sa imparta acelasi shader
    const key = `garment|${denim ? "denim5|" : ""}${cut}|${dark}|${shade}|${worn ? (legs ? "legs" : `arm${arm.elbow.toFixed(3)}${holes ? "" : "-whole"}`) : ""}`;
    m.customProgramCacheKey = () => key;
  }
  return m;
}

// netezire: fiecare varf se apropie de media vecinilor (muschii corpului dispar sub haina); tivurile raman pe loc
function smooth(p: Float32Array, indices: number[], fixed: boolean[], iterations: number) {
  const n = p.length / 3;
  const neighbors: number[][] = Array.from({ length: n }, () => []);
  for (let t = 0; t < indices.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const a = indices[t + k];
      const b = indices[t + ((k + 1) % 3)];
      neighbors[a].push(b);
      neighbors[b].push(a);
    }
  const next = new Float32Array(p.length);
  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < n; i++) {
      const list = neighbors[i];
      if (fixed[i] || !list.length) {
        next.set(p.subarray(i * 3, i * 3 + 3), i * 3);
        continue;
      }
      let x = 0;
      let y = 0;
      let z = 0;
      for (const j of list) {
        x += p[j * 3];
        y += p[j * 3 + 1];
        z += p[j * 3 + 2];
      }
      const k = 0.5 / list.length;
      next[i * 3] = p[i * 3] * 0.5 + x * k;
      next[i * 3 + 1] = p[i * 3 + 1] * 0.5 + y * k;
      next[i * 3 + 2] = p[i * 3 + 2] * 0.5 + z * k;
    }
    p.set(next);
  }
}

// fiecare punct al hainei sta macar la "least" deasupra celui mai apropiat punct al pielii (pe normala lui)
function liftOff(
  p: Float32Array,
  fixed: boolean[],
  pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  normal: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  least: number,
  unit: number,
  scale: (j: number) => number = () => 1,
) {
  const cell = 0.04 * unit;
  const grid = new Map<string, number[]>();
  const keyOf = (x: number, y: number, z: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = keyOf(pos.getX(i), pos.getY(i), pos.getZ(i));
    const list = grid.get(k);
    if (list) list.push(i);
    else grid.set(k, [i]);
  }
  for (let pass = 0; pass < 2; pass++)
    for (let j = 0; j < fixed.length; j++) {
      if (fixed[j]) continue;
      const x = p[j * 3];
      const y = p[j * 3 + 1];
      const z = p[j * 3 + 2];
      const cx = Math.floor(x / cell);
      const cy = Math.floor(y / cell);
      const cz = Math.floor(z / cell);
      let best = -1;
      let bestD = Infinity;
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++)
          for (let c = -1; c <= 1; c++)
            for (const i of grid.get(`${cx + a},${cy + b},${cz + c}`) ?? []) {
              const d = (pos.getX(i) - x) ** 2 + (pos.getY(i) - y) ** 2 + (pos.getZ(i) - z) ** 2;
              if (d < bestD) {
                bestD = d;
                best = i;
              }
            }
      if (best < 0) continue;
      const nx = normal.getX(best);
      const ny = normal.getY(best);
      const nz = normal.getZ(best);
      const out = (x - pos.getX(best)) * nx + (y - pos.getY(best)) * ny + (z - pos.getZ(best)) * nz;
      const min = least * scale(j);
      if (out >= min) continue;
      p[j * 3] += nx * (min - out);
      p[j * 3 + 1] += ny * (min - out);
      p[j * 3 + 2] += nz * (min - out);
    }
}

export function garmentMeshes(
  body: THREE.SkinnedMesh,
  regions: Uint8ClampedArray,
  size: number,
  garments: Garment[],
  wear = 0,
  skin = "#c68e68",
  bodyKind?: Body,
) {
  const geo = body.geometry;
  const pos = geo.getAttribute("position");
  const normal = geo.getAttribute("normal");
  const uv = geo.getAttribute("uv");
  const skinIndex = geo.getAttribute("skinIndex");
  const skinWeight = geo.getAttribute("skinWeight");
  const index = geo.getIndex();
  if (!pos || !normal || !uv || !skinIndex || !skinWeight || !index) return [];
  // marimea modelului in unitatile lui (metri sau centimetri): grosimea hainei se raporteaza la ea
  geo.computeBoundingBox();
  const unit = (geo.boundingBox!.max.y - geo.boundingBox!.min.y) / 1.8 || 1;

  // regiunea fiecarui triunghi: cea din mijlocul lui pe textura
  const triRegion = new Uint8Array(index.count / 3);
  for (let t = 0; t < triRegion.length; t++) {
    let u = 0;
    let v = 0;
    for (let k = 0; k < 3; k++) {
      const i = index.getX(t * 3 + k);
      u += uv.getX(i);
      v += uv.getY(i);
    }
    const x = Math.min(size - 1, Math.max(0, Math.floor(((u / 3) % 1) * size)));
    const y = Math.min(size - 1, Math.max(0, Math.floor(((v / 3) % 1) * size)));
    triRegion[t] = regions[y * size + x];
    // harta de regiuni urmeaza desenul costumului de pe modelul de baza (dungi de "brat" si "piele" pe piept).
    // Pe trunchi (intre talie si gat, intre umeri), totul e trunchi; decolteul si bretelele le fac taieturile
    {
      let cx = 0;
      let cy = 0;
      for (let k = 0; k < 3; k++) {
        const i = index.getX(t * 3 + k);
        cx += pos.getX(i);
        cy += pos.getY(i);
      }
      const bx = cx / 3 / unit;
      const by = (cy / 3 - geo.boundingBox!.min.y) / unit;
      const ax = Math.abs(bx);
      // trunchiul, deasupra lui umerii pana la gat (pe unde trec bretelele) si, la mijloc, pieptul pana la baza gatului
      // (costumul pictat are acolo un decolteu in V, care ar ramane gaura in haina); gatul insusi il scoate taietura
      if ((by > 1.0 && by < 1.47 && ax < 0.2) || (by >= 1.47 && by < 1.56 && ax > 0.06 && ax < 0.2) || (by >= 1.47 && by < 1.53 && ax <= 0.06))
        triRegion[t] = 1;
      // pe picioare (bratele sunt intinse in lateral, deci sub talie nu e altceva), petele de "piele" ale costumului
      // pictat (intre picioare, pe interiorul coapsei) ar ramane gauri in pantaloni, prin care se vede corpul
      else if (triRegion[t] === 0 && by > 0.12 && by <= 1.0 && ax < 0.3) triRegion[t] = by > 0.88 ? 4 : by > 0.5 ? 5 : 6;
    }
  }

  // unde se termina bratul si antebratul pe corpul asta (in metri de la mijloc, bratele intinse)
  const arm = { elbow: 0.4, wrist: 0.66 };
  for (let t = 0; t < triRegion.length; t++) {
    if (triRegion[t] !== 2 && triRegion[t] !== 3) continue;
    const x = Math.abs(pos.getX(index.getX(t * 3)) / unit);
    if (triRegion[t] === 2) arm.elbow = Math.max(arm.elbow === 0.4 ? 0 : arm.elbow, x);
    else arm.wrist = Math.max(arm.wrist === 0.66 ? 0 : arm.wrist, x);
  }
  // intre cot si incheietura totul e antebrat: pe harta, marginea spre mana e zimtata (dinti de "piele" in maneca)
  for (let t = 0; t < triRegion.length; t++) {
    if (triRegion[t] !== 0) continue;
    let cx = 0;
    for (let k = 0; k < 3; k++) cx += pos.getX(index.getX(t * 3 + k));
    const ax = Math.abs(cx / 3 / unit);
    if (ax > arm.elbow && ax < arm.wrist) triRegion[t] = 3;
  }
  const meshes: THREE.SkinnedMesh[] = [];
  // sub hanoracul / geaca cu model: pantalonii se opresc sub tivul lui, iar bluza de dedesubt ramane doar in fata
  // (unde se vede prin haina deschisa); restul ar iesi prin haina cand corpul se misca
  const modeledTop =
    Boolean(bodyKind) && garments.some((g) => MODELED.has(g.kind) && !LEGS_MODELED.has(g.kind) && modelReady.get(modelKey(g.kind, bodyKind!)));
  // tricoul, bluza si maioul cad drept, fara banda care sa stranga peste pantaloni, si sunt mai lungi: sub ele
  // pantalonii se opresc mai jos (betelia, mai lata decat haina, ar iesi pe sub tiv)
  const banded = garments.some((g) => BANDED.has(g.kind) && modelReady.get(modelKey(g.kind, bodyKind!)));
  // maioul femeii e mai scurt (pana la betelie): sub el pantalonii urca pana la tiv, altfel ar ramane un gol
  const shortTop =
    bodyKind === "female" && garments.every((g) => g.kind === "tank" || !MODELED.has(g.kind) || !modelReady.get(modelKey(g.kind, bodyKind)));
  const hiddenUnder = (kind: GarmentKind) =>
    !modeledTop || MODELED.has(kind) || kind === "sneakers" || kind === "boots"
      ? undefined
      : COVER[kind].legs
        ? `b.y > ${shortTop ? "1.0" : banded ? "0.985" : "0.95"}`
        : "abs(b.x) > 0.13 || b.z < -0.02";
  for (const g of garments) {
    const model = bodyKind ? modelReady.get(modelKey(g.kind, bodyKind)) : null;
    if (model) {
      // bluza de sub haina deschisa (tot cu model): doar fasia din fata, care se vede prin deschizatura; manecile si
      // spatele ar iesi prin haina cand corpul se misca
      const under = !OPEN.has(g.kind) && !LEGS_MODELED.has(g.kind) && garments.some((o) => OPEN.has(o.kind) && modelReady.get(modelKey(o.kind, bodyKind!)));
      // pantalonii cu model, sub o haina de sus cu model: de la tivul ei in sus nu se mai deseneaza (talia lor, mai
      // lata decat haina pe burta, ar iesi prin ea); putin peste tiv, ca sa nu ramana gol cand haina se misca
      const tucked = LEGS_MODELED.has(g.kind) && modeledTop ? `b.y > ${shortTop ? "1.01" : banded ? "1.0" : "0.975"}` : undefined;
      meshes.push(modeledMesh(body, model.main, g, arm, unit, wear, skin, under ? "abs(b.x) > 0.13 || b.z < -0.02" : tucked));
      // gluga lasata, putin mai inchisa: sta in umbra cefei si se vede si captuseala ei
      if (model.hood) meshes.push(modeledMesh(body, model.hood, { ...g, color: `#${new THREE.Color(g.color).multiplyScalar(0.8).getHexString()}` }, arm, unit, wear, skin));
      continue;
    }
    const cover = new Set(COVER[g.kind].regions);
    const sole = geo.boundingBox!.min.y;
    const inside = new Uint8Array(pos.count);
    const outside = new Uint8Array(pos.count);
    const tris: number[] = [];
    // ce e fiecare varf: pe trunchi (si solduri) sau pe brat
    const onTorso = new Uint8Array(pos.count);
    const onArm = new Uint8Array(pos.count);
    for (let t = 0; t < triRegion.length; t++) {
      const covered = cover.has(triRegion[t]);
      if (covered) tris.push(t);
      for (let k = 0; k < 3; k++) {
        const i = index.getX(t * 3 + k);
        (covered ? inside : outside)[i] = 1;
        if (covered && (triRegion[t] === 1 || triRegion[t] === 4)) onTorso[i] = 1;
        if (covered && (triRegion[t] === 2 || triRegion[t] === 3)) onArm[i] = 1;
      }
    }
    if (!tris.length) continue;

    // varfurile folosite: le renumerotam, ca geometria noua sa fie mica
    const remap = new Int32Array(pos.count).fill(-1);
    const used: number[] = [];
    const indices: number[] = [];
    for (const t of tris)
      for (let k = 0; k < 3; k++) {
        const i = index.getX(t * 3 + k);
        if (remap[i] < 0) {
          remap[i] = used.length;
          used.push(i);
        }
        indices.push(remap[i]);
      }
    const n = used.length;
    const p = new Float32Array(n * 3);
    const nm = new Float32Array(n * 3);
    const tc = new Float32Array(n * 2);
    const si = new Uint16Array(n * 4);
    const sw = new Float32Array(n * 4);
    const offset = COVER[g.kind].offset * unit;
    const cut = Boolean(COVER[g.kind].cut);
    // inaltimea relativa a fiecarui punct (0 = talpa, 1 = crestetul): blugii largi se deschid de sub sold, drept in jos
    const flare = (COVER[g.kind].flare ?? 0) * unit;
    const bottom = geo.boundingBox!.min.y;
    const tall = geo.boundingBox!.max.y - bottom || 1;
    const THIGH = 0.46;
    const ANKLE = 0.06;
    const widen = (i: number) => {
      if (!flare) return 0;
      const t = Math.min(1, Math.max(0, (THIGH - (pos.getY(i) - bottom) / tall) / (THIGH - ANKLE)));
      return flare * Math.sqrt(t);
    };
    // tivul de jos al blugilor largi nu se strange pe glezna: atarna liber
    const loose = (i: number) => flare > 0 && (pos.getY(i) - bottom) / tall < THIGH;
    // si e putin mai lung, ca sa cada peste pantof
    const drop = (i: number) => (flare > 0 && (pos.getY(i) - bottom) / tall < ANKLE + 0.04 ? 0.035 * unit : 0);
    // maneca larga: departe de brat pe toata lungimea, stransa inapoi in manseta (ultimii centimetri spre incheietura)
    const sleeve = (COVER[g.kind].sleeve ?? 0) * unit;
    const roomy = (i: number) => {
      if (!sleeve || !onArm[i] || onTorso[i]) return 0;
      const ax = Math.abs(pos.getX(i)) / unit;
      return sleeve * (1 - THREE.MathUtils.smoothstep(ax, arm.wrist - 0.095, arm.wrist - 0.04));
    };
    // intre picioare pantalonii stau pe corp (cusatura dintre craci): impinsa in afara, fata dinauntru a coapselor
    // (care la femei aproape se ating) se intretaia cu cea de pe celalalt picior, iar in fanta ramasa se vedea
    // pe dedesubt, ca un scutec
    const legs = Boolean(COVER[g.kind].legs);
    // cat de mult e fata punctului intoarsa spre celalalt picior (0 pe exterior, 1 pe interiorul coapsei)
    const inward = (i: number) => Math.max(0, -normal.getX(i) * Math.sign(pos.getX(i)));
    const crotch = (i: number) => {
      if (!legs) return 1;
      const ax = Math.abs(pos.getX(i)) / unit;
      const h = (pos.getY(i) - bottom) / unit;
      const near = (1 - THREE.MathUtils.smoothstep(ax, 0.03, 0.08)) * THREE.MathUtils.smoothstep(h, 0.7, 0.8) * (1 - THREE.MathUtils.smoothstep(h, 0.92, 0.98));
      // si pe interiorul coapselor (fata intoarsa spre celalalt picior), pana la jumatatea coapsei: altfel cracii se
      // unesc mai jos decat corpul, intr-un U larg
      const band = THREE.MathUtils.smoothstep(h, 0.5, 0.6) * (1 - THREE.MathUtils.smoothstep(h, 0.95, 1.0));
      return (1 - 0.75 * near) * (1 - 0.6 * inward(i) * band);
    };
    used.forEach((i, j) => {
      // pe margine (unde incepe pielea), haina coboara la corp: ca un tiv
      // la hainele cu taietura, marginea de regiune nu mai e tivul (tivul il face taietura): acolo haina nu se lipeste de corp
      const edge = inside[i] && outside[i] && !loose(i) && !cut;
      // (cracii largi se deschid spre exterior, in fata si in spate, nu spre celalalt picior)
      const o = (edge ? offset * 0.15 : offset) * crotch(i) + widen(i) * (1 - 0.9 * inward(i)) + roomy(i);
      p[j * 3] = pos.getX(i) + normal.getX(i) * o;
      p[j * 3 + 1] = pos.getY(i) + normal.getY(i) * o - drop(i);
      p[j * 3 + 2] = pos.getZ(i) + normal.getZ(i) * o;
      nm[j * 3] = normal.getX(i);
      nm[j * 3 + 1] = normal.getY(i);
      nm[j * 3 + 2] = normal.getZ(i);
      tc[j * 2] = uv.getX(i);
      tc[j * 2 + 1] = uv.getY(i);
      for (let k = 0; k < 4; k++) {
        si[j * 4 + k] = skinIndex.getComponent(i, k);
        sw[j * 4 + k] = skinWeight.getComponent(i, k);
      }
    });
    const hem = used.map((i) => Boolean(inside[i] && outside[i] && !loose(i) && !cut));
    // nailonul gecii e mai gros si mai larg: se netezeste mai mult, ca sa nu se vada muschii prin el
    const fab = COVER[g.kind].fabric;
    smooth(p, indices, hem, COVER[g.kind].soft ?? (fab === "rubber" ? 1 : fab === "nylon" ? 12 : 4));
    // haina larga nu urmareste talia: de la piept in jos cade drept. Masuram conturul pieptului (pe unghiuri, in jurul
    // axei corpului) si nu lasam haina sa intre mai aproape de axa decat el; sus, la piept, trecerea e lina
    const drape = COVER[g.kind].drape ?? 0;
    if (drape > 0) {
      const BINS = 48;
      const rim = new Float32Array(BINS);
      const by = (j: number) => (p[j * 3 + 1] - sole) / unit;
      const torso = (j: number) => onTorso[used[j]] && !onArm[used[j]] && Math.abs(p[j * 3]) / unit < 0.24;
      let cz = 0;
      let count = 0;
      used.forEach((_, j) => {
        if (torso(j) && by(j) > 1.22 && by(j) < 1.38) {
          cz += p[j * 3 + 2];
          count++;
        }
      });
      if (count) {
        cz /= count;
        const bin = (x: number, z: number) => Math.floor(((Math.atan2(x, z - cz) + Math.PI) / (2 * Math.PI)) * BINS) % BINS;
        used.forEach((_, j) => {
          if (!torso(j) || by(j) < 1.22 || by(j) > 1.38) return;
          const x = p[j * 3];
          const z = p[j * 3 + 2];
          const b = bin(x, z);
          rim[b] = Math.max(rim[b], Math.hypot(x, z - cz));
        });
        // unghiurile fara puncte iau media vecinilor
        for (let b = 0; b < BINS; b++) if (!rim[b]) rim[b] = (rim[(b + BINS - 1) % BINS] + rim[(b + 1) % BINS]) / 2;
        // conturul pieptului, fara adancituri: o haina larga trece drept peste ele (intre sani, sub omoplati)
        const hull = rim.map((_, b) => {
          let m = 0;
          for (let k = -4; k <= 4; k++) m = Math.max(m, rim[(b + k + BINS) % BINS] * (1 - Math.abs(k) * 0.012));
          return m;
        });
        rim.set(hull);
        used.forEach((_, j) => {
          if (!torso(j)) return;
          const h = by(j);
          if (h > 1.46 || h < 0.9) return;
          const x = p[j * 3];
          const z = p[j * 3 + 2] - cz;
          const r = Math.hypot(x, z);
          if (!r) return;
          // neted intre unghiuri: interpolare intre doua sertare vecine
          const f = ((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * BINS - 0.5;
          const b0 = ((Math.floor(f) % BINS) + BINS) % BINS;
          const target = THREE.MathUtils.lerp(rim[b0], rim[(b0 + 1) % BINS], f - Math.floor(f)) * 0.985;
          if (r >= target) return;
          // pana sus la piept haina e dreapta; mai sus, spre umeri si gat, revine la corp
          const t = h > 1.38 ? (1.46 - h) / 0.08 : 1;
          const k = (r + (target - r) * drape * t * t * (3 - 2 * t)) / r;
          p[j * 3] = x * k;
          p[j * 3 + 2] = cz + z * k;
        });
        // si inca o netezire usoara, ca trecerea de la piept la partea dreapta sa nu faca muchie
        smooth(p, indices, hem, 2);
      }
    }
    // netezirea trage haina inauntru pe muschi (umeri, piept, solduri) si corpul ar iesi prin ea:
    // fiecare punct ramane macar la jumatate din grosimea hainei deasupra pielii de sub el
    // la hainele largi (drape), un minim mare ar readuce forma muschilor prin material: ajunge mai putin
    const least = offset * (drape > 0 ? 0.5 : 0.9);
    used.forEach((i, j) => {
      if (hem[j]) return;
      const nx = normal.getX(i);
      const ny = normal.getY(i);
      const nz = normal.getZ(i);
      const out = (p[j * 3] - pos.getX(i)) * nx + (p[j * 3 + 1] - pos.getY(i)) * ny + (p[j * 3 + 2] - pos.getZ(i)) * nz;
      const min = least * crotch(i);
      if (out >= min) return;
      p[j * 3] += nx * (min - out);
      p[j * 3 + 1] += ny * (min - out);
      p[j * 3 + 2] += nz * (min - out);
    });
    // netezirea muta punctele si de-a lungul corpului: un punct plecat de pe gat ajunge peste piept, unde pielea e mai sus.
    // Verificam si fata de cel mai apropiat punct al corpului, nu doar fata de cel de pornire
    liftOff(p, hem, pos, normal, least, unit, (j) => crotch(used[j]));
    // la cusaturile texturii, acelasi punct al corpului apare de doua ori; cele doua jumatati se netezesc separat
    // si intre ele ramane o crapatura prin care se vede corpul. Le punem la loc in acelasi punct
    const twins = new Map<string, number[]>();
    used.forEach((i, j) => {
      const key = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
      const list = twins.get(key);
      if (list) list.push(j);
      else twins.set(key, [j]);
    });
    for (const list of twins.values()) {
      if (list.length < 2) continue;
      for (let c = 0; c < 3; c++) {
        const mean = list.reduce((sum, j) => sum + p[j * 3 + c], 0) / list.length;
        for (const j of list) p[j * 3 + c] = mean;
      }
    }
    const shell = new THREE.BufferGeometry();
    shell.setAttribute("position", new THREE.BufferAttribute(p, 3));
    shell.setAttribute("normal", new THREE.BufferAttribute(nm, 3));
    shell.setAttribute("uv", new THREE.BufferAttribute(tc, 2));
    shell.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
    shell.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
    // pozitia pe haina deja netezita, in metri, pentru taieturi (pe pozitia de pe corp, linia taieturii s-ar strica
    // dupa netezire, care muta punctele pe suprafata, si marginea ar iesi ondulata)
    const onBody = new Float32Array(n * 3);
    for (let j = 0; j < n; j++) {
      onBody[j * 3] = p[j * 3] / unit;
      onBody[j * 3 + 1] = (p[j * 3 + 1] - sole) / unit;
      onBody[j * 3 + 2] = p[j * 3 + 2] / unit;
    }
    shell.setAttribute("bodyPos", new THREE.BufferAttribute(onBody, 3));
    shell.setIndex(indices);
    // dupa netezire, normalele se refac: haina e moale, nu are muschi
    shell.computeVertexNormals();

    const mesh = new THREE.SkinnedMesh(shell, material(g.kind, g.color, arm, wear, skin, false, hiddenUnder(g.kind)));
    mesh.name = `garment-${g.kind}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.position.copy(body.position);
    mesh.quaternion.copy(body.quaternion);
    mesh.scale.copy(body.scale);
    mesh.bind(body.skeleton, body.bindMatrix);
    meshes.push(mesh);
  }
  return meshes;
}

// haina din model: geometria trece in spatiul corpului, iar oasele ei se leaga de oasele corpului dupa nume
function modeledMesh(
  body: THREE.SkinnedMesh,
  model: Piece,
  g: Garment,
  arm: { elbow: number; wrist: number },
  unit: number,
  wear: number,
  skin: string,
  hidden?: string,
) {
  const geo = model.geometry.clone();
  const byName = new Map(body.skeleton.bones.map((b, i) => [b.name, i]));
  // corpul e comprimat (pozitii intregi intre -1 si 1): scara si deplasarea sunt ascunse in matricile inverse ale oaselor.
  // Din acelasi os, in ambele fisiere, aflam transformarea si aducem haina in spatiul corpului
  const k = model.bones.indexOf("pelvis");
  const j = byName.get("pelvis");
  const dequant = k >= 0 && j !== undefined ? model.inverses[k].clone().invert().multiply(body.skeleton.boneInverses[j]) : new THREE.Matrix4();
  geo.applyMatrix4(dequant.invert().multiply(body.bindMatrix.clone().invert()).multiply(model.matrix));
  const si = geo.getAttribute("skinIndex");
  const remapped = new Uint16Array(si.count * 4);
  for (let i = 0; i < si.count; i++)
    for (let k = 0; k < 4; k++) remapped[i * 4 + k] = byName.get(model.bones[si.getComponent(i, k)]) ?? 0;
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(remapped, 4));
  const sole = body.geometry.boundingBox!.min.y;
  const pos = geo.getAttribute("position");
  const onBody = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    onBody[i * 3] = pos.getX(i) / unit;
    onBody[i * 3 + 1] = (pos.getY(i) - sole) / unit;
    onBody[i * 3 + 2] = pos.getZ(i) / unit;
  }
  geo.setAttribute("bodyPos", new THREE.BufferAttribute(onBody, 3));
  const mesh = new THREE.SkinnedMesh(geo, material(g.kind, g.color, arm, wear, skin, true, hidden));
  mesh.name = `garment-${g.kind}`;
  // sub ea corpul nu se deseneaza (doar partile pe care le acopera de tot)
  mesh.userData.cover = BODY_COVER[g.kind] ?? 0;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.position.copy(body.position);
  mesh.quaternion.copy(body.quaternion);
  mesh.scale.copy(body.scale);
  mesh.bind(body.skeleton, body.bindMatrix);
  return mesh;
}
