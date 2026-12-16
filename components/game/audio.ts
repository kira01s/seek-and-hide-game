// sunetele jocului, generate din Web Audio: fara fisiere, doar zgomot si oscilatoare
// pozitia (x, z) e in metri din hol; se aude stanga/dreapta fata de unde stai si incotro te uiti
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

// urechile tale: unde esti si incotro te uiti (actualizat din bucla jucatorului)
const listener = { x: 0, z: 4.5, yaw: 0 };

export function setListener(x: number, z: number, yaw: number) {
  listener.x = x;
  listener.z = z;
  listener.yaw = yaw;
}

// browserele pornesc sunetul doar dupa un gest al utilizatorului (click pe "Aprinde lanterna")
export function unlockAudio() {
  if (typeof window === "undefined") return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
}

// ---- volumele din setari: tot, muzica, efecte, voci ----
type Buses = { master: GainNode; music: GainNode; sfx: GainNode; voice: GainNode; echo: ConvolverNode; echoIn: GainNode };
let buses: Buses | null = null;
const levels = { master: 0.9, music: 0.8, sfx: 1, voice: 1 };

// raspunsul unei camere: zgomot care se stinge in ~2 secunde (ecoul holurilor goale)
function impulse(c: AudioContext) {
  const len = Math.floor(c.sampleRate * 2.2);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  return buf;
}

function bus(c: AudioContext): Buses {
  if (buses) return buses;
  const master = c.createGain();
  master.connect(c.destination);
  const mk = (v: number) => {
    const g = c.createGain();
    g.gain.value = v;
    g.connect(master);
    return g;
  };
  const echo = c.createConvolver();
  echo.buffer = impulse(c);
  const echoIn = c.createGain();
  echoIn.gain.value = 0.3;
  const sfx = mk(levels.sfx);
  echoIn.connect(echo).connect(sfx);
  buses = { master, music: mk(levels.music), sfx, voice: mk(levels.voice), echo, echoIn };
  master.gain.value = levels.master;
  return buses;
}
const sfxOut = (c: AudioContext) => bus(c).sfx;
const musicOut = (c: AudioContext) => bus(c).music;
// vocile prietenilor (chatul de proximitate) trec prin acelasi volum principal
export function voiceOut() {
  if (!ctx) return null;
  return { ctx, out: bus(ctx).voice };
}
export function audioContext() {
  unlockAudio();
  return ctx;
}

export function setVolumes(v: { master: number; music: number; sfx: number; voice: number }) {
  Object.assign(levels, v);
  if (!buses || !ctx) return;
  const now = ctx.currentTime;
  buses.master.gain.setTargetAtTime(v.master, now, 0.05);
  buses.music.gain.setTargetAtTime(v.music, now, 0.05);
  buses.sfx.gain.setTargetAtTime(v.sfx, now, 0.05);
  buses.voice.gain.setTargetAtTime(v.voice, now, 0.05);
}

// cat ecou are camera in care esti (0 afara, 1 sala mare goala)
let echoLevel = 0.3;
export function setRoomEcho(size: number) {
  echoLevel = size;
}

// sunetul de dupa perete se aude infundat: cine stie ce e intre tine si sursa
let blocked: ((ax: number, az: number, bx: number, bz: number) => boolean) | null = null;
export function setOcclusion(test: typeof blocked) {
  blocked = test;
}

// subtitrarile sunetelor (accesibilitate): cine asculta primeste "Pași · stânga"
type CaptionFn = (text: string, side: "left" | "right" | "ahead" | "behind" | null, loud: number) => void;
let captionSink: CaptionFn | null = null;
export function onCaption(fn: CaptionFn | null) {
  captionSink = fn;
}
function caption(text: string, x: number | null, z: number | null, loudness: number) {
  if (!captionSink) return;
  if (x === null || z === null) return captionSink(text, null, loudness);
  const dx = x - listener.x;
  const dz = z - listener.z;
  const distance = Math.hypot(dx, dz);
  const heard = (loudness * 4) / Math.max(2, distance);
  if (heard < 0.05) return;
  if (distance < 1.2) return captionSink(text, null, heard);
  const right = dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw);
  const ahead = -dx * Math.sin(listener.yaw) - dz * Math.cos(listener.yaw);
  const side = Math.abs(right) > Math.abs(ahead) ? (right > 0 ? "right" : "left") : ahead > 0 ? "ahead" : "behind";
  captionSink(text, side, heard);
}
type Spatial = (x: number, z: number, loudness?: number) => void;
const cap = (text: string, fn: Spatial, base: number): Spatial => (x, z, loudness = base) => {
  caption(text, x, z, loudness);
  fn(x, z, loudness);
};

