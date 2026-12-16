"use client";
// introducerea fiecarui capitol, filmata chiar in scena jocului (aceeasi harta, deja incarcata): camera aluneca pe
// sina, Paznicul si prietenii joaca, subtitrari galbene jos. Nu deschide alt Canvas: shaderele sunt deja compilate.
// Click sau Space: pauza; Enter / sageti: cadrul urmator sau cel dinainte; Esc: sari peste tot
import { Suspense, memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { create } from "zustand";
import { useT } from "@/lib/i18n/client";
import { ambience, carArrive, creak, giggle, heartbeat, mutter, phoneVoice, siren, sting, thud, unlockAudio, whisper } from "./audio";
import type { Actor, Cue, Shot } from "./film";
import { Doorway, Fire, FilmActor, FilmMonitor, Lantern } from "./filmActors";
import { OutdoorPrewarm, PoliceCar, Street } from "./outdoors";
import { LedgerPage, PhoneChat, PhoneNotice, Subtitle, VhsOverlay } from "./filmUi";
import { level } from "./level/level";

// ce ruleaza acum; timpul in cadru sta intr-un obiect obisnuit (bucla 3D il citeste fara re-randari)
// ready: scena chiar se deseneaza (shaderele s-au compilat); pana atunci ceasul sta
export const cut = { time: 0, ready: false };
type CutState = { shots: Shot[] | null; index: number; paused: boolean };
export const useCut = create<CutState>(() => ({ shots: null, index: 0, paused: false }));

const ease = (p: number) => p * p * (3 - 2 * p);
// cine vorbeste: unde ii e fata (vectori refolositi, nu se aloca nimic pe cadru)
const face = new THREE.Vector3();
const lastFace = new THREE.Vector3();
const spare = new THREE.Vector3();

function play(sound: Cue | undefined) {
  if (sound === "sting") sting();
  else if (sound === "heartbeat") heartbeat();
  else if (sound === "whisper") whisper(1, 4.5, 0.3);
  else if (sound === "creak") creak(0, 5, 0.5);
  else if (sound === "giggle") giggle(0, 5, 0.4);
  else if (sound === "siren") siren();
  // statia din mana politistului: o voce hartuita, ca la telefon
  else if (sound === "radio") phoneVoice(1.6);
  // masina care trage in fata casei; o portiera trantita
  else if (sound === "car") carArrive(3);
  else if (sound === "slam") thud(0, 3, 0.7);
  else if (sound === "count") for (let i = 0; i < 3; i++) window.setTimeout(() => mutter(0, 5, 0.4), i * 1250);
}
function cue(shot: Shot) {
  play(shot.sound);
}

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// in scena 3D: camera pe sina si actorii cadrului de acum
export const CutsceneView = memo(function CutsceneView() {
  const shots = useCut((s) => s.shots);
  const index = useCut((s) => s.index);
  const paused = useCut((s) => s.paused);
  const shot = shots?.[index] ?? null;
  const path = useMemo(
    () =>
      shot && {
        from: new THREE.Vector3(...shot.cam.from),
        to: new THREE.Vector3(...shot.cam.to),
        look: new THREE.Vector3(...shot.cam.look),
        lookTo: new THREE.Vector3(...(shot.cam.lookTo ?? shot.cam.look)),
        // filmarea continua: o curba lina prin toate punctele
        rail: shot.path ? new THREE.CatmullRomCurve3(shot.path.at.map((v) => new THREE.Vector3(...v))) : null,
        aim: shot.path ? new THREE.CatmullRomCurve3(shot.path.look.map((v) => new THREE.Vector3(...v))) : null,
      },
    [shot],
  );
  const target = useMemo(() => new THREE.Vector3(), []);
  const time = useRef(0);
  // cat de aproape e camera de cine vorbeste (0..1), lin
  const zoom = useRef(0);
  // dupa camera jocului (prioritatea 0) si inainte de efecte (1): camera e a filmului
  useFrame(({ camera }, delta) => {
    if (!shot || !path) return;
    cut.ready = true;
    time.current = cut.time;
    const raw = Math.min(1, Math.max(0, cut.time / shot.dur));
    const p = ease(raw);
    if (path.rail && path.aim) {
      // pe drumul lung, viteza ramane aceeasi (fara pornire si oprire lenta la fiecare punct)
      path.rail.getPointAt(raw, camera.position);
      path.aim.getPointAt(raw, target);
    } else {
      camera.position.lerpVectors(path.from, path.to, p);
      target.lerpVectors(path.look, path.lookTo, p);
    }
    // cine vorbeste acum? camera se apropie de el (o treime din drum) si se uita la fata lui
    const line = shot.big || shot.path || shot.noZoom ? undefined : shot.subs.find((s) => s.who && cut.time >= s.at && cut.time < s.to);
    const speaker = line && shot.actors?.find((a) => (a.name ?? a.look ?? "Walter") === line.who);
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 2.6);
    zoom.current += ((speaker ? 1 : 0) - zoom.current) * k;
    if (speaker) {
      const q = Math.min(1, cut.time / shot.dur);
      face.set(...speaker.from).lerp(spare.set(...(speaker.to ?? speaker.from)), q);
      face.y = (speaker.action === "crouch" || speaker.action === "crouchWalk" ? 1.05 : 1.55) * (speaker.scale ?? 1);
      lastFace.copy(face);
    }
    if (zoom.current > 0.001) {
      camera.position.lerp(spare.copy(lastFace).sub(camera.position).multiplyScalar(0.38).add(camera.position), zoom.current);
      target.lerp(lastFace, zoom.current * 0.85);
    }
    camera.lookAt(target);
    // camera cazuta: se rasuceste pe o parte
    if (shot.roll) camera.rotateZ(shot.roll[0] + (shot.roll[1] - shot.roll[0]) * p);
  }, 0.5);
  if (!shot) return null;
  // jocul e intunecat (asa trebuie); filmul se vede ca la pregatire, cand casa e luminata
  const theme = level.map.theme;
  return (
    <Suspense fallback={null}>
      <ambientLight intensity={Math.max(0, theme.ambientPrep - theme.ambient) * 0.7 * (shot.dim ?? 1)} />
      {shot.lantern && <Lantern at={shot.lantern} fake />}
      {shot.doorway && <Doorway at={shot.doorway} siren={shot.siren} width={shot.doorWidth} frame={shot.doorFrame ?? true} />}
      {shot.monitor && <FilmMonitor at={shot.monitor.at} rot={shot.monitor.rot} />}
      {shot.fire && <Fire at={shot.fire} />}
      {shot.street && <Street {...shot.street} time={time} />}
      {shot.car && <PoliceCar car={shot.car} time={time} />}
      {shot.actors?.map((a, i) =>
        a.at !== undefined || a.until !== undefined ? (
          <Timed key={`${index}-${i}`} actor={a}>
            <FilmActor actor={a} shot={shot} time={time} paused={paused} fake />
          </Timed>
        ) : (
          <FilmActor key={`${index}-${i}`} actor={a} shot={shot} time={time} paused={paused} fake />
        ),
      )}
    </Suspense>
  );
});

