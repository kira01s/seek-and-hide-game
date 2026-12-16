import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import EnterLink from "./EnterLink";
import SectionHeading from "./SectionHeading";

const kept = [
  {
    title: { en: "The story so far", ro: "Povestea" },
    text: {
      en: "Every clue you find, every message on the walls, every police report, and every ending you've seen.",
      ro: "Fiecare piesă găsită, fiecare mesaj de pe pereți, fiecare dosar de poliție. Și finalurile la care ai ajuns.",
    },
  },
  {
    title: { en: "Your character", ro: "Personajul" },
    text: {
      en: "How you look when you hide, and what you'll become if you ever take the lantern.",
      ro: "Cum arăți când te ascunzi și cum o să arăți dacă iei vreodată lanterna.",
    },
  },
  {
    title: { en: "Levels and grades", ro: "Nivelul și notele" },
    text: {
      en: "XP, unlocks, weekly challenges and your best grade on every map.",
      ro: "Experiența, deblocările, provocările săptămânii și cea mai bună notă pe fiecare hartă.",
    },
  },
];

const fields = [
  { label: { en: "Name", ro: "Nume" }, value: { en: "—", ro: "—" } },
  { label: { en: "Role", ro: "Rol" }, value: { en: "Unknown", ro: "Necunoscut" } },
  { label: { en: "Last seen", ro: "Văzut ultima dată" }, value: { en: "Maple Grove, MN", ro: "Maple Grove, MN" } },
  { label: { en: "Time", ro: "Ora" }, value: { en: "11:47 PM", ro: "23:47" } },
  { label: { en: "Witnesses", ro: "Martori" }, value: { en: "None", ro: "Niciunul" } },
  { label: { en: "Status", ro: "Stadiu" }, value: { en: "Open case", ro: "Caz deschis" } },
];

export default async function Dossier() {
  const t = await getT();
  return (
    <section id="dosar" className="scroll-mt-24 border-t border-white/10 px-6 py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div className="space-y-10">
          <SectionHeading
            label={t({ en: "Case file", ro: "Dosar 04 / Personal" })}
            title={t({ en: "They keep a file on you.", ro: "Dosarul tău" })}
            lead={t({
              en: "Everything you do in the dark goes on record. Sign up and you'll never lose a night.",
              ro: "Tot ce se întâmplă în întuneric ajunge în dosar. Cu un cont, nicio noapte nu se pierde.",
            })}
          />

          <ul className="space-y-5">
            {kept.map((item) => (
              <li key={item.title.en} className="flex gap-4">
                <span aria-hidden className="mt-2 h-px w-6 shrink-0 bg-red-600" />
                <div>
                  <p className="font-display text-xl uppercase tracking-[0.04em] text-bone">{t(item.title)}</p>
                  <p className="text-white/55">{t(item.text)}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-6">
            <EnterLink href="/dosar">{t({ en: "Open the file", ro: "Deschide dosarul" })}</EnterLink>
            <Link
              href="/signup"
              className="font-mono text-xs uppercase tracking-[0.3em] text-white/55 underline-offset-4 transition hover:text-white hover:underline"
            >
              {t({ en: "Create an account", ro: "Creează cont" })}
            </Link>
          </div>
        </div>

        {/* fisa de hartie */}
        <div className="relative w-full rotate-[1.5deg] bg-[#cfc8b8] bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.25),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(90,60,20,0.18),transparent_55%)] p-8 font-mono text-sm text-[#1a1a1a] shadow-[0_30px_80px_rgba(0,0,0,0.7)] sm:p-12">
          <div className="flex items-baseline justify-between gap-4 border-b-2 border-[#1a1a1a] pb-3">
            <span className="text-xs font-bold uppercase tracking-[0.3em]">{t({ en: "Missing person report", ro: "Raport persoană dispărută" })}</span>
            <span className="text-xs tracking-[0.2em]">#26-0311</span>
          </div>

          <dl className="mt-6 divide-y divide-dashed divide-[#1a1a1a]/30">
            {fields.map((field) => (
              <div key={field.label.en} className="grid grid-cols-[9rem_1fr] gap-4 py-2.5">
                <dt className="text-xs uppercase tracking-[0.2em] text-[#1a1a1a]/60">{t(field.label)}</dt>
                <dd>{t(field.value)}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-[#1a1a1a]/60">{t({ en: "Notes", ro: "Observații" })}</p>
            <p className="leading-relaxed">
              {t({ en: "Subject entered the house voluntarily. A lantern was seen burning inside.", ro: "Subiectul a intrat de bunăvoie. Lanterna era aprinsă." })}{" "}
              <span aria-hidden className="select-none bg-[#1a1a1a] text-transparent">
                {t({ en: "someone was counting to twenty", ro: "cineva număra până la douăzeci" })}
              </span>
              <span className="sr-only">{t({ en: "[redacted]", ro: "[text redactat]" })}</span> {t({ en: "No further information.", ro: "Atât știm." })}
            </p>
          </div>

          {/* stampila */}
          <span
            aria-hidden
            className="absolute right-4 top-24 rotate-[-12deg] border-[3px] border-red-700/75 px-2 py-0.5 text-xs font-black uppercase tracking-[0.25em] text-red-700/75 mix-blend-multiply sm:right-10 sm:top-32 sm:px-3 sm:py-1 sm:text-lg"
          >
            {t({ en: "Unsolved", ro: "Nerezolvat" })}
          </span>
        </div>
      </div>
    </section>
  );
}