function noiseBuffer(c: AudioContext) {
  if (noise) return noise;
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

const finite = (v: number, or = 0) => (Number.isFinite(v) ? v : or);

// panoramare si volum dupa unde e sunetul fata de camera
function place(c: AudioContext, x: number, z: number, loudness: number) {
  // o pozitie stricata (NaN) nu trebuie sa opreasca bucla jocului: sunetul se aude atunci chiar langa tine
  if (!Number.isFinite(x) || !Number.isFinite(z)) {
    x = listener.x;
    z = listener.z;
  }
  if (!Number.isFinite(loudness)) loudness = 0;
  const dx = x - listener.x;
  const dz = z - listener.z;
  const distance = Math.hypot(dx, dz);
  // unde e sunetul fata de tine: dreapta / in fata (ascultatorul browserului sta in origine, cu fata spre -z)
  const right = dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw);
  const ahead = -dx * Math.sin(listener.yaw) - dz * Math.cos(listener.yaw);
  // HRTF: la casti se aude si daca vine din fata sau din spate, nu doar stanga-dreapta;
  // volumul dupa distanta il calculam noi, deci pannerul nu mai atenueaza nimic
  const pan = c.createPanner();
  pan.panningModel = "HRTF";
  pan.distanceModel = "linear";
  pan.rolloffFactor = 0;
  const k = 1 / Math.max(1, distance);
  pan.positionX.value = finite(right * k);
  pan.positionY.value = 0;
  pan.positionZ.value = distance < 0.3 ? -0.3 : finite(-ahead * k, -0.3);
  const gain = c.createGain();
  // prin perete: mai incet si fara frecvente inalte
  const muffled = blocked !== null && distance > 1 && blocked(listener.x, listener.z, x, z);
  gain.gain.value = finite(Math.min(1, (loudness * 4) / Math.max(2, distance)) * (muffled ? 0.55 : 1));
  const tone = c.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = muffled ? 650 : 18000;
  gain.connect(tone).connect(pan).connect(sfxOut(c));
  // ecoul camerei: mai mult de departe si in sali mari
  const send = c.createGain();
  send.gain.value = finite(echoLevel * Math.min(1, 0.25 + distance / 12) * 0.6);
  tone.connect(send).connect(bus(c).echoIn);
  return gain;
}

function envelope(c: AudioContext, peak: number, attack: number, decay: number) {
  const g = c.createGain();
  const t = c.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return g;
}

// podeaua care scartaie: cineva s-a mutat
function creakRaw(x: number, z: number, loudness = 0.5) {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const out = place(c, x, z, loudness);

  const osc = c.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(70 + Math.random() * 30, t);
  osc.frequency.linearRampToValueAtTime(120 + Math.random() * 60, t + 0.45);
  // tremurul lemnului
  const wobble = c.createOscillator();
  wobble.frequency.value = 22 + Math.random() * 10;
  const wobbleDepth = c.createGain();
  wobbleDepth.gain.value = 18;
  wobble.connect(wobbleDepth).connect(osc.frequency);

  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.setValueAtTime(500, t);
  band.frequency.linearRampToValueAtTime(900, t + 0.45);
  band.Q.value = 6;

  const env = envelope(c, 0.5, 0.05, 0.5);
  osc.connect(band).connect(env).connect(out);
  osc.start(t);
  wobble.start(t);
  osc.stop(t + 0.6);
  wobble.stop(t + 0.6);
}

// o usa, un capac, un pas apasat
function thudRaw(x: number, z: number, loudness = 0.5) {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime(90, t);
  osc.frequency.exponentialRampToValueAtTime(40, t + 0.25);
  const env = envelope(c, 0.8, 0.01, 0.3);
  osc.connect(env).connect(place(c, x, z, loudness));
  osc.start(t);
  osc.stop(t + 0.35);
}

