"use client";
// meniul de setari: control, imagine, sunet, taste, accesibilitate
import { useEffect, useState } from "react";
import { ACTION_NAMES, DEFAULT_KEYS, keyLabel, usePrefs, type Action, type Prefs, type Quality } from "./prefs";
import { speechSupported } from "./hide/mic";

type Tab = "controls" | "video" | "audio" | "keys" | "access";
const TABS: [Tab, string][] = [
  ["controls", "Controls"],
  ["video", "Video"],
  ["audio", "Audio"],
  ["keys", "Keys"],
  ["access", "Accessibility"],
];

function Slider({ label, value, min, max, step, onChange, format }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="flex items-center gap-4 py-2">
      <span className="w-40 shrink-0 text-xs uppercase tracking-[0.15em] text-white/70">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-1 flex-1 accent-red-600" />
      <span className="w-12 text-right font-mono text-xs text-white/80">{format ? format(value) : value}</span>
    </label>
  );
}

function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!value)} aria-pressed={value} className="flex w-full items-start gap-4 py-2 text-left">
      <span className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full border px-0.5 transition ${value ? "border-red-600 bg-red-600/40" : "border-white/25"}`}>
        <span className={`h-3.5 w-3.5 rounded-full bg-white transition ${value ? "translate-x-3.5" : ""}`} />
      </span>
      <span>
        <span className="block text-xs uppercase tracking-[0.15em] text-white/80">{label}</span>
        {hint && <span className="block text-[11px] normal-case tracking-normal text-white/45">{hint}</span>}
      </span>
    </button>
  );
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

export default function SettingsPanel({ onClose }: { onClose: () => void }) {
  const prefs = usePrefs((s) => s.prefs);
  const set = usePrefs((s) => s.set);
  const reset = usePrefs((s) => s.reset);
  const [tab, setTab] = useState<Tab>("controls");
  // tasta pe care o asteptam pentru o actiune
  const [binding, setBinding] = useState<Action | null>(null);

  useEffect(() => usePrefs.getState().init(), []);

  useEffect(() => {
    if (!binding) return;
    const grab = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code !== "Escape") {
        // daca tasta era deja folosita, cele doua actiuni schimba intre ele
        const keys = { ...prefs.keys };
        const other = (Object.keys(keys) as Action[]).find((a) => keys[a] === e.code && a !== binding);
        if (other) keys[other] = keys[binding];
        keys[binding] = e.code;
        set({ keys });
      }
      setBinding(null);
    };
    // inaintea traducerii tastelor
    window.addEventListener("keydown", grab, true);
    return () => window.removeEventListener("keydown", grab, true);
  }, [binding, prefs.keys, set]);

  const p = <K extends keyof Prefs>(k: K) => (v: Prefs[K]) => set({ [k]: v } as Partial<Prefs>);

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.key === "Escape" && !binding && onClose()}
      role="dialog"
      aria-label="Settings"
    >
      <div className="flex max-h-full w-full max-w-xl flex-col border border-white/15 bg-[#0b0a09] font-mono text-white">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <span className="font-display text-2xl tracking-[0.05em] text-bone">Settings</span>
          <button type="button" onClick={onClose} className="text-xs uppercase tracking-[0.2em] text-white/60 hover:text-white">
            Close ✕
          </button>
        </div>
        <div className="flex gap-1 overflow-x-auto border-b border-white/10 px-3">
          {TABS.map(([id, name]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`whitespace-nowrap px-3 py-3 text-[11px] uppercase tracking-[0.18em] ${tab === id ? "border-b-2 border-red-600 text-white" : "text-white/50 hover:text-white/80"}`}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {tab === "controls" && (
            <>
              <Slider label="Mouse sensitivity" value={prefs.sensitivity} min={0.2} max={3} step={0.05} onChange={p("sensitivity")} format={(v) => v.toFixed(2)} />
              <Toggle label="Invert Y-axis" value={prefs.invertY} onChange={p("invertY")} />
              <p className="mt-3 text-[11px] leading-relaxed text-white/45">
                Controller supported. Left stick to move, right stick to look around. A interact · B crouch · X hide under object · Y drop · LT sprint · RT hold breath · LB/RB lean · D-pad: up night vision, down throw, left disguise, right take pill · Start ready up.
              </p>
            </>
          )}
          {tab === "video" && (
            <>
              <Slider label="Field of view" value={prefs.fov} min={50} max={95} step={1} onChange={p("fov")} format={(v) => `${v}°`} />
              <div className="flex items-center gap-4 py-2">
                <span className="w-40 shrink-0 text-xs uppercase tracking-[0.15em] text-white/70">Graphics quality</span>
                <div className="flex gap-1">
                  {(["low", "medium", "high"] as Quality[]).map((q) => (
                    <button key={q} type="button" onClick={() => set({ quality: q })} className={`border px-3 py-1.5 text-[11px] uppercase tracking-[0.15em] ${prefs.quality === q ? "border-red-600 text-white" : "border-white/20 text-white/55"}`}>
                      {q}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-white/45">Low turns off shadows and lowers the resolution. Try it if the game feels choppy.</p>
            </>
          )}
          {tab === "audio" && (
            <>
              <Slider label="Master" value={prefs.master} min={0} max={1} step={0.01} onChange={p("master")} format={pct} />
              <Slider label="Music" value={prefs.music} min={0} max={1} step={0.01} onChange={p("music")} format={pct} />
              <Slider label="Sound effects" value={prefs.sfx} min={0} max={1} step={0.01} onChange={p("sfx")} format={pct} />
              <Slider label="Voice chat" value={prefs.voice} min={0} max={1} step={0.01} onChange={p("voice")} format={pct} />
            </>
          )}
          {tab === "keys" && (
            <>
              {(Object.keys(DEFAULT_KEYS) as Action[]).map((a) => (
                <div key={a} className="flex items-center justify-between border-b border-white/5 py-1.5">
                  <span className="text-xs text-white/75">{ACTION_NAMES[a]}</span>
                  <button
                    type="button"
                    onClick={() => setBinding(a)}
                    className={`min-w-20 border px-3 py-1 text-xs ${binding === a ? "animate-pulse border-red-600 text-red-400" : prefs.keys[a] !== DEFAULT_KEYS[a] ? "border-white/40 text-white" : "border-white/15 text-white/70"}`}
                  >
                    {binding === a ? "Press a key…" : keyLabel(prefs.keys[a])}
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => set({ keys: DEFAULT_KEYS })} className="mt-3 text-[11px] uppercase tracking-[0.18em] text-white/50 hover:text-white">
                Reset to defaults
              </button>
            </>
          )}
          {tab === "access" && (
            <>
              <Toggle label="Closed captions" hint="Shows sound effects on screen, with an arrow pointing to where they came from." value={prefs.captions} onChange={p("captions")} />
              <Toggle label="Colorblind mode" hint="Swaps red for orange and green for blue in menus and the HUD." value={prefs.colorblind} onChange={p("colorblind")} />
              <Toggle label="Reduce flashing" hint="Stops lights and the lantern from flickering. Recommended if you're sensitive to flashing lights." value={prefs.reduceFlicker} onChange={p("reduceFlicker")} />
              <Toggle
                label="Voice recognition"
                hint={speechSupported() ? "With your mic on, the Watchman listens for certain words. Say “help” or his name and he’ll come looking." : "Not supported in this browser (try Chrome or Edge). He can still hear how loud you are."}
                value={prefs.speech}
                onChange={p("speech")}
              />
            </>
          )}
        </div>
        <div className="flex justify-between border-t border-white/10 px-5 py-3">
          <button type="button" onClick={reset} className="text-[11px] uppercase tracking-[0.18em] text-white/45 hover:text-white">
            Restore defaults
          </button>
          <button type="button" onClick={onClose} className="bg-red-600 px-5 py-2 text-xs uppercase tracking-[0.2em] text-white hover:bg-red-500">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
