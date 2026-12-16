// pielea si hainele, pictate direct pe textura corpului
// harta de regiuni (regions_*.png) spune ce pixel e trunchi, brat, coapsa, picior; fiecare regiune primeste culoarea hainei
import * as THREE from "three";
import type { Body, RenderLook } from "./look";

const SIZE = 1024;
export const REGION_SIZE = 512;
const ORDER = ["skin", "top", "upperarm", "lowerarm", "hips", "thigh", "calf", "feet"] as const;
// culoarea medie a pielii din textura originala: nuanta aleasa se raporteaza la ea
const REF_SKIN = [232, 178, 140];

const regionCache = new Map<Body, Promise<Uint8ClampedArray>>();
// ce s-a terminat deja de calculat, ca sa poata fi folosit imediat (fara sa astepte un cadru)
const regionReady = new Map<Body, Uint8ClampedArray>();
const colorReady = new Map<string, THREE.Texture>();
const normalReady = new Map<string, THREE.Texture>();
export const readyRegions = (body: Body) => regionReady.get(body);

export function loadRegions(body: Body) {
  let p = regionCache.get(body);
  if (!p) {
    p = new Promise<Uint8ClampedArray>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = c.height = REGION_SIZE;
        const ctx = c.getContext("2d", { willReadFrequently: true })!;
        ctx.drawImage(img, 0, 0, REGION_SIZE, REGION_SIZE);
        const data = ctx.getImageData(0, 0, REGION_SIZE, REGION_SIZE).data;
        const out = new Uint8ClampedArray(REGION_SIZE * REGION_SIZE);
        for (let i = 0; i < out.length; i++) out[i] = data[i * 4] ? Math.floor(data[i * 4] / 32) : 0;
        resolve(out);
      };
      img.onerror = () => reject(new Error(`regions_${body}.png nu s-a incarcat`));
      img.src = `/characters/regions_${body}.png`;
    });
    // daca nu s-a incarcat, data viitoare se incearca din nou
    p.then((r) => regionReady.set(body, r)).catch(() => regionCache.delete(body));
    regionCache.set(body, p);
  }
  return p;
}

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

function readPixels(image: CanvasImageSource) {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, SIZE, SIZE);
  return { canvas: c, ctx, pixels: ctx.getImageData(0, 0, SIZE, SIZE) };
}

function texture(canvas: HTMLCanvasElement, srgb: boolean) {
  const t = new THREE.CanvasTexture(canvas);
  // texturile din glTF nu se intorc pe verticala
  t.flipY = false;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}

const colorCache = new Map<string, Promise<THREE.Texture>>();
const normalCache = new Map<string, Promise<THREE.Texture>>();

function regionColors(look: RenderLook) {
  return ORDER.map((name) => (name === "skin" ? null : look.regions[name as Exclude<typeof name, "skin">]));
}

const colorKey = (look: RenderLook) => JSON.stringify([look.body, look.skin, look.mannequin, regionColors(look), Boolean(look.shoes)]);
const normalKey = (look: RenderLook) => JSON.stringify([look.body, look.mannequin, regionColors(look).map(Boolean)]);
export const readySkin = (look: RenderLook) => colorReady.get(colorKey(look));
export const readyNormal = (look: RenderLook) => normalReady.get(normalKey(look));

