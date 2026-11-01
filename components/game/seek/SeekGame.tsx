"use client";
import { useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { Canvas } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import Logo from "@/components/landing/Logo";
import { CAMERA_POS } from "../world";
import { level } from "../level/level";
import { unlockAudio } from "../audio";
import {
  Banner,
  BatteryMeter,
  Crosshair,
  MovePad,
  PauseOverlay,
  lockPointer,
  EndActions,
  Feed,
  Panel,
  PanelHeading,
  Roster,
  SaveNote,
  primary,
  useHeldKey,
  useSessionSync,
  type SaveState,
} from "../ui";
import SeekWorld, { COUNT, DURATION } from "./SeekWorld";
import { useSeekStore } from "./store";

function Hud() {
  const battery = useSeekStore((s) => s.battery);
  const players = useSeekStore((s) => s.players);
  const feed = useSeekStore((s) => s.feed);
  const light = useSeekStore((s) => s.light);
  const room = useSeekStore((s) => s.room);
  const hidden = players.filter((p) => !p.caught).length;
  const left = Math.ceil((battery / 100) * DURATION);

  return (
    <div className="pointer-events-none absolute inset-0 font-mono text-[11px] uppercase tracking-[0.25em] text-white/70">
      <div className="absolute left-5 top-6 space-y-2 sm:left-10 sm:top-8">
        <p className="flex items-center gap-3">
          <span className="rec-dot h-2.5 w-2.5 rounded-full bg-red-600 shadow-[0_0_10px_#dc2626]" />
          <span className="text-red-500">REC</span>
          <span className="tabular-nums">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </span>
        </p>
        <p>
          Ascunse <span className="text-bone">{hidden}</span>/{players.length}
        </p>
        <p className="normal-case tracking-[0.08em] text-white/45">{room && `Ești ${room}`}</p>
      </div>
      <div className="absolute right-5 top-6 flex flex-col items-end gap-4 sm:right-10 sm:top-8">
        <BatteryMeter value={battery} />
        <p className={light.on ? (light.focus ? "text-beam" : "text-white/40") : "text-red-500"}>
          {light.on ? (light.focus ? "Concentrat" : "Larg") : "Stinsă"}
        </p>
        <div className="mt-2 hidden max-w-[16rem] sm:block">
          <Feed items={feed} />
        </div>
      </div>
      <p className="absolute inset-x-6 bottom-6 hidden text-center text-white/35 sm:bottom-8 md:block">
        WASD mergi · mouse-ul privești · click verifici ce ai în față · F lanterna · Shift concentrat · Esc pauză
      </p>
    </div>
  );
}

// numeri cu ochii inchisi: nu vezi nimic, dar auzi pe unde se duc
function CountOverlay() {
  const left = useSeekStore((s) => s.countLeft);
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-black/95 px-6 text-center font-mono uppercase">
      <p className="text-[11px] tracking-[0.35em] text-red-500/80">Ochii închiși</p>
      <p className="font-display text-7xl tabular-nums tracking-[0.04em] text-bone">{left || COUNT}</p>
      <p className="max-w-sm text-[11px] normal-case leading-relaxed tracking-[0.08em] text-white/55">
        Numeri cu fața la ușă. Ascultă pașii și ușile care scârțâie: ține minte pe unde s-au dus.
      </p>
    </div>
  );
}

function Toast() {
  const toast = useSeekStore((s) => s.toast);
  if (!toast) return null;
  return (
    <p
      key={toast.id}
      role="status"
      className="pointer-events-none absolute inset-x-0 top-[64%] z-10 text-center font-mono text-xs uppercase tracking-[0.25em] text-white/75 [animation:banner-fade_1.8s_forwards]"
    >
      {toast.text}
    </p>
  );
}

// pe telefon nu ai F si Shift: doua butoane jos
function TouchControls() {
  const light = useSeekStore((s) => s.light);
  const setLight = useSeekStore((s) => s.setLight);
  const pad = "pointer-events-auto border px-4 py-3 font-mono text-[10px] uppercase tracking-[0.25em] backdrop-blur-sm";

  return (
    <div className="absolute bottom-5 right-5 z-10 flex flex-col items-end gap-2 md:hidden">
      <button
        type="button"
        onClick={() => setLight({ on: !light.on })}
        className={`${pad} ${light.on ? "border-white/30 text-white/80" : "border-red-600 text-red-400"}`}
      >
        {light.on ? "Stinge" : "Aprinde"}
      </button>
      <button
        type="button"
        onPointerDown={() => setLight({ focus: true })}
        onPointerUp={() => setLight({ focus: false })}
        onPointerLeave={() => setLight({ focus: false })}
        className={`${pad} ${light.focus ? "border-beam text-beam" : "border-white/30 text-white/80"}`}
      >
        Concentrat
      </button>
    </div>
  );
}

