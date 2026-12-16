import Image from "next/image";
import Reveal from "@/components/motion/Reveal";
import { getT } from "@/lib/i18n/server";

const shots = [
  { src: "/site/g-storage.jpg", alt: { en: "The hallway of the abandoned house, while a friend runs to hide", ro: "Holul casei părăsite, în timp ce o prietenă fuge să se ascundă" } },
  { src: "/site/g-diner.jpg", alt: { en: "The closed diner", ro: "Restaurantul închis" } },
  { src: "/site/g-woods.jpg", alt: { en: "The clearing in the woods, at night", ro: "Poiana din pădure, noaptea" } },
  { src: "/site/g-home.jpg", alt: { en: "The backyard with the pool", ro: "Curtea cu piscină" } },
  { src: "/site/g-school.jpg", alt: { en: "The school hallway, with lockers and neon", ro: "Coridorul școlii, cu dulapuri și neon" } },
];

export default async function Gallery() {
  const t = await getT();
  return (
    <section id="galerie" aria-label={t({ en: "In-game screenshots", ro: "Capturi din joc" })} className="scroll-mt-24 border-t border-white/10 px-6 py-16 sm:py-20">
      {/* o singura banda de capturi: inainte era o grila mare, de un ecran si jumatate */}
      <div className="mx-auto max-w-6xl space-y-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-semibold uppercase tracking-[0.03em] text-bone sm:text-4xl">
            {t({ en: "Straight from the game", ro: "Așa arată de aproape" })}
          </h2>
          <p className="text-sm text-white/50">{t({ en: "No fancy renders. This is what you'll actually see.", ro: "Fără randări de prezentare. Exact ce vezi când joci." })}</p>
        </Reveal>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {shots.map((s, i) => (
            <Reveal key={s.src} variant="curtain" delay={i * 0.08} className={i === 0 ? "col-span-2 sm:col-span-1" : ""}>
              <figure className="relative aspect-[4/3] overflow-hidden border border-white/10 bg-black">
                <Image src={s.src} alt={t(s.alt)} fill sizes="(min-width: 1024px) 230px, (min-width: 640px) 33vw, 50vw" className="object-cover transition duration-700 hover:scale-105" />
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
