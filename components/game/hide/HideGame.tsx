"use client";
import { useFilmYou } from "../useFilms";
import Tips from "../Tips";
import { hostStart, onHostStart, useCoop } from "../net/coop";
import Tutorial from "./Tutorial";
import PoliceCall from "./PoliceCall";
import { SCARE_TIME } from "./spectate";
import { CoopHud } from "../net/CoopPanel";
import { usePrefs, useQuality } from "../prefs";
import { usePerfSampler } from "@/lib/report/perf";
import Captions from "../Captions";
import type { T } from "@/lib/i18n";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Canvas } from "@react-three/fiber";
import Logo from "@/components/landing/Logo";
import { useT } from "@/lib/i18n/client";
import { CAMERA_POS } from "../world";
import PostFX from "../PostFX";
import { ShaderWarmup } from "../LightBudget";
import { CutscenePlayer, CutsceneView, FilmPrewarm } from "../cutscene";
import { unlockAudio } from "../audio";
import { ITEM_NAME } from "../level/items";
import { KIND, isWater } from "../level/kinds";
import { level, spotById } from "../level/level";
import { DISGUISE_NAME, DISGUISE_USES } from "./extras";
import { extrasFor } from "./maps";
import { DIFFICULTY, GRADE_TONE, MODIFIERS, NIGHTS, NIGHT_LIVES, gradeFor, xpFactor, type Difficulty, type Modifier } from "./rules";
import { hasPerk, useProgressStore, type Reward } from "../progress";
import ProgressCard, { RewardNote } from "../ProgressCard";
import { activeDaily } from "../daily";
import { DailyNote, ScorePost } from "../Leaderboard";
import { ENDINGS, WATCHMAN_IDS, WATCHMEN, chapterFor, isFinalNight, taleFor, type EndingId, type WatchmanId } from "../story";
import { securityCams } from "./advanced";
import { DETECTIVE_AFTER, POLICE_TIMES, policeTier } from "./police";
import { rescueCast, rescueFilm } from "./rescueFilm";
import { camStatic } from "../audio";
import MissingFile from "./MissingFile";
import type { SeekerMood } from "./store";
import { favorite } from "./habits";
import { MotionTracker, tracker } from "./tracker";
import { micLevel, startMic, stopMic } from "./mic";
import { isTouch, onTouch, player, toggleCrouch, touchInput } from "../player";
import { THROW_NAME, useThrowStore } from "./throwables";
import {
  CamFrame,
  Scoreboard,
  StatusHud,
  type Status,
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
import HideWorld from "./HideWorld";
import { DURATION, PREP } from "./seeker";
import { livesLeft, useHideStore } from "./store";

function Meter({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="w-36 space-y-1.5">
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
  const t = useT();
  const left = useHideStore((s) => s.prepLeft);
  const impostor = useHideStore((s) => s.impostor);
  const players = useHideStore((s) => s.players);
  const begin = useHideStore((s) => s.begin);
  const mine = players.find((p) => p.you)?.spot;
  const spot = mine ? spotById(mine) : null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-4 px-6 pb-8 text-center font-mono text-[11px] uppercase tracking-[0.25em] text-white/70 [@media(pointer:coarse)]:pb-64 [@media(pointer:coarse)_and_(orientation:landscape)]:px-44 [@media(pointer:coarse)_and_(orientation:landscape)]:pb-6">
      <p className="text-red-500">
        {impostor ? t({ en: "Everyone is hiding", ro: "Toată lumea se ascunde" }) : t({ en: "The Watchman is counting", ro: "Paznicul numără la ușă" })} ·{" "}
        <span className="tabular-nums text-bone">{left}</span>
      </p>
      {spot ? (
        <div className="max-w-md space-y-2 normal-case tracking-normal">
          <p className="font-display text-2xl uppercase tracking-[0.04em] text-bone">{t(spot.name)}</p>
          <p className="font-sans text-sm text-white/60">{t(spot.hint)}</p>
        </div>
      ) : (
        <p>
          {t(
            onTouch(
              {
                en: "Find a ring on the floor and press E to hide · E picks up a box or blanket, Q hides you under it",
                ro: "Mergi la un cerc de pe podea și apasă E ca să te ascunzi · E iei o cutie sau o pătură, Q te acoperi cu ea",
              },
              {
                en: "Walk onto a ring on the floor and tap Hide · Grab picks up a box or blanket to hide under",
                ro: "Mergi pe un cerc de pe podea și apasă Ascunde-te · Ia o cutie sau o pătură ca să te acoperi",
              },
            ),
          )}
        </p>
      )}
      {spot && (
        <button type="button" onClick={begin} className={`${primary} pointer-events-auto`}>
          {t({ en: "I'm hidden", ro: "Gata, sunt ascuns" })} {onTouch(<span className="text-black/50">· Enter</span>, null)}
        </button>
      )}
    </div>
  );
}

const MOOD_NAME: Record<SeekerMood, { en: string; ro: string }> = {
  calm: { en: "is patrolling", ro: "patrulează" },
  search: { en: "is searching", ro: "caută ceva" },
  hunt: { en: "IS HUNTING", ro: "VÂNEAZĂ" },
  retreat: { en: "has backed off… for now", ro: "s-a retras… deocamdată" },
  gone: { en: "has vanished…", ro: "a dispărut…" },
};
const MOOD_TONE: Record<SeekerMood, string> = {
  calm: "text-white/40",
  search: "text-beam/80",
  hunt: "text-red-500",
  retreat: "text-white/30",
  gone: "text-red-400/80",
};

function Hud() {
  const t = useT();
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
  const hasKey = useHideStore((s) => s.hasKey);
  const disguise = useHideStore((s) => s.disguise);
  const disguisesLeft = useHideStore((s) => s.disguisesLeft);
  // cu avantajul de la nivel, o deghizare in plus: maximul tine cont de ea (altfel scria 4/3)
  const disguiseMax = DISGUISE_USES + (useProgressStore((s) => hasPerk(s.progress, "disguise")) ? 1 : 0);
  const mic = useHideStore((s) => s.mic);
  const fuses = useHideStore((s) => s.fuses);
  const mood = useHideStore((s) => s.mood);
  const nerves = useHideStore((s) => s.nerves);
  const camBattery = useHideStore((s) => s.camBattery);
  const nightVision = useHideStore((s) => s.nightVision);
  const fusesNeeded = useHideStore((s) => s.fusesNeeded);
  const carry = useHideStore((s) => s.carry);
  const parts = useHideStore((s) => s.parts);
  const secret = useHideStore((s) => s.secret);
  const pills = useHideStore((s) => s.pills);
  const psychosis = useHideStore((s) => s.psychosis);
  const trapped = useHideStore((s) => s.trapped);
  const night = useHideStore((s) => s.night);
  const nights = useHideStore((s) => s.settings.nights);
  const lives = useHideStore((s) => livesLeft(s));
  const lanternDown = useHideStore((s) => s.lanternDown);
  const extras = extrasFor(level.map.id);
  const mine = players.find((p) => p.you)?.spot;
  const hidden = players.filter((p) => !p.caught).length;
  // prins: privesti, nu mai respiri, nu-ti mai tremura nervii
  const out = Boolean(players.find((p) => p.you)?.caught);
  const captives = players.filter((p) => p.captive).map((p) => p.name);
  const underwater = mine ? isWater(spotById(mine).kind) : false;
  const open = room || t({ en: "in the open", ro: "la vedere" });
  const police = useHideStore((s) => s.police);
  const impostor = useHideStore((s) => s.impostor);
  const peeking = useHideStore((s) => s.peeking);
  const heart = useHideStore((s) => s.heart);
  // pe telefon nu sunt taste: spunem ce buton sa apese
  const touch = isTouch();
  const key = (k: string, button: { en: string; ro: string }) => (touch ? t(button) : k);
  const act = key("E", { en: "Hide / Grab", ro: "Ascunde-te / Ia" });
  const leave = key("E", { en: "Get out", ro: "Ieși" });

  // barele apar doar cand spun ceva: aer plin, nimeni nu te-a auzit, nervi buni, psihoza mica = nimic pe ecran
  const meters = out ? null : (
    <>
      {(breath < 100 || holding || underwater) && <Meter label={t({ en: "Air", ro: "Aer" })} value={breath} tone={breath < 30 ? "bg-red-600" : "bg-beam/80"} />}
      {suspicion > 0 && <Meter label={mine ? t({ en: "Heard", ro: "Te-a auzit" }) : t({ en: "Spotted", ro: "Te-a văzut" })} value={suspicion} tone="bg-red-600" />}
      {nerves < 70 && <Meter label={t({ en: "Nerves", ro: "Nervi" })} value={nerves} tone={nerves < 50 ? "bg-red-600" : "bg-white/60"} />}
      {psychosis >= 25 && <Meter label={t({ en: "Psychosis", ro: "Psihoză" })} value={psychosis} tone={psychosis > 70 ? "bg-fuchsia-600" : "bg-fuchsia-400/70"} />}
    </>
  );
  // obiectivele: un singur rand, pasul urmator; toate, cat tii Tab
  const [goals, setGoals] = useState(false);
  useHeldKey("Tab", setGoals);
  const doorReady = hasKey && fuses >= fusesNeeded;
  const altReady = parts.every(Boolean);
  // sfatul cu tastele de jos: cateva secunde dupa ce te ascunzi sau iesi, apoi dispare (alertele raman)
  // (tine minte pentru ce ascunzatoare a expirat: cand te muti, sfatul revine singur)
  const where = mine ?? "";
  const [tipsDone, setTipsDone] = useState<string | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setTipsDone(where), 9000);
    return () => window.clearTimeout(id);
  }, [where]);
  const tips = tipsDone !== where;

  return (
    <div className={`pointer-events-none absolute inset-0 font-mono uppercase text-white/70 ${touch ? "text-[10px] tracking-[0.12em]" : "text-[11px] tracking-[0.25em]"}`}>
      {/* sub apa: totul e verde-albastru si inecat */}
      {underwater && <div aria-hidden className="absolute inset-0 bg-[#063540]/50 shadow-[inset_0_0_200px_rgba(0,20,30,0.9)]" />}
      {/* sub cutie sau patura: vezi doar printr-o crapatura */}
      {covered && !mine && <div aria-hidden className="absolute inset-0 shadow-[inset_0_0_260px_120px_rgba(0,0,0,0.92)]" />}
      {/* vanatoarea: marginile pulseaza rosu */}
      {mood === "hunt" && <div aria-hidden className="hunt-pulse absolute inset-0 shadow-[inset_0_0_220px_rgba(160,0,0,0.75)]" />}
      {/* inima: cu cat e mai aproape, cu atat marginile pulseaza mai tare */}
      {heart > 45 && <div aria-hidden className="hunt-pulse absolute inset-0 shadow-[inset_0_0_180px_rgba(120,0,0,0.6)]" style={{ opacity: (heart - 45) / 55 }} />}
      {/* marginile se inroșesc cand lumina e pe tine */}
      <div
        aria-hidden
        className={`absolute inset-0 transition-opacity duration-300 ${exposed ? "opacity-100" : "opacity-0"} shadow-[inset_0_0_160px_rgba(220,38,38,0.55)]`}
      />
      <div className="absolute left-5 top-6 max-w-[58%] space-y-2 sm:left-10 sm:top-8 sm:max-w-none">
        <p className="flex items-center gap-3">
          <span className="rec-dot h-2.5 w-2.5 rounded-full bg-red-600 shadow-[0_0_10px_#dc2626]" />
          <span className="text-red-500">REC</span>
        </p>
        <p>
          {t({ en: "Hidden", ro: "Ascunși" })} <span className="text-bone">{hidden}</span>/{players.length}
        </p>
        <p className="normal-case tracking-[0.08em] text-white/45">
          {mine
            ? t({ en: `You're ${t(spotById(mine).label)}`, ro: `Ești ${t(spotById(mine).label)}` })
            : t({ en: `You're ${open}. If his light touches you, he'll see you.`, ro: `Ești ${open}. Dacă te prinde lumina, te vede.` })}
        </p>
        {item && !mine && !disguise && (
          <p className="normal-case tracking-[0.08em] text-beam/70">
            {covered
              ? t({ en: `You're ${t(ITEM_NAME[item].with)}. Don't move.`, ro: `Ești ${t(ITEM_NAME[item].with)}: nu te mișca` })
              : t(
                  onTouch(
                    { en: `Holding ${t(ITEM_NAME[item].name)} · Q hide under it · G drop it`, ro: `Ai ${t(ITEM_NAME[item].name)} · Q te acoperi · G o lași` },
                    { en: `Holding ${t(ITEM_NAME[item].name)} · tap Hide under it`, ro: `Ai ${t(ITEM_NAME[item].name)} · apasă Acoperă-te` },
                  ),
                )}
          </p>
        )}
        {nights && (
          <p className="text-red-400/90">
            {t({ en: "Night", ro: "Noaptea" })} {night}/{NIGHTS} · {"♥".repeat(lives)}
          </p>
        )}
        {!goals && !touch && (
          <p className={`normal-case tracking-[0.08em] ${doorReady || altReady ? "text-[#ffb347]" : "text-white/35"}`}>
            {doorReady
              ? t({ en: `Get to the front door (${act})`, ro: `Fugi la intrare (${act})` })
              : altReady
                ? t({ en: `Get to ${t(extras.alt.name).toLowerCase()}`, ro: `Du-te la ${t(extras.alt.name).toLowerCase()}` })
                : `${t({ en: "Front door: key", ro: "Ușa din față: cheia" })} ${hasKey ? "✓" : "○"} · ${t({ en: "fuses", ro: "siguranțe" })} ${fuses}/${fusesNeeded}`}
            <span className="text-white/20"> · {t({ en: "Tab: all goals", ro: "Tab: toate obiectivele" })}</span>
          </p>
        )}
        {(goals || touch) && (
        <>
        <p className={`normal-case tracking-[0.08em] ${hasKey && fuses >= fusesNeeded ? "text-[#ffb347]" : "text-white/35"}`}>
          {t({ en: "Front door: key", ro: "Ușa din față: cheia" })} {hasKey ? "✓" : "○"} · {t({ en: "fuses", ro: "siguranțe" })} {fuses}/{fusesNeeded}
          {hasKey && fuses >= fusesNeeded ? t({ en: ` · get to the front door (${act})`, ro: ` · fugi la intrare (${act})` }) : ""}
        </p>
        <p className={`normal-case tracking-[0.08em] ${parts.every(Boolean) ? "text-[#ffb347]" : "text-white/35"}`}>
          {t(extras.alt.name)}: {extras.alt.parts.map((p, i) => `${t(p.name)} ${parts[i] ? "✓" : "○"}`).join(" · ")}
        </p>
        {/* pe telefon, randurile de mai jos le spun deja butoanele (deghizare, vedere de noapte, detector) */}
        <p className={`normal-case tracking-[0.08em] ${secret ? "text-[#ffb347]" : "text-white/30"} ${touch && !secret && !pills ? "hidden" : ""}`}>
          {t({ en: "Story item", ro: "Poveste" })}: {secret ? `${t(extras.secret.name)} ✓` : t({ en: "something is glowing out there…", ro: "ceva luceste pe undeva…" })}
          {pills > 0 ? t({ en: ` · pills ${pills} (${key("F", { en: "Pill", ro: "Pastilă" })})`, ro: ` · pastile ${pills} (${key("F", { en: "Pill", ro: "Pastilă" })})` }) : ""}
        </p>
        </>
        )}
        {carry && (
          <p className="normal-case tracking-[0.08em] text-[#ffb347]">
            {t({ en: "In hand", ro: "În mână" })}: {carry.name} ·{" "}
            {carry.kind === "fuse"
              ? t({ en: "take it to the fuse box by the front door", ro: "du-o la tabloul de la intrare" })
              : t({ en: `take it to ${t(extras.alt.name).toLowerCase()}`, ro: `du-o la ${t(extras.alt.name).toLowerCase()}` })}{" "}
            · {t(touch ? { en: "Drop to put it down", ro: "Lasă jos ca s-o lași" } : { en: "G drop", ro: "G o lași" })}
          </p>
        )}
        {captives.length > 0 && !out && (
          <p className="normal-case tracking-[0.08em] text-red-400/90">
            {t({
              en: `${captives.join(", ")} ${captives.length > 1 ? "are" : "is"} in the cage · press ${act} there to free them`,
              ro: `${captives.join(", ")} ${captives.length > 1 ? "sunt" : "e"} în cușcă · o poți elibera (${act})`,
            })}
          </p>
        )}
        <p className={`normal-case tracking-[0.08em] text-white/35 ${(touch || !goals) && !disguise ? "hidden" : ""}`}>
          {disguise
            ? t({ en: `You're ${t(DISGUISE_NAME[disguise])} · ${key("T", { en: "Disguise", ro: "Obiect" })} to turn back`, ro: `Ești ${t(DISGUISE_NAME[disguise])} · ${key("T", { en: "Disguise", ro: "Obiect" })} ca să revii` })
            : t(
                onTouch(
                  { en: `T disguise yourself · ${disguisesLeft}/${disguiseMax}`, ro: `T devii un obiect · ${disguisesLeft}/${disguiseMax}` },
                  { en: `Disguises left · ${disguisesLeft}/${disguiseMax}`, ro: `Obiecte rămase · ${disguisesLeft}/${disguiseMax}` },
                ),
              )}
        </p>
        <p className={`normal-case tracking-[0.08em] text-white/35 ${touch || !(goals || nightVision || camBattery < 25) ? "hidden" : ""}`}>
          {t({ en: "Camera", ro: "Camera" })} {camBattery}% · {t(onTouch({ en: "N night vision", ro: "N vedere de noapte" }, { en: "night vision", ro: "vedere de noapte" }))}{" "}
          {nightVision ? t({ en: "(on)", ro: "(pornită)" }) : ""} · {t(onTouch({ en: "hold R for the tracker", ro: "ține R: detector" }, { en: "hold Tracker to scan", ro: "ține Detector apăsat" }))}
        </p>
        {trapped && (
          <p className="normal-case tracking-[0.08em] text-red-500">
            {t({ en: "You're caught in a trap! It'll take a few seconds to pull free.", ro: "Prins în capcană! Te eliberezi în câteva secunde." })}
          </p>
        )}
        {lanternDown && (
          <p className="normal-case tracking-[0.08em] text-[#ffb347]">
            {t({ en: `His light is out and the lantern is on the floor. Take it (${act})… or run.`, ro: `I s-a stins lumina. Felinarul a căzut. Ia-l (${act})… sau fugi.` })}
          </p>
        )}
        {police >= 0 && (
          <p className="normal-case tracking-[0.08em] text-sky-300">
            {t({ en: `Police arriving in 0:${String(police).padStart(2, "0")}. Stay out of his light.`, ro: `Poliția ajunge în 0:${String(police).padStart(2, "0")}. Ferește-te de lumina lui.` })}
          </p>
        )}
        {peeking && (
          <p className="normal-case tracking-[0.08em] text-red-400">
            {t({ en: "Peeking through the crack. If his light hits it, he'll see you.", ro: "Te uiți prin crăpătură. Dacă lumina lui cade pe ea, te vede." })}
          </p>
        )}
        {mic && <MicMeter />}
      </div>
      <div className="absolute right-5 top-6 flex max-w-[38%] flex-col items-end gap-4 text-right sm:right-10 sm:top-8 sm:max-w-none">
        <BatteryMeter value={battery} label={t({ en: "His lantern", ro: "Lanterna lui" })} />
        <p className={MOOD_TONE[mood]}>
          {impostor ? t({ en: "The Watchman is one of you", ro: "Paznicul e unul dintre voi" }) : `${t({ en: "The Watchman", ro: "Paznicul" })} ${t(MOOD_NAME[mood])}`}
        </p>
        <div className="mt-2 hidden max-w-[16rem] sm:block">
          <Feed items={feed} />
        </div>
      </div>

      {/* pe telefon: vertical, sub lanterna lui; orizontal, jos intre sageti si butoane */}
      {touch && (
        <div className="absolute right-4 top-28 flex flex-col items-end gap-3 [&>div]:w-32 landscape:right-auto landscape:bottom-6 landscape:left-48 landscape:top-auto landscape:grid landscape:grid-cols-2 landscape:gap-x-6">
          {meters}
        </div>
      )}
      {/* pe telefon, jos raman doar alertele: restul il spun butoanele */}
      <div
        className={`absolute inset-x-0 bottom-20 flex flex-col items-center gap-4 md:bottom-8 ${touch ? "!bottom-auto top-[42%] px-8 text-center" : ""} ${touch && !(exposed || underwater || winded || holding) ? "hidden" : ""}`}
      >
        <p className={`${exposed ? "text-red-500" : "text-white/40"} ${!(exposed || underwater || winded || holding) && !tips ? "invisible" : ""}`}>
          {underwater
            ? breath < 35
              ? t({ en: `You're out of air! Get out now (${leave}) or you'll come up gasping.`, ro: `Rămâi fără aer! Ieși (${leave}) sau ieși singur, cu zgomot.` })
              : t({ en: `Underwater. Your air is running out, so get out (${leave}) in time.`, ro: `Sub apă. Aerul se termină: ieși (${leave}) la timp.` })
            : exposed
              ? mine
                ? holding
                  ? t({ en: "Don't breathe.", ro: "Nu respira." })
                  : t({ en: "The light is on you. Hold your breath!", ro: "Lumina e pe tine. Ține-ți respirația!" })
                : covered
                  ? t({ en: "The light is on you. Don't move!", ro: "Lumina e pe tine. Nu te mișca!" })
                  : t({ en: "You're in his light. Get out of it!", ro: "Te-a prins lumina. Ieși din ea!" })
              : winded
                ? t(touch ? { en: "You're out of breath. Let go of Don't breathe.", ro: "Ai rămas fără aer. Dă drumul la Nu respira." } : { en: "You're out of breath. Release Space.", ro: "Ai rămas fără aer. Dă drumul la Space." })
                : holding
                  ? t({ en: "Holding your breath", ro: "Îți ții respirația" })
                  : mine
                    ? t(
                        onTouch(
                          { en: "Hold Space to hold your breath · Shift peek · E to get out", ro: "Ține Space ca să nu respiri · Shift privești · E ca să ieși" },
                          { en: "Hold Don't breathe when his light comes close · Get out to leave", ro: "Ține Nu respira când vine lumina · Ieși ca să pleci" },
                        ),
                      )
                    : t(
                        onTouch(
                          {
                            en: "E hide · C crouch (quiet, no footprints) · Shift run (loud, leaves footprints)",
                            ro: "E te ascunzi · C te ghemuiești (fără zgomot, fără urme) · Shift fugi (lași urme, se aude)",
                          },
                          {
                            en: "Crouch: quiet, no footprints · Run: loud, leaves footprints",
                            ro: "Ghemuit: fără zgomot, fără urme · Fugi: se aude, lași urme",
                          },
                        ),
                      )}
        </p>
        {!touch && <div className="flex flex-wrap justify-center gap-5">{meters}</div>}
      </div>
    </div>
  );
}

