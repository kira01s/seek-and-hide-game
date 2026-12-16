"use client";
// leaga setarile de joc (volume, ecou prin pereti, daltonism, lumini care palpaie) si arata subtitrarile sunetelor
import { useEffect, useState } from "react";
import { onCaption, setOcclusion, setSurfaces, setVolumes } from "./audio";
import { clearLine, roomAt } from "./level/level";
import { installInput } from "./input";
import { usePrefs } from "./prefs";
import { installErrorReporting } from "@/lib/report/errors";

type Line = { id: number; text: string; side: string | null; at: number };
const ARROW: Record<string, string> = { left: "◀", right: "▶", ahead: "▲", behind: "▼" };
let seq = 0;

export default function Captions() {
  const prefs = usePrefs((s) => s.prefs);
  const [lines, setLines] = useState<Line[]>([]);

  useEffect(() => {
    usePrefs.getState().init();
    installInput();
    installErrorReporting();
    setOcclusion((ax, az, bx, bz) => !clearLine(ax, az, bx, bz, 0.02));
    // ce e sub picior: afara iarba, inauntru dupa podeaua camerei
    setSurfaces((x, z) => {
      const r = roomAt(x, z);
      if (!r || r.outdoor || r.floorMat === "grass" || r.floorMat === "forest") return "grass";
      return r.floorMat === "tiles" || r.floorMat === "concrete" ? "tile" : "wood";
    });
    return () => {
      setOcclusion(null);
      setSurfaces(null);
    };
  }, []);

  useEffect(() => {
    setVolumes({ master: prefs.master, music: prefs.music, sfx: prefs.sfx, voice: prefs.voice });
    const root = document.documentElement;
    root.toggleAttribute("data-colorblind", prefs.colorblind);
    root.toggleAttribute("data-calm", prefs.reduceFlicker);
  }, [prefs]);

  useEffect(() => {
    if (!prefs.captions) {
      onCaption(null);
      return;
    }
    onCaption((text, side) => {
      const now = performance.now();
      setLines((old) => {
        // acelasi sunet, repetat: doar se reimprospateaza
        const rest = old.filter((l) => now - l.at < 3000 && !(l.text === text && l.side === side));
        return [...rest, { id: ++seq, text, side, at: now }].slice(-4);
      });
    });
    const timer = window.setInterval(() => setLines((old) => (old.some((l) => performance.now() - l.at > 3000) ? old.filter((l) => performance.now() - l.at < 3000) : old)), 500);
    return () => {
      onCaption(null);
      window.clearInterval(timer);
    };
  }, [prefs.captions]);

  if (!prefs.captions || !lines.length) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-28 z-40 flex flex-col items-center gap-1" aria-live="polite">
      {lines.map((l) => (
        <div key={l.id} className="rounded bg-black/75 px-3 py-1 font-mono text-sm text-white">
          {l.side === "left" || l.side === "behind" ? `${ARROW[l.side]} ` : ""}
          [{l.text}]{l.side === "right" || l.side === "ahead" ? ` ${ARROW[l.side]}` : ""}
        </div>
      ))}
    </div>
  );
}
