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

function noiseBuffer(c: AudioContext) {
  if (noise) return noise;
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

// panoramare si volum dupa unde e sunetul fata de camera
function place(c: AudioContext, x: number, z: number, loudness: number) {
  const pan = c.createStereoPanner();
  const dx = x - listener.x;
  const dz = z - listener.z;
  const distance = Math.hypot(dx, dz);
  // proiectia pe directia "dreapta" a privirii
  const right = dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw);
  pan.pan.value = Math.max(-1, Math.min(1, right / Math.max(1, distance)));
  const gain = c.createGain();
  gain.gain.value = Math.min(1, (loudness * 4) / Math.max(2, distance));
  gain.connect(pan).connect(c.destination);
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
export function creak(x: number, z: number, loudness = 0.5) {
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
export function thud(x: number, z: number, loudness = 0.5) {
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
  env.connect(c.destination);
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
  hiss.connect(high).connect(hissEnv).connect(c.destination);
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
    osc.connect(g).connect(c.destination);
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
  src.connect(band).connect(env).connect(c.destination);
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
export function rustle(x: number, z: number, loudness = 0.4) {
  burst(x, z, loudness, "highpass", 2500, 4500, 0.35);
}

// cineva intra in apa sau iese dupa aer
export function splash(x: number, z: number, loudness = 0.6) {
  burst(x, z, loudness, "lowpass", 2400, 300, 0.7);
}

// usa unui dulap de metal
export function clank(x: number, z: number, loudness = 0.5) {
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
