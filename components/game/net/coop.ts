// jocul cu prietenii: o camera cu un cod, prin Supabase Realtime (fara tabele: doar mesaje si prezenta)
// cel care a intrat primul (dintre cei care se ascund) e gazda: Paznicul lui e Paznicul tuturor; ceilalti il vad si il aud la fel.
// Daca unul dintre prieteni a intrat ca Paznic (rol "seek"), botul tace: Paznicul e el, si toti urmaresc lanterna lui
import type { RealtimeChannel } from "@supabase/supabase-js";
import { create } from "zustand";
import { createClient } from "@/lib/supabase/client";
import { useAppearanceStore } from "../character/appearance";
import { myHider } from "../character/me";
import type { HiderLook } from "../character/look";

// role "seek": e Paznicul (nu se deseneaza ca prieten ascuns); out: a scapat (iesire, politie)
export type Role = "hide" | "seek";
export type PeerState = { x: number; z: number; yaw: number; crouch: boolean; spot: string | null; caught: boolean; name: string; at: number; role?: Role; out?: boolean };
export type SeekerState = { x: number; z: number; ax: number; az: number; phase: string; lit: boolean; at: number };
export type NetEvent =
  | { type: "noise"; x: number; z: number; range: number }
  | { type: "caught"; to: string }
  | { type: "opened"; spot: string }
  | { type: "start" }
  | { type: "rtc"; to: string; from: string; data: RTCSessionDescriptionInit | RTCIceCandidateInit | null; kind: "offer" | "answer" | "ice" };

export const coop = {
  on: false,
  id: "",
  host: false,
  role: "hide" as Role,
  room: "",
  peers: new Map<string, PeerState>(),
  seeker: null as SeekerState | null,
  inbox: [] as NetEvent[],
  rtc: [] as Extract<NetEvent, { type: "rtc" }>[],
};

// pentru interfata: cine e in camera, cine e gazda
// look: cum arata fiecare (personajul din editor, sau copilul de la locul asta, fara cont): asa il vad ceilalti
export type Member = { id: string; name: string; look: HiderLook | null; role: Role };
// seeker: id-ul prietenului care e Paznicul (null: Paznicul e botul gazdei)
export const useCoop = create<{ room: string; members: Member[]; host: boolean; status: string; started: boolean; seeker: string | null }>(() => ({
  room: "",
  members: [],
  host: false,
  status: "",
  started: false,
  seeker: null,
}));

// e in camera un Paznic adevarat (altul decat tine)?
export const humanSeeker = () => {
  const id = useCoop.getState().seeker;
  return id !== null && id !== coop.id;
};
// tu misti Paznicul-bot pentru toti: esti gazda, te ascunzi, si nu e niciun prieten Paznic
export const runsWatchman = () => coop.host && coop.role === "hide" && !humanSeeker();

let channel: RealtimeChannel | null = null;
// pentru reconectare: unde eram si cu ce nume
// open: camera a venit din Quick match, deci o pot gasi si straini; cele facute cu "Create a room" raman private
let session: { map: string; code: string; name: string; id: string; joined: number; role: Role; open: boolean } | null = null;
let retry = 0;
let retryTimer = 0;
// tinuta s-a schimbat (ori s-a citit abia acum din cont): ceilalti afla pe loc
let unwatchLook: (() => void) | null = null;
const announce = () => {
  if (channel && session) void channel.track({ name: session.name, joined: session.joined, look: myHider(), role: session.role });
};
// gazda a pornit runda: briefing-ul fiecaruia intra singur
let startHandler: (() => void) | null = null;
export function onHostStart(fn: (() => void) | null) {
  startHandler = fn;
  if (fn && useCoop.getState().started) fn();
}
export function hostStart() {
  if (!coop.host) return;
  useCoop.setState({ started: true });
  sendEvent({ type: "start" });
}

export function newRoomCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 5 }, () => abc[Math.floor(Math.random() * abc.length)]).join("");
}

