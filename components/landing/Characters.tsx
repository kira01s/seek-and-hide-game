import Image from "next/image";
import Reveal from "@/components/motion/Reveal";
import { getT } from "@/lib/i18n/server";
import EnterLink from "./EnterLink";
import SectionHeading from "./SectionHeading";

const options = [
  {
    group: { en: "As a hider", ro: "Când te ascunzi" },
    items: [
      { en: "Build and height", ro: "Corp și înălțime" },
      { en: "Skin and hair", ro: "Piele și păr" },
      { en: "T-shirt, hoodie, jacket", ro: "Tricou, hanorac, geacă" },
      { en: "Jeans or shorts", ro: "Blugi sau scurți" },
      { en: "Sneakers or boots", ro: "Adidași sau bocanci" },
      { en: "Clean, worn or bloodied", ro: "Curate, purtate sau însângerate" },
    ],
  },
  {
    group: { en: "As the Watchman", ro: "Când ești Paznicul" },
    items: [
      { en: "Gaunt or human frame", ro: "Siluetă slăbănoagă sau om" },
      { en: "Hockey mask, burlap sack or gas mask", ro: "Mască de hochei, sac sau gaze" },
      { en: "Red, white or empty eyes", ro: "Ochi roșii, albi sau stinși" },
      { en: "A long, tattered coat", ro: "Haină lungă, zdrențuită" },
    ],
  },
];

export default async function Characters() {
  const t = await getT();
  return (
    <section id="personaje" className="scroll-mt-24 border-t border-white/10 px-6 py-16 sm:py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <div className="space-y-10">
          <Reveal>
            <SectionHeading
              label={t({ en: "Character creator", ro: "Personaje / Editor" })}
              title={t({ en: "Make your own character", ro: "Fă-ți propriul personaj" })}
              lead={t({
                en: "Build your character once. It follows you into every round, and into every hiding spot.",
                ro: "Îți faci personajul o dată și rămâne al tău. Se salvează singur în cont și te așteaptă în fiecare rundă.",
              })}
            />
          </Reveal>

          <div className="grid gap-8 sm:grid-cols-2">
            {options.map((o, i) => (
              <Reveal key={o.group.en} delay={0.1 + i * 0.1}>
                <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-red-500/80">{t(o.group)}</p>
                <ul className="mt-4 space-y-2 text-white/65">
                  {o.items.map((item) => (
                    <li key={item.en} className="flex gap-3">
                      <span aria-hidden className="text-white/30">—</span>
                      {t(item)}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.2}>
            <EnterLink href="/personaj">{t({ en: "Create your character", ro: "Creează-ți personajul" })}</EnterLink>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <div className="grid grid-cols-2 gap-3">
            <figure className="relative aspect-[480/700] border border-white/10 bg-black">
              <Image
                src="/site/char-hider.jpg"
                alt={t({ en: "A hider in a mustard hoodie, jeans and sneakers", ro: "Personaj care se ascunde: hanorac muștar, blugi și adidași" })}
                fill
                sizes="(min-width: 1024px) 240px, 50vw"
                className="object-cover"
              />
              <figcaption className="absolute left-3 top-3 font-mono text-[10px] uppercase tracking-[0.3em] text-beam/80">{t({ en: "Hiding", ro: "Te ascunzi" })}</figcaption>
            </figure>
            <figure className="relative mt-10 aspect-[480/700] border border-white/10 bg-black">
              <Image
                src="/site/char-seeker.jpg"
                alt={t({ en: "The Watchman: a gaunt figure in a hockey mask", ro: "Paznicul: siluetă slăbănoagă cu mască de hochei" })}
                fill
                sizes="(min-width: 1024px) 240px, 50vw"
                className="object-cover"
              />
              <figcaption className="absolute left-3 top-3 font-mono text-[10px] uppercase tracking-[0.3em] text-red-500/80">{t({ en: "Hunting", ro: "Cauți" })}</figcaption>
            </figure>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
