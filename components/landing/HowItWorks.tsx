import Reveal from "@/components/motion/Reveal";
import SectionHeading from "./SectionHeading";

const steps = [
  {
    n: "01",
    title: "Intri în casă",
    text: "Ușa se închide în urma ta. De aici încolo, doar întuneric și podele care scârțâie.",
  },
  {
    n: "02",
    title: "Îți alegi rolul",
    text: "Cauți cu lanterna sau te ascunzi de ea. Nu le poți face pe amândouă. Nu în noaptea asta.",
  },
  {
    n: "03",
    title: "Bateria decide",
    text: "Când se stinge lanterna, runda se încheie. Unul dintre voi nu mai iese din casă.",
  },
];

export default function HowItWorks() {
  return (
    <section id="cum-se-joaca" className="scroll-mt-24 px-6 py-28 sm:py-36">
      <div className="mx-auto max-w-6xl space-y-16">
        <Reveal>
          <SectionHeading
            label="Protocol"
            title="Trei reguli. Nicio excepție."
            lead="O rundă durează cât ține bateria. Ce faci până atunci e treaba ta."
          />
        </Reveal>

        <ol className="grid gap-px overflow-hidden border border-white/10 bg-white/10 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.n} className="bg-background">
              <Reveal delay={i * 0.12} className="group relative h-full p-8 sm:p-10">
                <span
                  aria-hidden
                  className="font-display text-7xl font-bold leading-none text-transparent [-webkit-text-stroke:1px_rgba(236,232,222,0.25)] transition-colors duration-500 group-hover:[-webkit-text-stroke:1px_rgba(220,38,38,0.8)]"
                >
                  {step.n}
                </span>
                <h3 className="mt-8 font-display text-2xl font-semibold uppercase tracking-[0.04em] text-bone">
                  {step.title}
                </h3>
                <p className="mt-3 leading-relaxed text-white/60">{step.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
