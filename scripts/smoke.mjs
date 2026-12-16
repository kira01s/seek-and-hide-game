// test rapid dupa fiecare schimbare: deschide paginile principale si intra intr-o runda, in Chrome fara fereastra
// npm run smoke                      (serverul trebuie sa mearga: npm run dev)
// SMOKE_URL=https://... npm run smoke (alt server)    CHROME=/cale/chrome (daca nu e in locul obisnuit)
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = (process.env.SMOKE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const CHROME =
  process.env.CHROME ??
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((p) => existsSync(p));
if (!CHROME) {
  console.error("Chrome not found. Set CHROME=/path/to/chrome");
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), "smoke-"));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--window-size=1280,800", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: "ignore" });

let targets = [];
for (let i = 0; i < 100 && !targets.length; i++) {
  try {
    targets = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter((t) => t.type === "page");
  } catch {}
  await sleep(200);
}
const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
let problems = [];
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && waiting.has(msg.id)) {
    waiting.get(msg.id)(msg.result);
    waiting.delete(msg.id);
  }
  if (msg.method === "Runtime.exceptionThrown") problems.push(msg.params.exceptionDetails.exception?.description?.split("\n")[0] ?? "exception");
  if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") problems.push(msg.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
};
const send = (method, params = {}) =>
  new Promise((r) => {
    const i = ++id;
    waiting.set(i, r);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }))?.result?.value;
await send("Runtime.enable");
await send("Page.enable");

// asteapta pana apare ceva in pagina (sau expira)
async function waitFor(expr, ms = 30000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await evaluate(expr)) return true;
    await sleep(400);
  }
  return false;
}

const results = [];
async function check(name, path, test, after, ms = 30000) {
  problems = [];
  await send("Page.navigate", { url: BASE + path });
  const ok = await waitFor(test, ms);
  if (ok && after) await after();
  // zgomotul obisnuit din dezvoltare nu conteaza
  const real = problems.filter((p) => !/Download the React DevTools|HMR|Fast Refresh|favicon|load texture blob:/i.test(p));
  results.push({ name, ok: ok && !real.length, why: !ok ? "page didn't load in time" : real[0] });
}

// textul paginii, fara majuscule (titlurile sunt UPPERCASE din CSS)
const has = (text) => `document.body.innerText.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})`;
const clickText = (text) => `(() => { const b = [...document.querySelectorAll("button,a")].find(e => e.textContent.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})); if (b) b.click(); return Boolean(b); })()`;

await check("Home page", "/", `document.querySelector("h1") !== null && ${has("FAQ")}`);
await check("Locations", "/play", has("Pick a place"));
await check("Role choice + co-op", "/play?loc=casa", has("Create room"));
// runda porneste abia dupa incarcare (prima data, compilarea shaderelor tine ~1 minut pe placile integrate) si dupa filme
// (fara cont le vezi de fiecare data): le sarim cu Esc, apoi apasam "Enter" din instructiuni
const startRound = `(() => {
  if (!document.querySelector("canvas") || /getting things ready|opening the door/i.test(document.body.innerText)) return false;
  const b = [...document.querySelectorAll("button")].find((e) => /^enter/i.test(e.textContent.trim()));
  if (b) { b.click(); return true; }
  window.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape", key: "Escape" }));
  return false;
})()`;
await check(
  "Hide round starts",
  "/play?loc=casa&rol=hide",
  startRound,
  async () => {
    await sleep(6000);
    const hud = await evaluate(`document.body.innerText`);
    if (!/E HIDE|hide|Tutorial/i.test(hud ?? "")) problems.push("round HUD didn't appear");
  },
  240000,
);
await check("Seek round loads", "/play?loc=scoala&rol=seek", `document.querySelector("canvas") !== null`);
for (const [name, path, text] of [
  ["What's new", "/whats-new", "What's new"],
  ["Credits", "/credits", "Who made this"],
  ["Privacy", "/privacy", "Privacy policy"],
  ["Terms", "/terms", "Terms of use"],
])
  await check(name, path, has(text));

ws.close();
chrome.kill();
await sleep(300);
try {
  rmSync(profile, { recursive: true, force: true });
} catch {}

let failed = 0;
for (const r of results) {
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok ? "" : `  →  ${r.why}`}`);
  if (!r.ok) failed++;
}
console.log(failed ? `\n${failed} of ${results.length} checks failed.` : `\nAll ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
