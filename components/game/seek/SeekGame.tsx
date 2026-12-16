"use client";
import Tips from "../Tips";
import { usePrefs, useQuality } from "../prefs";
import { usePerfSampler } from "@/lib/report/perf";
import Captions from "../Captions";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Canvas } from "@react-three/fiber";
import Logo from "@/components/landing/Logo";
import { useT } from "@/lib/i18n/client";
import { useProgressStore } from "../progress";
import { ENDINGS, MERCY_NIGHTS, taleFor, type EndingId } from "../story";
import { CAMERA_POS } from "../world";
import PostFX from "../PostFX";
import { ShaderWarmup } from "../LightBudget";
import { level } from "../level/level";
import { unlockAudio } from "../audio";
import { onTouch } from "../player";
import { POWERS, POWER_IDS } from "./powers";
import {
  CamFrame,
  Scoreboard,
  StatusHud,
  Banner,
  BatteryMeter,
  Crosshair,
  MovePad,
  PauseOverlay,
  lockPointer,
  useRoundStarted,
  EndActions,
  Feed,
  Panel,
  PanelHeading,
  Roster,
  SaveNote,
  primary,
  ghost,
  useHeldKey,
  useSessionSync,
  type SaveState,
} from "../ui";
import SeekWorld, { COUNT } from "./SeekWorld";
import { POLICE_TIME, seekLevel, useSeekStore } from "./store";
import { SEEK_DIFFICULTIES, SEEK_LEVELS } from "./rules";
import { activeDaily } from "../daily";
import { DailyNote, ScorePost } from "../Leaderboard";
import { GRADE_TONE, gradeFor } from "../hide/rules";
import ProgressCard, { RewardNote } from "../ProgressCard";
import type { Reward } from "../progress";
import { onHostStart, useCoop } from "../net/coop";
import { CoopHud } from "../net/CoopPanel";
import SeekTutorial from "./SeekTutorial";

function Hud() {
  const t = useT();
  const battery = useSeekStore((s) => s.battery);
  const players = useSeekStore((s) => s.players);
  const feed = useSeekStore((s) => s.feed);
  const light = useSeekStore((s) => s.light);
  const room = useSeekStore((s) => s.room);
  const phone = useSeekStore((s) => s.phone);
  const dialing = useSeekStore((s) => s.dialing);
  const police = useSeekStore((s) => s.police);
  const hidden = players.filter((p) => !p.caught).length;
  const left = Math.ceil((battery / 100) * seekLevel().battery);
  // tastele: primele secunde ale rundei, apoi dispar (sunt si in pauza, la Esc)
  const [tips, setTips] = useState(true);
  useEffect(() => {
    const id = window.setTimeout(() => setTips(false), 10000);
    return () => window.clearTimeout(id);
  }, []);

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
          {t({ en: "Hidden", ro: "Ascunse" })} <span className="text-bone">{hidden}</span>/{players.length}
        </p>
        <p className="normal-case tracking-[0.08em] text-white/45">{room && t({ en: `You're ${room}`, ro: `Ești ${room}` })}</p>
        {police >= 0 ? (
          <>
            <p className="normal-case tracking-[0.08em] text-sky-300">
              {t({ en: `Police arriving in 0:${String(police).padStart(2, "0")}. Find the rest!`, ro: `Poliția ajunge în 0:${String(police).padStart(2, "0")}. Găsește-i pe ceilalți!` })}
            </p>
            {/* ceasul REC e la consum normal: lumina concentrata si cautarile in gol il scurteaza; spunem din timp */}
            {left < police + 10 && (
              <p className="normal-case tracking-[0.08em] text-[#ffb347]">
                {t({
                  en: "Your lantern may die first. Focusing the beam drains it 2.5× faster, and every empty search costs battery.",
                  ro: "Lanterna s-ar putea stinge înainte. Lumina concentrată o consumă de 2,5 ori mai repede, iar fiecare căutare în gol costă baterie.",
                })}
              </p>
            )}
          </>
        ) : dialing ? (
          <p className="normal-case tracking-[0.08em] text-red-500">
            {t({ en: `Someone is dialing the police ${phone?.room ?? ""}! ${dialing.progress}%`, ro: `Cineva sună la poliție ${phone?.room ?? ""}! ${dialing.progress}%` })}
          </p>
        ) : (
          phone && (
            <p className="normal-case tracking-[0.08em] text-white/30">
              {t({ en: `The old phone is ${phone.room}. Don't let them reach it.`, ro: `Telefonul vechi e ${phone.room}. Nu-i lăsa să ajungă la el.` })}
            </p>
          )
        )}
      </div>
      <div className="absolute right-5 top-6 flex flex-col items-end gap-4 sm:right-10 sm:top-8">
        <BatteryMeter value={battery} label={t({ en: "Battery", ro: "Baterie" })} />
        <p className={light.on ? (light.focus ? "text-beam" : "text-white/40") : "text-red-500"}>
          {light.on ? (light.focus ? t({ en: "Focused", ro: "Concentrat" }) : t({ en: "Wide", ro: "Larg" })) : t({ en: "Off", ro: "Stinsă" })}
        </p>
        <div className="mt-2 hidden max-w-[16rem] sm:block">
          <Feed items={feed} />
        </div>
      </div>
      <Powers />
      <p className={`absolute inset-x-6 bottom-6 hidden text-center text-white/35 transition-opacity duration-700 sm:bottom-8 [@media(pointer:fine)]:block ${tips ? "" : "opacity-0"}`}>
        {t({
          en: "WASD move · mouse to look · click to search what's in front of you · F lantern · Shift focus beam · Esc pause",
          ro: "WASD mergi · mouse-ul privești · click verifici ce ai în față · F lanterna · Shift concentrat · Esc pauză",
        })}
      </p>
    </div>
  );
}