// cineva a fost prins
export function sting() {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const env = envelope(c, 0.35, 0.02, 1.6);
  env.connect(sfxOut(c));
  for (const f of [55, 58.3, 110.6]) {
    const osc = c.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = f;
    const low = c.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.setValueAtTime(2400, t);
    low.frequency.exponentialRampToValueAtTime(200, t + 1.5);
    osc.connect(low).connect(env);
    osc.start(t);
    osc.stop(t + 1.7);
  }
  const hiss = c.createBufferSource();
  hiss.buffer = noiseBuffer(c);
  const high = c.createBiquadFilter();
  high.type = "highpass";
  high.frequency.value = 3000;
  const hissEnv = envelope(c, 0.15, 0.02, 0.8);
  hiss.connect(high).connect(hissEnv).connect(sfxOut(c));
  hiss.start(t);
  hiss.stop(t + 0.9);
}

// inima ta, cand lumina e pe tine
export function heartbeat() {
  if (!ctx) return;
  const c = ctx;
  for (const delay of [0, 0.22]) {
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    osc.frequency.setValueAtTime(60, t);
    osc.frequency.exponentialRampToValueAtTime(35, t + 0.15);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(delay ? 0.5 : 0.7, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(g).connect(sfxOut(c));
    osc.start(t);
    osc.stop(t + 0.25);
  }
}

// ai ramas fara aer
export function gasp() {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.setValueAtTime(900, t);
  band.frequency.linearRampToValueAtTime(1600, t + 0.35);
  band.Q.value = 1.2;
  const env = envelope(c, 0.5, 0.04, 0.4);
  src.connect(band).connect(env).connect(sfxOut(c));
  src.start(t);
  src.stop(t + 0.5);
}

// zgomot filtrat, scurt: frunze, apa, panza
function burst(x: number, z: number, loudness: number, type: BiquadFilterType, from: number, to: number, length: number) {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + length);
  filter.Q.value = 0.8;
  const env = envelope(c, 0.6, 0.02, length);
  src.connect(filter).connect(env).connect(place(c, x, z, loudness));
  src.start(t);
  src.stop(t + length + 0.1);
}

// frunze, o perdea, o patura
function rustleRaw(x: number, z: number, loudness = 0.4) {
  burst(x, z, loudness, "highpass", 2500, 4500, 0.35);
}

// cineva intra in apa sau iese dupa aer
function splashRaw(x: number, z: number, loudness = 0.6) {
  burst(x, z, loudness, "lowpass", 2400, 300, 0.7);
}

// usa unui dulap de metal
function clankRaw(x: number, z: number, loudness = 0.5) {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const out = place(c, x, z, loudness);
  for (const f of [420, 663, 1130]) {
    const osc = c.createOscillator();
    osc.type = "square";
    osc.frequency.value = f + Math.random() * 20;
    const env = envelope(c, 0.18, 0.005, 0.4);
    osc.connect(env).connect(out);
    osc.start(t);
    osc.stop(t + 0.45);
  }
}

// cioburi sub talpa
function crackRaw(x: number, z: number, loudness = 0.6) {
  burst(x, z, loudness, "highpass", 3500, 7000, 0.18);
  burst(x, z, loudness * 0.7, "bandpass", 2200, 5000, 0.3);
}

// crengi care trosnesc
function snapRaw(x: number, z: number, loudness = 0.6) {
  burst(x, z, loudness, "bandpass", 900, 2600, 0.08);
  burst(x, z, loudness * 0.6, "bandpass", 1400, 3200, 0.12);
}

// usa de la intrare, descuiata cu greu
function unlockRaw(x: number, z: number, loudness = 0.7) {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const out = place(c, x, z, loudness);
  for (const [f, d] of [[1800, 0], [1200, 0.12], [2400, 0.26]]) {
    const osc = c.createOscillator();
    osc.type = "square";
    osc.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t + d);
    g.gain.exponentialRampToValueAtTime(0.25, t + d + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.06);
    osc.connect(g).connect(out);
    osc.start(t + d);
    osc.stop(t + d + 0.08);
  }
}