// cat de tare se aude la microfon (te aude si el, de aproape)
function MicMeter() {
  const t = useT();
  const [level, setLevel] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setLevel(micLevel()), 120);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="w-40 space-y-1 normal-case tracking-[0.08em] text-white/45">
      <p>
        {t({ en: "Microphone", ro: "Microfon" })} {level > 0.18 ? t({ en: "· he can hear you!", ro: "· te aude!" }) : ""}
      </p>
      <div className="h-1 bg-white/15">
        <div className={`h-full ${level > 0.18 ? "bg-red-600" : "bg-white/50"}`} style={{ width: `${Math.round(level * 100)}%` }} />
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
      className="pointer-events-none absolute inset-x-0 top-[40%] z-10 px-6 text-center font-mono text-xs uppercase tracking-[0.25em] text-white/75 [animation:banner-fade_2.4s_forwards]"
    >
      {toast.text}
    </p>
  );
}

// ce citesti: un bilet, un dosar, zgarieturile dintr-un dulap. E sau Esc il inchide
function ReadingPanel() {
  const t = useT();
  const reading = useHideStore((s) => s.reading);
  if (!reading) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/55 px-6">
      <div className="max-w-lg rotate-[-0.6deg] bg-[#d8d0bf] p-7 font-mono text-sm leading-relaxed text-[#1a1a1a] shadow-[0_30px_80px_rgba(0,0,0,0.8)] sm:p-9">
        <p className="border-b border-[#1a1a1a]/40 pb-2 text-[11px] font-bold uppercase tracking-[0.25em]">{reading.title}</p>
        <p className="mt-4 whitespace-pre-line">{reading.text}</p>
        <p className="mt-6 text-right text-[10px] uppercase tracking-[0.25em] text-[#1a1a1a]/50">{t({ en: "E · close", ro: "E · închide" })}</p>
      </div>
    </div>
  );
}