// puterile tale: tasta, numele, cat mai e pana le poti folosi
function Powers() {
  const t = useT();
  const powers = useSeekStore((s) => s.powers);
  return (
    <>
      {powers.sensing && <div aria-hidden className="absolute inset-0 shadow-[inset_0_0_220px_rgba(150,0,0,0.55)]" />}
      <div className="absolute inset-x-0 bottom-14 hidden justify-center gap-6 sm:bottom-16 [@media(pointer:fine)]:flex">
        {POWER_IDS.map((id) => {
          const left = powers[id];
          const on = (id === "sense" && powers.sensing) || (id === "stalk" && powers.stalking);
          return (
            <p key={id} title={t(POWERS[id].text)} className={on ? "text-red-400" : left ? "text-white/30" : "text-white/80"}>
              <span className="mr-2 border border-current px-1.5 py-0.5">{POWERS[id].key}</span>
              {t(POWERS[id].name)}
              {left > 0 && <span className="ml-2 tabular-nums">{left}s</span>}
            </p>
          );
        })}
      </div>
    </>
  );
}

// numeri cu ochii inchisi: nu vezi nimic, dar auzi pe unde se duc
function CountOverlay() {
  const t = useT();
  const left = useSeekStore((s) => s.countLeft);
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-black/95 px-6 text-center font-mono uppercase">
      <p className="text-[11px] tracking-[0.35em] text-red-500/80">{t({ en: "Eyes shut", ro: "Ochii închiși" })}</p>
      <p className="font-display text-7xl tabular-nums tracking-[0.04em] text-bone">{left || COUNT}</p>
      <p className="max-w-sm text-[11px] normal-case leading-relaxed tracking-[0.08em] text-white/55">
        {t({
          en: "You're counting, facing the door. Listen for footsteps and creaking doors, and remember where they went.",
          ro: "Numeri cu fața la ușă. Ascultă pașii și ușile care scârțâie: ține minte pe unde s-au dus.",
        })}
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
  const t = useT();
  const light = useSeekStore((s) => s.light);
  const setLight = useSeekStore((s) => s.setLight);
  const powers = useSeekStore((s) => s.powers);
  const pad = "pointer-events-auto border px-4 py-3 font-mono text-[10px] uppercase tracking-[0.25em] backdrop-blur-sm";
  const press = (code: string) => window.dispatchEvent(new KeyboardEvent("keydown", { code }));

  return (
    <div className="absolute bottom-5 right-5 z-10 flex flex-col items-end gap-2 [@media(pointer:fine)]:hidden">
      <div className="flex gap-2">
        {POWER_IDS.map((id) => (
          <button key={id} type="button" onClick={() => press(POWERS[id].code)} className={`${pad} ${powers[id] ? "border-white/15 text-white/35" : "border-white/30 text-white/80"}`}>
            {t(POWERS[id].name)}
            {powers[id] > 0 ? ` ${powers[id]}s` : ""}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setLight({ on: !light.on })}
        className={`${pad} ${light.on ? "border-white/30 text-white/80" : "border-red-600 text-red-400"}`}
      >
        {light.on ? t({ en: "Light off", ro: "Stinge" }) : t({ en: "Light on", ro: "Aprinde" })}
      </button>
      <button
        type="button"
        onPointerDown={() => setLight({ focus: true })}
        onPointerUp={() => setLight({ focus: false })}
        onPointerLeave={() => setLight({ focus: false })}
        className={`${pad} ${light.focus ? "border-beam text-beam" : "border-white/30 text-white/80"}`}
      >
        {t({ en: "Focus beam", ro: "Concentrat" })}
      </button>
    </div>
  );
}

function Briefing({ root }: { root: React.RefObject<HTMLDivElement | null> }) {
  const t = useT();
  const start = useSeekStore((s) => s.start);
  const story = useProgressStore((s) => s.progress.story);
  const hydrate = useProgressStore((s) => s.hydrate);
  const difficulty = useSeekStore((s) => s.difficulty);
  const setDifficulty = useSeekStore((s) => s.setDifficulty);
  useEffect(() => {
    void hydrate();
  }, [hydrate]);
  const daily = activeDaily();
  const begin = () => {
    unlockAudio();
    start();
    lockPointer(root);
  };
  const rooms = level.map.rooms.map((r) => t(r.name).replace(/^(în|pe|la|in the|in) /, "")).join(", ");
  // cu prietenii: tu esti Paznicul lor; runda o porneste gazda lor (primul care se ascunde), pentru toti odata
  const room = useCoop((s) => s.room);
  const hiders = useCoop((s) => s.members.filter((m) => m.role === "hide").length);
  const beginRef = useRef(begin);
  useEffect(() => {
    beginRef.current = begin;
  });
  useEffect(() => {
    if (!room) return;
    onHostStart(() => beginRef.current());
    return () => onHostStart(null);
  }, [room]);

  return (
    <Panel>
      <PanelHeading label={`${t({ en: "Watchman", ro: "Dosar 01 / Seek" })} · ${t(level.map.name)}`} title={t({ en: "Find them all", ro: "Cel care caută" })} />
      <blockquote className="space-y-1 border-l-2 border-red-700/70 pl-4 font-serif text-[15px] italic leading-relaxed text-white/70">
        {taleFor(level.map.id).madman.map((line) => (
          <p key={line.en}>{t(line)}</p>
        ))}
      </blockquote>
      {story.holder ? (
        <div className="space-y-2 border border-[#ffb347]/50 bg-[#ffb347]/5 p-4 text-sm text-white/75">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#ffb347]">{t({ en: "The lantern is yours", ro: "Lanterna e la tine" })}</p>
          <p>
            {t({
              en: "You took it, and now it's pulling you toward them. Find them all and it's yours forever. Go three nights without finding anyone, and it goes dark for good, and takes you with it.",
              ro: "Ai luat-o. Acum te trage spre ei. Găsește-i pe toți și rămâne a ta pentru totdeauna. Nu găsi pe nimeni, trei nopți la rând, și se stinge definitiv, și te ia cu ea.",
            })}
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/45">
            {t({ en: "Nights without a catch", ro: "Nopți fără să găsești pe nimeni" })}: {story.mercy}/{MERCY_NIGHTS}
          </p>
        </div>
      ) : (
        <p className="text-sm leading-relaxed text-white/50">
          {t({
            en: "In the story, the Watchman is Jake Morrison. Take his lantern on the final night, at Home, and the next Watchman will be you.",
            ro: "În poveste, Paznicul e Jake Morrison. Ia-i lanterna în ultima noapte, Acasă, și cel care caută aici vei fi tu.",
          })}
        </p>
      )}
      <p className="leading-relaxed text-white/65">
        {t({
          en: `Three people are hiding somewhere in: ${rooms}. Empty or not, every hiding spot looks the same. Only your light gives them away, and it shines wherever you look.`,
          ro: `Trei s-au ascuns prin: ${rooms}. Goale sau nu, ascunzătorile arată la fel. Doar lumina îi trădează. Lanterna e în mâna ta: bate unde te uiți.`,
        })}
      </p>
      <ul className="space-y-2 border-t border-white/10 pt-6 font-mono text-xs leading-relaxed text-white/55">
        <li>— {t({ en: `First, count to ${COUNT} with your eyes shut. Listen to where they go: footsteps, doors, creaking floors.`, ro: `Întâi numeri până la ${COUNT} cu ochii închiși. Ascultă pe unde se duc: pași, uși, scârțâit.` })}</li>
        <li>— {t(
            onTouch(
              { en: "WASD or arrow keys to move, mouse to look around. Esc to pause.", ro: "WASD sau săgețile ca să mergi, mouse-ul ca să te uiți în jur. Esc pune pauză." },
              { en: "Arrows on the left to move, drag the screen to look around.", ro: "Săgețile din stânga ca să mergi, tragi pe ecran ca să te uiți în jur." },
            ),
          )}</li>
        <li>— {t({ en: "Shine your light and watch closely: a breath, a twitch, a bubble.", ro: "Luminează și urmărește detaliile: ceva respiră, ceva se mișcă, ceva face bule." })}</li>
        <li>— {t({ en: `Walk up to a hiding spot and ${onTouch("click", "tap")} to search it. If it's empty, your lantern loses power.`, ro: `Du-te până lângă ascunzătoare și ${onTouch("dă click", "atinge ecranul")} ca s-o verifici. Dacă e goală, pierzi baterie.` })}</li>
        <li>— {t({ en: "In the dark, they creep out and sneak up on you. Catch one out in the open with your light and they're yours.", ro: "Cât stau în întuneric, ies și se furișează spre tine. Dacă prinzi pe cineva pe hol în lumină, e prins." })}</li>
        <li>— {t({ en: `There's an old phone in the house. If one of them reaches it and finishes dialing, the police arrive ${POLICE_TIME} seconds later and you lose. Catch the caller in your light to cut the call.`, ro: `În casă e un telefon vechi. Dacă unul dintre ei ajunge la el și termină de format, poliția vine în ${POLICE_TIME} de secunde și pierzi. Prinde-l în lumină cât sună și apelul se oprește.` })}</li>
        <li>
          — {t({
            en: `Your powers recharge after each use. ${onTouch("Q ", "")}Sense: hiding spots with someone in them tremble for 3 seconds. ${onTouch("E ", "")}Stalk: for 6 seconds no one can sense you. ${onTouch("R ", "")}Warp: reappear somewhere else in the house.`,
            ro: `Puterile se reîncarcă după fiecare folosire. ${onTouch("Q ", "")}Simț: ascunzătorile ocupate tremură 3 secunde. ${onTouch("E ", "")}Pândă: 6 secunde nu te simte nimeni. ${onTouch("R ", "")}Salt: apari în altă parte a casei.`,
          })}
        </li>
        <li>— {t({ en: `${onTouch("F", "Light off")} turns your lantern off. It saves power, but they move faster.`, ro: `${onTouch("F", "Stinge")} oprește lanterna: nu consumă, dar ei se mișcă mai repede.` })}</li>
        <li>— {t(
            onTouch(
              { en: "Shift or right-click for a focused beam. It drains power fast.", ro: "Shift sau click dreapta: fascicul concentrat, consumă mult." },
              { en: "Hold Focus beam for a narrow, stronger light. It drains power fast.", ro: "Ține Concentrat pentru o lumină îngustă și puternică. Consumă mult." },
            ),
          )}</li>
        <li>— {t({ en: "Anyone underwater has to come up for air. Someone behind a tree only shows if you walk around it, and inside a hollow log, only if you shine into the opening.", ro: "Cine stă sub apă iese după aer. După un copac vezi doar dacă dai ocol; într-o scorbură, doar prin deschizătură." })}</li>
        <li>— {t({ en: "Wear headphones. Creaks, rustling leaves and splashing water tell you where they went.", ro: "Pune căștile: scârțâitul, frunzele, apa îți spun pe unde s-a mutat." })}</li>
        <li>— {t({ en: "Stand close to someone's hiding spot and they get nervous: you'll hear small creaks and rustles from inside. Stay too long and they bolt.", ro: "Stai lângă ascunzătoarea cuiva și îl apucă frica: auzi mici scârțâituri dinăuntru. Stai prea mult și fuge." })}</li>
        <li>— {t({ en: "Not every sound is them. Sometimes one throws something across the house to lure you away.", ro: "Nu orice zgomot e de la ei. Uneori unul aruncă ceva în cealaltă parte a casei, ca să te tragă departe." })}</li>
      </ul>
      {daily && !room && <DailyNote daily={daily} />}
      {!room && !daily && (
        <div className="space-y-2 border-t border-white/10 pt-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">{t({ en: "Difficulty", ro: "Dificultate" })}</p>
          <div className="flex flex-wrap gap-2">
            {SEEK_DIFFICULTIES.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={difficulty === d}
                onClick={() => setDifficulty(d)}
                className={`border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.2em] transition ${difficulty === d ? "border-red-600 bg-red-950/40 text-white" : "border-white/15 text-white/55 hover:border-white/40"}`}
              >
                {t(SEEK_LEVELS[d].name)}
              </button>
            ))}
          </div>
          <p className="text-sm text-white/50">{t(SEEK_LEVELS[difficulty].text)}</p>
          <p className="font-mono text-[10px] text-white/40">
            {t({ en: "XP multiplier", ro: "Experiență" })} × {SEEK_LEVELS[difficulty].xp.toFixed(2)}
          </p>
        </div>
      )}
      <ProgressCard />
      {room ? (
        <div className="space-y-2 border border-red-700/50 bg-red-950/20 px-4 py-3 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-white/75">
            {hiders
              ? t({ en: `You're the Watchman for ${hiders} ${hiders === 1 ? "friend" : "friends"}. Waiting for their host to start…`, ro: `Ești Paznicul pentru ${hiders} ${hiders === 1 ? "prieten" : "prieteni"}. Așteptăm să pornească gazda lor…` })
              : t({ en: "You're the Watchman. Send the invite link to your friends; the first one to join hides and starts the round.", ro: "Ești Paznicul. Trimite linkul prietenilor; primul intrat se ascunde și pornește runda." })}
          </p>
          <p className="text-xs text-white/45">{t({ en: "No bots tonight: the ones hiding are your friends. They hear your steps; you hear theirs.", ro: "Fără boți în seara asta: cei ascunși sunt prietenii tăi. Îți aud pașii; le auzi pașii." })}</p>
        </div>
      ) : (
        <button type="button" onClick={begin} autoFocus className={`${primary} w-full`}>
          {t({ en: "Shut your eyes and count →", ro: "Închide ochii și numără →" })}
        </button>
      )}
    </Panel>
  );
}

