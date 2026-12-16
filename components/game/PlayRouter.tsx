"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Logo from "@/components/landing/Logo";
import { loadMap } from "./level/level";
import { setActiveDaily } from "./daily";
import { DailyCard } from "./Leaderboard";
import type { GameMap } from "./level/types";
import { MAPS } from "./level/maps";
import { useAppearanceStore } from "./character/appearance";
import { LanguageSwitch, useT } from "@/lib/i18n/client";
import { useProgressStore } from "./progress";
import { CoopSetup } from "./net/CoopPanel";
import SettingsPanel from "./SettingsPanel";
import Tips from "./Tips";
import { banStatus } from "@/lib/scores";

// three.js e greu: se incarca doar cand chiar intri in joc
function Loading() {
  const t = useT();
  return <Tips label={t({ en: "Opening the door…", ro: "Se deschide ușa…" })} />;
}

const SeekGame = dynamic(() => import("./seek/SeekGame"), { ssr: false, loading: Loading });
// fundalul meniului: focul de tabara, incarcat dupa pagina (nu o tine pe loc)
const Lobby = dynamic(() => import("./Lobby"), { ssr: false });
const HideGame = dynamic(() => import("./hide/HideGame"), { ssr: false, loading: Loading });
// filmul de la inceput: tot motorul 3D, adus doar prima data
const IntroFilm = dynamic(() => import("./IntroFilm"), { ssr: false });

function Shell({
  label,
  title,
  lead,
  wide = false,
  back = false,
  children,
}: {
  label: string;
  title: string;
  lead: string;
  wide?: boolean;
  // linkul inapoi la alegerea locatiei
  back?: boolean;
  children: React.ReactNode;
}) {
  const t = useT();
  const [settings, setSettings] = useState(false);
  return (
    <div className="relative flex min-h-full flex-col items-center justify-center px-4 py-12 sm:px-6">
      <div aria-hidden className="fixed inset-0">
        <Lobby />
        {/* textul ramane lizibil peste foc */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/30" />
      </div>
      {settings && (
        <div className="fixed inset-0 z-50">
          <SettingsPanel onClose={() => setSettings(false)} />
        </div>
      )}
      <div className={`relative w-full space-y-10 ${wide ? "max-w-5xl" : "max-w-lg"}`}>
        <div className="flex items-center justify-between gap-4">
          <Link href="/" aria-label={t({ en: "Back to home page", ro: "Seek & Hide — acasă" })} className="text-sm">
            <Logo />
          </Link>
          <LanguageSwitch />
        </div>
        <div className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.35em] text-red-500/80">{label}</p>
          <h1 className="font-display text-4xl font-semibold uppercase tracking-[0.03em] text-bone sm:text-5xl">{title}</h1>
          <p className="max-w-lg leading-relaxed text-white/65">{lead}</p>
        </div>
        {children}
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          {back && (
            <Link href="/play" className="font-mono text-xs uppercase tracking-[0.25em] text-white/45 hover:text-white">
              ← {t({ en: "Change location", ro: "Altă locație" })}
            </Link>
          )}
          <Link href="/personaj" className="font-mono text-xs uppercase tracking-[0.25em] text-white/45 hover:text-white">
            {t({ en: "Customize character", ro: "Personajul meu" })} →
          </Link>
          <button type="button" onClick={() => setSettings(true)} className="font-mono text-xs uppercase tracking-[0.25em] text-white/45 hover:text-white">
            ⚙ {t({ en: "Settings", ro: "Setări" })}
          </button>
        </div>
      </div>
    </div>
  );
}