// soapta lanternei: subtitrare galbena jos, ca la film; si lumina calda cat vezi prin pereti
const WHISPERS: T[] = [
  { en: "\u201CI can show you where he is. Just listen to me.\u201D", ro: "\u201EPot să-ți arăt unde e. Doar ascultă-mă.\u201D" },
  { en: "\u201CSee? I helped you. Let me help again.\u201D", ro: "\u201EVezi? Te-am ajutat. Lasă-mă să te mai ajut.\u201D" },
  { en: "\u201CLet go. You'll never be afraid again.\u201D", ro: "\u201ELasă-te. N-o să-ți mai fie niciodată frică.\u201D" },
];
function LanternWhisper() {
  const t = useT();
  const offer = useHideStore((s) => s.offer);
  const reveal = useHideStore((s) => s.reveal);
  return (
    <>
      {reveal && <div aria-hidden className="reveal-tint pointer-events-none absolute inset-0 z-[5]" />}
      {offer !== null && (
        <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-32 z-10 mx-auto max-w-2xl px-5 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-[#ffb347]/80">{t({ en: "The lantern whispers", ro: "Lanterna șoptește" })}</p>
          <p className="mt-2 text-lg font-semibold leading-[1.9] text-[#ffd84d] sm:text-2xl">
            <span className="bg-black/75 px-3 py-1 [box-decoration-break:clone]">{t(WHISPERS[Math.min(offer, WHISPERS.length - 1)])}</span>
          </p>
          <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.3em] text-white/55">
            {t(onTouch({ en: "H · listen, or ignore it", ro: "H · asculți, sau o ignori" }, { en: "Tap Listen, or ignore it", ro: "Apasă Ascultă, sau o ignori" }))}
          </p>
        </div>
      )}
    </>
  );
}

