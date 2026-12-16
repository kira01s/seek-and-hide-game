"use client";
// dosarul lanternei: tot ce ai aflat din poveste. Capitolele se deschid cand gasesti piesa locatiei,
// semnele apar pe masura ce le citesti, finalurile cand ajungi la ele
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Logo from "@/components/landing/Logo";
import { LanguageSwitch, useT } from "@/lib/i18n/client";
import { BADGES, useProgressStore } from "./progress";
import { CHAPTERS, ENDINGS, MERCY_NIGHTS, RULE, WATCHMAN_IDS, WATCHMEN } from "./story";
import { MAPS } from "./level/maps";
import { DETECTIVE_AFTER, caseNumber, townOf } from "./hide/police";

// filmul de la inceput, adus doar cand il pornesti din nou
const IntroFilm = dynamic(() => import("./IntroFilm"), { ssr: false });

export default function Dossier() {
  const t = useT();
  const story = useProgressStore((s) => s.progress.story);
  const badges = useProgressStore((s) => s.progress.badges);
  const ready = useProgressStore((s) => s.ready);
  const hydrate = useProgressStore((s) => s.hydrate);
  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const [replay, setReplay] = useState(false);
  const totalSigns = CHAPTERS.reduce((a, c) => a + c.signs.length, 0);
  const found = CHAPTERS.reduce((a, c) => a + c.signs.filter((s) => story.signs.includes(s.id)).length, 0);

  return (
    <main className="mx-auto max-w-5xl space-y-16 px-6 py-12 sm:py-16">
      <div className="flex items-center justify-between gap-4">
        <Link href="/" aria-label={t({ en: "Back to home page", ro: "Seek & Hide — acasă" })}>
          <Logo />
        </Link>
        <div className="flex items-center gap-5 font-mono text-[11px] uppercase tracking-[0.25em]">
          <LanguageSwitch />
          <Link href="/play" className="bg-bone px-4 py-2.5 font-bold text-black transition hover:bg-red-600 hover:text-white">
            {t({ en: "Play", ro: "Joacă" })}
          </Link>
        </div>
      </div>

      <header className="space-y-6">
        <p className="font-mono text-xs uppercase tracking-[0.35em] text-red-500/80">{t({ en: "Case file: The Lantern", ro: "Dosar / Lanterna" })}</p>
        <h1 className="font-display text-5xl font-semibold uppercase leading-[1.02] tracking-[0.02em] text-bone sm:text-6xl">
          {t({ en: "What you've uncovered", ro: "Tot ce știi" })}
        </h1>
        <ol className="space-y-1 font-display text-2xl uppercase tracking-[0.03em] text-white/80">
          {RULE.map((line, i) => (
            <li key={line.en}>
              <span className="mr-3 text-[#ffb347]/70">{i + 1}.</span>
              {t(line)}
            </li>
          ))}
        </ol>
        <dl className="grid grid-cols-2 gap-px border border-white/10 bg-white/10 font-mono text-[11px] sm:grid-cols-4">
          {[
            { label: { en: "Evidence", ro: "Piese din poveste" }, value: `${story.pieces.length}/${CHAPTERS.length}` },
            { label: { en: "Messages found", ro: "Semne citite" }, value: `${found}/${totalSigns}` },
            { label: { en: "Endings", ro: "Finaluri" }, value: `${story.endings.length}/${ENDINGS.length}` },
            {
              label: { en: "The lantern", ro: "Lanterna" },
              value: story.holder ? t({ en: "In your hands", ro: "în mâna ta" }) : t({ en: "Still with Jake", ro: "la Jake" }),
            },
          ].map((x) => (
            <div key={x.label.en} className="bg-background p-4">
              <dt className="uppercase tracking-[0.25em] text-white/40">{t(x.label)}</dt>
              <dd className="mt-1 font-display text-2xl text-bone">{ready ? x.value : "…"}</dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          onClick={() => setReplay(true)}
          className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#ffb347]/80 underline-offset-4 hover:text-[#ffb347] hover:underline"
        >
          {t({ en: "Replay the intro", ro: "Revezi introducerea" })} →
        </button>
        {replay && <IntroFilm onDone={() => setReplay(false)} finalLabel={t({ en: "Close", ro: "Închide" })} />}
        {story.missing && (
          <p className="border-l-2 border-red-600 pl-4 text-white/65">
            {t({ en: "Your name is in the book now, crossed out in red below the others.", ro: "Numele tău e acum în registru, tăiat cu roșu, sub al celorlalți." })}
          </p>
        )}
        {story.holder && (
          <p className="border-l-2 border-[#ffb347] pl-4 text-white/65">
            {t({
              en: `The lantern is yours. Nights without a single find: ${story.mercy}/${MERCY_NIGHTS}.`,
              ro: `Ții lanterna. Nopți în care ai căutat fără să găsești pe nimeni: ${story.mercy}/${MERCY_NIGHTS}.`,
            })}
          </p>
        )}
      </header>

      <section className="space-y-6">
        <h2 className="font-mono text-xs uppercase tracking-[0.35em] text-white/45">{t({ en: "Chapters", ro: "Capitole" })}</h2>
        <ol className="space-y-6">
          {CHAPTERS.map((c, i) => {
            const open = story.pieces.includes(c.map);
            const signs = c.signs.filter((s) => story.signs.includes(s.id));
            const fileRead = c.signs.some((s) => s.kind === "file" && story.signs.includes(s.id));
            return (
              <li key={c.map} className={`border p-6 sm:p-8 ${open ? "border-white/15 bg-white/[0.02]" : "border-white/10"}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#ffb347]/80">
                    {String(i + 1).padStart(2, "0")} · {c.year} · {c.place}
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/35">
                    {t({ en: "messages", ro: "semne" })} {signs.length}/{c.signs.length}
                  </p>
                </div>
                <h3 className="mt-2 font-display text-3xl uppercase tracking-[0.03em] text-bone">{t(c.title)}</h3>
                {open ? (
                  <div className="mt-4 space-y-4">
                    <p className="leading-relaxed text-white/65">{t(c.summary)}</p>
                    <p className="border-l-2 border-[#ffb347]/60 pl-4 text-sm leading-relaxed text-white/70">
                      <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.25em] text-[#ffb347]/80">{t(c.piece.name)}</span>
                      {t(c.piece.text)}
                    </p>
                    <p className="font-mono text-[11px] text-white/45">
                      {t({ en: "Lantern holder", ro: "Lanterna era la" })}: {t(c.holder)}
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 font-mono text-sm text-white/35">
                    {t({ en: "Find this location's story item to unlock the chapter.", ro: "Găsește piesa din poveste în locul ăsta ca să deschizi capitolul." })}
                  </p>
                )}
                {signs.length > 0 && (
                  <ul className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm text-white/60">
                    {signs.map((s) => (
                      <li key={s.id} className="flex gap-3">
                        <span aria-hidden className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/30">
                          {s.kind === "wall" ? t({ en: "wall", ro: "perete" }) : s.kind === "scratch" ? t({ en: "scratches", ro: "zgârieturi" }) : s.kind === "file" ? t({ en: "report", ro: "dosar" }) : t({ en: "note", ro: "bilet" })}
                        </span>
                        <span className="whitespace-pre-line">{s.kind === "wall" ? t(s.text).replace(/\n/g, " ") : s.title ? `${t(s.title)}: ${t(s.text)}` : t(s.text)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {c.missing.length > 0 && (
                  <p className="mt-4 font-mono text-[11px] text-red-400/70">
                    {t({ en: "Missing persons", ro: "Persoane dispărute" })}:{" "}
                    {fileRead
                      ? c.missing.map((m) => t(m)).join(" · ")
                      : t({
                          en: `${c.missing.length}, ${c.missing.length === 1 ? "name" : "names"} redacted until you find the police report`,
                          ro: `${c.missing.length}, ${c.missing.length === 1 ? "numele apare" : "numele apar"} când găsești raportul poliției`,
                        })}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {/* filmul de la inceput (prologul): de aici il revezi oricand */}
      <section id="films" className="scroll-mt-24 space-y-6">
        <h2 className="font-mono text-xs uppercase tracking-[0.35em] text-white/45">{t({ en: "Films", ro: "Filme" })}</h2>
        <ul className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
          <li className="bg-black p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">{t({ en: "Prologue", ro: "Prolog" })}</p>
            <p className="mt-2 font-display text-xl uppercase text-bone">{t({ en: "The lantern", ro: "Felinarul" })}</p>
            <button type="button" onClick={() => setReplay(true)} className="mt-4 font-mono text-[11px] uppercase tracking-[0.25em] text-[#ffcc33] hover:text-white">
              ▶ {t({ en: "Watch", ro: "Vezi" })}
            </button>
          </li>
        </ul>
      </section>

      <section className="space-y-6">
        <h2 className="font-mono text-xs uppercase tracking-[0.35em] text-white/45">{t({ en: "Endings", ro: "Finaluri" })}</h2>
        <ul className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
          {ENDINGS.map((e) => {
            const seen = story.endings.includes(e.id);
            return (
              <li key={e.id} className="bg-background p-6">
                <p className={`font-display text-2xl uppercase tracking-[0.03em] ${seen ? "text-[#ffb347]" : "text-white/30"}`}>{t(e.title)}</p>
                <p className="mt-2 text-sm leading-relaxed text-white/55">{seen ? t(e.text) : t(e.how)}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* insignele: cele castigate aprinse, celelalte cu ce trebuie sa faci */}
      <section className="space-y-6">
        <h2 className="font-mono text-xs uppercase tracking-[0.35em] text-white/45">
          {t({ en: "Badges", ro: "Insigne" })} · {badges.length}/{BADGES.length}
        </h2>
        <ul className="grid border-l border-t border-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {BADGES.map((b) => {
            const won = badges.includes(b.id);
            return (
              <li key={b.id} className="border-b border-r border-white/10 p-5">
                <p className={`font-mono text-[11px] uppercase tracking-[0.2em] ${won ? "text-[#ffb347]" : "text-white/30"}`}>
                  {won ? "★" : "☆"} {t(b.name)}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-white/50">{t(b.text)}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* dosarul politiei: de fiecare data cand te-a scos politia. El n-a fost prins niciodata, deci cazul ramane deschis */}
      <section className="space-y-6">
        <h2 className="font-mono text-xs uppercase tracking-[0.35em] text-white/45">{t({ en: "Police file", ro: "Dosarul poliției" })}</h2>
        {story.reports.length === 0 ? (
          <p className="border border-white/10 p-6 text-sm leading-relaxed text-white/45">
            {t({
              en: "No police file yet. Every location has an old phone. Call for help and hold on until the sirens come. The police can get you out, but they've never caught him.",
              ro: "Încă nu există un dosar. În fiecare loc e un telefon vechi. Sună după ajutor și rezistă până vin sirenele. Poliția te poate scoate de acolo, dar pe el nu l-a prins niciodată.",
            })}
          </p>
        ) : (
          <div className="space-y-px border border-white/10 bg-white/10">
            <div className="flex flex-wrap items-baseline justify-between gap-3 bg-background p-6">
              <p className="font-display text-2xl uppercase tracking-[0.03em] text-bone">
                {t({ en: "Suspect: not located", ro: "Suspect: negăsit" })}
              </p>
              <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-red-400">{t({ en: "Status: open", ro: "Status: deschis" })}</p>
              <p className="w-full text-sm leading-relaxed text-white/55">
                {story.reports.length >= DETECTIVE_AFTER
                  ? t({ en: "Detective Alvarez has taken the case. When you call now, she answers, and she comes faster.", ro: "Detectiva Alvarez a preluat cazul. Când suni acum, răspunde ea, și vine mai repede." })
                  : t({
                      en: `Calls back to the same address are met with doubt: last time they found an empty house, so they take longer. Rescues until a detective takes the case: ${story.reports.length}/${DETECTIVE_AFTER}.`,
                      ro: `Dacă suni iar de la aceeași adresă, nu te mai cred: data trecută au găsit o casă goală, așa că vin mai greu. Salvări până preia cazul un detectiv: ${story.reports.length}/${DETECTIVE_AFTER}.`,
                    })}
              </p>
            </div>
            {story.reports.length >= DETECTIVE_AFTER && (
              <blockquote className="bg-[#ece2c8] p-6 font-serif text-base italic leading-relaxed text-[#2a2118]">
                {t({
                  en: "I pulled every file I could find. Harlow, 1987. Cedar Ridge, 1994. Black Creek, 2003. Ashford, 2011. And now Maple Grove. Same lantern, same rules, a different name holding it each time. Whatever carries it isn't something I can put in handcuffs. But it can't take what it can't find. Keep hiding. Keep calling. I'm building the case.",
                  ro: "Am scos toate dosarele pe care le-am găsit. Harlow, 1987. Cedar Ridge, 1994. Black Creek, 2003. Ashford, 2011. Și acum Maple Grove. Același felinar, aceleași reguli, de fiecare dată în altă mână. Ce îl poartă nu e ceva ce pot încătușa. Dar nu poate lua ce nu găsește. Ascunde-te în continuare. Sună în continuare. Eu strâng dovezile.",
                })}
                <span className="mt-3 block font-mono text-[11px] not-italic uppercase tracking-[0.3em] text-[#7a2a1a]">— Det. R. Alvarez</span>
              </blockquote>
            )}
            <ul className="divide-y divide-white/10 bg-background">
              {[...story.reports].reverse().map((r) => {
                const m = MAPS.find((x) => x.id === r.map);
                return (
                  <li key={r.at} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-6 py-3 font-mono text-[11px] text-white/55">
                    <span className="uppercase tracking-[0.2em] text-white/75">
                      {townOf(r.map)} · #{caseNumber(r.map)} · {m ? t(m.name) : r.map}
                    </span>
                    <span>
                      {new Date(r.at).toLocaleDateString()} · {t({ en: `rescued: you${r.saved ? ` + ${r.saved}` : ""}`, ro: `salvați: tu${r.saved ? ` + ${r.saved}` : ""}` })}
                      {r.missing ? t({ en: ` · missing: ${r.missing}`, ro: ` · dispăruți: ${r.missing}` }) : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {/* jurnalul Paznicilor: cine a purtat felinarul, cum vaneaza, dupa ce il recunosti */}
      <section className="space-y-6">
        <h2 className="font-mono text-xs uppercase tracking-[0.35em] text-white/45">{t({ en: "The Watchmen", ro: "Paznicii" })}</h2>
        <ul className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-3">
          {WATCHMAN_IDS.map((id) => {
            const known = story.watchmen.includes(id);
            const w = WATCHMEN[id];
            return (
              <li key={id} className="space-y-2 bg-background p-6">
                <p className={`font-display text-2xl uppercase tracking-[0.03em] ${known ? "text-bone" : "text-white/30"}`}>{known ? t(w.name) : "???"}</p>
                {known ? (
                  <>
                    <p className="text-sm leading-relaxed text-white/60">{t(w.trait)}</p>
                    <p className="font-mono text-[11px] text-red-400/80">{t({ en: "Tell", ro: "Semn" })}: {t(w.tell)}</p>
                  </>
                ) : (
                  <p className="text-sm leading-relaxed text-white/40">
                    {t({ en: "Unknown. Listen for the tell during a round, then name them at the end.", ro: "Necunoscut. Ascultă-i semnul în timpul rundei, apoi spune la final cine a fost." })}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
