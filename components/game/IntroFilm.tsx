"use client";
// filmul de la inceput, filmat chiar in joc: camera aluneca prin hartile reale, Paznicul merge cu felinarul aprins,
// subtitrari galbene jos. Merge singur, ca un video. Click sau Space: pauza; Enter / sageti: cadrul urmator sau
// cel dinainte; Esc: sari peste tot
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { useT } from "@/lib/i18n/client";
import { ambience, creak, giggle, heartbeat, mutter, sting, unlockAudio, whisper } from "./audio";
import { Doorway, Fire, FilmActor, Lantern } from "./filmActors";
import { MissingCard, Subtitle, TitleCard } from "./filmUi";
import { FILM, type Cue, type Shot } from "./film";
import { Signs } from "./hide/signs";
import LevelView from "./level/LevelView";
import { SPOTS, level, loadMap } from "./level/level";
import { MAPS } from "./level/maps";
import { preloadModels } from "./level/models";
import FilmFX, { filmFocus } from "./FilmFX";
import { ShaderWarmup } from "./LightBudget";
import { chapterFor } from "./story";

// filmul randat in Blender (scripts/film): daca exista, il redam ca video; altfel il filmam pe loc, in joc
const VIDEO = "/film/intro.mp4";

// filmul intreg avea aproape doua minute: pastram doar cadrele care spun povestea si regulile (sub un minut).
// Video-ul randat are toate cadrele: sarim peste cele scoase (ORIG: unde incepe fiecare cadru pastrat in video)
const KEEP = [0, 1, 3, 4, 8, 11, 13, 15, 16];
const ALL_STARTS = FILM.map((_, i) => FILM.slice(0, i).reduce((a, s) => a + s.dur, 0));
const SHOTS = KEEP.map((i) => FILM[i]);
const ORIG = KEEP.map((i) => ALL_STARTS[i]);
const starts = SHOTS.map((_, i) => SHOTS.slice(0, i).reduce((a, s) => a + s.dur, 0));
const TOTAL = starts[starts.length - 1] + SHOTS[SHOTS.length - 1].dur;

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// miscarea camerei: porneste lin, dar nu se opreste de tot la taietura (cadrul urmator preia miscarea)
const ease = (p: number) => 0.45 * p + 0.55 * p * p * (3 - 2 * p);

function play(sound: Cue) {
  if (sound === "sting") sting();
  else if (sound === "heartbeat") heartbeat();
  else if (sound === "whisper") whisper(1, 4.5, 0.3);
  else if (sound === "creak") creak(0.4, 3, 0.7);
  else if (sound === "giggle") giggle(-1.2, 4, 0.3);
  // numaratoarea: trei randuri de silabe soptite, ca cineva care numara cu fata la perete
  else if (sound === "count") for (let i = 0; i < 3; i++) setTimeout(() => mutter(0.5, 2, 0.4), i * 1250);
}

function cue(shot: Shot) {
  if (shot.sound) play(shot.sound);
}