// pe telefon: butoane in loc de Space si E
function TouchControls() {
  const t = useT();
  const watching = useHideStore((s) => s.watching);
  const setWatching = useHideStore((s) => s.setWatching);
  const setPeeking = useHideStore((s) => s.setPeeking);
  const setHolding = useHideStore((s) => s.setHolding);
  const holding = useHideStore((s) => s.holding);
  const playing = useHideStore((s) => s.phase === "playing");
  const mine = useHideStore((s) => s.players.find((p) => p.you)?.spot);
  const item = useHideStore((s) => s.item);
  const covered = useHideStore((s) => s.covered);
  const carry = useHideStore((s) => s.carry);
  const pills = useHideStore((s) => s.pills);
  const offer = useHideStore((s) => s.offer);
  const noTracker = useHideStore((s) => s.settings.modifiers.includes("noTracker"));
  const press = (code: string) => window.dispatchEvent(new KeyboardEvent("keydown", { code }));
  const bottles = useThrowStore((s) => s.held);
  const pad = "pointer-events-auto border px-4 py-3 font-mono text-[10px] uppercase tracking-[0.25em] backdrop-blur-sm";
  // la monitor: doar camerele si plecarea
  if (watching !== null)
    return (
      <div className="absolute bottom-5 right-5 z-10 flex flex-col items-end gap-2 [@media(pointer:fine)]:hidden">
        <div className="flex gap-2">
          {securityCams(level.map).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                camStatic();
                setWatching(i);
              }}
              className={`${pad} ${watching === i ? "border-beam text-beam" : "border-white/30 text-white/80"}`}
            >
              {t({ en: "Cam", ro: "Cam" })} {i + 1}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setWatching(null)} className={`${pad} border-white/30 text-white/80`}>
          {t({ en: "Leave", ro: "Pleacă" })}
        </button>
      </div>
    );
  return (
    <div className="absolute bottom-5 right-5 z-10 flex max-h-[62svh] flex-col flex-wrap-reverse content-start items-start justify-end gap-2 [@media(pointer:fine)]:hidden">
      <button type="button" onClick={() => press("KeyE")} className={`${pad} border-white/30 text-white/80`}>
        {mine ? t({ en: "Get out", ro: "Ieși" }) : t({ en: "Hide / Grab", ro: "Ascunde-te / Ia" })}
      </button>
      {offer !== null && (
        <button type="button" onClick={() => press("KeyH")} className={`${pad} border-[#ffb347] text-[#ffb347]`}>
          {t({ en: "Listen", ro: "Ascultă" })}
        </button>
      )}
      {mine && playing && (
        <button
          type="button"
          onPointerDown={() => setPeeking(true)}
          onPointerUp={() => setPeeking(false)}
          onPointerLeave={() => setPeeking(false)}
          className={`${pad} border-white/30 text-white/80`}
        >
          {t({ en: "Peek", ro: "Privește" })}
        </button>
      )}
      {!mine && item && (
        <button type="button" onClick={() => press("KeyQ")} className={`${pad} ${covered ? "border-beam text-beam" : "border-white/30 text-white/80"}`}>
          {covered ? t({ en: "Come out", ro: "Ieși de sub ea" }) : t({ en: "Hide under it", ro: "Acoperă-te" })}
        </button>
      )}
      {!mine && carry && (
        <button type="button" onClick={() => press("KeyG")} className={`${pad} border-[#ffb347] text-[#ffb347]`}>
          {t({ en: "Drop", ro: "Lasă jos" })}
        </button>
      )}
      {pills > 0 && (
        <button type="button" onClick={() => press("KeyF")} className={`${pad} border-fuchsia-400 text-fuchsia-300`}>
          {t({ en: "Pill", ro: "Pastilă" })} ({pills})
        </button>
      )}
      {!mine && (
        <button type="button" onClick={() => press("KeyT")} className={`${pad} border-white/30 text-white/80`}>
          {t({ en: "Disguise", ro: "Obiect" })}
        </button>
      )}
      {!mine && bottles > 0 && (
        <button type="button" onClick={() => press("KeyV")} className={`${pad} border-white/30 text-white/80`}>
          {t({ en: "Throw", ro: "Aruncă" })}
        </button>
      )}
      {!mine && (
        <>
          <button type="button" onClick={toggleCrouch} className={`${pad} border-white/30 text-white/80`}>
            {t({ en: "Crouch", ro: "Ghemuit" })}
          </button>
          <button
            type="button"
            onPointerDown={() => (touchInput.run = true)}
            onPointerUp={() => (touchInput.run = false)}
            onPointerLeave={() => (touchInput.run = false)}
            className={`${pad} border-white/30 text-white/80`}
          >
            {t({ en: "Run", ro: "Fugi" })}
          </button>
        </>
      )}
      {playing && !mine && (
        <>
          <button type="button" onClick={() => press("KeyN")} className={`${pad} border-white/30 text-white/80`}>
            {t({ en: "Night vision", ro: "Vedere de noapte" })}
          </button>
          {!noTracker && (
            <button
              type="button"
              onPointerDown={() => press("KeyR")}
              onPointerUp={() => window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyR" }))}
              onPointerLeave={() => window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyR" }))}
              className={`${pad} border-white/30 text-white/80`}
            >
              {t({ en: "Tracker", ro: "Detector" })}
            </button>
          )}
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
          {t({ en: "Don't breathe", ro: "Nu respira" })}
        </button>
      )}
    </div>
  );
}

// alegerea rundei: dificultatea, modificatorii, modul "5 nopti"
function RoundSetup() {
  const t = useT();
  const settings = useHideStore((s) => s.settings);
  const setSettings = useHideStore((s) => s.setSettings);
  const toggle = (m: Modifier) =>
    setSettings({ ...settings, modifiers: settings.modifiers.includes(m) ? settings.modifiers.filter((x) => x !== m) : [...settings.modifiers, m] });
  const chip = (on: boolean) =>
    `border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.2em] transition ${on ? "border-red-600 bg-red-950/40 text-white" : "border-white/15 text-white/55 hover:border-white/40"}`;
  return (
    <div className="space-y-4 border-t border-white/10 pt-5">
      <div className="space-y-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">{t({ en: "Difficulty", ro: "Dificultate" })}</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(DIFFICULTY) as Difficulty[]).map((d) => (
            <button key={d} type="button" aria-pressed={settings.difficulty === d} onClick={() => setSettings({ ...settings, difficulty: d })} className={chip(settings.difficulty === d)}>
              {t(DIFFICULTY[d].name)}
            </button>
          ))}
        </div>
        <p className="text-sm text-white/50">{t(DIFFICULTY[settings.difficulty].text)}</p>
      </div>
      <div className="space-y-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">{t({ en: "Modifiers (bonus XP)", ro: "Modificatori · mai multă experiență" })}</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(MODIFIERS) as Modifier[]).map((m) => (
            <button key={m} type="button" aria-pressed={settings.modifiers.includes(m)} onClick={() => toggle(m)} title={t(MODIFIERS[m].text)} className={chip(settings.modifiers.includes(m))}>
              {t(MODIFIERS[m].name)}
            </button>
          ))}
        </div>
      </div>
      <button type="button" aria-pressed={settings.nights} onClick={() => setSettings({ ...settings, nights: !settings.nights })} className={`${chip(settings.nights)} w-full text-left`}>
        {settings.nights ? "●" : "○"}{" "}
        {t({
          en: `5 Nights mode: survive his lantern five nights in a row. Every night is harder: spots get nailed shut, more traps, a faster Watchman. If he catches you, you replay that night (${NIGHT_LIVES} lives). Escaping ends it early with a win.`,
          ro: `Modul 5 nopți: rezistă lanternei lui cinci nopți la rând. Fiecare noapte e mai grea: ascunzători bătute în cuie, mai multe capcane, un Paznic mai rapid. Dacă te prinde, reiei noaptea (${NIGHT_LIVES} vieți). Dacă scapi afară, ai câștigat mai devreme.`,
        })}
      </button>
      <button type="button" aria-pressed={settings.impostor} onClick={() => setSettings({ ...settings, impostor: !settings.impostor })} className={`${chip(settings.impostor)} w-full text-left`}>
        {settings.impostor ? "●" : "○"}{" "}
        {t({
          en: "Secret Watchman: one of your two friends is the Watchman in disguise. No lantern, no warning. Figure out who before she finds you.",
          ro: "Paznicul secret: una dintre cele două prietene e Paznicul deghizat. Fără felinar, fără avertisment. Află cine e înainte să te găsească.",
        })}
      </button>
      <p className="font-mono text-[10px] text-white/40">
        {t({ en: "XP multiplier", ro: "Experiență" })} × {xpFactor(settings).toFixed(2)}
      </p>
    </div>
  );
}