// cine apare sau dispare in timpul cadrului (fata cu felinarul se destrama, altcineva il ia)
function Timed({ actor, children }: { actor: Actor; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.visible = cut.time >= (actor.at ?? 0) && cut.time < (actor.until ?? Infinity);
  });
  return (
    <group ref={g} visible={false}>
      {children}
    </group>
  );
}

// actorii filmului, desenati o data cat inca e ecranul de incarcare (in fata camerei, ascunsi de el):
// shaderele lor (si ale umbrelor lor) se compileaza atunci, nu in mijlocul filmului. Pe placile video integrate,
// fara asta filmul statea pe loc ~17 secunde cand intrau copiii pe usa
// keep: ramane in scena toata runda, la 100 m sub harta. Cand se incarca ceva nou in el (modelele vin pe rand, unele
// dupa ce incepe runda), e desenat doua cadre, chiar de jocul normal: asa shaderele ies identice cu cele din film
// (gl.compile le facea altfel, fara efectele de imagine, si filmul le compila oricum din nou). Sters, three.js
// arunca odata cu materialele lui si shaderele, si filmul le compila iar, cu imaginea blocata secunde intregi
export function FilmPrewarm({ shots, keep = false }: { shots: Shot[] | null; keep?: boolean }) {
  const g = useRef<THREE.Group>(null);
  const compiled = useRef("");
  const show = useRef(0);
  useFrame(({ camera }) => {
    if (!g.current) return;
    if (keep) {
      // ce e in grup acum: cate mesh-uri, si versiunea materialelor (o textura incarcata schimba shaderul)
      let n = 0;
      let v = 0;
      g.current.traverse((o) => {
        // luminile lui (girofarul, usa) raman stinse: altfel, cand apare grupul, s-ar schimba numarul de lumini
        // si s-ar recompila tot; ele n-au shadere de pregatit
        if ((o as THREE.Light).isLight) o.visible = false;
        const m = (o as THREE.Mesh).material;
        if (!m) return;
        n++;
        o.frustumCulled = false;
        for (const mat of Array.isArray(m) ? m : [m]) v += mat.version;
      });
      const sig = `${n}|${v}`;
      if (sig !== compiled.current) {
        compiled.current = sig;
        show.current = 2;
      }
      g.current.position.set(0, -100, 0);
      g.current.visible = show.current > 0;
      if (show.current > 0) show.current--;
      return;
    }
    camera.getWorldDirection(spare);
    g.current.position.copy(camera.position).addScaledVector(spare, 3);
    g.current.position.y = camera.position.y - 1.2;
    g.current.rotation.y = Math.atan2(-spare.x, -spare.z);
  });
  // fiecare actor o singura data (acelasi om apare in mai multe cadre)
  const cast = useMemo(() => {
    const seen = new Set<string>();
    return (shots ?? []).flatMap((shot, i) =>
      (shot.actors ?? []).filter((a) => {
        const id = `${a.name ?? ""}|${a.look ?? ""}|${a.render ? "own" : ""}|${a.action}`;
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      }).map((a, j) => ({ actor: a, shot, key: `${i}-${j}` })),
    );
  }, [shots]);
  const time = useRef(0);
  if (!shots) return null;
  const monitor = shots.find((s) => s.monitor)?.monitor;
  const door = shots.some((s) => s.doorway);
  const fire = shots.some((s) => s.fire);
  const car = shots.find((s) => s.car);
  return (
    <group ref={g}>
      {cast.map(({ actor, shot, key }, i) => (
        <FilmActor key={key} actor={{ ...actor, from: [(i - cast.length / 2) * 0.7, 0, 0], to: undefined, rotY: 0 }} shot={shot} time={time} paused fake />
      ))}
      {monitor && <FilmMonitor at={[1.5, 0, -1]} rot={0} />}
      {door && <Doorway at={[-1.5, 0, -1]} siren={shots.some((s) => s.siren)} />}
      {fire && <Fire at={[0, 0, -2]} />}
      {car?.car && <PoliceCar car={{ ...car.car, from: [0, 0, -4], to: [0, 0, -4] }} time={time} />}
      {car && <OutdoorPrewarm />}
    </group>
  );
}

