// Meshy Image to 3D: dintr-o imagine, un model 3D (GLB), descarcat local.
// Ruleaza pe calculator, nu in browser: cheia API ramane privata.
//
//   node scripts/meshy/image-to-3d.mjs <imagine.png> [folder]   porneste o sarcina noua si asteapta rezultatul
//   node scripts/meshy/image-to-3d.mjs --task <id> [folder]      reia o sarcina deja pornita (dupa o intrerupere)
//
// Cheia: din variabila MESHY_API_KEY, sau din randul MESHY_API_KEY=... din .env.local
// Documentatie: https://docs.meshy.ai/api/image-to-3d.md, https://docs.meshy.ai/api/errors.md
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";

const API = "https://api.meshy.ai/openapi/v1/image-to-3d";
// ce trimitem in plus fata de imagine: corpul cererii, asa cum a fost cerut
const BODY = { should_remesh: false };
// cat asteptam cel putin, de la crearea sarcinii (documentatia: macar 60 de minute)
const MAX_WAIT_MS = 60 * 60 * 1000;

function apiKey() {
  if (process.env.MESHY_API_KEY) return process.env.MESHY_API_KEY.trim();
  const env = resolve(process.cwd(), ".env.local");
  if (existsSync(env)) {
    const line = readFileSync(env, "utf8").split(/\r?\n/).find((l) => /^\s*MESHY_API_KEY\s*=/.test(l));
    const value = line?.split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "");
    if (value) return value;
  }
  console.error(
    [
      "MESHY_API_KEY nu e setat.",
      "Creeaza o cheie la https://www.meshy.ai/developers/keys si ruleaza randul MESHY_API_KEY pe care il arata tabul Python sau cURL al cheii noi",
      "(sau pune-l in .env.local: MESHY_API_KEY=...).",
      "Daca nu poti crea o cheie acolo, cere una administratorului echipei sau verifica daca planul tau include acces la API.",
    ].join("\n"),
  );
  process.exit(1);
}