function Verdict({ save }: { save: SaveState }) {
  const t = useT();
  const phase = useSeekStore((s) => s.phase);
  const end = useSeekStore((s) => s.end);
  const battery = useSeekStore((s) => s.battery);
  // bateria s-a terminat cat politia era pe drum
  const police = useSeekStore((s) => s.police);
  const policeComing = end?.reason === "battery" && police > 0;
  const players = useSeekStore((s) => s.players);
  const restart = useSeekStore((s) => s.restart);
  const score = useSeekStore((s) => s.score);
  const won = phase === "won";
  const caught = players.filter((p) => p.caught).length;
  // povestea: daca tii lanterna, fiecare noapte conteaza
  const total = score.hunt + score.precision + score.speed + score.stealth;
  const grade = gradeFor(total, won, false);
  const [ending, setEnding] = useState<EndingId | null>(null);
  const [reward, setReward] = useState<Reward | null>(null);
  const recorded = useRef(false);
  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    const progress = useProgressStore.getState();
    setEnding(progress.seekNight(caught, won));
    const g = useSeekStore.getState();
    const net = useCoop.getState().room !== "";
    const difficulty = net ? "normal" : g.difficulty;
    setReward(
      progress.record(
        { mode: "seek", map: level.map.id, difficulty, won, escaped: false, alt: false, rescued: 0, secret: false, grade, ran: false, disarmed: 0, vents: 0, hall: g.stats.hall, empty: g.stats.empty, hangUps: g.stats.hangUps, daily: Boolean(activeDaily()) },
        total,
        SEEK_LEVELS[difficulty].xp,
      ),
    );
  }, [caught, won, grade, total]);
  const endingInfo = ending ? ENDINGS.find((e) => e.id === ending) : null;

  const title = won
    ? t({ en: "You found them all.", ro: "I-ai găsit pe toți." })
    : end?.reason === "police"
      ? t({ en: "The police arrived.", ro: "A venit poliția." })
      : end?.reason === "touched"
        ? t({ en: "Someone got to you.", ro: "Te-a atins." })
        : end?.reason === "escaped"
          ? t({ en: "They got out.", ro: "Au scăpat." })
          : policeComing
            ? t({ en: "Your light died before the police came.", ro: "Lanterna s-a stins înainte să vină poliția." })
            : t({ en: "Your light died.", ro: "Lanterna s-a stins." });
  const lead = won
    ? t({ en: `Your lantern had ${battery}% power left.`, ro: `Ți-a mai rămas ${battery}% din baterie.` })
    : end?.reason === "police"
      ? t({ en: `Sirens outside, flashlights at the door. You caught ${caught} of ${players.length}; the rest walked out into the red and blue.`, ro: `Sirene afară, lanterne la ușă. Ai prins ${caught} din ${players.length}; ceilalți au ieșit în lumina roșie și albastră.` })
    : end?.reason === "touched"
      ? t({ en: `${end.by} got to you in the dark. You caught ${caught} of ${players.length}.`, ro: `${end.by} a ajuns lângă tine pe întuneric. Ai prins ${caught} din ${players.length}.` })
    : end?.reason === "escaped"
      ? t({ en: `Everyone you didn't catch made it out of the house. You caught ${caught} of ${players.length}.`, ro: `Toți cei pe care nu i-ai prins au ieșit din casă. Ai prins ${caught} din ${players.length}.` })
      : policeComing
        ? t({
            en: `The police were still ${police} seconds away, but your battery ran out first. Focusing the beam and searching empty spots drain it faster than the REC clock shows. You caught ${caught} of ${players.length}.`,
            ro: `Poliția mai avea ${police} secunde până ajungea, dar ți s-a terminat bateria înainte. Lumina concentrată și căutările în gol o consumă mai repede decât arată ceasul REC. Ai prins ${caught} din ${players.length}.`,
          })
        : t({ en: `You caught ${caught} of ${players.length}. The rest are still out there.`, ro: `Ai prins ${caught} din ${players.length}. Restul sunt încă înăuntru.` });

  return (
    <Panel late>
      <div className="flex items-start justify-between gap-6">
        <div className="space-y-4" aria-live="assertive">
          <PanelHeading label={won ? t({ en: "Round over", ro: "Runda încheiată" }) : t({ en: "You lose", ro: "Ai pierdut" })} title={title} tone={won ? "beam" : "red"} />
          <p className="leading-relaxed text-white/65">{lead}</p>
        </div>
        <div className="shrink-0 text-center">
          <p className={`font-display text-7xl font-bold leading-none ${GRADE_TONE[grade]}`}>{grade}</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">{t({ en: "Grade", ro: "Nota" })}</p>
        </div>
      </div>
      {endingInfo && (
        <div className="border-l-2 border-[#ffb347]/70 pl-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#ffb347]/80">
            {t({ en: "Ending", ro: "Final" })}: {t(endingInfo.title)}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-white/60">{t(endingInfo.text)}</p>
        </div>
      )}
      <Roster players={players} />
      <Scoreboard
        rows={[
          { label: t({ en: "Hunt", ro: "Vânătoare" }), value: score.hunt, hint: t({ en: "everyone you caught (more for catches in the open)", ro: "pe cine ai prins (pe hol, mai mult)" }) },
          { label: t({ en: "Precision", ro: "Precizie" }), value: score.precision, hint: t({ en: "every empty search costs you", ro: "fiecare verificare greșită scade" }) },
          { label: t({ en: "Speed", ro: "Viteză" }), value: score.speed, hint: t({ en: "how much power you had left", ro: "cât ți-a rămas din baterie" }) },
          { label: t({ en: "Stalking", ro: "Pândă" }), value: score.stealth, hint: t({ en: "time spent hunting in the dark", ro: "cât ai stat pe întuneric, cu lanterna stinsă" }) },
        ]}
      />
      {reward && <RewardNote reward={reward} />}
      <ScorePost mode="seek" map={level.map.id} difficulty={useCoop.getState().room ? "normal" : useSeekStore.getState().difficulty} score={total} grade={grade} won={won} />
      <div className="font-mono text-xs">
        <SaveNote save={save} />
      </div>
      <EndActions
        onRestart={restart}
        share={t({
          en: `I hunted down ${caught} of ${players.length} hiders in ${t(level.map.name)}. Grade: ${grade}. Think you can hide from me? SEEK & HIDE`,
          ro: `Am prins ${caught} din ${players.length} în ${t(level.map.name)}. Nota: ${grade}. Crezi că te poți ascunde de mine? SEEK & HIDE`,
        })}
      />
      {endingInfo && (
        <Link href="/dosar" className={`${ghost} w-full text-center`}>
          {t({ en: "View your case file", ro: "Deschide dosarul" })}
        </Link>
      )}
    </Panel>
  );
}