export function joinRoom(map: string, code: string, name: string, role: Role = "hide", open = false) {
  if (channel) leaveRoom();
  const id = Math.random().toString(36).slice(2, 10);
  session = { map, code, name, id, joined: Date.now(), role, open };
  Object.assign(coop, { on: true, id, host: false, room: code, seeker: null, role });
  coop.peers.clear();
  coop.inbox.length = 0;
  coop.rtc.length = 0;
  useCoop.setState({ room: code, members: [], host: false, status: "connecting", started: false, seeker: null });
  unwatchLook?.();
  unwatchLook = useAppearanceStore.subscribe((now, before) => {
    if (now.look !== before.look || now.account !== before.account) announce();
  });
  unwatchLobby?.();
  unwatchLobby = open ? useCoop.subscribe(advertise) : null;
  connect();
}

// ---- Quick match ----
// fiecare harta are un "hol" (un canal doar cu prezenta): camerele deschise isi anunta acolo codul, cati sunt si daca au Paznic.
// Anunta doar cel mai vechi din camera, si doar cat runda n-a pornit si mai e loc
type Ad = { count: number; seeker: boolean };
const MAX_PLAYERS = 4;
let lobby: RealtimeChannel | null = null;
let lobbyReady = false;
let ad: Ad | null = null;
let adKey = "";
let unwatchLobby: (() => void) | null = null;
const lobbyName = (map: string) => `seekhide-lobby-${map}`;

function closeLobby() {
  const ch = lobby;
  lobby = null;
  lobbyReady = false;
  ad = null;
  adKey = "";
  void ch?.unsubscribe();
}

function advertise() {
  if (!session?.open) return closeLobby();
  const s = useCoop.getState();
  const want = s.status === "online" && !s.started && s.members[0]?.id === session.id && s.members.length < MAX_PLAYERS;
  const next: Ad | null = want ? { count: s.members.length, seeker: s.seeker !== null } : null;
  const key = next ? `${next.count}-${next.seeker}` : "";
  if (key === adKey) return;
  if (!next) return closeLobby();
  adKey = key;
  ad = next;
  if (lobby) {
    if (lobbyReady) void lobby.track(ad);
    return;
  }
  const ch = createClient().channel(lobbyName(session.map), { config: { presence: { key: session.code } } });
  lobby = ch;
  ch.subscribe((status) => {
    if (lobby !== ch) return;
    lobbyReady = status === "SUBSCRIBED";
    if (lobbyReady && ad) void ch.track(ad);
  });
}

// cauta o camera deschisa cu loc (pentru Paznic: una fara Paznic); ia pe cea mai plina, ca runda sa porneasca mai repede.
// Daca nu e niciuna, face una noua (o vor gasi urmatorii)
export function quickMatch(map: string, role: Role): Promise<string> {
  return new Promise((resolve) => {
    let ch: RealtimeChannel;
    try {
      ch = createClient().channel(lobbyName(map));
    } catch {
      return resolve(newRoomCode());
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      const rooms = Object.entries(ch.presenceState<Ad>())
        .map(([code, metas]) => ({ code, ...metas[metas.length - 1] }))
        .filter((r) => r.count > 0 && r.count < MAX_PLAYERS && !(role === "seek" && r.seeker));
      rooms.sort((a, b) => b.count - a.count);
      void ch.unsubscribe();
      resolve(rooms[0]?.code ?? newRoomCode());
    };
    // prima sincronizare aduce tot holul; o mica pauza in caz ca vine in bucati
    ch.on("presence", { event: "sync" }, () => window.setTimeout(finish, 300));
    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") window.setTimeout(finish, 1500);
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") finish();
    });
    window.setTimeout(finish, 4000);
  });
}