const KEY = apiKey();
const headers = { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// un raspuns care nu e 2xx: mesajul de la Meshy, cu codul lui
async function failure(res) {
  let message = "";
  try {
    message = (await res.json()).message ?? "";
  } catch {
    // corpul nu e JSON
  }
  const hint = {
    400: "cererea e invalida (sau imaginea a fost respinsa)",
    401: "cheia lipseste, e gresita sau nu are acces la acest endpoint",
    402: "nu sunt destule credite in cont (pe planul Free, majoritatea cererilor primesc asta)",
    403: "cererea nu e permisa (planul nu include endpointul, filtru de IP, moderare)",
    404: "sarcina nu exista",
    422: "Meshy nu poate procesa imaginea",
    429: "prea multe cereri sau prea multe sarcini in lucru",
  }[res.status];
  return `HTTP ${res.status}${hint ? ` (${hint})` : ""}${message ? `: ${message}` : ""}`;
}

function dataUri(file) {
  const ext = extname(file).slice(1).toLowerCase();
  const mime = ext === "jpg" ? "jpeg" : ext;
  if (!["png", "jpeg", "webp"].includes(mime)) throw new Error("Imaginea trebuie sa fie PNG, JPG sau WebP.");
  const bytes = readFileSync(file);
  if (bytes.length > 20 * 1024 * 1024) throw new Error("Imaginea depaseste 20 MB.");
  return `data:image/${mime};base64,${bytes.toString("base64")}`;
}

// dupa un timeout sau o eroare 5xx la creare, sarcina poate exista totusi: o cautam printre cele mai noi,
// in loc sa trimitem din nou cererea (s-ar plati de doua ori)
async function findCreatedSince(since) {
  try {
    const res = await fetch(`${API}?sort_by=-created_at&page_size=5`, { headers });
    if (!res.ok) return null;
    const list = await res.json();
    const tasks = Array.isArray(list) ? list : list.result ?? [];
    return tasks.find((t) => t.created_at >= since - 5000)?.id ?? null;
  } catch {
    return null;
  }
}

async function create(image) {
  const since = Date.now();
  let res;
  try {
    res = await fetch(API, { method: "POST", headers, body: JSON.stringify({ image_url: dataUri(image), ...BODY }), signal: AbortSignal.timeout(120_000) });
  } catch (err) {
    const found = await findCreatedSince(since);
    if (found) return found;
    throw new Error(`Cererea nu a primit raspuns (${err.message}). Nu o retrimit automat: verifica sarcinile din cont inainte de a incerca din nou.`);
  }
  if (res.status >= 500) {
    const found = await findCreatedSince(since);
    if (found) return found;
  }
  // 4xx: nu s-a creat nicio sarcina
  if (!res.ok) throw new Error(`Sarcina nu a fost creata: ${await failure(res)}`);
  return (await res.json()).result;
}

async function wait(id, log) {
  let createdAt = null;
  let lastLine = "";
  for (;;) {
    let delay = 5000;
    try {
      const res = await fetch(`${API}/${id}`, { headers, signal: AbortSignal.timeout(30_000) });
      const retry = Number(res.headers.get("retry-after"));
      if (retry > 0) delay = retry * 1000;
      if (res.ok) {
        const task = await res.json();
        createdAt ??= task.created_at;
        writeFileSync(log, JSON.stringify(task, null, 2));
        const line = `${task.status} ${task.progress ?? 0}%${task.status === "PENDING" && task.preceding_tasks ? ` (in fata: ${task.preceding_tasks})` : ""}`;
        if (line !== lastLine) console.log(`  ${new Date().toLocaleTimeString()}  ${line}`);
        lastLine = line;
        if (task.status === "SUCCEEDED") return task;
        if (task.status === "FAILED" || task.status === "CANCELED") {
          const why = task.task_error?.message ?? JSON.stringify(task.task_error ?? {});
          throw new Error(`Sarcina ${id} s-a terminat cu ${task.status}: ${why}${task.status === "FAILED" ? " (creditele se returneaza)" : ""}`);
        }
      } else if (res.status === 404 || res.status === 401 || res.status === 403) {
        throw new Error(`Nu pot citi sarcina ${id}: ${await failure(res)}`);
      }
      // 429 sau 5xx: nu inseamna ca sarcina a esuat; incercam din nou la urmatoarea verificare
    } catch (err) {
      if (err.name !== "TimeoutError" && !/fetch failed/i.test(err.message)) throw err;
    }
    if (createdAt && Date.now() - createdAt > MAX_WAIT_MS) throw new Error(`Sarcina ${id} nu s-a terminat in 60 de minute. Reia mai tarziu cu --task ${id}.`);
    await sleep(delay);
  }
}

async function download(task, folder) {
  const url = task.model_urls?.glb;
  if (!url) throw new Error(`Sarcina ${task.id} nu are model GLB (formate primite: ${Object.keys(task.model_urls ?? {}).join(", ") || "niciunul"}).`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Descarcarea modelului a esuat: HTTP ${res.status}`);
  const file = join(folder, "model.glb");
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  if (task.thumbnail_url) {
    const thumb = await fetch(task.thumbnail_url);
    if (thumb.ok) writeFileSync(join(folder, "preview.png"), Buffer.from(await thumb.arrayBuffer()));
  }
  return file;
}

async function main() {
  const args = process.argv.slice(2);
  const resume = args[0] === "--task";
  const input = resume ? args[1] : args[0];
  if (!input) {
    console.error("Folosire: node scripts/meshy/image-to-3d.mjs <imagine.png> [folder]   sau   --task <id> [folder]");
    process.exit(1);
  }
  const folder = resolve(args[resume ? 2 : 1] ?? join("D:/dev/seek-assets", resume ? input : basename(input, extname(input))));
  mkdirSync(folder, { recursive: true });
  const log = join(folder, "task.json");

  const id = resume ? input : await create(resolve(input));
  // ID-ul se pastreaza: daca scriptul e oprit, sarcina se reia cu --task, fara sa se plateasca din nou
  console.log(`Sarcina: ${id}  (reluare: node scripts/meshy/image-to-3d.mjs --task ${id} "${folder}")`);
  writeFileSync(join(folder, "task-id.txt"), id + "\n");
  const task = await wait(id, log);
  const file = await download(task, folder);
  console.log(`Gata: ${file}${task.consumed_credits != null ? `  (credite: ${task.consumed_credits})` : ""}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