// inima: cu cat e mai aproape, cu atat bate mai tare
export function heartbeatAt(volume: number) {
  if (!ctx) return;
  const c = ctx;
  for (const delay of [0, 0.22]) {
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    osc.frequency.setValueAtTime(60, t);
    osc.frequency.exponentialRampToValueAtTime(35, t + 0.15);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, (delay ? 0.5 : 0.7) * volume), t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(g).connect(sfxOut(c));
    osc.start(t);
    osc.stop(t + 0.25);
  }
}

// zumzetul vanatorii: doua tonuri joase care se bat intre ele, pana se opreste
let drone: { stop: () => void } | null = null;
export function huntDrone(on: boolean) {
  if (on && !drone) caption("Ominous droning", null, null, 1);
  if (!on) {
    drone?.stop();
    drone = null;
    return;
  }
  if (!ctx || drone) return;
  const c = ctx;
  const t = c.currentTime;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.18, t + 1.2);
  gain.connect(musicOut(c));
  const oscs = [41, 43.5, 82.4].map((f) => {
    const o = c.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = f;
    const low = c.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 260;
    o.connect(low).connect(gain);
    o.start(t);
    return o;
  });
  drone = {
    stop: () => {
      const now = c.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
      for (const o of oscs) o.stop(now + 1.6);
    },
  };
}

// bipul detectorului de miscare: mai sus cand e mai aproape
export function beep(closeness: number) {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = "sine";
  osc.frequency.value = 700 + closeness * 900;
  const g = envelope(c, 0.12, 0.005, 0.12);
  osc.connect(g).connect(sfxOut(c));
  osc.start(t);
  osc.stop(t + 0.15);
}

// respiratia grea a Paznicului: un hârâit lung, inspir si expir
function breatheRaw(x: number, z: number, loudness = 0.35) {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  for (const [delay, from, to, len] of [
    [0, 380, 620, 0.9],
    [1.1, 520, 300, 1.3],
  ]) {
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c);
    src.loop = true;
    const band = c.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 3;
    band.frequency.setValueAtTime(from, t + delay);
    band.frequency.linearRampToValueAtTime(to, t + delay + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t + delay);
    g.gain.exponentialRampToValueAtTime(0.5, t + delay + len * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + delay + len);
    src.connect(band).connect(g).connect(place(c, x, z, loudness));
    src.start(t + delay);
    src.stop(t + delay + len + 0.05);
  }
}

// cioara speriata: doua croncanituri aspre
function cawRaw(x: number, z: number, loudness = 0.8) {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const out = place(c, x, z, loudness);
  for (const d of [0, 0.32]) {
    const osc = c.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(820, t + d);
    osc.frequency.exponentialRampToValueAtTime(430, t + d + 0.22);
    const band = c.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1400;
    band.Q.value = 2;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t + d);
    g.gain.exponentialRampToValueAtTime(0.4, t + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.25);
    osc.connect(band).connect(g).connect(out);
    osc.start(t + d);
    osc.stop(t + d + 0.3);
  }
}

// senzorul de miscare: bipuri ascutite, repetate
function alarmRaw(x: number, z: number, loudness = 0.8) {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const out = place(c, x, z, loudness);
  for (let i = 0; i < 6; i++) {
    const osc = c.createOscillator();
    osc.type = "square";
    osc.frequency.value = i % 2 ? 1560 : 1980;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t + i * 0.16);
    g.gain.exponentialRampToValueAtTime(0.18, t + i * 0.16 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.16 + 0.13);
    osc.connect(g).connect(out);
    osc.start(t + i * 0.16);
    osc.stop(t + i * 0.16 + 0.15);
  }
}

// o vaza care cade si se sparge
function shatterRaw(x: number, z: number, loudness = 0.9) {
  burst(x, z, loudness * 0.6, "lowpass", 600, 120, 0.12);
  setTimeout(() => crack(x, z, loudness), 90);
}

// capcana pentru urs: falcile de fier se inchid
function snapTrapRaw(x: number, z: number, loudness = 1) {
  clank(x, z, loudness);
  burst(x, z, loudness, "bandpass", 300, 120, 0.25);
}