// harta si camera; se reface doar cand se schimba harta
export function FilmWorld({ shot, index, time, paused, onReady }: { shot: Shot; index: number; time: React.RefObject<number>; paused: boolean; onReady: (map: string) => void }) {
  const map = level.map;
  // primul cadru desenat = modelele si texturile hartii s-au incarcat (pana atunci, Suspense tine locul)
  const signalled = useRef(false);
  const path = useMemo(
    () => ({
      from: new THREE.Vector3(...shot.cam.from),
      to: new THREE.Vector3(...shot.cam.to),
      look: new THREE.Vector3(...shot.cam.look),
      lookTo: new THREE.Vector3(...(shot.cam.lookTo ?? shot.cam.look)),
    }),
    [shot],
  );
  const target = useMemo(() => new THREE.Vector3(), []);
  // lumina de cheie: o lumina moale, rece, putin deasupra si in dreapta camerei, indreptata spre subiect
  const key = useRef<THREE.SpotLight>(null);
  useFrame(({ camera }) => {
    if (!signalled.current) {
      signalled.current = true;
      onReady(map.id);
    }
    const p = ease(Math.min(1, Math.max(0, time.current / shot.dur)));
    camera.position.lerpVectors(path.from, path.to, p);
    target.lerpVectors(path.look, path.lookTo, p);
    filmFocus.copy(target);
    if (key.current) {
      key.current.position.set(1.1, 1.3, 0.4).applyQuaternion(camera.quaternion).add(camera.position);
      key.current.target.position.copy(target);
      key.current.target.updateMatrixWorld();
    }
    // camera tinuta in mana: se clatina foarte putin, dupa ceasul filmului (la pauza ingheata odata cu el)
    const s = time.current + index * 7;
    camera.lookAt(
      target.x + Math.sin(s * 0.9) * 0.012 + Math.sin(s * 2.3) * 0.004,
      target.y + Math.sin(s * 1.3 + 1) * 0.009 + Math.sin(s * 3.1) * 0.003,
      target.z,
    );
    const cam = camera as THREE.PerspectiveCamera;
    const fov = shot.cam.fov ?? 50;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  });
  const chapter = useMemo(() => chapterFor(map.id), [map]);
  return (
    <>
      <color attach="background" args={[map.theme.background]} />
      <fog attach="fog" args={[map.theme.background, ...map.theme.fog]} />
      <ambientLight intensity={map.theme.ambientPrep * (shot.dim ?? 1)} />
      <spotLight ref={key} color="#c9d6ff" intensity={shot.big ? 0 : 5} distance={14} angle={0.55} penumbra={1} decay={1.4} />
      {/* manechinele sunt ascunzatori in joc; in film ar fi doar niste oameni goi, albi, care stau in fundal */}
      <LevelView occupied={() => false} hidden={[...(shot.hide ?? []), ...SPOTS.filter((s) => s.kind === "mannequin").map((s) => s.id)]} />
      <ShaderWarmup />
      <Signs chapter={chapter} />
      {shot.lantern && <Lantern at={shot.lantern} />}
      {shot.fire && <Fire at={shot.fire} />}
      {shot.doorway && <Doorway at={shot.doorway} />}
      {shot.actors?.map((a, i) => <FilmActor key={`${index}-${i}`} actor={a} shot={shot} time={time} paused={paused} />)}
    </>
  );
}

