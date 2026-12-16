import { prefs } from "../prefs";
// microfonul (optional, doar daca il pornesti tu): Paznicul aude cand vorbesti sau tipi
// sunetul nu pleaca nicaieri: se masoara doar cat de tare e, aici, in browser
let stream: MediaStream | null = null;
let context: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let samples: Float32Array<ArrayBuffer> | null = null;

export async function startMic(): Promise<boolean> {
  if (analyser) return true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    context = new AudioContext();
    const source = context.createMediaStreamSource(stream);
    analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    samples = new Float32Array(analyser.fftSize);
    source.connect(analyser);
    startWords();
    return true;
  } catch {
    stopMic();
    return false;
  }
}

export function stopMic() {
  stopWords();
  stream?.getTracks().forEach((t) => t.stop());
  void context?.close();
  stream = null;
  context = null;
  analyser = null;
  samples = null;
}

// cat de tare se aude acum, 0..1 (vorbit normal ~0.2, tipat ~0.6+)
export function micLevel() {
  if (!analyser || !samples) return 0;
  analyser.getFloatTimeDomainData(samples);
  let sum = 0;
  for (const v of samples) sum += v * v;
  return Math.min(1, Math.sqrt(sum / samples.length) * 6);
}

export const micOn = () => analyser !== null;

// ---- cuvintele (ca la Phasmophobia): daca strigi "help" sau numele lui, vine direct la tine ----
// recunoasterea o face browserul (Chrome, Edge); unde nu exista, ramane doar volumul
type Recognizer = { continuous: boolean; interimResults: boolean; lang: string; start: () => void; stop: () => void; onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
const TRIGGERS = ["help", "watchman", "walter", "emily", "jake", "here", "come", "find me", "where are you", "ajutor", "aici", "paznic"];
let recognizer: Recognizer | null = null;
let wanted = false;
const words: string[] = [];

export function speechSupported() {
  return typeof window !== "undefined" && Boolean((window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition);
}

function startWords() {
  if (!speechSupported() || recognizer || !prefs().speech) return;
  const w = window as unknown as { SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition!;
  const r = new Ctor();
  r.continuous = true;
  r.interimResults = true;
  r.lang = "en-US";
  r.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const said = e.results[i][0].transcript.toLowerCase();
      const hit = TRIGGERS.find((t) => said.includes(t));
      if (hit && words[words.length - 1] !== hit) words.push(hit);
    }
  };
  // Chrome opreste ascultarea dupa o pauza: o pornim la loc cat timp microfonul e deschis
  r.onend = () => {
    if (wanted) {
      try {
        r.start();
      } catch {}
    }
  };
  r.onerror = () => {};
  wanted = true;
  recognizer = r;
  try {
    r.start();
  } catch {}
}

function stopWords() {
  wanted = false;
  try {
    recognizer?.stop();
  } catch {}
  recognizer = null;
  words.length = 0;
}

// cuvintele auzite de la ultima citire
export function takeWords() {
  return words.splice(0);
}