// te tarasti prin ventilatie: tabla care se indoaie sub tine
function crawlRaw(x: number, z: number, loudness = 0.3) {
  for (let i = 0; i < 4; i++) setTimeout(() => burst(x, z, loudness, "bandpass", 500, 240, 0.3), i * 320);
}

// pastilele zornaie in cutie
function rattleRaw(x: number, z: number, loudness = 0.3) {
  for (let i = 0; i < 3; i++) setTimeout(() => burst(x, z, loudness, "highpass", 5000, 8000, 0.05), i * 70);
}

// tipi: nervii au cedat (se aude departe)
function screamRaw(x: number, z: number, loudness = 1) {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(520, t);
  osc.frequency.linearRampToValueAtTime(880, t + 0.25);
  osc.frequency.linearRampToValueAtTime(610, t + 0.9);
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 1200;
  band.Q.value = 1.5;
  const env = envelope(c, 0.5, 0.05, 0.9);
  osc.connect(band).connect(env).connect(place(c, x, z, loudness));
  osc.start(t);
  osc.stop(t + 1);
}

// psihoza: o soapta de nicaieri, langa ureche
function whisperRaw(x: number, z: number, loudness = 0.4) {
  burst(x, z, loudness, "bandpass", 3000, 1800, 0.6);
  setTimeout(() => burst(x, z, loudness * 0.8, "bandpass", 2400, 3600, 0.5), 450);
}

// fundalul introducerii: vant jos care respira si un ton grav, ca la inceputul unui film
let bed: { stop: () => void } | null = null;
export function ambience(on: boolean) {
  if (!on) {
    bed?.stop();
    bed = null;
    return;
  }
  if (!ctx || bed) return;
  const c = ctx;
  const t = c.currentTime;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.5, t + 2);
  gain.connect(musicOut(c));

  const wind = c.createBufferSource();
  wind.buffer = noiseBuffer(c);
  wind.loop = true;
  const low = c.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 420;
  // filtrul se deschide si se inchide incet: vantul vine in rafale
  const gust = c.createOscillator();
  gust.frequency.value = 0.08;
  const gustDepth = c.createGain();
  gustDepth.gain.value = 220;
  gust.connect(gustDepth).connect(low.frequency);
  const windGain = c.createGain();
  windGain.gain.value = 0.12;
  wind.connect(low).connect(windGain).connect(gain);

  const tone = c.createOscillator();
  tone.type = "sine";
  tone.frequency.value = 49;
  const toneGain = c.createGain();
  toneGain.gain.value = 0.08;
  tone.connect(toneGain).connect(gain);

  for (const node of [wind, gust, tone]) node.start(t);
  bed = {
    stop: () => {
      const now = c.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      for (const node of [wind, gust, tone]) node.stop(now + 1.3);
    },
  };
}

// ---- muzica Paznicului (ca la Jaws): doua note joase, pe rand, tot mai repede cu cat e mai aproape ----
let theme: { gain: GainNode; timer: number; next: number; beat: number; level: number } | null = null;

// o coarda ciupita, grava; pe accent, si un tipat ascutit de vioara
function pluck(c: AudioContext, out: AudioNode, t: number, freq: number, accent: boolean) {
  const osc = c.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.value = freq;
  const low = c.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 520;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.9, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
  osc.connect(low).connect(g).connect(out);
  osc.start(t);
  osc.stop(t + 0.3);
  if (!accent) return;
  const hi = c.createOscillator();
  hi.type = "sawtooth";
  hi.frequency.setValueAtTime(1320, t);
  hi.frequency.exponentialRampToValueAtTime(1180, t + 0.18);
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 1500;
  band.Q.value = 4;
  const hg = c.createGain();
  hg.gain.setValueAtTime(0.0001, t);
  hg.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
  hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  hi.connect(band).connect(hg).connect(out);
  hi.start(t);
  hi.stop(t + 0.22);
}