function Briefing({ root }: { root: React.RefObject<HTMLDivElement | null> }) {
  const t = useT();
  const start = useHideStore((s) => s.start);
  const mic = useHideStore((s) => s.mic);
  const setMic = useHideStore((s) => s.setMic);
  const fusesNeeded = useHideStore((s) => s.fusesNeeded);
  const night = useHideStore((s) => s.night);
  const nights = useHideStore((s) => s.settings.nights);
  const pieces = useProgressStore((s) => s.progress.story.pieces);
  // dupa dosarul tau: cat dureaza pana vine politia, si daca te mai cred
  const reports = useProgressStore((s) => s.progress.story.reports);
  const tier = policeTier(reports, level.map.id);
  const policeSecs = POLICE_TIMES[tier];
  const [micError, setMicError] = useState(false);
  const fav = favorite(level.map.id);
  const extras = extrasFor(level.map.id);
  const chapter = chapterFor(level.map.id);
  const final = isFinalNight(pieces, level.map.id);
  const water = level.map.spots.filter((s) => isWater(s.kind));
  const rooms = level.map.rooms.map((r) => t(r.name).replace(/^(în|pe|la|in the|in) /, "")).join(", ");
  const begin = () => {
    unlockAudio();
    start();
    lockPointer(root);
  };
  // cu prietenii: gazda porneste runda pentru toti, ceilalti asteapta
  const room = useCoop((s) => s.room);
  const isHost = useCoop((s) => s.host);
  const members = useCoop((s) => s.members.length);
  const beginRef = useRef(begin);
  useEffect(() => {
    beginRef.current = begin;
  });
  useEffect(() => {
    if (!room || isHost) return;
    onHostStart(() => beginRef.current());
    return () => onHostStart(null);
  }, [room, isHost]);
  // microfonul se cere doar daca il pornesti tu
  const toggleMic = async () => {
    if (mic) {
      stopMic();
      return setMic(false);
    }
    const ok = await startMic();
    setMicError(!ok);
    setMic(ok);
  };

  return (
    <Panel>
      <PanelHeading
        label={`${t({ en: "Hider", ro: "Dosar 02 / Hide" })} · ${t(level.map.name)}${nights ? ` · ${t({ en: "night", ro: "noaptea" })} ${night}/${NIGHTS}` : ""}`}
        title={t({ en: "Stay hidden", ro: "Cel care se ascunde" })}
      />
      <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#ffb347]/80">
        {chapter.place} · {chapter.year} · {t(chapter.title)}
      </p>
      <p className="font-serif text-[15px] italic leading-relaxed text-white/60">{taleFor(level.map.id).dare.map((line) => t(line)).join(" ")}</p>
      {final && (
        <div className="space-y-2 border border-[#ffb347]/50 bg-[#ffb347]/5 p-4 text-sm text-white/75">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#ffb347]">{t({ en: "The final night", ro: "Ultima noapte" })}</p>
          <p>
            {t({
              en: "You've found every story item. You know what the torn page says: when his light dies, the lantern falls. Be right beside him.",
              ro: "Ai găsit toate piesele. Știi ce scrie pe pagina ruptă: când i se stinge lumina, felinarul cade. Fii lângă el.",
            })}
          </p>
        </div>
      )}
      <p className="leading-relaxed text-white/65">
        {t({
          en: `The Watchman's lantern lasts ${DURATION} seconds. You and two others are hiding somewhere in: ${rooms}. Outlast his light, or escape through the front door (you'll need the key and ${fusesNeeded} fuses) or through ${t(extras.alt.name).toLowerCase()} (you'll need ${extras.alt.parts.map((p) => t(p.name)).join(" and ")}).`,
          ro: `Paznicul are o lanternă și ${DURATION} de secunde de lumină. Tu și încă doi vă ascundeți prin: ${rooms}. Rezistă până i se stinge lumina, sau fugi: pe ușa din față (cheia și ${fusesNeeded} siguranțe) ori pe ${t(extras.alt.name).toLowerCase()} (${extras.alt.parts.map((p) => t(p.name)).join(" și ")}).`,
        })}
      </p>
      <div className="space-y-2 border-l-2 border-red-600 pl-4 text-sm text-white/60">
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-red-500/80">{t({ en: "On this map", ro: "Aici, Paznicul" })}</p>
        <p>{t(extras.gimmickText)}</p>
      </div>
      <ul className="space-y-2 border-t border-white/10 pt-6 font-mono text-xs leading-relaxed text-white/55">
        <li>
          —{" "}
          {t(
            onTouch(
              {
                en: `He counts to ${PREP}. Find a ring and press E to hide. WASD to move, Shift to run (loud, leaves footprints), C to crouch.`,
                ro: `Numără până la ${PREP}. Mergi la un cerc și apasă E. WASD mergi, Shift fugi (se aude, lași urme), C ghemuit.`,
              },
              {
                en: `He counts to ${PREP}. Walk onto a ring and tap Hide. Arrows on the left to move, drag the screen to look, Run is loud and leaves footprints, Crouch is quiet.`,
                ro: `Numără până la ${PREP}. Mergi pe un cerc și apasă Ascunde-te. Săgețile din stânga: mergi, tragi pe ecran: te uiți, Fugi se aude și lasă urme, Ghemuit e silențios.`,
              },
            ),
          )}
        </li>
        <li>
          — {t(
            onTouch(
              { en: "When his light lands on your hiding spot, hold Space to hold your breath.", ro: "Ascuns, când lumina e pe tine, ține Space: nu respiri." },
              { en: "When his light lands on your hiding spot, hold Don't breathe.", ro: "Ascuns, când lumina e pe tine, ține Nu respira." },
            ),
          )}
          {water.length
            ? t({
                en: ` Underwater (${water.map((s) => t(s.name).toLowerCase()).join(", ")}), you can last ${Math.min(...water.map((s) => KIND[s.kind].air!))} seconds.`,
                ro: ` Sub apă (${water.map((s) => t(s.name).toLowerCase()).join(", ")}) ai aer ${Math.min(...water.map((s) => KIND[s.kind].air!))} secunde.`,
              })
            : ""}
        </li>
        <li>— {t({ en: "Anything glowing amber is an objective. Items move to new spots every round.", ro: "Tot ce luminează chihlimbariu e un obiectiv. Obiectele sunt în alte locuri la fiecare rundă." })}</li>
        <li>
          — {t({
            en: `Hidden, ${onTouch("hold Shift", "hold Peek")} to look through the crack. You see more, but if his light hits the gap, he sees you. When he's right outside, he can hear your heartbeat unless you hold your breath.`,
            ro: `Ascuns, ${onTouch("ține Shift", "ține Privește")} ca să te uiți prin crăpătură. Vezi mai mult, dar dacă lumina lui cade pe ea, te vede. Când e chiar afară, îți aude inima dacă nu-ți ții respirația.`,
          })}
        </li>
        <li>
          — {t({
            en: `There's an old phone somewhere. Call the police, then stay alive for ${policeSecs} more seconds. They can get you out, but they've never caught him. He also has a room of his own, behind a locked door. Inside is the monitor for the security cameras, if you dare to break in.`,
            ro: `Undeva e un telefon vechi. Suni la poliție, apoi rezistă încă ${policeSecs} de secunde. Te pot scoate de aici, dar pe el nu l-au prins niciodată. Și el are o cameră a lui, cu ușa încuiată. Înăuntru e monitorul camerelor de supraveghere, dacă ai curaj să intri.`,
          })}
          {tier === "doubt" &&
            t({
              en: " They already came here once and found an empty house. This time they'll take longer.",
              ro: " Au mai venit o dată aici și au găsit o casă goală. De data asta vor veni mai greu.",
            })}
          {tier === "detective" &&
            t({
              en: ` After ${DETECTIVE_AFTER} rescues, Detective Alvarez believes you. She'll answer herself, and she's faster.`,
              ro: ` După ${DETECTIVE_AFTER} salvări, detectiva Alvarez te crede. Răspunde chiar ea, și ajunge mai repede.`,
            })}
        </li>
        <li>— {t({ en: "Three people have carried the lantern. Listen for the tell. At the end, you'll be asked who it was.", ro: "Trei oameni au purtat felinarul. Ascultă semnul lui; la final vei fi întrebat cine a fost." })}</li>
        <li>— {t({ en: "You only have one free hand, so carry one fuse or part at a time. G drops it, but not quietly.", ro: "Ai o singură mână: cari o siguranță sau o piesă pe rând. G o lași jos, dar se aude." })}</li>
        <li>
          —{" "}
          {t({
            en: `The missing left messages behind: writing on the walls, notes and police reports (${onTouch("E", "Hide / Grab")} to read), and scratches inside hiding spots. And somewhere out there: ${t(extras.secret.name)}.`,
            ro: `Cei dispăruți au lăsat mesaje: scris pe pereți, bilețele și dosare de poliție (E le citești), zgârieturi în ascunzători. Și undeva: ${t(extras.secret.name)}.`,
          })}
        </li>
        <li>— {t({ en: `Watch for bear traps in doorways. Crouch to spot one and press ${onTouch("E", "Hide / Grab")} to disarm it. Run past a vase and it'll fall.`, ro: `Capcane pentru urs prin uși: ghemuit le vezi și le dezarmezi (${onTouch("E", "Ascunde-te / Ia")}). Vazele cad dacă fugi pe lângă ele.` })}</li>
        <li>— {t({ en: "Stay close to him too long and you'll start seeing things (psychosis). Pills (F) clear your head.", ro: "Prea aproape de el prea mult timp și începi să vezi lucruri (psihoză). Pastilele (F) te limpezesc." })}</li>
        <li>— {t({ en: "Vents (E at the grate) let you crawl to another room. He can't follow you in.", ro: "Ventilația (E la grătar): te târăști în altă cameră, unde el nu te poate urma." })}</li>
        <li>
          —{" "}
          {t({
            en: `${onTouch("T disguises", "Disguise turns")} you into an object (${DISGUISE_USES} per round). ${onTouch("N for night vision, hold R for the tracker", "Night vision and Tracker are on the right")}. Anyone caught waits in the cage for 30 seconds, long enough for you to free them.`,
            ro: `T te transformi într-un obiect (${DISGUISE_USES} pe rundă). N vedere de noapte, ține R detectorul. Cei prinși stau în cușcă 30 de secunde: îi poți elibera.`,
          })}
        </li>
      </ul>
      {activeDaily() ? <DailyNote daily={activeDaily()!} /> : <RoundSetup />}
      <ProgressCard />
      <div className="space-y-2 border-t border-white/10 pt-5">
        <button
          type="button"
          onClick={toggleMic}
          aria-pressed={mic}
          className={`w-full border px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.2em] transition ${
            mic ? "border-red-600 bg-red-950/30 text-white" : "border-white/20 text-white/60 hover:border-white/40"
          }`}
        >
          {mic ? t({ en: "● Mic on: he can hear you talk", ro: "● Microfon pornit: te aude când vorbești" }) : t({ en: "○ Turn on your mic (optional)", ro: "○ Pornește microfonul (opțional)" })}
        </button>
        <p className="font-mono text-[10px] leading-relaxed text-white/40">
          {micError
            ? t({ en: "Your browser blocked the mic. You can still play without it.", ro: "Browserul n-a dat voie la microfon. Poți juca și fără." })
            : t({
                en: "Talk or scream and the Watchman will hear you if he's close. Your audio never leaves your device; only the volume is measured.",
                ro: "Dacă vorbești sau țipi, Paznicul te aude de aproape. Sunetul nu pleacă nicăieri: se măsoară doar cât de tare e.",
              })}
        </p>
        {fav && (
          <p className="font-mono text-[10px] text-red-400/80">
            {t({ en: "Last time you kept hiding in the same spot. He remembers.", ro: "Data trecută te-ai tot ascuns în același loc. Ține minte." })}
          </p>
        )}
      </div>
      {room && !isHost ? (
        <p className="border border-white/15 px-4 py-3 text-center font-mono text-xs uppercase tracking-[0.2em] text-white/60">
          {t({ en: "Waiting for the host to start…", ro: "Așteptăm să pornească gazda…" })}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => {
            if (room) hostStart();
            begin();
          }}
          autoFocus
          className={`${primary} w-full`}
        >
          {room ? t({ en: `Start for everyone (${members}) →`, ro: `Pornește pentru toți (${members}) →` }) : t({ en: "Enter →", ro: "Intră →" })}
        </button>
      )}
    </Panel>
  );
}