function Briefing({ root }: { root: React.RefObject<HTMLDivElement | null> }) {
  const start = useSeekStore((s) => s.start);
  const begin = () => {
    unlockAudio();
    start();
    lockPointer(root);
  };

  return (
    <Panel>
      <PanelHeading label={`Dosar 01 / Seek · ${level.map.name}`} title="Cel care caută" />
      <p className="leading-relaxed text-white/65">
        Trei s-au ascuns prin {level.map.rooms.map((r) => r.name.replace(/^(în|pe|la) /, "")).join(", ")}. Goale sau nu,
        ascunzătorile arată la fel. Doar lumina îi trădează. Lanterna e în mâna ta: bate unde te uiți.
      </p>
      <ul className="space-y-2 border-t border-white/10 pt-6 font-mono text-xs leading-relaxed text-white/55">
        <li>— Întâi numeri până la {COUNT} cu ochii închiși. Ascultă pe unde se duc: pași, uși, scârțâit.</li>
        <li>— WASD sau săgețile ca să mergi, mouse-ul ca să te uiți în jur. Esc pune pauză.</li>
        <li>— Luminează și urmărește detaliile: ceva respiră, ceva se mișcă, ceva face bule.</li>
        <li>— Du-te până lângă ascunzătoare și dă click ca s-o verifici. Dacă e goală, pierzi baterie.</li>
        <li>— Cât stau în întuneric, ies și se furișează spre tine. Dacă prinzi pe cineva pe hol în lumină, e prins.</li>
        <li>— F stinge lanterna: nu consumă, dar ei se mișcă mai repede.</li>
        <li>— Shift sau click dreapta: fascicul concentrat, consumă mult.</li>
        <li>— Cine stă sub apă iese după aer. După un copac vezi doar dacă dai ocol; într-o scorbură, doar prin deschizătură.</li>
        <li>— Pune căștile: scârțâitul, frunzele, apa îți spun pe unde s-a mutat.</li>
      </ul>
      <button type="button" onClick={begin} autoFocus className={`${primary} w-full`}>
        Închide ochii și numără →
      </button>
    </Panel>
  );
}

function Verdict({ save }: { save: SaveState }) {
  const phase = useSeekStore((s) => s.phase);
  const end = useSeekStore((s) => s.end);
  const battery = useSeekStore((s) => s.battery);
  const players = useSeekStore((s) => s.players);
  const restart = useSeekStore((s) => s.restart);
  const won = phase === "won";
  const caught = players.filter((p) => p.caught).length;

  const title = won ? "I-ai găsit pe toți." : end?.reason === "touched" ? "Te-a atins." : "Lanterna s-a stins.";
  const lead = won
    ? `Ți-a mai rămas ${battery}% din baterie.`
    : end?.reason === "touched"
      ? `${end.by} a ajuns lângă tine pe întuneric. Ai prins ${caught} din ${players.length}.`
      : `Ai prins ${caught} din ${players.length}. Restul sunt încă în casă.`;

  return (
    <Panel late>
      <div className="space-y-4" aria-live="assertive">
        <PanelHeading label={won ? "Runda încheiată" : "Ai pierdut"} title={title} tone={won ? "beam" : "red"} />
        <p className="leading-relaxed text-white/65">{lead}</p>
      </div>
      <Roster players={players} />
      <div className="font-mono text-xs">
        <SaveNote save={save} />
      </div>
      <EndActions onRestart={restart} />
    </Panel>
  );
}

function useLightControls(root: React.RefObject<HTMLDivElement | null>) {
  const setLight = useSeekStore((s) => s.setLight);
  const setFocus = useCallback((focus: boolean) => setLight({ focus }), [setLight]);
  const playing = useSeekStore((s) => s.phase === "playing");
  useHeldKey("ShiftLeft", setFocus, playing);
  useHeldKey("ShiftRight", setFocus, playing);

  useEffect(() => {
    const el = root.current;
    const key = (e: KeyboardEvent) => {
      if ((e.code !== "KeyF" && e.code !== "Space") || e.repeat) return;
      if (useSeekStore.getState().phase !== "playing") return;
      e.preventDefault();
      setLight({ on: !useSeekStore.getState().light.on });
    };
    const down = (e: PointerEvent) => e.button === 2 && setFocus(true);
    const up = (e: PointerEvent) => e.button === 2 && setFocus(false);
    const menu = (e: Event) => e.preventDefault();

    window.addEventListener("keydown", key);
    el?.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    el?.addEventListener("contextmenu", menu);
    return () => {
      window.removeEventListener("keydown", key);
      el?.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      el?.removeEventListener("contextmenu", menu);
      document.body.style.cursor = "";
    };
  }, [root, setLight, setFocus]);
}

export default function SeekGame() {
  const root = useRef<HTMLDivElement>(null);
  const phase = useSeekStore((s) => s.phase);
  const round = useSeekStore((s) => s.round);
  const announcement = useSeekStore((s) => s.announcement);
  const paused = useSeekStore((s) => s.paused);
  const prompt = useSeekStore((s) => s.prompt);
  const save = useSessionSync("seek", useSeekStore);
  useLightControls(root);

  // la final mouse-ul se elibereaza, ca sa poti apasa pe butoane
  useEffect(() => {
    if (phase === "won" || phase === "lost") document.exitPointerLock?.();
  }, [phase]);

  return (
    <div ref={root} className="relative h-full w-full touch-none select-none bg-black">
      <Canvas
        key={round}
        shadows
        dpr={[1, 1.5]}
        camera={{ position: CAMERA_POS, fov: 62 }}
      >
        <SeekWorld />
        <EffectComposer>
          <Bloom intensity={0.7} luminanceThreshold={0.6} mipmapBlur />
          <Vignette darkness={0.75} />
        </EffectComposer>
      </Canvas>

      {phase === "playing" && (
        <>
          <Hud />
          <Crosshair prompt={prompt} />
          <Toast />
          <TouchControls />
          <MovePad />
        </>
      )}
      <Banner announcement={announcement} />

      <Link
        href="/"
        aria-label="Seek & Hide — acasă"
        className="absolute left-1/2 top-6 z-20 -translate-x-1/2 text-sm sm:top-8"
      >
        <Logo />
      </Link>

      {phase === "prep" && <CountOverlay />}
      {(phase === "prep" || phase === "playing") && paused && (
        <PauseOverlay
          onResume={() => lockPointer(root)}
          hint="WASD mergi · mouse-ul privești · click verifici · F lanterna · Shift concentrat"
        />
      )}
      {phase === "ready" && <Briefing root={root} />}
      {(phase === "won" || phase === "lost") && <Verdict save={save} />}
    </div>
  );
}
