import Reveal from "@/components/motion/Reveal";
import SectionHeading from "./SectionHeading";

const questions = [
  {
    q: "Trebuie să instalez ceva?",
    a: "Nu. Jocul rulează direct în browser. Deschizi pagina și intri în casă.",
  },
  {
    q: "Am nevoie de cont ca să joc?",
    a: "Nu. Poți juca fără cont, dar nu se salvează nimic: nici progresul, nici ce ai găsit. Cu un cont, totul rămâne în dosarul tău.",
  },
  {
    q: "Cum joc cu prietenii?",
    a: "Creezi o cameră și le trimiți codul. Ei intră cu codul, tu pornești runda când sunteți toți.",
  },
  {
    q: "Și dacă n-am cu cine să joc?",
    a: "Joci cu boți. Pot să caute sau să se ascundă, deci poți încerca ambele roluri și singur.",
  },
  {
    q: "Cât durează o rundă?",
    a: "Cât ține bateria lanternei: cam un minut. Destul cât să-ți bată inima mai tare.",
  },
  {
    q: "Pe ce se joacă cel mai bine?",
    a: "Pe calculator, cu mouse-ul: lanterna merge exact unde îl miști. Și cu căștile pe urechi, dacă ai curaj.",
  },
];

export default function Faq() {
  return (
    <section id="intrebari" className="scroll-mt-24 border-t border-white/10 px-6 py-28 sm:py-36">
      <div className="mx-auto grid max-w-6xl gap-14 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <Reveal>
          <SectionHeading
            label="Întrebări"
            title="Înainte să intri"
            lead="Ce întreabă toată lumea. De obicei după ce s-a închis ușa."
          />
        </Reveal>

        <Reveal delay={0.1}>
          <div className="divide-y divide-white/10 border-y border-white/10">
            {questions.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-left text-lg text-bone transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600 [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span
                    aria-hidden
                    className="font-mono text-2xl leading-none text-white/40 transition-transform duration-300 group-open:rotate-45 group-open:text-red-500"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-xl pb-6 leading-relaxed text-white/60">{item.a}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