// la final: cine a tinut felinarul in noaptea asta? Daca ghicesti, intra in jurnalul din dosar
const GUESS_XP = 150;
function WatchmanGuess({ id }: { id: WatchmanId }) {
  const t = useT();
  const [pick, setPick] = useState<WatchmanId | null>(null);
  const choose = (w: WatchmanId) => {
    if (pick) return;
    setPick(w);
    if (w === id) {
      useProgressStore.getState().addWatchman(id);
      useProgressStore.getState().bonusXp(GUESS_XP);
    }
  };
  return (
    <div className="space-y-3 border border-white/10 p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/45">{t({ en: "Who carried the lantern tonight?", ro: "Cine a purtat felinarul în noaptea asta?" })}</p>
      <div className="flex flex-wrap gap-2">
        {WATCHMAN_IDS.map((w) => (
          <button
            key={w}
            type="button"
            disabled={pick !== null}
            onClick={() => choose(w)}
            className={`border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.2em] transition ${
              pick && w === id ? "border-[#ffb347] text-[#ffb347]" : pick === w ? "border-red-600 text-red-400" : "border-white/20 text-white/70 hover:border-white/50"
            }`}
          >
            {t(WATCHMEN[w].name)}
          </button>
        ))}
      </div>
      {pick && (
        <p className="text-sm leading-relaxed text-white/60">
          {pick === id
            ? t({ en: `Right. It was ${t(WATCHMEN[id].name)}. +${GUESS_XP} XP, and a new page in your case file.`, ro: `Corect. Era ${t(WATCHMEN[id].name)}. +${GUESS_XP} XP și o pagină nouă în dosar.` })
            : t({ en: `No. It was ${t(WATCHMEN[id].name)}: ${t(WATCHMEN[id].tell).toLowerCase()}`, ro: `Nu. Era ${t(WATCHMEN[id].name)}: ${t(WATCHMEN[id].tell).toLowerCase()}` })}
        </p>
      )}
    </div>
  );
}

