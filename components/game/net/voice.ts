// chatul de proximitate (ca la Lethal Company): ii auzi pe prieteni doar cand sunt aproape,
// din directia lor, infundat prin pereti. Vocea merge direct intre browsere (WebRTC); Supabase doar face cunostinta
import { audioContext, voiceOut } from "../audio";
import { clearLine } from "../level/level";
import { coop, livePeers, sendEvent } from "./coop";

// STUN gaseste drumul direct; pe retele stricte (scoala, camin) trebuie un server TURN prin care sa treaca vocea.
// Se pune in .env.local (vezi .env.example); fara el, vocea merge doar unde se poate legatura directa
const TURN = process.env.NEXT_PUBLIC_TURN_URL;
const ICE: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  ...(TURN ? [{ urls: TURN.split(","), username: process.env.NEXT_PUBLIC_TURN_USERNAME, credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL }] : []),
];
const RANGE = 14;

type Link = { pc: RTCPeerConnection; gain: GainNode | null; pan: StereoPannerNode | null; tone: BiquadFilterNode | null; el: HTMLAudioElement | null };
const links = new Map<string, Link>();
let mine: MediaStream | null = null;
let analyser: AnalyserNode | null = null;
let samples: Float32Array<ArrayBuffer> | null = null;
let muted = false;

export async function startVoice() {
  if (mine) return true;
  try {
    mine = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const c = audioContext();
    if (c) {
      analyser = c.createAnalyser();
      analyser.fftSize = 1024;
      samples = new Float32Array(analyser.fftSize);
      c.createMediaStreamSource(mine).connect(analyser);
    }
    for (const l of links.values()) for (const tr of mine.getTracks()) l.pc.addTrack(tr, mine);
    return true;
  } catch {
    return false;
  }
}

export function setMuted(on: boolean) {
  muted = on;
  mine?.getAudioTracks().forEach((t) => (t.enabled = !on));
}

export function stopVoice() {
  for (const [id] of links) drop(id);
  mine?.getTracks().forEach((t) => t.stop());
  mine = null;
  analyser = null;
}

// cat de tare vorbesti tu acum (0..1); el aude si asta
export function voiceLevel() {
  if (!analyser || !samples || muted) return 0;
  analyser.getFloatTimeDomainData(samples);
  let sum = 0;
  for (const v of samples) sum += v * v;
  return Math.min(1, Math.sqrt(sum / samples.length) * 6);
}

function drop(id: string) {
  const l = links.get(id);
  if (!l) return;
  l.pc.close();
  l.gain?.disconnect();
  if (l.el) l.el.srcObject = null;
  links.delete(id);
}

function connect(id: string) {
  const pc = new RTCPeerConnection({ iceServers: ICE });
  const link: Link = { pc, gain: null, pan: null, tone: null, el: null };
  links.set(id, link);
  if (mine) for (const tr of mine.getTracks()) pc.addTrack(tr, mine);
  pc.onicecandidate = (e) => e.candidate && sendEvent({ type: "rtc", to: id, from: coop.id, kind: "ice", data: e.candidate.toJSON() });
  pc.ontrack = (e) => {
    const out = voiceOut();
    const stream = e.streams[0] ?? new MediaStream([e.track]);
    // Chrome porneste sunetul unei conexiuni doar daca e legat si de un element audio (mut)
    const el = new Audio();
    el.srcObject = stream;
    el.muted = true;
    void el.play().catch(() => {});
    link.el = el;
    if (!out) return;
    const src = out.ctx.createMediaStreamSource(stream);
    link.tone = out.ctx.createBiquadFilter();
    link.tone.type = "lowpass";
    link.tone.frequency.value = 18000;
    link.gain = out.ctx.createGain();
    link.gain.gain.value = 0;
    link.pan = out.ctx.createStereoPanner();
    src.connect(link.tone).connect(link.gain).connect(link.pan).connect(out.out);
  };
  pc.onnegotiationneeded = async () => {
    // doar unul dintre cei doi face oferta, ca sa nu se ciocneasca
    if (coop.id > id) return;
    await pc.setLocalDescription(await pc.createOffer());
    sendEvent({ type: "rtc", to: id, from: coop.id, kind: "offer", data: pc.localDescription!.toJSON() });
  };
  return link;
}

// pe fiecare cadru: semnalele primite, prietenii noi, volumul fiecaruia dupa distanta
export function updateVoice(me: { x: number; z: number; yaw: number }) {
  if (!coop.on) return;
  for (const ev of coop.rtc.splice(0)) {
    const link = links.get(ev.from) ?? connect(ev.from);
    const pc = link.pc;
    void (async () => {
      try {
        if (ev.kind === "offer") {
          await pc.setRemoteDescription(ev.data as RTCSessionDescriptionInit);
          await pc.setLocalDescription(await pc.createAnswer());
          sendEvent({ type: "rtc", to: ev.from, from: coop.id, kind: "answer", data: pc.localDescription!.toJSON() });
        } else if (ev.kind === "answer") await pc.setRemoteDescription(ev.data as RTCSessionDescriptionInit);
        else if (ev.data) await pc.addIceCandidate(ev.data as RTCIceCandidateInit);
      } catch {}
    })();
  }
  const peers = livePeers();
  for (const [id, p] of peers) {
    if (!links.has(id) && coop.id < id) {
      const l = connect(id);
      // fara microfon tot vrem sa-i auzim: cerem doar sa primim sunet
      if (!mine) l.pc.addTransceiver("audio", { direction: "recvonly" });
    }
    const l = links.get(id);
    if (!l?.gain || !l.pan || !l.tone) continue;
    const dx = p.x - me.x;
    const dz = p.z - me.z;
    const d = Math.hypot(dx, dz);
    const walled = d > 1 && !clearLine(me.x, me.z, p.x, p.z, 0.02);
    const vol = p.caught ? 0.7 : Math.max(0, 1 - d / RANGE) ** 1.5 * (walled ? 0.5 : 1);
    const right = dx * Math.cos(me.yaw) - dz * Math.sin(me.yaw);
    const now = l.gain.context.currentTime;
    l.gain.gain.setTargetAtTime(vol, now, 0.1);
    l.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, right / Math.max(1, d))) * 0.8, now, 0.1);
    l.tone.frequency.setTargetAtTime(walled ? 900 : 18000, now, 0.1);
  }
  for (const id of [...links.keys()]) if (!peers.some(([pid]) => pid === id)) drop(id);
}
