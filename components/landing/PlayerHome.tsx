"use client";
// pagina de start cand esti logat: pagina ta (numele, personajul, nivelul, locurile cu notele tale, ce ai de facut azi)
// in locul prezentarii; vizitatorii vad prezentarea jocului, ca inainte
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { useT } from "@/lib/i18n/client";
import { currentAccount, currentUsername } from "@/lib/auth/account";
import { useAppearanceStore } from "@/components/game/character/appearance";
import { BADGES, levelOf, useProgressStore, weekId, weeklyChallenges, xpForLevel } from "@/components/game/progress";
import { CHAPTERS, ENDINGS } from "@/components/game/story";
import { MAPS } from "@/components/game/level/maps";
import { DailyCard } from "@/components/game/Leaderboard";

// focul de tabara cu personajul tau: adus dupa pagina, ca sa nu o tina pe loc
const Lobby = dynamic(() => import("@/components/game/Lobby"), { ssr: false });
const CharacterPreview = dynamic(() => import("./CharacterPreview"), { ssr: false });

// inainte de prima pictare: e cookie de sesiune Supabase? atunci ascundem prezentarea de la inceput (fara palpaire)
const SIGNED_SCRIPT = `try{if(/(^|; )sb-[^=]+-auth-token(\\.0)?=/.test(document.cookie))document.currentScript.parentElement.dataset.signed="1"}catch(e){}`;

// member: ce mai ramane din prezentare si pentru cine e logat (trailerul si clipul din joc), la final
export default function HomeTop({ guest, member }: { guest: React.ReactNode; member?: React.ReactNode }) {
  // null: inca nu stim (pe server si in primul cadru); atunci decide atributul pus de script
  const [signed, setSigned] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    void currentAccount().then((id) => live && setSigned(Boolean(id)));
    return () => {
      live = false;
    };
  }, []);
  return (
    <div suppressHydrationWarning className="group/home">
      <script dangerouslySetInnerHTML={{ __html: SIGNED_SCRIPT }} />
      {signed !== true && <div className={signed === null ? "group-data-[signed]/home:hidden" : ""}>{guest}</div>}
      {signed === true ? (
        <>
          <PlayerHome />
          <YourCharacter />
          <YourPlaces />
          {member}
        </>
      ) : (
        signed === null && <div aria-hidden className="hidden min-h-[100svh] bg-black group-data-[signed]/home:block" />
      )}
    </div>
  );
}