// level: 0 (departe, liniste) .. 1 (chiar langa tine)
export function stalkerTheme(level: number) {
  if (!ctx) return;
  const c = ctx;
  if (!theme) {
    if (level <= 0.02) return;
    const gain = c.createGain();
    gain.gain.value = 0.0001;
    gain.connect(musicOut(c));
    const th = { gain, timer: 0, next: c.currentTime + 0.05, beat: 0, level };
    th.timer = window.setInterval(() => {
      const now = c.currentTime;
      if (th.next < now) th.next = now + 0.02;
      while (th.next < now + 0.2) {
        if (th.level > 0.02) pluck(c, th.gain, th.next, th.beat % 2 ? 87.3 : 82.4, th.beat % 8 === 0 && th.level > 0.55);
        th.beat++;
        th.next += 0.8 - 0.5 * th.level;
      }
    }, 50);
    theme = th;
  }
  theme.level = level;
  const now = c.currentTime;
  theme.gain.gain.cancelScheduledValues(now);
  theme.gain.gain.setTargetAtTime(Math.max(0.0001, level * 0.32), now, 0.5);
}
export function stopStalkerTheme() {
  if (!theme || !ctx) return;
  window.clearInterval(theme.timer);
  theme.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
  theme = null;
}

// telefonul: tonurile tastelor (DTMF), apoi tonul de apel
export function dial() {
  caption("Phone dialing", null, null, 1);
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const keys: [number, number][] = [
    [941, 1336],
    [697, 1209],
    [697, 1209],
  ];
  keys.forEach(([lo, hi], i) => {
    for (const f of [lo, hi]) {
      const o = c.createOscillator();
      o.frequency.value = f;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t + i * 0.35);
      g.gain.exponentialRampToValueAtTime(0.08, t + i * 0.35 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.35 + 0.2);
      o.connect(g).connect(sfxOut(c));
      o.start(t + i * 0.35);
      o.stop(t + i * 0.35 + 0.22);
    }
  });
  for (let r = 0; r < 2; r++) {
    const start = t + 1.3 + r * 1.6;
    for (const f of [440, 480]) {
      const o = c.createOscillator();
      o.frequency.value = f;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(0.05, start + 0.02);
      g.gain.setValueAtTime(0.05, start + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.85);
      o.connect(g).connect(sfxOut(c));
      o.start(start);
      o.stop(start + 0.9);
    }
  }
}

// vocea din receptor: silabe scurte, pitigaiate prin banda ingusta a telefonului (nu se intelege, se aude ca vorbeste cineva)
export function phoneVoice(seconds: number) {
  caption("Voice on the phone", null, null, 1);
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 1400;
  band.Q.value = 1.2;
  const g = c.createGain();
  g.gain.value = 0.0001;
  const o = c.createOscillator();
  o.type = "sawtooth";
  let at = t + 0.05;
  while (at < t + seconds) {
    const len = 0.08 + Math.random() * 0.14;
    o.frequency.setValueAtTime(150 + Math.random() * 70, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.05, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    at += len + (Math.random() < 0.15 ? 0.25 : 0.03);
  }
  o.connect(band).connect(g).connect(sfxOut(c));
  o.start(t);
  o.stop(t + seconds + 0.2);
}

// sirena politiei, de afara: urca si coboara
export function siren() {
  caption("Police siren", null, null, 1);
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.type = "square";
  for (let i = 0; i < 8; i++) {
    o.frequency.setValueAtTime(i % 2 ? 960 : 640, t + i * 0.55);
    o.frequency.linearRampToValueAtTime(i % 2 ? 640 : 960, t + (i + 1) * 0.55);
  }
  const low = c.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 1800;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + 1.5);
  g.gain.setValueAtTime(0.12, t + 3.8);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 4.4);
  o.connect(low).connect(g).connect(sfxOut(c));
  o.start(t);
  o.stop(t + 4.5);
}

