// Micsoreaza un model GLB generat de Meshy (o singura piesa, cu textura), ca sa mearga intr-un joc in browser:
// simplifica plasa (pastrand cusaturile texturii) si micsoreaza textura.
//
//   node scripts/meshy/simplify.mjs <intrare.glb> <iesire.glb> [triunghiuri=25000] [textura=1024]
//
// Foloseste meshoptimizer si sharp, care sunt deja in node_modules.
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const [input, output, trisArg = "25000", texArg = "1024"] = process.argv.slice(2);
if (!input || !output) {
  console.error("Folosire: node scripts/meshy/simplify.mjs <intrare.glb> <iesire.glb> [triunghiuri] [textura]");
  process.exit(1);
}
const TARGET_TRIS = Number(trisArg);
const TEX = Number(texArg);

// ---- citire GLB: antetul, apoi bucata JSON si bucata binara ----
const glb = readFileSync(input);
const jsonLen = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jsonLen).toString());
const binStart = 20 + jsonLen + 8;
const bin = glb.subarray(binStart, binStart + glb.readUInt32LE(20 + jsonLen));

const view = (i) => {
  const v = gltf.bufferViews[i];
  return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength);
};
function accessor(i) {
  const a = gltf.accessors[i];
  const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = view(a.bufferView).subarray(a.byteOffset ?? 0);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const Ctor = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType];
  return new Ctor(copy.buffer, 0, a.count * size);
}

if (gltf.meshes.length !== 1 || gltf.meshes[0].primitives.length !== 1) throw new Error("Scriptul stie doar modele cu o singura piesa.");
const prim = gltf.meshes[0].primitives[0];
const pos = accessor(prim.attributes.POSITION);
const nrm = prim.attributes.NORMAL != null ? accessor(prim.attributes.NORMAL) : null;
const uv = prim.attributes.TEXCOORD_0 != null ? accessor(prim.attributes.TEXCOORD_0) : null;
const idx = Uint32Array.from(accessor(prim.indices));
const vertexCount = pos.length / 3;
console.log(`intrare: ${vertexCount} varfuri, ${idx.length / 3} triunghiuri`);

// ---- simplificare: cu coordonatele de textura ca atribute, ca sa nu se rupa textura pe cusaturi ----
await MeshoptSimplifier.ready;
let simplified;
if (uv) {
  const attrs = new Float32Array(vertexCount * 2);
  attrs.set(uv);
  // cusaturile texturii raman pe loc (LockBorder): altfel fata se rupe si se intinde
  [simplified] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, attrs, 2, [4, 4], null, TARGET_TRIS * 3, 0.05, ["LockBorder"]);
} else {
  [simplified] = MeshoptSimplifier.simplify(idx, pos, 3, TARGET_TRIS * 3, 0.05, []);
}

// ---- pastram doar varfurile folosite ----
const remap = new Int32Array(vertexCount).fill(-1);
let n = 0;
for (const i of simplified) if (remap[i] < 0) remap[i] = n++;
const outIdx = new Uint32Array(simplified.length);
simplified.forEach((i, k) => (outIdx[k] = remap[i]));
const pick = (src, size) => {
  if (!src) return null;
  const out = new Float32Array(n * size);
  for (let i = 0; i < vertexCount; i++) if (remap[i] >= 0) for (let c = 0; c < size; c++) out[remap[i] * size + c] = src[i * size + c];
  return out;
};
const outPos = pick(pos, 3);
const outNrm = pick(nrm, 3);
const outUv = pick(uv, 2);
console.log(`iesire: ${n} varfuri, ${outIdx.length / 3} triunghiuri`);

// ---- textura: micsorata, JPEG ----
let image = null;
const imgIndex = gltf.textures?.[gltf.materials?.[0]?.pbrMetallicRoughness?.baseColorTexture?.index]?.source;
if (imgIndex != null) {
  const src = view(gltf.images[imgIndex].bufferView);
  image = await sharp(src).resize(TEX, TEX, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
}

// ---- scriere GLB ----
const chunks = [];
const views = [];
let offset = 0;
function addView(data, target) {
  const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  const pad = (4 - (bytes.length % 4)) % 4;
  views.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, ...(target ? { target } : {}) });
  chunks.push(bytes, Buffer.alloc(pad));
  offset += bytes.length + pad;
  return views.length - 1;
}
const accessors = [];
const bounds = (a, size) => {
  const min = Array(size).fill(Infinity);
  const max = Array(size).fill(-Infinity);
  for (let i = 0; i < a.length; i += size)
    for (let c = 0; c < size; c++) {
      min[c] = Math.min(min[c], a[i + c]);
      max[c] = Math.max(max[c], a[i + c]);
    }
  return { min, max };
};
const small = n < 65536;
const indexData = small ? Uint16Array.from(outIdx) : outIdx;
accessors.push({ bufferView: addView(indexData, 34963), componentType: small ? 5123 : 5125, count: outIdx.length, type: "SCALAR" });
const attributes = {};
attributes.POSITION = accessors.push({ bufferView: addView(outPos, 34962), componentType: 5126, count: n, type: "VEC3", ...bounds(outPos, 3) }) - 1;
if (outNrm) attributes.NORMAL = accessors.push({ bufferView: addView(outNrm, 34962), componentType: 5126, count: n, type: "VEC3" }) - 1;
if (outUv) attributes.TEXCOORD_0 = accessors.push({ bufferView: addView(outUv, 34962), componentType: 5126, count: n, type: "VEC2" }) - 1;
const out = {
  asset: { version: "2.0", generator: "seek-and-hide simplify.mjs" },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0, name: "model" }],
  meshes: [{ primitives: [{ attributes, indices: 0, material: 0, mode: 4 }] }],
  materials: [gltf.materials?.[0] ?? { pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.8 } }],
  accessors,
  bufferViews: views,
  buffers: [{ byteLength: 0 }],
};
if (image) {
  out.images = [{ bufferView: addView(new Uint8Array(image), null), mimeType: "image/jpeg" }];
  out.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }];
  out.textures = [{ sampler: 0, source: 0 }];
  out.materials[0] = { ...out.materials[0], pbrMetallicRoughness: { ...out.materials[0].pbrMetallicRoughness, baseColorTexture: { index: 0 } } };
}
const binary = Buffer.concat(chunks);
out.buffers[0].byteLength = binary.length;
let json = Buffer.from(JSON.stringify(out));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + json.length + 8 + binary.length, 8);
const chunkHead = (len, type) => {
  const h = Buffer.alloc(8);
  h.writeUInt32LE(len, 0);
  h.writeUInt32LE(type, 4);
  return h;
};
writeFileSync(output, Buffer.concat([header, chunkHead(json.length, 0x4e4f534a), json, chunkHead(binary.length, 0x004e4942), binary]));
console.log(`scris: ${output} (${(12 + 16 + json.length + binary.length) / 1e6} MB)`);