// alegerea locatiei: fiecare are camerele si ascunzatorile ei
// onReplay: filmul de la inceput, din nou (doar dupa ce l-ai vazut o data)
function Locations({ role, onReplay }: { role: string | null; onReplay?: () => void }) {
  const t = useT();
  return (
    <Shell
      label={t({ en: "Locations", ro: "Dosar 03 / Locația" })}
      title={t({ en: "Pick a place to play", ro: "Alege unde jucați" })}
      lead={t({ en: "Every place has its own rooms, hiding spots and things to hide under.", ro: "Fiecare loc are camerele lui, ascunzătorile lui și lucruri sub care te poți acoperi." })}
      wide
    >
      <DailyCard />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MAPS.map((map, i) => (
          <li key={map.id}>
            <Link
              href={`/play?loc=${map.id}${role ? `&rol=${role}` : ""}`}
              className="group flex h-full flex-col gap-4 overflow-hidden border border-white/15 bg-black/60 p-6 backdrop-blur-sm transition duration-300 hover:border-red-600/70 hover:bg-red-950/30 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600"
            >
              {/* cum arata locul, din joc */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/locations/${map.id}.jpg`}
                alt=""
                width={640}
                height={400}
                className="-mx-6 -mt-6 aspect-[16/10] w-[calc(100%+3rem)] max-w-none object-cover opacity-70 grayscale-[30%] transition duration-500 group-hover:opacity-100 group-hover:grayscale-0"
              />
              <span className="font-mono text-[10px] uppercase tracking-[0.35em] text-white/40">
                {String(i + 1).padStart(2, "0")} · {map.rooms.length} {t(map.rooms.length === 1 ? { en: "room", ro: "zonă" } : { en: "rooms", ro: "zone" })} ·{" "}
                {map.spots.length} {t({ en: "hiding spots", ro: "ascunzători" })}
              </span>
              <span className="font-display text-2xl uppercase tracking-[0.04em] text-bone group-hover:text-white">{t(map.name)}</span>
              <span className="text-sm leading-relaxed text-white/60">{t(map.tagline)}</span>
              <span className="mt-auto flex flex-wrap gap-2">
                {map.features.map((f) => (
                  <span key={f.en} className="border border-white/10 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-white/50">
                    {t(f)}
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {onReplay && (
        // sub carduri, nu plutind peste ele
        <button
          type="button"
          onClick={onReplay}
          className="border border-white/20 bg-black/70 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.3em] text-white/70 backdrop-blur-sm transition hover:border-[#ffcc33] hover:text-white"
        >
          ▶ {t({ en: "Watch the intro", ro: "Vezi filmul" })}
        </button>
      )}
    </Shell>
  );
}

export default function PlayRouter() {
  const params = useSearchParams();
  // tinuta ta: din browser imediat, apoi din cont (daca esti logat)
  const hydrate = useAppearanceStore((s) => s.hydrate);
  useEffect(() => {
    void hydrate();
  }, [hydrate]);
  // povestea: introducerea, o singura data, prima oara cand intri
  const hydrateProgress = useProgressStore((s) => s.hydrate);
  const progressReady = useProgressStore((s) => s.synced);
  // filmul porneste o singura data: prima oara cand intri (cu contul tau, sau in browserul asta fara cont);
  // dupa aceea il revezi doar din butonul "Watch the intro". Skip / Esc il inchid
  const markIntro = useProgressStore((s) => s.markIntro);
  // cine a mai jucat (are experienta) nu-l mai primeste singur, chiar daca a jucat inainte fara sa fie logat
  const seenIntro = useProgressStore((s) => s.progress.story.intros.includes("game") || s.progress.xp > 0);
  const [closed, setClosed] = useState(false);
  const [replay, setReplay] = useState(false);
  useEffect(() => {
    void hydrateProgress();
  }, [hydrateProgress]);
  // contul suspendat din /admin nu mai intra in joc (fara cont sau fara Supabase: se joaca normal)
  const [ban, setBan] = useState<{ banned: boolean; reason: string } | null>(null);
  useEffect(() => {
    let live = true;
    void banStatus().then((b) => live && setBan(b));
    return () => {
      live = false;
    };
  }, []);
  const role = params.get("rol");
  const loc = params.get("loc");

  if (ban?.banned) return <Suspended reason={ban.reason} />;

  // prima data in joc: povestea, peste alegerea locatiei
  if (!loc)
    return (
      <>
        <Locations role={role} onReplay={seenIntro || closed ? () => setReplay(true) : undefined} />
        {progressReady && ((!seenIntro && !closed) || replay) && (
          <IntroFilm
            onDone={() => {
              setClosed(true);
              setReplay(false);
              markIntro("game");
            }}
          />
        )}
      </>
    );
  // locatia trebuie incarcata inainte sa se deseneze scena (ascunzatorile, peretii, startul)
  const map = loadMap(loc);
  // provocarea zilei: doar daca linkul e pentru azi, pe locul si in rolul ei
  setActiveDaily(params.get("daily"), map.id, role);

  if (role === "seek") return <SeekGame key={map.id} />;
  if (role === "hide") return <HideGame key={map.id} />;

  return <RoleChoice map={map} />;
}

// contul a fost suspendat de un admin: de ce, si ce poti face
function Suspended({ reason }: { reason: string }) {
  const t = useT();
  return (
    <Shell
      label={t({ en: "Account", ro: "Cont" })}
      title={t({ en: "Account suspended", ro: "Cont suspendat" })}
      lead={t({ en: "An admin has suspended this account, so it can't play or post scores for now.", ro: "Un admin a suspendat contul, așa că deocamdată nu poate juca și nu poate trimite punctaje." })}
    >
      {reason && (
        <p className="border border-red-600/50 bg-red-950/30 p-4 text-sm text-white/75">
          {t({ en: "Reason", ro: "Motiv" })}: {reason}
        </p>
      )}
      <Link href="/cont" className="inline-block border border-white/25 px-4 py-2.5 font-mono text-xs uppercase tracking-[0.25em] text-white/70 hover:border-white">
        {t({ en: "Your account", ro: "Contul tău" })} →
      </Link>
    </Shell>
  );
}

// cine esti in runda asta: alegi rolul (nu porneste nimic), apoi cum joci (singur, cu boti, sau cu prietenii), apoi Joaca
// ca in Dead by Daylight / Among Us: selectia si confirmarea sunt pasi separati, iar rolul nu se mai cere a doua oara
function RoleChoice({ map }: { map: GameMap }) {
  const t = useT();
  const [role, setRole] = useState<"seek" | "hide" | null>(null);
  const [mode, setMode] = useState<"solo" | "friends">("solo");
  const card = (r: "seek" | "hide") =>
    `group relative space-y-3 border p-6 text-left backdrop-blur-sm transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600 ${
      role === r ? (r === "seek" ? "border-red-600 bg-red-950/40" : "border-beam bg-[#1a1408]/70") : role ? "border-white/10 bg-black/50 opacity-60 hover:opacity-100" : "border-white/15 bg-black/60 hover:border-white/40"
    }`;
  const tab = (on: boolean) =>
    `flex-1 border px-3 py-2.5 text-left transition ${on ? "border-white/70 bg-white/10 text-white" : "border-white/15 text-white/50 hover:border-white/35"}`;
  const tick = (on: boolean) => (
    <span aria-hidden className={`absolute right-4 top-4 flex h-5 w-5 items-center justify-center rounded-full border text-[11px] ${on ? "border-white bg-white text-black" : "border-white/30"}`}>
      {on ? "✓" : ""}
    </span>
  );
  return (
    <Shell
      label={`${t({ en: "Role", ro: "Dosar 03" })} / ${t(map.name)}`}
      title={t({ en: "Hunt or hide?", ro: "Tu ce ești?" })}
      lead={t({ en: "Pick a side. Once the round starts, there's no switching.", ro: "Alege o tabără. Odată începută runda, nu mai poți schimba." })}
      back
    >
      <div className="grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label={t({ en: "Your role", ro: "Rolul tău" })}>
        <button type="button" role="radio" aria-checked={role === "seek"} onClick={() => setRole("seek")} className={card("seek")}>
          {tick(role === "seek")}
          <span className="block font-mono text-[10px] uppercase tracking-[0.35em] text-red-500/80">{t({ en: "The Watchman", ro: "Paznicul" })}</span>
          <span className="block font-display text-3xl uppercase text-bone">{t({ en: "I'll hunt", ro: "Caut" })}</span>
          <span className="block text-sm leading-relaxed text-white/55">
            {t({ en: "Count with your eyes shut, then hunt them down with your lantern. They move when you can't see them.", ro: "Numeri cu ochii închiși, apoi îi cauți cu lanterna. Ei se mută pe întuneric." })}
          </span>
        </button>
        <button type="button" role="radio" aria-checked={role === "hide"} onClick={() => setRole("hide")} className={card("hide")}>
          {tick(role === "hide")}
          <span className="block font-mono text-[10px] uppercase tracking-[0.35em] text-beam/80">{t({ en: "You and two friends", ro: "Tu și încă doi" })}</span>
          <span className="block font-display text-3xl uppercase text-bone">{t({ en: "I'll hide", ro: "Mă ascund" })}</span>
          <span className="block text-sm leading-relaxed text-white/55">
            {t({ en: "Hide, hold your breath, find the key and the fuses. He's coming for you.", ro: "Te ascunzi, îți ții respirația, cauți cheia și siguranțele. El te vânează." })}
          </span>
        </button>
      </div>

      <div className="space-y-4 border border-white/15 bg-black/60 p-6 backdrop-blur-sm">
        <div className="flex gap-2" role="radiogroup" aria-label={t({ en: "How you play", ro: "Cum joci" })}>
          <button type="button" role="radio" aria-checked={mode === "solo"} onClick={() => setMode("solo")} className={tab(mode === "solo")}>
            <span className="block font-mono text-[11px] uppercase tracking-[0.2em]">{t({ en: "Solo", ro: "Singur" })}</span>
            <span className="block text-xs text-white/45">{t({ en: "against the house and its bots", ro: "cu boți" })}</span>
          </button>
          <button type="button" role="radio" aria-checked={mode === "friends"} onClick={() => setMode("friends")} className={tab(mode === "friends")}>
            <span className="block font-mono text-[11px] uppercase tracking-[0.2em]">{t({ en: "With friends", ro: "Cu prietenii" })}</span>
            <span className="block text-xs text-white/45">{t({ en: "a room for up to 4", ro: "o cameră, până la 4" })}</span>
          </button>
        </div>
        {!role ? (
          <p className="py-2 text-center font-mono text-[11px] uppercase tracking-[0.25em] text-white/40">{t({ en: "Pick a role above", ro: "Alege un rol mai sus" })}</p>
        ) : mode === "solo" ? (
          <Link href={`/play?loc=${map.id}&rol=${role}`} className="block w-full bg-bone px-4 py-3.5 text-center font-mono text-xs font-bold uppercase tracking-[0.3em] text-black transition hover:bg-red-600 hover:text-white">
            {role === "seek" ? t({ en: "Play as the Watchman →", ro: "Joacă ca Paznic →" }) : t({ en: "Play as a hider →", ro: "Joacă și ascunde-te →" })}
          </Link>
        ) : (
          <CoopSetup mapId={map.id} role={role} />
        )}
      </div>
    </Shell>
  );
}
