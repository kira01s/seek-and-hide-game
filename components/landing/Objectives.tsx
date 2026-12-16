import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/motion/Reveal";
import { getT } from "@/lib/i18n/server";
import SectionHeading from "./SectionHeading";

// cele doua roluri, unul langa altul: ce ai de facut si cum castigi
const roles = [
  {
    tag: { en: "Hider · you and two others", ro: "Te ascunzi · tu și încă doi" },
    title: { en: "Survive. Or escape.", ro: "Supraviețuiește. Sau fugi." },
    voice: {
      en: "Everyone has heard the story. Nobody believes it. So you and your friends play hide-and-seek in the one place you shouldn't.",
      ro: "Toată lumea a auzit povestea. Nimeni n-o crede. Așa că tu și prietenii tăi vă jucați de-a v-ați ascunselea exact acolo unde n-ar trebui.",
    },
    image: "/site/g-lockers.jpg",
    accent: "beam",
    goals: [
      { en: "You have 20 seconds to hide before he opens his eyes.", ro: "Alege-ți ascunzătoarea în 20 de secunde, înainte să deschidă ochii." },
      { en: "Restore the power and find the key, or gather the parts for the second exit.", ro: "Repară siguranțele și găsește cheia, sau du piesele la a doua ieșire." },
      { en: "Free your friends from the cage before they vanish.", ro: "Scoate-ți colegii din cușcă înainte să dispară." },
      { en: "Or simply outlast his lantern.", ro: "Sau doar rezistă până i se stinge lumina." },
    ],
    href: "/play",
    cta: { en: "I'll hide", ro: "Mă ascund" },
  },
  {
    tag: { en: "Hunter · you are the Watchman", ro: "Cauți · ești Paznicul" },
    title: { en: "Find them all.", ro: "Găsește-i pe toți." },
    voice: {
      en: "“Strangers again. In my house. In my closets. They're disturbing my peace. I need to get rid of them.”",
      ro: "„Iar străini. În casa mea. În dulapurile mele. Îmi tulbură liniștea. Trebuie să scap de ei.”",
    },
    image: "/site/loc-casa.jpg",
    accent: "red",
    goals: [
      { en: "Count with your eyes shut while they hide. Then light your lantern.", ro: "Numeri cu ochii închiși. Ei se ascund. Apoi aprinzi lanterna." },
      { en: "Listen for broken glass, creaking boards, snapping twigs, splashing water.", ro: "Ascultă: cioburi, scânduri, crengi, apă care se mișcă." },
      { en: "Anyone who runs leaves footprints. Follow them while they're fresh.", ro: "Cine fuge lasă urme pe podea. Urmează-le cât sunt proaspete." },
      { en: "Your lantern won't last forever. When it dies, they win.", ro: "Ai o singură baterie. Când se stinge, au câștigat ei." },
    ],
    href: "/play",
    cta: { en: "I'll hunt", ro: "Caut" },
  },
];

export default async function Objectives() {
  const t = await getT();
  return (
    <section id="roluri" className="scroll-mt-24 border-t border-white/10 px-6 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl space-y-14">
        <Reveal>
          <SectionHeading
            label={t({ en: "Roles", ro: "Roluri / 1 contra 3" })}
            title={t({ en: "One hunts. Three hide.", ro: "Unul caută. Trei se ascund." })}
            lead={t({
              en: "Pick a side before every round. Each one has its own goal, its own tools and its own kind of fear.",
              ro: "Alegi rolul înainte de fiecare rundă. Fiecare are alt obiectiv, alt echipament și altă frică.",
            })}
          />
        </Reveal>

        <div className="grid gap-6 lg:grid-cols-2">
          {roles.map((role, i) => (
            <Reveal key={role.image} delay={i * 0.12} className="h-full">
              <article
                className={`flex h-full flex-col overflow-hidden border border-white/10 bg-white/[0.02] transition-colors ${
                  role.accent === "red" ? "hover:border-red-600/70" : "hover:border-beam/60"
                }`}
              >
                <div className="relative aspect-[16/9] bg-black">
                  <Image src={role.image} alt="" fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
                </div>
                <div className="flex flex-1 flex-col gap-5 p-7">
                  <p className={`font-mono text-[10px] uppercase tracking-[0.3em] ${role.accent === "red" ? "text-red-500/85" : "text-beam/85"}`}>{t(role.tag)}</p>
                  <h3 className="font-display text-3xl font-semibold uppercase leading-tight tracking-[0.03em] text-bone">{t(role.title)}</h3>
                  <p className={`border-l-2 pl-4 font-serif text-[15px] italic leading-relaxed text-white/70 ${role.accent === "red" ? "border-red-700/70" : "border-beam/50"}`}>{t(role.voice)}</p>
                  <ul className="space-y-3">
                    {role.goals.map((g) => (
                      <li key={g.en} className="flex gap-3 leading-relaxed text-white/65">
                        <span aria-hidden className={`mt-2.5 h-1.5 w-1.5 shrink-0 ${role.accent === "red" ? "bg-red-600" : "bg-beam"}`} />
                        {t(g)}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={role.href}
                    className="mt-auto inline-flex items-center justify-between border border-white/25 px-5 py-3 font-mono text-xs uppercase tracking-[0.3em] text-white/85 transition hover:border-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600"
                  >
                    {t(role.cta)} <span aria-hidden>→</span>
                  </Link>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