// start: cadrul de la care porneste (implicit primul)
export default function IntroFilm({ onDone, finalLabel, start = 0 }: { onDone: () => void; finalLabel?: string; start?: number }) {
  const t = useT();
  const [index, setIndex] = useState(start);
  const [paused, setPaused] = useState(false);
  // harta incarcata acum (hartile se schimba intre cadre)
  const [mapId, setMapId] = useState(() => {
    loadMap(SHOTS[start].map);
    return SHOTS[start].map;
  });
  // replicile vizibile acum, actualizate doar cand se schimba
  const [visible, setVisible] = useState<number[]>([]);
  const time = useRef(0);
  const at = useRef(start);
  // harta deja incarcata si desenata; cat se incarca alta, ceasul sta (altfel replicile ar trece pe ecran negru)
  const [readyMap, setReadyMap] = useState<string | null>(null);
  // video: null cat verificam daca exista; true = il redam, false = filmul 3D din joc
  const [video, setVideo] = useState<boolean | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  const loaded = video ? videoReady : video === false && readyMap === mapId;
  const progress = useRef<HTMLDivElement>(null);
  const stamp = useRef<HTMLSpanElement>(null);
  const done = useRef(false);
  // ce sunete din cadrul curent s-au auzit deja
  const fired = useRef<{ shot: number; done: Set<number> }>({ shot: -1, done: new Set() });

  const shot = SHOTS[index];
  const last = index === SHOTS.length - 1;

  // onDone vine de obicei ca functie noua la fiecare randare a parintelui; tinuta aici, nu reporneste ceasul
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);
  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    ambience(false);
    onDoneRef.current();
  }, []);

  const go = useCallback(
    (i: number) => {
      if (i >= SHOTS.length) return finish();
      const target = Math.max(0, i);
      at.current = target;
      time.current = 0;
      if (player.current) player.current.currentTime = ORIG[target] + 0.001;
      else if (SHOTS[target].map !== level.map.id) {
        loadMap(SHOTS[target].map);
        setMapId(SHOTS[target].map);
      }
      setIndex(target);
      setVisible([]);
      cue(SHOTS[target]);
    },
    [finish],
  );

  // celelalte harti se incarca dupa ce prima e pe ecran (nu concureaza cu ea), ca taieturile sa nu astepte modelele
  const first = useRef(true);
  useEffect(() => {
    if (!loaded || !first.current || video) return;
    first.current = false;
    for (const m of MAPS) preloadModels(m.props);
  }, [loaded, video]);

  useEffect(() => {
    let alive = true;
    fetch(VIDEO, { method: "HEAD" })
      .then((r) => alive && setVideo(r.ok && (r.headers.get("content-type") ?? "").startsWith("video")))
      .catch(() => alive && setVideo(false));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    unlockAudio();
    cue(SHOTS[at.current]);
    return () => ambience(false);
  }, []);
  useEffect(() => {
    ambience(!paused);
    const v = player.current;
    if (!v || !videoReady) return;
    if (paused) v.pause();
    else v.play().catch(() => setPaused(true));
  }, [paused, videoReady]);

  // ceasul filmului
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    // primul cadru doar porneste numaratoarea: timpul dat de requestAnimationFrame poate fi mai vechi decat
    // performance.now() de aici, si ceasul ar porni pe minus
    let before: number | null = null;
    let shown = "";
    const tick = (now: number) => {
      // cel mult 0,1 s pe cadru: daca un cadru se deseneaza greu (prima data intr-o harta), filmul incetineste, nu sare
      const v = player.current;
      if (v) {
        // video: ceasul e al lui (sta singur cat se incarca); cadrul curent se afla din timpul lui
        const pos = v.currentTime;
        const k = at.current;
        if (v.ended) return finish();
        // la capatul cadrului pastrat: sarim in video la urmatorul pastrat (sau gata)
        if (pos >= ORIG[k] + SHOTS[k].dur - 0.02) {
          if (k + 1 >= SHOTS.length) return finish();
          v.currentTime = ORIG[k + 1] + 0.001;
          at.current = k + 1;
          setIndex(k + 1);
          setVisible([]);
          cue(SHOTS[k + 1]);
          return;
        }
        time.current = Math.max(0, pos - ORIG[k]);
      } else if (loaded && before !== null) time.current += Math.min(0.1, Math.max(0, (now - before) / 1000));
      before = now;
      const i = at.current;
      const current = SHOTS[i];
      if (fired.current.shot !== i) fired.current = { shot: i, done: new Set() };
      current.cues?.forEach((c, k) => {
        if (time.current >= c.at && !fired.current.done.has(k)) {
          fired.current.done.add(k);
          play(c.sound);
        }
      });
      const played = Math.min(TOTAL, starts[i] + time.current);
      if (progress.current) progress.current.style.transform = `scaleX(${played / TOTAL})`;
      if (stamp.current) stamp.current.textContent = `${clock(played)} / ${clock(TOTAL)}`;
      const on = current.subs.flatMap((s, k) => (time.current >= s.at && time.current < s.to ? [k] : []));
      const key = on.join(",");
      if (key !== shown) {
        shown = key;
        setVisible(on);
      }
      if (!v && time.current >= current.dur) return go(i + 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, index, go, loaded, finish]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "Escape") return finish();
      if (e.code === "Space") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.code === "Enter" || e.code === "ArrowRight") {
        e.preventDefault();
        go(at.current + 1);
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        go(at.current - 1);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, finish]);

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const target = ((e.clientX - rect.left) / rect.width) * TOTAL;
    go(Math.max(0, starts.findLastIndex((s) => s <= target)));
  };
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t({ en: "Story", ro: "Povestea" })}
      className={`fixed inset-0 z-50 cursor-pointer overflow-hidden bg-black [--bar:max(11vh,calc((100vh-100vw/2.39)/2))] ${paused ? "intro-paused" : ""}`}
      onClick={() => setPaused((p) => !p)}
    >
      {video ? (
        <video
          ref={player}
          src={VIDEO}
          muted
          playsInline
          preload="auto"
          onLoadedMetadata={(e) => {
            e.currentTarget.currentTime = ORIG[start] + 0.001;
          }}
          onCanPlay={() => setVideoReady(true)}
          className="absolute inset-x-0 top-[var(--bar)] h-[calc(100%-2*var(--bar))] w-full object-cover"
        />
      ) : video === false ? (
        <Canvas shadows dpr={[1, 1.5]} camera={{ position: SHOTS[start].cam.from, fov: 50 }} className="!absolute inset-0">
          <Suspense fallback={null}>
            <FilmWorld key={mapId} shot={shot} index={index} time={time} paused={paused} onReady={setReadyMap} />
          </Suspense>
          <FilmFX />
        </Canvas>
      ) : null}

      {/* fiecare cadru intra din negru */}
      <div
        key={`fade${index}`}
        aria-hidden
        className="intro-cut pointer-events-none absolute inset-0 bg-black"
        style={index > 0 && SHOTS[index - 1].map === shot.map ? { animationDuration: "0.35s" } : undefined}
      />
      {/* cadrele fara harta: negru peste orice ar fi dedesubt (si in filmul 3D, unde harta inca se vede) */}
      {shot.card && <div aria-hidden className="pointer-events-none absolute inset-0 bg-black" />}
      {shot.big && <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/45" />}
      {shot.card === "missing" && <MissingCard key={`m${index}`} />}
      {shot.card === "title" && <TitleCard key={`t${index}`} />}

      {/* barele de cinema */}
      <div className="intro-bar absolute inset-x-0 top-0 z-10 flex h-[var(--bar)] min-h-14 origin-top items-center justify-between gap-6 bg-black px-5 sm:px-10">
        <p key={`k${index}`} className="intro-line min-w-0 truncate text-left font-mono text-[10px] uppercase tracking-[0.35em] text-[#ffb347]/85 sm:text-[11px]">
          {shot.kicker ? t(shot.kicker) : ""}
        </p>
        <button
          type="button"
          onClick={(e) => {
            stop(e);
            finish();
          }}
          className="shrink-0 font-mono text-[10px] uppercase tracking-[0.3em] text-white/45 transition hover:text-white sm:text-[11px]"
        >
          {t({ en: "Skip", ro: "Sari peste" })} · Esc
        </button>
      </div>

      {/* textul mare (regula, finalul): in mijloc, replicile raman una sub alta */}
      {shot.big ? (
        <div className="absolute inset-x-0 top-1/2 z-10 mx-auto max-w-5xl -translate-y-1/2 space-y-4 px-6 text-center">
          {shot.subs.map((s, k) =>
            visible.includes(k) ? (
              <p
                key={`${index}-${k}`}
                className="intro-line text-balance font-display text-3xl font-semibold uppercase leading-tight tracking-[0.03em] text-[#ffd84d] [text-shadow:0_2px_16px_rgba(0,0,0,0.9)] sm:text-[2.75rem]"
              >
                {t(s.text)}
              </p>
            ) : null,
          )}
        </div>
      ) : (
        /* subtitrarea: galbena, pe fundal negru, jos, ca la film */
        <div className="absolute inset-x-0 bottom-[calc(var(--bar)+1.5rem)] z-10 mx-auto max-w-3xl px-5 text-center">
          {shot.subs.map((s, k) =>
            visible.includes(k) ? (
              <Subtitle key={`${index}-${k}`} sub={s} text={t(s.text)} />
            ) : null,
          )}
        </div>
      )}

      {/* cat se incarca harta: semn ca filmul porneste, nu ca s-a blocat */}
      {!loaded && (
        <div aria-live="polite" className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-6 bg-black">
          {/* cat se incarca: felinarul palpaie in intuneric, nu un cerc care se invarte */}
          <div aria-hidden className="intro-glow absolute left-1/2 top-1/2 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,179,71,0.18),transparent_65%)]" />
          <p className="intro-line relative font-display text-5xl font-bold uppercase tracking-[0.06em] text-bone sm:text-7xl">Seek &amp; Hide</p>
          <p className="relative font-mono text-[11px] uppercase tracking-[0.35em] text-[#ffb347]/80">{t({ en: "Lighting the lantern…", ro: "Se aprinde felinarul…" })}</p>
        </div>
      )}
      {paused && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-black/50 text-3xl text-bone backdrop-blur-sm">▶</span>
        </div>
      )}

      {/* controalele, ca la un player video */}
      <div className="intro-bar absolute inset-x-0 bottom-0 z-10 flex h-[var(--bar)] min-h-16 origin-bottom flex-col justify-center gap-3 bg-black px-5 sm:px-10" onClick={stop}>
        <div role="presentation" onClick={seek} className="relative h-3 cursor-pointer py-1">
          <div className="h-full w-full bg-white/15" />
          <div ref={progress} className="absolute inset-x-0 top-1 h-1 origin-left bg-[#ffcc33]" style={{ transform: "scaleX(0)" }} />
          {starts.slice(1).map((s) => (
            <span key={s} aria-hidden className="absolute top-1 h-1 w-px bg-black" style={{ left: `${(s / TOTAL) * 100}%` }} />
          ))}
        </div>
        <div className="flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.3em] text-white/50 sm:text-[11px]">
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setPaused((p) => !p)} className="w-20 text-left transition hover:text-white">
              {paused ? t({ en: "▶ Play", ro: "▶ Pornește" }) : t({ en: "❚❚ Pause", ro: "❚❚ Pauză" })}
            </button>
            <span ref={stamp} className="tabular-nums">
              0:00 / {clock(TOTAL)}
            </span>
          </div>
          <button type="button" onClick={() => (last ? finish() : go(at.current + 1))} className="transition hover:text-white">
            {last ? (finalLabel ?? t({ en: "Begin", ro: "Începe" })) : t({ en: "Next shot", ro: "Cadrul următor" })} →
          </button>
        </div>
      </div>
    </div>
  );
}