// cel mai infricosator cadru filmat de camera ta
function Clip({ src, scare }: { src: string; scare: number }) {
  const t = useT();
  return (
    <figure className="space-y-2">
      {/* cadrul e facut chiar acum in browser (data URL): next/image n-are ce optimiza */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={t({ en: "The Watchman, filmed on your camcorder", ro: "Paznicul, filmat cu camera ta" })} className="w-full border border-white/10 grayscale-[0.4]" />
      <figcaption className="flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.25em] text-white/45">
        <span>
          {t({ en: "Your scariest shot", ro: "Cel mai înfricoșător cadru" })} · {scare}%
        </span>
        <a href={src} download="seek-and-hide-clip.jpg" className="text-[#ffb347] hover:text-white">
          {t({ en: "Save", ro: "Salvează" })} ↓
        </a>
      </figcaption>
    </figure>
  );
}

function Verdict({ save }: { save: SaveState }) {
  const t = useT();
  const phase = useHideStore((s) => s.phase);
  const score = useHideStore((s) => s.score);
  const players = useHideStore((s) => s.players);
  const restart = useHideStore((s) => s.restart);
  const nextNight = useHideStore((s) => s.nextNight);
  const nightOver = useHideStore((s) => s.nightOver);
  const night = useHideStore((s) => s.night);
  const settings = useHideStore((s) => s.settings);
  // modul "5 nopti": noaptea asta ai rezistat sau te-a prins, si cate vieti mai ai
  const survivedNight = useHideStore((s) => Boolean(s.carryOver?.survived));
  const lives = useHideStore((s) => livesLeft(s));
  const tookLantern = useHideStore((s) => s.tookLantern);
  const lostSelf = useHideStore((s) => s.lostSelf);
  const rescuedByPolice = useHideStore((s) => s.rescuedByPolice);
  // ai sunat, te-a prins inainte sa ajunga ei: i-au scos pe ceilalti, pe tine nu te-au mai gasit
  const tooLate = useHideStore((s) => Boolean(s.rescueScene?.taken));
  const watchman = useHideStore((s) => s.watchman);
  const clip = useHideStore((s) => s.clip);
  const footage = useHideStore((s) => s.footage);
  const won = phase === "won";
  const others = players.filter((p) => !p.you);
  const saved = others.filter((p) => !p.caught).length;
  const mine = players.find((p) => p.you)?.spot;
  const room = useHideStore((s) => s.room);
  const escaped = useHideStore((s) => s.escaped);
  const altEscaped = useHideStore((s) => s.altEscaped);
  const secret = useHideStore((s) => s.secret);
  const extras = extrasFor(level.map.id);
  const total = score.objectives + score.survival + score.altruism + score.boldness;
  const practice = settings.difficulty === "practice";
  const grade = gradeFor(total, won, escaped);
  const ending: EndingId = lostSelf ? "lost" : tookLantern ? "lantern" : rescuedByPolice ? "police" : won ? "home" : "next";
  const endingInfo = ENDINGS.find((e) => e.id === ending)!;
  const where = mine ? t(spotById(mine).label) : room || t({ en: "in the open", ro: "la vedere" });
  // progresul si povestea se scriu o singura data, la sfarsitul rundei (in modul "5 nopti", la sfarsitul ultimei nopti)
  const [reward, setReward] = useState<Reward | null>(null);
  const recorded = useRef(false);
  useEffect(() => {
    if (recorded.current || nightOver) return;
    recorded.current = true;
    const g = useHideStore.getState();
    const progress = useProgressStore.getState();
    if (!practice) {
      progress.addEnding(ending);
      if (ending === "next") progress.setMissing();
      if (ending === "lantern") progress.setHolder(true);
      // te-a scos politia: o pagina noua in dosarul lor (cazul ramane deschis, el n-a fost prins)
      // si cand au venit prea tarziu pentru tine: tot e o pagina in dosar (iar tu esti printre cei disparuti)
      if (ending === "police" || g.rescueScene?.taken) {
        const rest = g.players.filter((p) => !p.you);
        const taken = g.rescueScene?.taken ? 1 : 0;
        progress.addReport({ map: level.map.id, at: new Date().toISOString(), saved: rest.filter((p) => !p.caught).length, missing: rest.filter((p) => p.caught).length + taken });
      }
    }
    setReward(
      progress.record(
        { map: level.map.id, difficulty: g.settings.difficulty, won, escaped, alt: g.altEscaped, rescued: g.stats.rescued, secret: g.secret, grade, ran: g.stats.ran, disarmed: g.stats.disarmed, vents: g.stats.vents, daily: Boolean(activeDaily()) },
        total,
        xpFactor(g.settings),
      ),
    );
  }, [nightOver, won, escaped, grade, total, ending, practice]);

  const livesLine = t({ en: `${lives} ${lives === 1 ? "life" : "lives"} left.`, ro: `Mai ai ${lives} ${lives === 1 ? "viață" : "vieți"}.` });
  const title = nightOver
    ? survivedNight
      ? t({ en: `You survived night ${night}.`, ro: `Ai rezistat noaptea ${night}.` })
      : t({ en: `He caught you on night ${night}.`, ro: `Te-a prins în noaptea ${night}.` })
    : lostSelf
    ? t({ en: "You're not you anymore.", ro: "Nu mai ești tu." })
    : tookLantern
    ? t({ en: "You took the lantern.", ro: "Ai luat lanterna." })
    : rescuedByPolice
      ? t({ en: "The police got you out.", ro: "Te-a scos poliția." })
    : won
      ? altEscaped
        ? t({ en: `You got out through ${t(extras.alt.name).toLowerCase()}.`, ro: `Ai ieșit pe la ${t(extras.alt.name).toLowerCase()}.` })
        : escaped
          ? t({ en: "You made it out the front door.", ro: "Ai ieșit pe ușă." })
          : settings.nights
            ? t({ en: "You survived all five nights.", ro: "Ai rezistat toate cele cinci nopți." })
            : t({ en: "His light died.", ro: "Lanterna lui s-a stins." })
      : settings.nights
        ? t({ en: `Out of lives on night ${night}.`, ro: `Fără vieți în noaptea ${night}.` })
        : t({ en: "He found you.", ro: "Te-a găsit." });

  const lead = nightOver
    ? survivedNight
      ? t({
          en: `His lantern died before he found you. Next night the house changes: more hiding spots nailed shut, more traps, and he's faster. The fuses, the key and any parts you delivered stay where you left them. ${livesLine}`,
          ro: `I s-a stins lanterna înainte să te găsească. Noaptea următoare casa se schimbă: mai multe ascunzători bătute în cuie, mai multe capcane, iar el e mai rapid. Siguranțele, cheia și piesele aduse rămân unde le-ai lăsat. ${livesLine}`,
        })
      : t({
          en: `He caught you ${where}. You wake up again at the start of night ${night}. What you'd already done stays done. ${livesLine}`,
          ro: `Te-a prins ${where}. Te trezești din nou la începutul nopții ${night}. Ce ai făcut deja rămâne făcut. ${livesLine}`,
        })
    : lostSelf
    ? t(endingInfo.text)
    : tookLantern
    ? t({
        en: "The lantern is warm in your hand, and it's already pulling you into the dark. You are the Watchman now.",
        ro: "Felinarul e cald în mâna ta. Deja te trage spre întuneric. Acum tu ești Paznicul.",
      })
    : rescuedByPolice
      ? t({
          en: `You held on until the sirens came. ${saved === 0 ? "None of the others made it" : `${saved} of the others made it`}. They searched the whole place and never found him. The case stays open.`,
          ro: `Ai rezistat până au venit sirenele. Din ceilalți, ${saved === 0 ? "n-a scăpat nimeni" : `au scăpat ${saved}`}. Au căutat peste tot și nu l-au găsit. Cazul rămâne deschis.`,
        })
    : won
      ? t({
          en: `${escaped ? "You escaped" : "You survived"}. ${saved === 0 ? "None of the others made it" : `${saved} of the others made it`}.${secret ? ` You also found ${t(extras.secret.name)}.` : ""}`,
          ro: `${escaped ? "Ai fugit" : "Ai rezistat"}. Din ceilalți, ${saved === 0 ? "n-a scăpat nimeni" : `au scăpat ${saved}`}.${secret ? ` Ai luat și ${t(extras.secret.name)}.` : ""}`,
        })
      : settings.nights && !tooLate
        ? t({
            en: `He caught you ${where}. That was your last life: he got you ${NIGHT_LIVES} times. You made it to night ${night} of ${NIGHTS}.`,
            ro: `Te-a prins ${where}. A fost ultima viață: te-a prins de ${NIGHT_LIVES} ori. Ai ajuns până în noaptea ${night} din ${NIGHTS}.`,
          })
        : tooLate
          ? t({
              en: `You called them, and they came. ${saved === 1 ? "One of the others made it out" : `${saved} of the others made it out`}. You didn't. The report says: caller not found. The case stays open.`,
              ro: `Ai sunat și au venit. ${saved === 1 ? "Unul dintre ceilalți a scăpat" : `Din ceilalți, au scăpat ${saved}`}. Tu nu. În raport scrie: apelant negăsit. Cazul rămâne deschis.`,
            })
          : t({ en: `You were ${where}. ${t(level.map.name)} claims another victim.`, ro: `Erai ${where}. ${t(level.map.name)} a mai câștigat o rundă.` });

  return (
    <Panel late={!won}>
      <div className="flex items-start justify-between gap-6">
        <div className="space-y-4" aria-live="assertive">
          <PanelHeading
            label={nightOver ? `${t({ en: "Night", ro: "Noaptea" })} ${night}/${NIGHTS}` : lostSelf ? t({ en: "Lost", ro: "Pierdut" }) : won ? t({ en: "You got away", ro: "Ai scăpat" }) : t({ en: "Caught", ro: "Prins" })}
            title={title}
            tone={won ? "beam" : "red"}
          />
          <p className="leading-relaxed text-white/65">{lead}</p>
        </div>
        {!nightOver && (
          <div className="shrink-0 text-center">
            <p className={`font-display text-7xl font-bold leading-none ${practice ? "text-white/25" : GRADE_TONE[grade]}`}>{practice ? "—" : grade}</p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">{practice ? t({ en: "Practice", ro: "Practică" }) : t({ en: "Grade", ro: "Nota" })}</p>
          </div>
        )}
      </div>
      {!nightOver && !practice && (
        <div className="border-l-2 border-[#ffb347]/70 pl-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#ffb347]/80">
            {t({ en: "Ending", ro: "Final" })}: {t(endingInfo.title)}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-white/60">{t(endingInfo.text)}</p>
        </div>
      )}
      {clip && !nightOver && <Clip src={clip} scare={footage} />}
      {watchman && !practice && !nightOver && <WatchmanGuess id={watchman} />}
      <Roster players={players} />
      <Scoreboard
        rows={[
          { label: t({ en: "Objectives", ro: "Obiective" }), value: score.objectives, hint: t({ en: "key, fuses, parts, story item, escape", ro: "cheia, siguranțele, piesele, piesa din poveste, ieșirea" }) },
          { label: t({ en: "Survival", ro: "Supraviețuire" }), value: score.survival, hint: t({ en: "how long you avoided capture", ro: "cât ai rămas liber" }) },
          { label: t({ en: "Altruism", ro: "Altruism" }), value: score.altruism, hint: t({ en: "friends you freed from the cage", ro: "pe cine ai scos din cușcă" }) },
          { label: t({ en: "Boldness", ro: "Curaj" }), value: score.boldness, hint: t({ en: "staying close without being seen, disarming traps", ro: "aproape de el fără să te vadă, capcane dezarmate" }) },
        ]}
      />
      {reward && !practice && <RewardNote reward={reward} />}
      {!nightOver && <ScorePost mode="hide" map={level.map.id} difficulty={settings.difficulty} score={total} grade={grade} won={won} />}
      <div className="font-mono text-xs">
        <SaveNote save={save} />
      </div>
      {nightOver ? (
        <button type="button" onClick={nextNight} autoFocus className={`${primary} w-full`}>
          {survivedNight ? t({ en: `Night ${night + 1} →`, ro: `Noaptea ${night + 1} →` }) : t({ en: `Try night ${night} again →`, ro: `Reia noaptea ${night} →` })}
        </button>
      ) : tookLantern ? (
        <div className="flex flex-col gap-3">
          <Link href={`/play?loc=${level.map.id}&rol=seek`} className={`${primary} w-full text-center`}>
            {t({ en: "Take up the hunt →", ro: "Caută cu lanterna →" })}
          </Link>
          <Link href="/dosar" className={`${ghost} w-full text-center`}>
            {t({ en: "View your case file", ro: "Deschide dosarul" })}
          </Link>
        </div>
      ) : (
        <>
          <EndActions
            onRestart={restart}
            share={
              won
                ? t({ en: `I survived ${t(level.map.name)} in SEEK & HIDE.${practice ? "" : ` Grade: ${grade}.`} Can you outlast the light?`, ro: `Am supraviețuit în ${t(level.map.name)}, în SEEK & HIDE.${practice ? "" : ` Nota: ${grade}.`} Tu reziști până se stinge lumina?` })
                : t({ en: `The Watchman found me in ${t(level.map.name)}. I disappeared. Can you outlast the light?`, ro: `Paznicul m-a găsit în ${t(level.map.name)}. Am dispărut. Tu reziști până se stinge lumina?` })
            }
          />
          <Link href="/dosar" className="block text-center font-mono text-[11px] uppercase tracking-[0.25em] text-white/45 hover:text-white">
            {t({ en: "Case file →", ro: "Dosarul →" })}
          </Link>
        </>
      )}
    </Panel>
  );
}

// starea fiecaruia, in coltul de jos
function Status() {
  const players = useHideStore((s) => s.players);
  const left = useHideStore((s) => s.captiveLeft);
  const phase = useHideStore((s) => s.phase);
  const escaped = useHideStore((s) => s.escaped);
  const rows = players.map((p) => {
    const status: Status = p.captive
      ? "captive"
      : p.caught
        ? "caught"
        : p.you && escaped
          ? "safe"
          : phase === "won"
            ? "safe"
            : p.spot || p.impostor
              ? // impostorul se preface ascuns, ca ceilalti
                "hidden"
              : "open";
    return { name: p.name, you: p.you, status, left: left[p.name] };
  });
  return (
    <div className="hidden [@media(pointer:fine)]:block">
      <StatusHud rows={rows} />
    </div>
  );
}

// te-a prins: ecranul se inroseste si tremura o clipa
function CaughtFlash() {
  const caught = useHideStore((s) => Boolean(s.players.find((p) => p.you)?.caught));
  if (!caught) return null;
  return <div aria-hidden className="caught-flash pointer-events-none absolute inset-0 z-[35]" />;
}

// suflul pentru fugit, sticlele din buzunar, si bannerul cand doar privesti
function Extras() {
  const t = useT();
  const held = useThrowStore((s) => s.held);
  const things = useThrowStore((s) => s.items);
  const spectating = useHideStore((s) => s.spectating);
  const [stamina, setStamina] = useState(1);
  const [winded, setWinded] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => {
      setStamina(Math.round(player.stamina * 50) / 50);
      setWinded(player.winded);
    }, 100);
    return () => window.clearInterval(id);
  }, []);
  if (spectating)
    return (
      <div className="pointer-events-none absolute inset-x-0 top-[30%] z-20 flex justify-center px-4">
        <span className="border border-red-600/60 bg-black/70 px-4 py-2 text-center font-mono text-[11px] uppercase tracking-[0.25em] text-red-400 max-sm:tracking-[0.15em]">
          {t({ en: "You were caught · Spectating", ro: "Te-a prins · Privești" })}
        </span>
        {/* pe telefon nu sunt sageti si Enter: aceleasi comenzi, ca butoane */}
        <div className="pointer-events-auto fixed inset-x-0 bottom-6 flex justify-center gap-3 px-4 [@media(pointer:fine)]:hidden">
          {(
            [
              ["ArrowLeft", "◀"],
              ["ArrowRight", "▶"],
              ["Enter", t({ en: "Skip to result", ro: "Vezi rezultatul" })],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { code }))}
              className="border border-white/30 bg-black/60 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.2em] text-white/85 backdrop-blur-sm"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <div className="pointer-events-none absolute bottom-24 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em]">
      {held > 0 && (
        <span className="text-white/70">
          {t({ en: "In your hands", ro: "În mâini" })}: {things.map((k) => t(THROW_NAME[k])).join(", ")} · {onTouch(t({ en: "V to throw", ro: "V ca să arunci" }), t({ en: "tap Throw", ro: "apasă Aruncă" }))}
        </span>
      )}
      {stamina < 0.995 && (
        <div className="flex items-center gap-2">
          <span className={winded ? "text-red-400" : "text-white/50"}>{winded ? "Out of breath" : "Stamina"}</span>
          <span className="block h-1 w-28 bg-white/15">
            <span className={`block h-full ${winded ? "bg-red-600" : "bg-white/70"}`} style={{ width: `${stamina * 100}%` }} />
          </span>
        </div>
      )}
    </div>
  );
}

// prin ventilatie: negru, tabla, respiratia ta
function Crawl() {
  const t = useT();
  const on = useHideStore((s) => s.crawling);
  if (!on) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[6] flex items-center justify-center bg-black/95">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/50">{t({ en: "Crawling through the vent…", ro: "Te târăști prin ventilație…" })}</p>
    </div>
  );
}

// psihoza: imaginea se clatina si se coloreaza, tot mai tare
function Psychosis() {
  const value = useHideStore((s) => s.psychosis);
  if (value < 40) return null;
  return <div aria-hidden className="psychosis pointer-events-none absolute inset-0 z-[3]" style={{ opacity: Math.min(1, (value - 40) / 50) }} />;
}