// se leaga la canal; daca pica (internet, laptop adormit), incearca din nou, tot mai rar, cu acelasi id
function connect() {
  if (!session) return;
  const { map, code, name, id, joined, role } = session;
  const supabase = createClient();
  const ch = supabase.channel(`seekhide-${map}-${code}`, { config: { broadcast: { self: false }, presence: { key: id } } });
  // un singur mesaj pe tick (Supabase lasa ~10 mesaje pe secunda): starea ta, si a Paznicului daca esti gazda
  ch.on("broadcast", { event: "st" }, ({ payload }) => {
    const p = payload as PeerState & { id: string; sk?: SeekerState };
    coop.peers.set(p.id, { ...p, at: performance.now() });
    // Paznicul vine de la prietenul Paznic, daca exista; altfel de la gazda (pe care n-o asculta gazda insasi)
    // (doar primul intrat ca Paznic; al doilea priveste, dar nu misca Paznicul nimanui)
    const fromHuman = p.role === "seek" && p.id === useCoop.getState().seeker;
    if (p.sk && (fromHuman || (!humanSeeker() && !coop.host))) coop.seeker = { ...p.sk, at: performance.now() };
  })
    .on("broadcast", { event: "ev" }, ({ payload }) => {
      const ev = payload as NetEvent;
      if (ev.type === "rtc") {
        if (ev.to === coop.id) coop.rtc.push(ev);
      } else if (ev.type === "start") {
        useCoop.setState({ started: true });
        startHandler?.();
      } else coop.inbox.push(ev);
    })
    .on("presence", { event: "sync" }, () => {
      const state = ch.presenceState<{ name: string; joined: number; look?: HiderLook; role?: Role }>();
      // dupa o schimbare de tinuta, ultima intrare e cea noua
      const members = Object.entries(state).map(([key, metas]) => {
        const m = metas[metas.length - 1];
        return { id: key, name: m?.name ?? "?", joined: m?.joined ?? 0, look: m?.look ?? null, role: m?.role ?? "hide" };
      });
      members.sort((a, b) => a.joined - b.joined || a.id.localeCompare(b.id));
      // gazda e primul dintre cei care se ascund; Paznic e primul intrat ca Paznic (al doilea ar privi doar)
      coop.host = members.find((m) => m.role === "hide")?.id === id;
      const seeker = members.find((m) => m.role === "seek")?.id ?? null;
      if (seeker === null) coop.seeker = coop.host ? null : coop.seeker;
      for (const k of [...coop.peers.keys()]) if (!members.some((m) => m.id === k)) coop.peers.delete(k);
      useCoop.setState({ members: members.map(({ id: mid, name: n, look, role: r }) => ({ id: mid, name: n, look, role: r })), host: coop.host, seeker });
    })
    .subscribe(async (status) => {
      if (channel !== ch) return;
      if (status === "SUBSCRIBED") {
        retry = 0;
        useCoop.setState({ status: "online" });
        await ch.track({ name, joined, look: myHider(), role });
        return;
      }
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        useCoop.setState({ status: "reconnecting" });
        // intai uitam canalul: removeChannel il inchide si trimite iar "CLOSED", care altfel ar reintra aici la nesfarsit
        channel = null;
        void supabase.removeChannel(ch);
        window.clearTimeout(retryTimer);
        retryTimer = window.setTimeout(connect, Math.min(15000, 1000 * 2 ** retry++));
      }
    });
  channel = ch;
}

export function leaveRoom() {
  session = null;
  unwatchLobby?.();
  unwatchLobby = null;
  closeLobby();
  unwatchLook?.();
  unwatchLook = null;
  window.clearTimeout(retryTimer);
  const ch = channel;
  channel = null;
  void ch?.unsubscribe();
  coop.on = false;
  coop.host = false;
  coop.role = "hide";
  coop.peers.clear();
  coop.seeker = null;
  useCoop.setState({ room: "", members: [], host: false, status: "", started: false, seeker: null });
}

function send(event: string, payload: object) {
  // inainte sa fim in camera (sau cat se reconecteaza), Supabase ar trimite prin REST, cu un avertisment: asteptam
  if (!channel || useCoop.getState().status !== "online") return;
  void channel.send({ type: "broadcast", event, payload });
}

export function sendState(s: Omit<PeerState, "at" | "role">, sk?: Omit<SeekerState, "at">) {
  // Paznicul pleaca de la cine il misca: prietenul Paznic, sau gazda cu botul ei
  const mine = sk && (coop.role === "seek" || runsWatchman());
  send("st", { ...s, id: coop.id, role: coop.role, ...(mine ? { sk } : {}) });
}
export function sendEvent(ev: NetEvent) {
  send("ev", ev);
}
export function takeEvents() {
  return coop.inbox.splice(0);
}
// cei care n-au mai trimis nimic de 5 secunde au iesit; Paznicul (prietenul) nu e unul dintre cei ascunsi
export function livePeers() {
  const now = performance.now();
  return [...coop.peers.entries()].filter(([, p]) => now - p.at < 5000 && p.role !== "seek");
}
