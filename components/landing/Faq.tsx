import Reveal from "@/components/motion/Reveal";
import { getT } from "@/lib/i18n/server";
import SectionHeading from "./SectionHeading";

const questions = [
  {
    q: { en: "Do I need to install anything?", ro: "Trebuie să instalez ceva?" },
    a: { en: "No. It runs right in your browser. Open the page and you're in.", ro: "Nu. Jocul rulează direct în browser. Deschizi pagina și intri în casă." },
  },
  {
    q: { en: "Do I need an account to play?", ro: "Am nevoie de cont ca să joc?" },
    a: {
      en: "Yes, but it's free and takes a few seconds. Your account saves your level, story progress and character on any device.",
      ro: "Da, dar e gratuit și durează câteva secunde: un nume, un email și o parolă. Contul îți păstrează rundele, nivelul, povestea și personajul, pe orice dispozitiv.",
    },
  },
  {
    q: { en: "Can I play with friends?", ro: "Pot juca cu prietenii?" },
    a: {
      en: "Yes. Create a room, send the link, and up to four of you hide from the same Watchman. You can also play solo with bots.",
      ro: "Da. Faci o cameră, trimiți linkul și până la patru jucători vă ascundeți de același Paznic. Poți juca și singur, cu boți.",
    },
  },




  {
    q: { en: "Can I play on my phone?", ro: "Pot juca de pe telefon?" },
    a: {
      en: "Yes, with on-screen controls. But it's scariest on a computer, with headphones on and the lights off.",
      ro: "Da. Pe telefon și tabletă apar butoane pe ecran. Dar e cel mai înfricoșător pe calculator, cu căștile pe urechi și lumina stinsă.",
    },
  },
  {
    q: { en: "How scary is it?", ro: "Cât de înfricoșător e?" },
    a: {
      en: "No gore. Just dark rooms, sudden noises, chases and a few jump scares. Flashing lights can be turned off in Settings.",
      ro: "Fără sânge, dar cu multă tensiune: camere întunecate, zgomote bruște, urmăriri și câteva sperieturi. Are și lumini care pâlpâie sau clipesc. Dacă ești sensibil la ele, joacă cu grijă.",
    },
  },
  {
    q: { en: "Is there a story?", ro: "Are poveste?" },
    a: {
      en: "Yes. Each location is a chapter. Read what the missing left behind: writing on the walls, notes, police reports. Your case file keeps track of what you've found.",
      ro: "Da. Fiecare locație e un capitol. Citește ce au lăsat cei dispăruți: scris pe pereți, dulapuri zgâriate, bilețele și dosare de poliție. Dosarul tău ține evidența a tot ce găsești, plus nivelul, deblocările și provocările săptămânii.",
    },
  },
];

export default async function Faq() {
  const t = await getT();
  return (
    <section id="intrebari" className="scroll-mt-24 border-t border-white/10 px-6 py-16 sm:py-20">
      <div className="mx-auto grid max-w-6xl gap-14 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <Reveal>
          <SectionHeading
            label={t({ en: "FAQ", ro: "Întrebări" })}
            title={t({ en: "Before you start", ro: "Înainte să intri" })}
            lead={t({ en: "The usual questions. Usually asked after the door slams shut.", ro: "Ce întreabă toată lumea. De obicei după ce s-a închis ușa." })}
          />
        </Reveal>

        <Reveal delay={0.1}>
          <div className="divide-y divide-white/10 border-y border-white/10">
            {questions.map((item) => (
              <details key={item.q.en} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-left text-lg text-bone transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600 [&::-webkit-details-marker]:hidden">
                  {t(item.q)}
                  <span
                    aria-hidden
                    className="font-mono text-2xl leading-none text-white/40 transition-transform duration-300 group-open:rotate-45 group-open:text-red-500"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-xl pb-6 leading-relaxed text-white/60">{t(item.a)}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
