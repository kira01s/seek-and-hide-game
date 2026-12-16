import Image from "next/image";
import Reveal from "@/components/motion/Reveal";
import { getT } from "@/lib/i18n/server";

// trei lucruri care fac jocul ce e, fiecare cu o captura din joc
const features = [
  {
    image: "/site/g-night.jpg",
    title: { en: "Night vision, for one minute", ro: "Vedere pe timp de noapte, un minut" },
    text: {
      en: "Your camcorder has night vision. The battery lasts a minute. After that, it's just you and the dark.",
      ro: "Camera de mână are vedere pe timp de noapte. Bateria ei ține un minut. După aceea, doar lanterna și urechile tale.",
    },
  },
  {
    image: "/site/g-pool.jpg",
    title: { en: "74 places to hide", ro: "Ascunde-te oriunde" },
    text: {
      en: "Closets, bathtubs, the pool, under the bed, among the mannequins. Every one has a weakness.",
      ro: "Dulapuri, cada, piscina, sub pat, după copaci, printre manechine. 74 de ascunzători, fiecare cu un punct slab.",
    },
  },
  {
    image: "/site/g-cabin.jpg",
    title: { en: "Watch your step", ro: "Fiecare zgomot contează" },
    text: {
      en: "Broken glass. Creaky floorboards. Snapping twigs. He hears all of it, and he always comes to check.",
      ro: "Cioburi, scânduri, crengi, apă. Tot ce calci se aude. Și ce aude el, vine să vadă.",
    },
  },
];

export default async function Features() {
  const t = await getT();
  return (
    <section aria-label={t({ en: "About the game", ro: "Despre joc" })} className="px-6 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl space-y-16">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="text-xl leading-relaxed text-white/75 sm:text-2xl">
            <span className="text-bone">Seek &amp; Hide</span>{" "}
            {t({
              en: "is hide-and-seek in the dark. One player hunts with a lantern. Everyone else hides, gets the power back on and looks for a way out. Play solo against bots, or invite your friends.",
              ro: "e v-ați ascunselea, dar pe întuneric și cu cineva care nu ar trebui să fie acolo. Unul caută cu lanterna. Ceilalți trei se ascund, repară siguranțele și încearcă să iasă. Totul direct în browser.",
            })}
          </p>
        </Reveal>

        <div className="grid gap-10 md:grid-cols-3 md:gap-6">
          {features.map((f, i) => (
            <Reveal key={f.image} delay={i * 0.12}>
              <figure className="relative aspect-[16/10] overflow-hidden border border-white/10 bg-black">
                <Image src={f.image} alt="" fill sizes="(min-width: 768px) 370px, 100vw" className="object-cover transition duration-700 hover:scale-105" />
              </figure>
              <h3 className="mt-6 font-display text-2xl font-semibold uppercase tracking-[0.04em] text-bone">{t(f.title)}</h3>
              <p className="mt-2 leading-relaxed text-white/60">{t(f.text)}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