// vederea de noapte, ca la Outlast: totul verde, luminat, cu purici
function SecurityFeed() {
  const t = useT();
  const watching = useHideStore((s) => s.watching);
  const battery = useHideStore((s) => s.camBattery);
  if (watching === null) return null;
  const cam = securityCams(level.map)[watching];
  const name = t(cam.name).replace(/^(în|pe|la|in the|in) /, "");
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[5]">
      <div className="absolute inset-0 backdrop-brightness-[4] backdrop-contrast-150 backdrop-grayscale" />
      <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.35)_0px,rgba(0,0,0,0.35)_1px,transparent_1px,transparent_3px)]" />
      <div className="absolute inset-0 shadow-[inset_0_0_220px_90px_rgba(0,0,0,0.9)]" />
      <div className="absolute left-6 top-6 font-mono text-xs uppercase tracking-[0.3em] text-white/85 sm:left-10 sm:top-8">
        <p>
          <span className="rec-dot mr-2 inline-block h-2 w-2 rounded-full bg-red-600" />
          {t({ en: "Cam", ro: "Cam" })} {watching + 1} · {name}
        </p>
        <p className="mt-2 text-white/50">{t({ en: "Battery", ro: "Baterie" })} {battery}%</p>
      </div>
    </div>
  );
}

function NightVision() {
  const on = useHideStore((s) => s.nightVision);
  if (!on) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[4]">
      <div className="absolute inset-0 backdrop-brightness-[3] backdrop-contrast-125 backdrop-grayscale" />
      <div className="absolute inset-0 bg-[#39ff6a]/30 mix-blend-multiply" />
      <div className="absolute inset-0 bg-[#1aff5a]/10 mix-blend-screen" />
      <div className="absolute inset-0 shadow-[inset_0_0_200px_80px_rgba(0,0,0,0.85)]" />
    </div>
  );
}

export default function HideGame() {
  const t = useT();
  const quality = useQuality();
  // cand te-a prins: intai il vezi in fata ta, apoi rezultatul
  const lostPhase = useHideStore((s) => s.phase === "lost");
  const [verdictReady, setVerdictReady] = useState(false);
  useEffect(() => {
    if (!lostPhase) return;
    const id = window.setTimeout(() => setVerdictReady(true), SCARE_TIME * 1000 + 300);
    return () => {
      window.clearTimeout(id);
      setVerdictReady(false);
    };
  }, [lostPhase]);
  const root = useRef<HTMLDivElement>(null);
  const phase = useHideStore((s) => s.phase);
  const round = useHideStore((s) => s.round);
  const announcement = useHideStore((s) => s.announcement);
  const setHolding = useHideStore((s) => s.setHolding);
  const paused = useHideStore((s) => s.paused);
  // pana prinzi mouse-ul in runda noua, pauza e de fapt startul ei
  const started = useRoundStarted(round, (phase === "prep" || phase === "playing") && !paused);
  const spectating = useHideStore((s) => s.spectating);
  const prompt = useHideStore((s) => s.prompt);
  const save = useSessionSync("hide", useHideStore);
  // cat de bine a mers runda (pentru noi, anonim)
  usePerfSampler("hide", level.map.id, usePrefs((s) => s.prefs.quality), useHideStore);

  const hold = useCallback((held: boolean) => setHolding(held), [setHolding]);
  useHeldKey("Space", hold, phase === "playing" && !spectating);
  const track = useCallback((held: boolean) => {
    tracker.active = held;
  }, []);
  const noTracker = useHideStore((s) => s.settings.modifiers.includes("noTracker"));
  useHeldKey("KeyR", track, phase === "playing" && !noTracker);
  // ascuns: Shift = te uiti prin crapatura
  const hiddenNow = useHideStore((s) => Boolean(s.players.find((p) => p.you)?.spot));
  const setPeeking = useHideStore((s) => s.setPeeking);
  const peek = useCallback((held: boolean) => setPeeking(held), [setPeeking]);
  useHeldKey("ShiftLeft", peek, phase === "playing" && hiddenNow);
  // progresul tau (nivel, provocari, poveste), din browser si din cont
  const hydrateProgress = useProgressStore((s) => s.hydrate);
  useEffect(() => {
    void hydrateProgress();
  }, [hydrateProgress]);
  const night = useHideStore((s) => s.nightVision);
  const watching = useHideStore((s) => s.watching !== null);
  // tu in filmul cu politia de la final (vezi useFilms)
  const you = useFilmYou();
  // a venit politia: intai filmul salvarii (din locurile in care erati toti), apoi rezultatul
  const rescue = useHideStore((s) => s.rescueScene);
  const [rescueSeen, setRescueSeen] = useState<object | null>(null);
  const rescueShots = useMemo(() => {
    if (!rescue) return null;
    const g = useHideStore.getState();
    const reports = useProgressStore.getState().progress.story.reports;
    const rest = g.players.filter((p) => !p.you);
    return rescueFilm({
      rescue,
      you,
      saved: rest.filter((p) => !p.caught).length,
      missing: rest.filter((p) => p.caught).length,
      tier: g.policeTier,
      before: reports.length,
      beforeHere: reports.filter((r) => r.map === level.map.id).length,
      impostor: g.impostor,
    });
    // doar cand vine politia (daca s-ar schimba personajul tau in timpul filmului, filmul ar porni din nou)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rescue]);
  const rescueFilming = Boolean(rescueShots) && rescueSeen !== rescue;
  // te-a gasit (de-adevaratelea, nu doar o noapte din cinci): intai dosarul tau de persoana disparuta, apoi rezultatul
  const missingCase = useHideStore((s) => s.phase === "lost" && !s.nightOver && !s.lostSelf && !s.tookLantern);
  const [fileClosed, setFileClosed] = useState(-1);
  const fileOpen = missingCase && verdictReady && !rescueFilming && fileClosed !== round;
  // pe ecranul de incarcare: actorii filmului de intrare si, pentru orice eventualitate, politistii
  const warmShots = useMemo(() => [rescueCast(you)], [you]);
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
      {/* preserveDrawingBuffer: camera ta poate pastra un cadru (clipul de la final) */}
      <Canvas key={round} shadows={quality.shadows} dpr={quality.dpr} camera={{ position: CAMERA_POS, fov: 62 }} gl={{ preserveDrawingBuffer: true }}>
        {/* texturile se incarca o data, la intrare */}
        <Suspense fallback={null}>
          <HideWorld />
          <CutsceneView />
          <FilmPrewarm shots={warmShots} keep />
          <ShaderWarmup offscreen onReady={() => setReadyRound(round)} />
        </Suspense>
        <PostFX />
      </Canvas>
      {!sceneReady && (
        <div className="absolute inset-0 z-50 bg-black">
          <Tips label={t({ en: "Getting things ready…", ro: "Se pregătește totul…" })} />
        </div>
      )}

      {phase === "prep" && !watching && <PrepHud />}
      {(phase === "prep" || phase === "playing") && <CamFrame night={night} />}
      <NightVision />
      <SecurityFeed />
      <Psychosis />
      <Crawl />
      {phase === "playing" && <Hud />}
      {phase === "playing" && <Status />}
      {phase === "playing" && <MotionTracker />}
      {phase === "playing" && <Extras />}
      <Captions />
      <CoopHud mapId={level.map.id} compact={phase === "playing" && !paused} />
      {(phase === "prep" || phase === "playing") && (
        <>
          <Crosshair prompt={prompt} />
          <Toast />
          <LanternWhisper />
          {/* prins, doar privesti: butoanele n-ar face nimic */}
          {!spectating && <TouchControls />}
          {!watching && !spectating && <MovePad />}
          <ReadingPanel />
        </>
      )}
      {(phase === "prep" || phase === "playing") && paused && (
        <PauseOverlay
          fresh={!started}
          onResume={() => lockPointer(root)}
          onRestart={() => {
            useHideStore.getState().restart();
            lockPointer(root);
          }}
          hint={t({
            en: "WASD move · Shift run (hidden: peek) · C crouch · Z/X lean · E hide, grab, read or open doors · V throw a bottle · Q hide under item · T disguise · N night vision · R tracker · Space hold breath · 1-3 cameras at the monitor",
            ro: "WASD mergi · Shift fugi (ascuns: privești) · C ghemuit · E te ascunzi, iei sau citești · Q te acoperi · T obiect · N noapte · R detector · Space nu respiri · 1-3 camerele, la monitor",
          })}
        />
      )}
      {/* in timpul filmului salvarii, "Sirens outside" ar sta peste primul cadru */}
      {!rescueFilming && <Banner announcement={announcement} />}
      <PoliceCall />

      <Link href="/" aria-label={t({ en: "Back to home page", ro: "Seek & Hide — acasă" })} className="absolute left-1/2 top-6 z-20 -translate-x-1/2 text-sm max-sm:hidden sm:top-8">
        <Logo />
      </Link>

      {phase === "ready" && sceneReady && <Briefing root={root} />}
      <CaughtFlash />
      <Tutorial />
      {/* prins mai devreme, privind restul rundei: politia vine oricum (filmul cu telefonul parasit) */}
      {(phase === "won" || phase === "lost") && rescueFilming && rescueShots && (
        <CutscenePlayer shots={rescueShots} onDone={() => setRescueSeen(rescue)} finalLabel={t({ en: "The case file", ro: "Dosarul" })} />
      )}
      {fileOpen && <MissingFile onDone={() => setFileClosed(round)} />}
      {!rescueFilming && !fileOpen && (phase === "won" || (phase === "lost" && verdictReady)) && <Verdict save={save} />}
    </div>
  );
}
