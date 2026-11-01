"use client";
import { useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { Canvas } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import Logo from "@/components/landing/Logo";
import { CAMERA_POS } from "../world";
import { unlockAudio } from "../audio";
import { ITEM_NAME } from "../level/items";
import { KIND, isWater } from "../level/kinds";
import { level, spotById } from "../level/level";
import { toggleCrouch, touchInput } from "../player";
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
import HideWorld, { DURATION, PREP } from "./HideWorld";
import { useHideStore } from "./store";

function Meter({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="w-40 space-y-1.5">
      <p className="flex justify-between">
        <span>{label}</span>
        <span className="tabular-nums">{value}%</span>
      </p>
      <div className="h-1 bg-white/15">
        <div className={`h-full ${tone}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function PrepHud() {
  const left = useHideStore((s) => s.prepLeft);
  const players = useHideStore((s) => s.players);
  const begin = useHideStore((s) => s.begin);
  const mine = players.find((p) => p.you)?.spot;
  const spot = mine ? spotById(mine) : null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-4 px-6 pb-24 text-center font-mono text-[11px] uppercase tracking-[0.25em] text-white/70 md:pb-8">
      <p className="text-red-500">
        Paznicul numără la ușă · <span className="tabular-nums text-bone">{left}</span>
      </p>
      {spot ? (
        <div className="max-w-md space-y-2 normal-case tracking-normal">
          <p className="font-display text-2xl uppercase tracking-[0.04em] text-bone">{spot.name}</p>
          <p className="font-sans text-sm text-white/60">{spot.hint}</p>
        </div>
      ) : (
        <p>Mergi la un cerc de pe podea și apasă E ca să te ascunzi · E iei o cutie sau o pătură, Q te acoperi cu ea</p>
      )}
      {spot && (
        <button type="button" onClick={begin} className={`${primary} pointer-events-auto`}>
          Gata, sunt ascuns <span className="text-black/50">· Enter</span>
        </button>
      )}
    </div>
  );
}

function Hud() {
  const battery = useHideStore((s) => s.battery);
  const breath = useHideStore((s) => s.breath);
  const suspicion = useHideStore((s) => s.suspicion);
  const exposed = useHideStore((s) => s.exposed);
  const holding = useHideStore((s) => s.holding);
  const winded = useHideStore((s) => s.winded);
  const feed = useHideStore((s) => s.feed);
  const players = useHideStore((s) => s.players);
  const room = useHideStore((s) => s.room);
  const item = useHideStore((s) => s.item);
  const covered = useHideStore((s) => s.covered);
  const mine = players.find((p) => p.you)?.spot;
  const hidden = players.filter((p) => !p.caught).length;
  const underwater = mine ? isWater(spotById(mine).kind) : false;

  return (
    <div className="pointer-events-none absolute inset-0 font-mono text-[11px] uppercase tracking-[0.25em] text-white/70">
      {/* sub apa: totul e verde-albastru si inecat */}
      {underwater && <div aria-hidden className="absolute inset-0 bg-[#063540]/50 shadow-[inset_0_0_200px_rgba(0,20,30,0.9)]" />}
      {/* sub cutie sau patura: vezi doar printr-o crapatura */}
      {covered && !mine && <div aria-hidden className="absolute inset-0 shadow-[inset_0_0_260px_120px_rgba(0,0,0,0.92)]" />}
      {/* marginile se inroșesc cand lumina e pe tine */}
      <div
        aria-hidden
        className={`absolute inset-0 transition-opacity duration-300 ${exposed ? "opacity-100" : "opacity-0"} shadow-[inset_0_0_160px_rgba(220,38,38,0.55)]`}
      />
      <div className="absolute left-5 top-6 space-y-2 sm:left-10 sm:top-8">
        <p className="flex items-center gap-3">
          <span className="rec-dot h-2.5 w-2.5 rounded-full bg-red-600 shadow-[0_0_10px_#dc2626]" />
          <span className="text-red-500">REC</span>
        </p>
        <p>
          Ascunși <span className="text-bone">{hidden}</span>/{players.length}
        </p>
        <p className="normal-case tracking-[0.08em] text-white/45">
          {mine ? `Ești ${spotById(mine).label}` : `Ești ${room || "la vedere"}. Dacă te prinde lumina, te vede.`}
        </p>
        {item && !mine && (
          <p className="normal-case tracking-[0.08em] text-beam/70">
            {covered ? `Ești ${ITEM_NAME[item].with}: nu te mișca` : `Ai ${ITEM_NAME[item].name} · Q te acoperi · G o lași`}
          </p>
        )}
      </div>
      <div className="absolute right-5 top-6 flex flex-col items-end gap-4 sm:right-10 sm:top-8">
        <BatteryMeter value={battery} label="Lanterna lui" />
        <p className="text-white/40">Lanterna lui</p>
        <div className="mt-2 hidden max-w-[16rem] sm:block">
          <Feed items={feed} />
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-20 flex flex-col items-center gap-4 md:bottom-8">
        <p className={exposed ? "text-red-500" : "text-white/40"}>
          {underwater
            ? breath < 35
              ? "Rămâi fără aer! Ieși (E) sau ieși singur, cu zgomot."
              : "Sub apă. Aerul se termină: ieși cu E la timp."
            : exposed
            ? mine
              ? holding
                ? "Nu respira."
                : "Lumina e pe tine. Ține-ți respirația!"
              : covered
                ? "Lumina e pe tine. Nu te mișca!"
                : "Te-a prins lumina. Ieși din ea!"
            : winded
              ? "Ai rămas fără aer. Dă drumul la Space."
              : holding
                ? "Îți ții respirația"
                : mine
                  ? "Ține Space ca să nu respiri · E ca să ieși"
                  : "E te ascunzi · C te ghemuiești (nu se aud pașii) · Shift fugi (se aud de departe)"}
        </p>
        <div className="flex gap-6">
          <Meter label="Aer" value={breath} tone={breath < 30 ? "bg-red-600" : "bg-beam/80"} />
          <Meter label={mine ? "Te-a auzit" : "Te-a văzut"} value={suspicion} tone="bg-red-600" />
        </div>
      </div>
    </div>
  );
}

function Toast() {
  const toast = useHideStore((s) => s.toast);
  if (!toast) return null;
  return (
    <p
      key={toast.id}
      role="status"
      className="pointer-events-none absolute inset-x-0 top-[40%] z-10 text-center font-mono text-xs uppercase tracking-[0.25em] text-white/75 [animation:banner-fade_1.8s_forwards]"
    >
      {toast.text}
    </p>
  );
}

// pe telefon: butoane in loc de Space si E
function TouchControls() {
  const setHolding = useHideStore((s) => s.setHolding);
  const holding = useHideStore((s) => s.holding);
  const playing = useHideStore((s) => s.phase === "playing");
  const mine = useHideStore((s) => s.players.find((p) => p.you)?.spot);
  const item = useHideStore((s) => s.item);
  const covered = useHideStore((s) => s.covered);
  const pad =
    "pointer-events-auto border px-4 py-3 font-mono text-[10px] uppercase tracking-[0.25em] backdrop-blur-sm";
  return (
    <div className="absolute bottom-5 right-5 z-10 flex flex-col items-end gap-2 md:hidden">
      <button
        type="button"
        onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyE" }))}
        className={`${pad} border-white/30 text-white/80`}
      >
        {mine ? "Ieși" : "Ascunde-te / Ia"}
      </button>
      {!mine && item && (
        <button
          type="button"
          onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyQ" }))}
          className={`${pad} ${covered ? "border-beam text-beam" : "border-white/30 text-white/80"}`}
        >
          {covered ? "Ieși de sub ea" : "Acoperă-te"}
        </button>
      )}
      {!mine && (
        <>
          <button type="button" onClick={toggleCrouch} className={`${pad} border-white/30 text-white/80`}>
            Ghemuit
          </button>
          <button
            type="button"
            onPointerDown={() => (touchInput.run = true)}
            onPointerUp={() => (touchInput.run = false)}
            onPointerLeave={() => (touchInput.run = false)}
            className={`${pad} border-white/30 text-white/80`}
          >
            Fugi
          </button>
        </>
      )}
      {playing && (
        <button
          type="button"
          onPointerDown={() => setHolding(true)}
          onPointerUp={() => setHolding(false)}
          onPointerLeave={() => setHolding(false)}
          className={`${pad} ${holding ? "border-beam text-beam" : "border-white/30 text-white/80"}`}
        >
          Nu respira
        </button>
      )}
    </div>
  );
}

function Briefing({ root }: { root: React.RefObject<HTMLDivElement | null> }) {
  const start = useHideStore((s) => s.start);
  const begin = () => {
    unlockAudio();
    start();
    lockPointer(root);
  };

  return (
    <Panel>
      <PanelHeading label={`Dosar 02 / Hide · ${level.map.name}`} title="Cel care se ascunde" />
      <p className="leading-relaxed text-white/65">
        Paznicul are o lanternă și {DURATION} de secunde de baterie. Tu și încă doi vă ascundeți prin {level.map.rooms.length}{" "}
        zone: {level.map.rooms.map((r) => r.name.replace(/^(în|pe|la) /, "")).join(", ")}. Rezistă până i se stinge
        lumina.
      </p>
      <ul className="space-y-2 border-t border-white/10 pt-6 font-mono text-xs leading-relaxed text-white/55">
        <li>— Paznicul numără până la {PREP} cu fața la ușă. Atât ai: mergi la un cerc și apasă E.</li>
        <li>— WASD mergi, mouse-ul privești. Shift fugi, dar pașii se aud de departe. C te ghemuiești: abia te aude și te vede mai greu.</li>
        <li>— La vedere, dacă te prinde lanterna lui, te vede. Ascultă-i pașii: știi mereu unde e.</li>
        <li>— Ascuns, când lumina e pe tine, ține Space: nu respiri. Aerul se termină.</li>
        {level.map.spots.some((s) => isWater(s.kind)) && (
          <li>
            — Sub apă ({level.map.spots.filter((s) => isWater(s.kind)).map((s) => s.name.toLowerCase()).join(", ")}) nu te
            vede, dar ai aer doar {Math.min(...level.map.spots.filter((s) => isWater(s.kind)).map((s) => KIND[s.kind].air!))}{" "}
            secunde. Dacă nu ieși la timp, ieși cu zgomot.
          </li>
        )}
        <li>— Cutii, pături, crengi: E le iei, Q te acoperi cu ele. Nemișcat ești doar un lucru uitat pe jos.</li>
        <li>— Poți ieși (E) și te poți muta în timp ce caută, dar ușile scârțâie. Și ceilalți se mută.</li>
        <li>— Unele locuri le verifică din reflex: dulapul, lada.</li>
      </ul>
      <button type="button" onClick={begin} autoFocus className={`${primary} w-full`}>
        Intră →
      </button>
    </Panel>
  );
}

function Verdict({ save }: { save: SaveState }) {
  const phase = useHideStore((s) => s.phase);
  const players = useHideStore((s) => s.players);
  const restart = useHideStore((s) => s.restart);
  const won = phase === "won";
  const others = players.filter((p) => !p.you);
  const saved = others.filter((p) => !p.caught).length;
  const mine = players.find((p) => p.you)?.spot;
  const room = useHideStore((s) => s.room);

  return (
    <Panel late={!won}>
      <div className="space-y-4" aria-live="assertive">
        <PanelHeading
          label={won ? "Ai scăpat" : "Prins"}
          title={won ? "Lanterna lui s-a stins." : "Te-a găsit."}
          tone={won ? "beam" : "red"}
        />
        <p className="leading-relaxed text-white/65">
          {won
            ? `Ai rezistat. Din ceilalți, ${saved === 0 ? "n-a scăpat nimeni" : `au scăpat ${saved}`}.`
            : `Erai ${mine ? spotById(mine).label : room || "la vedere"}. ${level.map.name} a mai câștigat o rundă.`}
        </p>
      </div>
      <Roster players={players} />
      <div className="font-mono text-xs">
        <SaveNote save={save} />
      </div>
      <EndActions onRestart={restart} />
    </Panel>
  );
}

export default function HideGame() {
  const root = useRef<HTMLDivElement>(null);
  const phase = useHideStore((s) => s.phase);
  const round = useHideStore((s) => s.round);
  const announcement = useHideStore((s) => s.announcement);
  const setHolding = useHideStore((s) => s.setHolding);
  const paused = useHideStore((s) => s.paused);
  const prompt = useHideStore((s) => s.prompt);
  const save = useSessionSync("hide", useHideStore);

  const hold = useCallback((held: boolean) => setHolding(held), [setHolding]);
  useHeldKey("Space", hold, phase === "playing");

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
        <HideWorld />
        <EffectComposer>
          <Bloom intensity={0.7} luminanceThreshold={0.6} mipmapBlur />
          <Vignette darkness={0.75} />
        </EffectComposer>
      </Canvas>

      {phase === "prep" && <PrepHud />}
      {phase === "playing" && <Hud />}
      {(phase === "prep" || phase === "playing") && (
        <>
          <Crosshair prompt={prompt} />
          <Toast />
          <TouchControls />
          <MovePad />
        </>
      )}
      {(phase === "prep" || phase === "playing") && paused && (
        <PauseOverlay onResume={() => lockPointer(root)} hint="WASD mergi · Shift fugi · C ghemuit · E te ascunzi sau iei · Q te acoperi · Space nu respiri" />
      )}
      <Banner announcement={announcement} />

      <Link
        href="/"
        aria-label="Seek & Hide — acasă"
        className="absolute left-1/2 top-6 z-20 -translate-x-1/2 text-sm sm:top-8"
      >
        <Logo />
      </Link>

      {phase === "ready" && <Briefing root={root} />}
      {(phase === "won" || phase === "lost") && <Verdict save={save} />}
    </div>
  );
}