// masina politiei care trage pe dreapta: motorul care coboara, apoi franele, scurt (stop: secunda la care opreste)
export function carArrive(stop = 3) {
  caption("Car pulling up", null, null, 1);
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(95, t);
  o.frequency.exponentialRampToValueAtTime(42, t + stop);
  const low = c.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 320;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.16, t + 0.8);
  g.gain.setValueAtTime(0.16, t + stop - 0.4);
  g.gain.exponentialRampToValueAtTime(0.03, t + stop + 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + stop + 2.2);
  o.connect(low).connect(g).connect(sfxOut(c));
  o.start(t);
  o.stop(t + stop + 2.3);
  // franele: un scartait subtire, pe pietris
  const b = c.createOscillator();
  b.type = "triangle";
  b.frequency.setValueAtTime(2300, t + stop - 0.7);
  b.frequency.linearRampToValueAtTime(1700, t + stop);
  const bg = c.createGain();
  bg.gain.setValueAtTime(0.0001, t);
  bg.gain.setValueAtTime(0.0001, t + stop - 0.7);
  bg.gain.exponentialRampToValueAtTime(0.025, t + stop - 0.55);
  bg.gain.exponentialRampToValueAtTime(0.0001, t + stop);
  b.connect(bg).connect(sfxOut(c));
  b.start(t);
  b.stop(t + stop + 0.1);
}

// Emily: chicotul unei fetite, cateva note scurte care coboara
function giggleRaw(x: number, z: number, loudness = 0.4) {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const out = place(c, x, z, loudness);
  for (let i = 0; i < 5; i++) {
    const at = t + i * 0.13;
    const o = c.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(1150 - i * 60, at);
    o.frequency.exponentialRampToValueAtTime(820 - i * 50, at + 0.09);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.3, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.1);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + 0.12);
  }
}

// Walter: numara in soapta, silabe joase, la rand
function mutterRaw(x: number, z: number, loudness = 0.4) {
  for (let i = 0; i < 4; i++) setTimeout(() => burst(x, z, loudness, "bandpass", 420, 300, 0.18), i * 420);
}

// camerele de supraveghere: purici cand schimbi camera
export function camStatic() {
  caption("Static", null, null, 1);
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const g = envelope(c, 0.08, 0.005, 0.25);
  src.connect(g).connect(sfxOut(c));
  src.start(t);
  src.stop(t + 0.3);
}

// ---- cu subtitrare ----
export const creak = cap("Floorboards creak", creakRaw, 0.5);
export const thud = cap("Thud", thudRaw, 0.5);
export const rustle = cap("Rustling", rustleRaw, 0.4);
export const splash = cap("Splash", splashRaw, 0.6);
export const clank = cap("Metal clank", clankRaw, 0.5);
export const crack = cap("Branch cracks", crackRaw, 0.6);
export const snap = cap("Snap", snapRaw, 0.6);
export const unlock = cap("Lock clicks", unlockRaw, 0.7);
export const breathe = cap("Heavy breathing", breatheRaw, 0.35);
export const caw = cap("Crows caw", cawRaw, 0.8);
export const alarm = cap("Alarm", alarmRaw, 0.8);
export const shatter = cap("Glass shatters", shatterRaw, 0.9);
export const snapTrap = cap("Trap snaps shut", snapTrapRaw, 1);
export const crawl = cap("Something crawling in the vents", crawlRaw, 0.3);
export const rattle = cap("Rattling", rattleRaw, 0.3);
export const scream = cap("Scream", screamRaw, 1);
export const whisper = cap("Whispering", whisperRaw, 0.4);
export const giggle = cap("Giggling", giggleRaw, 0.4);
export const mutter = cap("Muttering", mutterRaw, 0.4);