// textura de culoare: pielea in nuanta aleasa, hainele peste ea, cu umbrele corpului pastrate
export function skinTexture(base: THREE.Texture, look: RenderLook) {
  const colors = regionColors(look);
  // cu pantofi, laba piciorului se ascunde (transparenta): altfel degetele, care se indoaie in mers, ar iesi prin pantof
  const key = colorKey(look);
  // cu pantofi, laba piciorului se ascunde (transparenta): altfel degetele, care se indoaie in mers, ar iesi prin pantof
  const hideFeet = Boolean(look.shoes);
  let p = colorCache.get(key);
  if (!p) {
    p = loadRegions(look.body).then((regions) => {
      const { canvas, ctx, pixels } = readPixels(base.image as CanvasImageSource);
      const d = pixels.data;
      const skin = hex(look.skin);
      const garments = colors.map((c) => (c ? hex(c) : null));
      // culoarea pielii de pe fata si maini (unde modelul nu are costum desenat), ca trunchiul si bratele sa fie la fel
      // (doar pixelii luminosi: sprancenele, buzele si colturile neumplute ale texturii ar intuneca media)
      const samples: [number, number, number, number][] = [];
      for (let y = 0; y < SIZE; y += 2)
        for (let x = 0; x < SIZE; x += 2) {
          if (regions[(y >> 1) * REGION_SIZE + (x >> 1)] !== 0) continue;
          const i = (y * SIZE + x) * 4;
          samples.push([d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15, d[i], d[i + 1], d[i + 2]]);
        }
      samples.sort((a, b) => b[0] - a[0]);
      const bright = samples.slice(Math.floor(samples.length * 0.1), Math.floor(samples.length * 0.5));
      const avg = (k: number) => bright.reduce((sum, p) => sum + p[k], 0) / Math.max(1, bright.length);
      const even = bright.length
        ? [0, 1, 2].map((c) => Math.min(255, (avg(c + 1) * skin[c]) / REF_SKIN[c]))
        : skin;
      // pielea obisnuita a fetei (fata de care se masoara umbrele) si nuanta aleasa, pe ea
      const avgFace = bright.length ? [avg(1), avg(2), avg(3)] : REF_SKIN;
      const faceTone = [0, 1, 2].map((c) => (avgFace[c] * skin[c]) / REF_SKIN[c]);
      for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
          const i = (y * SIZE + x) * 4;
          const region = regions[(y >> 1) * REGION_SIZE + (x >> 1)];
          if (hideFeet && region === 7) {
            d[i + 3] = 0;
            continue;
          }
          const garment = garments[region];
          const lum = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 175;
          if (garment) {
            // sub haina, corpul are culoarea hainei aproape uniforma: unde haina netezita intra putin in corp,
            // nu trebuie sa se vada desenul costumului de supererou de pe modelul de baza
            const shade = 0.82 + 0.08 * Math.min(1, lum);
            d[i] = garment[0] * shade;
            d[i + 1] = garment[1] * shade;
            d[i + 2] = garment[2] * shade;
          } else if (look.mannequin) {
            const shade = Math.min(1.1, 0.75 + 0.25 * lum);
            d[i] = skin[0] * shade;
            d[i + 1] = skin[1] * shade;
            d[i + 2] = skin[2] * shade;
          } else if (region > 0) {
            // pe trunchi si membre, modelul de baza are desenat un costum: pielea de acolo e uniforma, doar cu umbre fine
            const shade = 0.95 + 0.05 * Math.min(1, lum);
            d[i] = even[0] * shade;
            d[i + 1] = even[1] * shade;
            d[i + 2] = even[2] * shade;
          } else {
            // fata, mainile, gatul: desenul modelului (ochii, buzele, pistruii) ramane, dar umbrele mari pictate pe el
            // (sub barbie, pe maxilar) se inmoaie la jumatate: pe pielea inchisa ar iesi pete
            for (let c = 0; c < 3; c++) {
              const ratio = d[i + c] / Math.max(1, avgFace[c]);
              const soft = ratio < 1 ? 1 - (1 - ratio) * 0.5 : 1 + (ratio - 1) * 0.8;
              d[i + c] = Math.min(255, faceTone[c] * soft);
            }
          }
        }
      ctx.putImageData(pixels, 0, 0);
      return texture(canvas, true);
    });
    p.then((t) => colorReady.set(key, t)).catch(() => colorCache.delete(key));
    colorCache.set(key, p);
  }
  return p;
}

// relieful: sub haine dispar muschii, ramane o tesatura fina
export function normalTexture(base: THREE.Texture, look: RenderLook) {
  const key = normalKey(look);
  const covered = regionColors(look).map(Boolean);
  let p = normalCache.get(key);
  if (!p) {
    p = loadRegions(look.body).then((regions) => {
      const { canvas, ctx, pixels } = readPixels(base.image as CanvasImageSource);
      const d = pixels.data;
      for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
          const region = regions[(y >> 1) * REGION_SIZE + (x >> 1)];
          if (!covered[region] && !look.mannequin) continue;
          const i = (y * SIZE + x) * 4;
          // aproape plat, cu un pic din forma corpului (ca sa nu para pictat)
          d[i] = 128 + (d[i] - 128) * 0.25 + ((x * 7 + y * 13) % 5) - 2;
          d[i + 1] = 128 + (d[i + 1] - 128) * 0.25 + ((x * 11 + y * 3) % 5) - 2;
          d[i + 2] = 255;
        }
      ctx.putImageData(pixels, 0, 0);
      return texture(canvas, false);
    });
    p.then((t) => normalReady.set(key, t)).catch(() => normalCache.delete(key));
    normalCache.set(key, p);
  }
  return p;
}
