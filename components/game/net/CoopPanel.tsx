"use client";
// cu prietenii: faci o camera (primesti un cod si un link) sau intri cu codul primit
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { joinRoom, leaveRoom, newRoomCode, quickMatch, useCoop, type Role } from "./coop";
import { setMuted, startVoice, stopVoice } from "./voice";
import { currentUsername } from "@/lib/auth/account";
import { myKey } from "@/lib/auth/keys";

const NAME_KEY = "seek-and-hide:name";
const readName = () => {
  try {
    return window.localStorage.getItem(myKey(NAME_KEY)) ?? "";
  } catch {
    return "";
  }
};

// rolul e ales deja (pe cardurile de deasupra): aici doar faci camera sau intri cu un cod, ca in Among Us / Phasmophobia
export function CoopSetup({ mapId, role }: { mapId: string; role: Role }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [searching, setSearching] = useState(false);
  // numele: cel salvat din camera trecuta, altfel numele de cod al contului (citite in browser, dupa afisare)
  useEffect(() => {
    let live = true;
    const saved = readName();
    if (saved) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setName(saved);
    } else
      void currentUsername().then((u) => {
        if (live && u) setName((n) => n || u);
      });
    return () => {
      live = false;
    };
  }, []);
  const go = (room: string, open = false) => {
    const n = name.trim().slice(0, 16) || `Player ${Math.floor(Math.random() * 90 + 10)}`;
    try {
      window.localStorage.setItem(myKey(NAME_KEY), n);
    } catch {}
    router.push(`/play?loc=${mapId}&rol=${role}&room=${room}${open ? "&open=1" : ""}`);
  };
  // Quick match: o camera deschisa cu loc liber pe harta asta, sau una noua pe care o gasesc urmatorii
  const quick = async () => {
    setSearching(true);
    go(await quickMatch(mapId, role), true);
  };
  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-white/55">
        {role === "hide"
          ? "Up to 4 players hide from the same Watchman. With proximity chat you only hear each other up close, and he can hear you too."
          : "You're the Watchman, and the ones hiding are your friends. No bots: find them before your lantern dies."}
      </p>
      <label className="block space-y-1.5">
        <span className="block font-mono text-[10px] uppercase tracking-[0.25em] text-white/40">Your name in the room</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          maxLength={16}
          className="w-full border border-white/20 bg-black/50 px-3 py-2 font-mono text-sm text-white placeholder:text-white/30 focus:border-white/50 focus:outline-none"
        />
      </label>
      <button type="button" onClick={quick} disabled={searching} className="w-full bg-red-600 px-4 py-3 font-mono text-xs uppercase tracking-[0.25em] text-white hover:bg-red-500 disabled:opacity-60">
        {searching ? "Looking for a room…" : "Quick match →"}
      </button>
      <button type="button" onClick={() => go(newRoomCode())} className="w-full border border-white/25 px-4 py-3 font-mono text-xs uppercase tracking-[0.25em] text-white/80 hover:border-white/60">
        Create a private room
      </button>
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim().length >= 4) go(code.trim().toUpperCase());
        }}
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">Got a code?</span>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="ABCD"
          aria-label="Room code"
          maxLength={6}
          className="w-24 border border-white/20 bg-black/50 px-3 py-2 font-mono text-sm uppercase tracking-[0.2em] text-white placeholder:text-white/30 focus:border-white/50 focus:outline-none"
        />
        <button type="submit" disabled={code.trim().length < 4} className="border border-white/25 px-4 py-2 font-mono text-xs uppercase tracking-[0.2em] text-white/80 hover:border-white/60 disabled:opacity-40">
          Join
        </button>
      </form>
    </div>
  );
}

// in joc: codul camerei, cine e acolo, chatul vocal
// compact: in timpul jocului, un singur rand (camera, cati sunteti, microfonul); totul, cu butoane, in pauza sau inainte
export function CoopHud({ mapId, compact = false, role = "hide" }: { mapId: string; compact?: boolean; role?: Role }) {
  const room = useCoop((s) => s.room);
  const members = useCoop((s) => s.members);
  const host = useCoop((s) => s.host);
  const status = useCoop((s) => s.status);
  const [voice, setVoice] = useState<"off" | "on" | "muted" | "blocked">("off");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("room");
    if (!code) return;
    joinRoom(mapId, code.toUpperCase(), readName() || `Player ${Math.floor(Math.random() * 90 + 10)}`, role, params.get("open") === "1");
    return () => {
      stopVoice();
      leaveRoom();
    };
  }, [mapId, role]);

  if (!room) return null;
  const toggleVoice = async () => {
    if (voice === "off" || voice === "blocked") return setVoice((await startVoice()) ? "on" : "blocked");
    setMuted(voice === "on");
    setVoice(voice === "on" ? "muted" : "on");
  };
  const invite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {}
  };
  if (compact)
    return (
      <div className="pointer-events-none absolute bottom-8 right-5 z-20 font-mono text-[10px] uppercase tracking-[0.15em] text-white/45 sm:right-10 [@media(pointer:coarse)]:hidden">
        Room {room} · {members.length} <span className={status === "online" ? "text-emerald-400/80" : "text-white/40"}>●</span>
        {voice === "on" ? " · 🎙" : voice === "muted" ? " · muted" : ""}
      </div>
    );
  return (
    <div className="absolute right-4 top-1/3 z-20 w-52 space-y-2 border border-white/15 bg-black/65 p-3 font-mono text-[10px] uppercase tracking-[0.15em] text-white/75 backdrop-blur-sm" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between">
        <span>
          Room <span className="text-white">{room}</span>
        </span>
        <span className={status === "online" ? "text-emerald-400" : "text-white/40"}>{status === "online" ? "● online" : status}</span>
      </div>
      <ul className="space-y-0.5 normal-case tracking-normal">
        {members.map((m) => (
          <li key={m.id} className="flex justify-between">
            <span className={m.role === "seek" ? "text-red-400" : "text-white/85"}>{m.name}</span>
            {m.role === "seek" ? (
              <span className="text-[9px] uppercase text-red-400/80">watchman</span>
            ) : (
              m.id === members.find((x) => x.role === "hide")?.id && <span className="text-[9px] uppercase text-white/40">host</span>
            )}
          </li>
        ))}
      </ul>
      {members.length < 2 && <p className="normal-case tracking-normal text-white/45">Share the invite link with your friends. {host ? "You're the host, so they'll join your game." : ""}</p>}
      <div className="flex gap-1.5">
        <button type="button" onClick={invite} className="flex-1 border border-white/20 py-1.5 hover:border-white/50">
          {copied ? "Copied!" : "Invite"}
        </button>
        <button type="button" onClick={toggleVoice} className={`flex-1 border py-1.5 ${voice === "on" ? "border-red-600 text-white" : "border-white/20 hover:border-white/50"}`}>
          {voice === "on" ? "🎙 Mic on" : voice === "muted" ? "Muted" : voice === "blocked" ? "No mic access" : "Join voice"}
        </button>
      </div>
    </div>
  );
}