// tu nu stii unde sunt: doar cine a fost prins
function Status() {
  const players = useSeekStore((s) => s.players);
  return (
    <div className="hidden [@media(pointer:fine)]:block">
      <StatusHud rows={players.map((p) => ({ name: p.name, status: p.caught ? "caught" : "unknown" }))} />
    </div>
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
  const t = useT();
  const quality = useQuality();
  const root = useRef<HTMLDivElement>(null);
  const phase = useSeekStore((s) => s.phase);
  const round = useSeekStore((s) => s.round);
  const announcement = useSeekStore((s) => s.announcement);
  const paused = useSeekStore((s) => s.paused);
  // pana prinzi mouse-ul in runda noua, pauza e de fapt startul ei
  const started = useRoundStarted(round, (phase === "prep" || phase === "playing") && !paused);
  const prompt = useSeekStore((s) => s.prompt);
  const save = useSessionSync("seek", useSeekStore);
  const inRoom = useCoop((s) => s.room !== "");
  // cat de bine a mers runda (pentru noi, anonim)
  usePerfSampler("seek", level.map.id, usePrefs((s) => s.prefs.quality), useSeekStore);
  useLightControls(root);
  // scena (si shaderele ei) e gata? pana atunci ramane ecranul de incarcare: prima data, pe placile video integrate,
  // compilarea tine pagina pe loc zeci de secunde, si e mai bine sa se intample aici decat in mijlocul cartonaselor
  // gata pentru runda asta: la "inca o data" scena se construieste din nou, deci si ecranul de incarcare revine
  const [readyRound, setReadyRound] = useState(-1);
  const sceneReady = readyRound === round;

  // la final mouse-ul se elibereaza, ca sa poti apasa pe butoane
  useEffect(() => {
    if (phase === "won" || phase === "lost") document.exitPointerLock?.();
  }, [phase]);

  return (
    <div ref={root} className="relative h-full w-full touch-none select-none bg-black">
      <Canvas
        key={round}
        shadows={quality.shadows}
        dpr={quality.dpr}
        camera={{ position: CAMERA_POS, fov: 62 }}
      >
        {/* texturile se incarca o data, la intrare */}
        <Suspense fallback={null}>
          <SeekWorld />
          <ShaderWarmup offscreen onReady={() => setReadyRound(round)} />
        </Suspense>
        <PostFX />
      </Canvas>
      {!sceneReady && (
        <div className="absolute inset-0 z-50 bg-black">
          <Tips label={t({ en: "Getting things ready…", ro: "Se pregătește totul…" })} />
        </div>
      )}

      {(phase === "prep" || phase === "playing") && <CamFrame />}
      {phase === "playing" && (
        <>
          <Status />
          <Hud />
          <Crosshair prompt={prompt} />
          <Toast />
          <TouchControls />
          <MovePad />
        </>
      )}
      <Banner announcement={announcement} />
      {/* prima runda ca Paznic: pasii, unul cate unul (cu prietenii nu, acolo e altceva) */}
      {!inRoom && <SeekTutorial />}

      <Link
        href="/"
        aria-label={t({ en: "Back to home page", ro: "Seek & Hide — acasă" })}
        className="absolute left-1/2 top-6 z-20 -translate-x-1/2 text-sm sm:top-8"
      >
        <Logo />
      </Link>

      {phase === "prep" && <CountOverlay />}
      {(phase === "prep" || phase === "playing") && paused && (
        <PauseOverlay
          fresh={!started}
          onResume={() => lockPointer(root)}
          onRestart={() => {
            useSeekStore.getState().restart();
            lockPointer(root);
          }}
          hint={t({ en: "WASD move · mouse look · click search · F lantern · Shift focus", ro: "WASD mergi · mouse-ul privești · click verifici · F lanterna · Shift concentrat" })}
        />
      )}
      {phase === "ready" && sceneReady && <Briefing root={root} />}
      <CoopHud mapId={level.map.id} role="seek" compact={phase === "playing" && !paused} />
      {(phase === "won" || phase === "lost") && <Verdict save={save} />}
      <Captions />
    </div>
  );
}