// ---- muzica de urmarire (ca la Dead by Daylight): straturi care intra pe rand ----
// level: 0 departe .. 1 chiar langa tine; chase: te-a vazut si vine dupa tine
let layers: { pad: GainNode; hats: GainNode; timer: number; next: number; beat: number; chase: boolean; oscs: OscillatorNode[] } | null = null;
export function terror(level: number, chase: boolean) {
  if (!ctx) return;
  const c = ctx;
  if (!layers) {
    if (level <= 0.05 && !chase) return;
    const out = musicOut(c);
    // stratul 2: un cluster disonant de corzi, tinut, care creste cu apropierea
    const pad = c.createGain();
    pad.gain.value = 0.0001;
    pad.connect(out);
    const oscs = [110, 116.5, 155.6, 164.8].map((f, i) => {
      const o = c.createOscillator();
      o.type = i % 2 ? "sawtooth" : "triangle";
      o.frequency.value = f;
      const low = c.createBiquadFilter();
      low.type = "lowpass";
      low.frequency.value = 900;
      o.connect(low).connect(pad);
      o.start();
      return o;
    });
    // stratul 3: urmarirea; percutie rapida si un bas care bate
    const hats = c.createGain();
    hats.gain.value = 0.0001;
    hats.connect(out);
    const ly = { pad, hats, timer: 0, next: c.currentTime + 0.05, beat: 0, chase, oscs };
    ly.timer = window.setInterval(() => {
      const now = c.currentTime;
      if (ly.next < now) ly.next = now + 0.02;
      while (ly.next < now + 0.2) {
        const t = ly.next;
        const src = c.createBufferSource();
        src.buffer = noiseBuffer(c);
        const hp = c.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 6000;
        const e = c.createGain();
        e.gain.setValueAtTime(ly.beat % 2 ? 0.25 : 0.5, t);
        e.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        src.connect(hp).connect(e).connect(hats);
        src.start(t);
        src.stop(t + 0.06);
        if (ly.beat % 4 === 0) {
          const k = c.createOscillator();
          k.frequency.setValueAtTime(70, t);
          k.frequency.exponentialRampToValueAtTime(38, t + 0.18);
          const kg = c.createGain();
          kg.gain.setValueAtTime(1, t);
          kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
          k.connect(kg).connect(hats);
          k.start(t);
          k.stop(t + 0.22);
        }
        ly.beat++;
        ly.next += 0.19;
      }
    }, 50);
    layers = ly;
    if (chase) caption("Chase music", null, null, 1);
  }
  const now = c.currentTime;
  if (chase && !layers.chase) caption("Chase music", null, null, 1);
  layers.chase = chase;
  layers.pad.gain.setTargetAtTime(Math.max(0.0001, Math.max(0, level - 0.4) * 0.09), now, 0.6);
  layers.hats.gain.setTargetAtTime(chase ? 0.22 : 0.0001, now, chase ? 0.15 : 0.8);
}
export function stopTerror() {
  if (!layers || !ctx) return;
  const ly = layers;
  layers = null;
  window.clearInterval(ly.timer);
  const now = ctx.currentTime;
  ly.pad.gain.setTargetAtTime(0.0001, now, 0.3);
  ly.hats.gain.setTargetAtTime(0.0001, now, 0.3);
  for (const o of ly.oscs) o.stop(now + 1.5);
}

// ---- pasii: suna dupa ce e sub picior (lemn, gresie, iarba) ----
export type Surface = "wood" | "tile" | "grass";
let surfaceAt: ((x: number, z: number) => Surface) | null = null;
export function setSurfaces(fn: typeof surfaceAt) {
  surfaceAt = fn;
}
function footstepRaw(x: number, z: number, loudness = 0.1) {
  if (!ctx) return;
  const c = ctx;
  const t = c.currentTime;
  const kind = surfaceAt?.(x, z) ?? "wood";
  const out = place(c, x, z, loudness);
  const vary = 0.85 + Math.random() * 0.3;
  if (kind === "grass") {
    // frunze si iarba: un fasait scurt, fara bufnitura
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c);
    const low = c.createBiquadFilter();
    low.type = "bandpass";
    low.frequency.value = 1400 * vary;
    low.Q.value = 0.8;
    const env = envelope(c, 0.7, 0.02, 0.16);
    src.connect(low).connect(env).connect(out);
    src.start(t, Math.random());
    src.stop(t + 0.2);
    return;
  }
  // bufnitura talpii
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime((kind === "tile" ? 120 : 85) * vary, t);
  osc.frequency.exponentialRampToValueAtTime(40, t + 0.12);
  const env = envelope(c, kind === "tile" ? 0.45 : 0.7, 0.005, 0.14);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + 0.18);
  // pe gresie: un clic sec; pe lemn: un scartait rar
  if (kind === "tile") {
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c);
    const band = c.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 3200 * vary;
    band.Q.value = 2;
    const e2 = envelope(c, 0.5, 0.002, 0.05);
    src.connect(band).connect(e2).connect(out);
    src.start(t, Math.random());
    src.stop(t + 0.07);
  } else if (Math.random() < 0.08) creakRaw(x, z, loudness * 2);
}
export const footstep = cap("Footsteps", footstepRaw, 0.1);