// peste joc: barele de cinema, subtitrarile si controalele
export function CutscenePlayer({ shots, onDone, finalLabel }: { shots: Shot[]; onDone: () => void; finalLabel?: string }) {
  const t = useT();
  const starts = useMemo(() => shots.map((_, i) => shots.slice(0, i).reduce((a, s) => a + s.dur, 0)), [shots]);
  const total = starts[starts.length - 1] + shots[shots.length - 1].dur;
  const index = useCut((s) => s.index);
  const paused = useCut((s) => s.paused);
  const [visible, setVisible] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const at = useRef(0);
  const progress = useRef<HTMLDivElement>(null);
  const stamp = useRef<HTMLSpanElement>(null);
  const vhsStamp = useRef<HTMLSpanElement>(null);
  // ce se vede peste imagine acum: cate mesaje, notificarea, pagina, cate lumini s-au stins, purici
  const [extra, setExtra] = useState({ chat: 0, notify: false, paper: false, black: 0, noise: false });
  const done = useRef(false);
  const shot = shots[index] ?? shots[0];
  const last = index === shots.length - 1;

  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);
  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    ambience(false);
    useCut.setState({ shots: null, index: 0, paused: false });
    onDoneRef.current();
  }, []);

  const go = useCallback(
    (i: number) => {
      if (i >= shots.length) return finish();
      const target = Math.max(0, i);
      at.current = target;
      cut.time = 0;
      setVisible([]);
      useCut.setState({ index: target });
      cue(shots[target]);
    },
    [shots, finish],
  );

  const setPaused = (p: boolean | ((p: boolean) => boolean)) => useCut.setState((s) => ({ paused: typeof p === "function" ? p(s.paused) : p }));

  useEffect(() => {
    unlockAudio();
    cut.time = 0;
    at.current = 0;
    useCut.setState({ shots, index: 0, paused: false });
    cut.ready = false;
    cue(shots[0]);
    return () => {
      ambience(false);
      useCut.setState({ shots: null, index: 0, paused: false });
    };
  }, [shots]);
  useEffect(() => {
    ambience(!paused);
  }, [paused]);

  // ceasul filmului
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let before: number | null = null;
    let shown = "";
    const tick = (now: number) => {
      if (!cut.ready && !loading) setLoading(true);
      if (cut.ready && loading) setLoading(false);
      if (cut.ready && before !== null) {
        const was = cut.time;
        cut.time += Math.min(0.1, Math.max(0, (now - before) / 1000));
        // sunetele cadrului, fiecare la secunda lui
        for (const c of shots[at.current].cues ?? []) if (was < c.at && cut.time >= c.at) play(c.sound);
      }
      before = now;
      const i = at.current;
      const current = shots[i];
      const played = Math.min(total, starts[i] + cut.time);
      if (progress.current) progress.current.style.transform = `scaleX(${played / total})`;
      if (stamp.current) stamp.current.textContent = `${clock(played)} / ${clock(total)}`;
      if (current.vhs && vhsStamp.current) {
        // ceasul camerei video merge odata cu filmul
        const secs = Math.floor(played);
        const [h, m] = current.vhs.clock;
        const mm = m + Math.floor(secs / 60);
        const h12 = ((h + Math.floor(mm / 60) + 11) % 12) + 1;
        const text = `${current.vhs.date}  ${h12}:${String(mm % 60).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
        if (vhsStamp.current.textContent !== text) vhsStamp.current.textContent = text;
      }
      const ct = cut.time;
      const next = {
        chat: current.chat ? current.chat.lines.filter((l) => ct >= l.at).length : 0,
        notify: Boolean(current.notify && ct >= current.notify.at),
        paper: Boolean(current.paper && ct >= current.paper.at),
        black: current.blackout ? current.blackout.filter((b) => ct >= b).length : 0,
        noise: Boolean(current.vhs?.noise !== undefined && ct >= current.vhs.noise),
      };
      setExtra((old) =>
        old.chat === next.chat && old.notify === next.notify && old.paper === next.paper && old.black === next.black && old.noise === next.noise ? old : next,
      );
      const on = current.subs.flatMap((s, k) => (cut.time >= s.at && cut.time < s.to ? [k] : []));
      const key = on.join(",");
      if (key !== shown) {
        shown = key;
        setVisible(on);
      }
      if (cut.time >= current.dur) return go(i + 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, index, go, shots, starts, total, loading]);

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
    const target = ((e.clientX - rect.left) / rect.width) * total;
    go(Math.max(0, starts.findLastIndex((s) => s <= target)));
  };
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t({ en: "Story", ro: "Povestea" })}
      className={`fixed inset-0 z-50 cursor-pointer overflow-hidden ${paused ? "intro-paused" : ""}`}
      onClick={() => setPaused((p) => !p)}
    >
      {/* fiecare cadru intra din negru; vigneta, ca subtitrarea sa se citeasca */}
      <div key={`fade${index}`} aria-hidden className="intro-cut pointer-events-none absolute inset-0 bg-black" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.7)_100%)]" />
      {shot.big && <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/45" />}
      {/* luminile se sting una cate una */}
      {shot.blackout && (
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-black transition-opacity duration-300" style={{ opacity: Math.min(0.94, (extra.black / shot.blackout.length) * 0.94) }} />
      )}
      {shot.siren && <div aria-hidden className="siren-glow pointer-events-none absolute inset-0" />}
      {shot.vhs && <VhsOverlay key={`vhs${index}`} stampRef={vhsStamp} noise={extra.noise} />}
      {shot.chat && <PhoneChat title={shot.chat.title} lines={shot.chat.lines} shown={extra.chat} />}
      {shot.notify && extra.notify && <PhoneNotice from={shot.notify.from} text={t(shot.notify.text)} />}
      {shot.paper && extra.paper && <LedgerPage title={t(shot.paper.title)} lines={shot.paper.lines.map((l) => t(l))} />}

      <div className="intro-bar absolute inset-x-0 top-0 z-10 flex h-[11vh] min-h-14 origin-top items-center justify-between gap-6 bg-black px-5 sm:px-10">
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

      {shot.big ? (
        <div className="absolute inset-x-0 top-1/2 z-10 mx-auto max-w-4xl -translate-y-1/2 space-y-3 px-6 text-center">
          {shot.subs.map((s, k) =>
            visible.includes(k) ? (
              <p
                key={`${index}-${k}`}
                className="intro-line font-display text-3xl font-semibold uppercase leading-tight tracking-[0.03em] text-[#ffd84d] [text-shadow:0_2px_16px_rgba(0,0,0,0.9)] sm:text-5xl"
              >
                {t(s.text)}
              </p>
            ) : null,
          )}
        </div>
      ) : (
        <div className="absolute inset-x-0 bottom-[calc(11vh+1.5rem)] z-10 mx-auto max-w-3xl px-5 text-center">
          {shot.subs.map((s, k) => (visible.includes(k) ? <Subtitle key={`${index}-${k}`} sub={s} text={t(s.text)} /> : null))}
        </div>
      )}

      {loading && (
        <div aria-live="polite" className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-black">
          <span aria-hidden className="h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-[#ffcc33]" />
          <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-white/50">{t({ en: "Loading…", ro: "Se încarcă…" })}</p>
        </div>
      )}
      {paused && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-black/50 text-3xl text-bone backdrop-blur-sm">▶</span>
        </div>
      )}

      <div className="intro-bar absolute inset-x-0 bottom-0 z-10 flex h-[11vh] min-h-16 origin-bottom flex-col justify-center gap-3 bg-black px-5 sm:px-10" onClick={stop}>
        <div role="presentation" onClick={seek} className="relative h-3 cursor-pointer py-1">
          <div className="h-full w-full bg-white/15" />
          <div ref={progress} className="absolute inset-x-0 top-1 h-1 origin-left bg-[#ffcc33]" style={{ transform: "scaleX(0)" }} />
          {starts.slice(1).map((s) => (
            <span key={s} aria-hidden className="absolute top-1 h-1 w-px bg-black" style={{ left: `${(s / total) * 100}%` }} />
          ))}
        </div>
        <div className="flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.3em] text-white/50 sm:text-[11px]">
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setPaused((p) => !p)} className="w-20 text-left transition hover:text-white">
              {paused ? t({ en: "▶ Play", ro: "▶ Pornește" }) : t({ en: "❚❚ Pause", ro: "❚❚ Pauză" })}
            </button>
            <span ref={stamp} className="tabular-nums">
              0:00 / {clock(total)}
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