function PlayerHome() {
  const t = useT();
  const progress = useProgressStore((s) => s.progress);
  const ready = useProgressStore((s) => s.ready);
  const hydrate = useProgressStore((s) => s.hydrate);
  const hydrateLook = useAppearanceStore((s) => s.hydrate);
  const [name, setName] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    void hydrate();
    void hydrateLook();
    let live = true;
    void currentUsername().then((n) => live && setName(n));
    return () => {
      live = false;
    };
  }, [hydrate, hydrateLook]);

  const level = levelOf(progress.xp);
  const from = xpForLevel(level);
  const to = xpForLevel(level + 1);
  const pct = Math.round(((progress.xp - from) / Math.max(1, to - from)) * 100);
  const week = weeklyChallenges();
  const thisWeek = progress.week === weekId() ? progress.challenges : {};
  const played = Object.keys(progress.best).length > 0 || progress.xp > 0;
  const stat = (label: string, value: string) => (
    <div className="bg-black/70 px-4 py-3">
      <dt className="text-[10px] uppercase tracking-[0.25em] text-white/40">{label}</dt>
      <dd className="mt-1 text-lg text-bone">{value}</dd>
    </div>
  );

  return (
    <section className="relative isolate min-h-[100svh] overflow-hidden px-6 pb-16 pt-28 sm:pt-32">
      <div aria-hidden className="absolute inset-0 -z-10">
        <Lobby right />
        <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-black" />
      </div>

      <div className="mx-auto max-w-6xl">
        <div className="max-w-3xl space-y-10">
        <header className="max-w-2xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.35em] text-red-500/80">{t({ en: "Welcome back", ro: "Bine ai revenit" })}</p>
          <h1 className="font-display text-5xl font-semibold uppercase leading-[1.02] tracking-[0.02em] text-bone sm:text-6xl">
            {name === undefined ? "…" : name ?? t({ en: "Hider", ro: "Ascunzătoare" })}
          </h1>
          {name === null && (
            <p className="font-mono text-xs text-[#ffb347]">
              {t({ en: "You don't have a username yet.", ro: "Încă nu ai un nume de cod." })}{" "}
              <Link href="/cont" className="underline underline-offset-4 hover:text-white">
                {t({ en: "Pick one →", ro: "Alege unul →" })}
              </Link>
            </p>
          )}
          <p className="max-w-md leading-relaxed text-white/60">
            {played
              ? t({ en: "The fire's still going. He's still out there.", ro: "Focul încă arde. El e tot acolo." })
              : t({ en: "Your first night is waiting. Pick a place, then hunt or hide.", ro: "Prima ta noapte te așteaptă. Alege un loc, apoi caută sau ascunde-te." })}
          </p>
        </header>

        <div className="flex flex-wrap gap-3 font-mono text-xs uppercase tracking-[0.25em]">
          <Link href="/play" className="bg-bone px-6 py-3.5 font-bold text-black transition hover:bg-red-600 hover:text-white">
            {played ? t({ en: "Keep playing", ro: "Joacă mai departe" }) : t({ en: "Play", ro: "Joacă" })} →
          </Link>
          <Link href="/personaj" className="border border-white/25 bg-black/50 px-5 py-3.5 text-white/80 transition hover:border-white">
            {t({ en: "Your character", ro: "Personajul tău" })}
          </Link>
          <Link href="/dosar" className="border border-[#ffb347]/50 bg-black/50 px-5 py-3.5 text-[#ffb347] transition hover:bg-[#ffb347]/10">
            {t({ en: "Case file", ro: "Dosarul" })}
          </Link>
          <Link href="/leaderboard" className="border border-white/25 bg-black/50 px-5 py-3.5 text-white/80 transition hover:border-white">
            {t({ en: "Leaderboard", ro: "Clasament" })}
          </Link>
          {/* doar aici, pe pagina celui logat: rundele tale */}
          <Link href="/history" className="border border-white/25 bg-black/50 px-5 py-3.5 text-white/80 transition hover:border-white">
            {t({ en: "Match history", ro: "Istoric" })}
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4 border border-white/10 bg-black/60 p-5 backdrop-blur-sm">
            <div className="flex items-baseline justify-between font-mono text-xs uppercase tracking-[0.25em]">
              <span className="text-bone">
                {t({ en: "Level", ro: "Nivelul" })} {ready ? level : "…"}
              </span>
              <span className="text-white/40 tabular-nums">
                {progress.xp - from} / {to - from} XP
              </span>
            </div>
            <div className="h-1.5 bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={t({ en: "Progress to the next level", ro: "Până la nivelul următor" })}>
              <div className="h-full bg-red-600" style={{ width: `${pct}%` }} />
            </div>
            <dl className="grid grid-cols-2 gap-px bg-white/10 font-mono">
              {stat(t({ en: "Badges", ro: "Insigne" }), `${progress.badges.length}/${BADGES.length}`)}
              {stat(t({ en: "Evidence", ro: "Piese" }), `${progress.story.pieces.length}/${CHAPTERS.length}`)}
              {stat(t({ en: "Endings", ro: "Finaluri" }), `${progress.story.endings.length}/${ENDINGS.length}`)}
              {stat(t({ en: "Best grades", ro: "Note" }), `${Object.keys(progress.best).length}/${MAPS.length * 2}`)}
            </dl>
          </div>

          <div className="space-y-3 border border-white/10 bg-black/60 p-5 backdrop-blur-sm">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/45">{t({ en: "This week", ro: "Săptămâna asta" })}</p>
            <ul className="space-y-2.5">
              {week.map((c) => {
                const n = Math.min(c.target, thisWeek[c.id] ?? 0);
                const done = n >= c.target;
                return (
                  <li key={c.id} className="flex items-center justify-between gap-4 text-sm">
                    <span className={done ? "text-white/40 line-through" : "text-white/75"}>{t(c.text)}</span>
                    <span className={`font-mono text-xs tabular-nums ${done ? "text-emerald-400/80" : "text-white/45"}`}>
                      {done ? "✓" : `${n}/${c.target}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <DailyCard />
        </div>
      </div>
    </section>
  );
}

const sectionLabel = "font-mono text-xs uppercase tracking-[0.35em] text-red-500/80";
const sectionTitle = "font-display text-4xl font-semibold uppercase tracking-[0.02em] text-bone sm:text-5xl";

// personajul tau, mare: cum arati cand te ascunzi si ca Paznic, si drumul spre editor
function YourCharacter() {
  const t = useT();
  return (
    <section id="personaj" className="border-t border-white/10 bg-black px-6 py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-5">
          <p className={sectionLabel}>{t({ en: "Your character", ro: "Personajul tău" })}</p>
          <h2 className={sectionTitle}>{t({ en: "This is you in the dark", ro: "Așa arăți pe întuneric" })}</h2>
          <p className="max-w-md leading-relaxed text-white/60">
            {t({
              en: "Left: you when you hide. Right: you as the Watchman, lantern in hand. Your friends see you like this in rooms, and you see your own hands and feet in the game.",
              ro: "Stânga: tu când te ascunzi. Dreapta: tu ca Paznic, cu felinarul în mână. Așa te văd prietenii în cameră, iar în joc îți vezi propriile mâini și picioare.",
            })}
          </p>
          <div className="flex flex-wrap gap-3 font-mono text-xs uppercase tracking-[0.25em]">
            <Link href="/personaj" className="bg-bone px-6 py-3.5 font-bold text-black transition hover:bg-red-600 hover:text-white">
              {t({ en: "Edit your character", ro: "Schimbă personajul" })} →
            </Link>
          </div>
        </div>
        <div className="relative aspect-[4/3] w-full overflow-hidden border border-white/10 bg-gradient-to-b from-[#16130f] to-black">
          <CharacterPreview />
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-around font-mono text-[10px] uppercase tracking-[0.3em] text-white/45">
            <span>{t({ en: "Hiding", ro: "Te ascunzi" })}</span>
            <span className="text-red-400/70">{t({ en: "Watchman", ro: "Paznic" })}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

const TONE: Record<string, string> = { A: "text-emerald-400", B: "text-lime-300", C: "text-[#ffb347]", D: "text-orange-400", E: "text-red-400", F: "text-red-500" };

// locurile: cele mai bune note ale tale, piesa din poveste, si direct in joc, ca ascunzator sau ca Paznic
function YourPlaces() {
  const t = useT();
  const progress = useProgressStore((s) => s.progress);
  const grade = (g?: string) => <span className={`font-display text-2xl ${g ? TONE[g] ?? "text-bone" : "text-white/20"}`}>{g ?? "—"}</span>;
  return (
    <section className="border-t border-white/10 bg-black px-6 py-20">
      <div className="mx-auto max-w-6xl space-y-10">
        <div className="space-y-4">
          <p className={sectionLabel}>{t({ en: "Where tonight?", ro: "Unde în seara asta?" })}</p>
          <h2 className={sectionTitle}>{t({ en: "Your places", ro: "Locurile tale" })}</h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MAPS.map((m) => {
            const piece = progress.story.pieces.includes(m.id);
            return (
              <article key={m.id} className="group flex flex-col border border-white/10 bg-[#0b0b0b]">
                <div className="relative aspect-[16/9] overflow-hidden">
                  <Image src={`/locations/${m.id}.jpg`} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover brightness-[1.35] contrast-[1.05] transition duration-500 group-hover:scale-[1.03] group-hover:brightness-[1.6]" />
                  {/* doar jos, cat sa se citeasca numele; restul pozei ramane luminos */}
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 to-transparent" />
                  <h3 className="absolute bottom-3 left-4 font-display text-2xl uppercase tracking-[0.03em] text-bone">{t(m.name)}</h3>
                </div>
                <div className="flex flex-1 flex-col gap-4 p-4">
                  <dl className="grid grid-cols-3 gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">
                    <div>
                      <dt>{t({ en: "Hiding", ro: "Ascuns" })}</dt>
                      <dd>{grade(progress.best[m.id])}</dd>
                    </div>
                    <div>
                      <dt>{t({ en: "Watchman", ro: "Paznic" })}</dt>
                      <dd>{grade(progress.best[`seek:${m.id}`])}</dd>
                    </div>
                    <div>
                      <dt>{t({ en: "Evidence", ro: "Piesa" })}</dt>
                      <dd className={`pt-1.5 text-xs normal-case tracking-normal ${piece ? "text-[#ffb347]" : "text-white/30"}`}>{piece ? t({ en: "found ✓", ro: "găsită ✓" }) : t({ en: "not found", ro: "negăsită" })}</dd>
                    </div>
                  </dl>
                  <div className="mt-auto grid grid-cols-2 gap-2 font-mono text-[10px] uppercase tracking-[0.25em]">
                    <Link href={`/play?loc=${m.id}&rol=hide`} className="border border-white/25 py-2.5 text-center text-white/80 transition hover:border-white hover:text-white">
                      {t({ en: "Hide", ro: "Ascunde-te" })}
                    </Link>
                    <Link href={`/play?loc=${m.id}&rol=seek`} className="border border-red-600/50 py-2.5 text-center text-red-400 transition hover:bg-red-600 hover:text-white">
                      {t({ en: "Hunt", ro: "Caută" })}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
