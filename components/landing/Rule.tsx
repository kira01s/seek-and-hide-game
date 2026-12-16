import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/motion/Reveal";
import Parallax from "@/components/motion/Parallax";
import { getT } from "@/lib/i18n/server";
import { RULE } from "@/components/game/story";
import FileLabel from "./FileLabel";
import Engraved from "./Engraved";

// regula lanternei, scrijelita pe maner (povestea intreaga e in dosar)
export default async function Rule() {
  const t = await getT();
  return (
    <section id="regula" className="relative scroll-mt-24 overflow-hidden border-t border-white/10 px-6 py-16 sm:py-20">
      <div aria-hidden className="lantern-glow pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_35%,rgba(255,170,60,0.16),transparent_55%)]" />
      <div className="relative mx-auto max-w-6xl">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          {/* felinarul, aprins pe podea */}
          <Reveal variant="curtain" className="mx-auto w-full max-w-sm">
            <figure className="relative aspect-[4/5] w-full overflow-hidden border border-white/10 bg-black">
              <Parallax className="absolute inset-0">
                <div className="relative h-full w-full">
              <Image
                src="/site/g-lantern.jpg"
                alt={t({ en: "The brass lantern, burning on the floor of the storage room", ro: "Felinarul de alamă, aprins pe podeaua debaralei" })}
                fill
                sizes="(min-width: 1024px) 440px, 100vw"
                className="lantern-flicker object-cover"
              />
                </div>
              </Parallax>
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.75)_100%)]" />
              <figcaption className="absolute inset-x-0 bottom-0 flex justify-between border-t border-white/10 bg-black/70 px-4 py-3 font-mono text-[10px] uppercase tracking-[0.3em] text-white/50">
                <span>{t({ en: "Evidence #1", ro: "Proba nr. 1" })}</span>
                <span className="text-[#ffb347]">{t({ en: "Still burning", ro: "Încă arde" })}</span>
              </figcaption>
            </figure>
          </Reveal>

          <div className="space-y-8">
            <Reveal className="space-y-5">
              <FileLabel>{t({ en: "The Rule", ro: "Lanterna / Regula" })}</FileLabel>
              <h2 className="font-display text-4xl font-semibold uppercase leading-[1.05] tracking-[0.02em] text-bone sm:text-5xl md:text-6xl">
                {t({ en: "Three rules on the handle", ro: "Trei rânduri pe mâner" })}
              </h2>
              <p className="text-lg leading-relaxed text-white/60">
                {t({
                  en: "The lantern burns with no oil and no batteries. It talks to whoever holds it. It always promises to help. Someone scratched the rules into the handle:",
                  ro: "Felinarul arde fără ulei și fără baterii. Vorbește cu cine îl ține și promite mereu că îl ajută. Cineva a scrijelit regulile pe mânerul de alamă:",
                })}
              </p>
            </Reveal>

            {/* manerul: o placa de alama, cu randurile scrijelite pe rand */}
            <Reveal delay={0.1}>
              <div className="relative overflow-hidden rounded-sm border border-[#5a4320] bg-[linear-gradient(180deg,#c9a45c_0%,#a9823c_45%,#8a6628_55%,#b8924a_100%)] px-6 py-7 shadow-[inset_0_2px_0_rgba(255,240,200,0.5),inset_0_-3px_8px_rgba(0,0,0,0.45),0_25px_60px_rgba(0,0,0,0.6)] sm:px-9">
                <div aria-hidden className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(0,0,0,0.05)_0px,rgba(0,0,0,0.05)_1px,transparent_1px,transparent_4px)] mix-blend-multiply" />
                <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-[linear-gradient(90deg,rgba(255,250,230,0.25),transparent)]" />
                <ol className="relative space-y-3">
                  {RULE.map((line, i) => (
                    <li key={line.en}>
                      <Engraved delay={0.4 + i * 1.1} ember={i === RULE.length - 1}>
                        <span className="mr-3 opacity-60">{i + 1}.</span>
                        {t(line)}
                      </Engraved>
                    </li>
                  ))}
                </ol>
              </div>
            </Reveal>

            <Reveal delay={0.2} className="space-y-6">
              <p className="leading-relaxed text-white/55">
                {t({
                  en: "Everyone who picked it up thought it was a way out. None of them came back the same. The missing left messages behind.",
                  ro: "Toți cei care l-au ridicat au crezut că e o cale de scăpare. Niciunul n-a mai rămas cine era. Cinci locuri, patruzeci de ani, iar cei dispăruți au lăsat mesaje în urmă.",
                })}
              </p>
              <Link
                href="/dosar"
                className="inline-block border border-[#ffb347]/50 px-7 py-3.5 font-mono text-xs uppercase tracking-[0.3em] text-[#ffb347] transition hover:border-[#ffb347] hover:bg-[#ffb347]/10"
              >
                {t({ en: "Open your case file →", ro: "Deschide dosarul →" })}
              </Link>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
