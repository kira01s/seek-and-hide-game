import Image from "next/image";
import Reveal from "@/components/motion/Reveal";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n";
import SectionHeading from "./SectionHeading";

// ultimul update: ce poti face nou cand te ascunzi, cine te vaneaza si ce poti cand vanezi tu
const tools: { name: T; text: T }[] = [
  {
    name: { en: "Your heart gives you away", ro: "Inima te trădează" },
    text: {
      en: "If he stops right outside your hiding spot, he can hear it pounding. When the edges of the screen start to throb, hold your breath.",
      ro: "Dacă se oprește chiar în fața ascunzătorii, îți aude inima. Când marginile ecranului încep să pulseze, ține-ți respirația.",
    },
  },
  {
    name: { en: "Call the police", ro: "Sună la poliție" },
    text: {
      en: "There's an old phone somewhere in the house. Dialing takes five seconds, and he hears every tone. Then hold out for 45 seconds until the sirens.",
      ro: "Undeva în casă e un telefon vechi. Cinci secunde să formezi, și el aude fiecare ton. Apoi rezistă 45 de secunde, până la sirene.",
    },
  },
  {
    name: { en: "Keep the footage", ro: "Păstrează filmarea" },
    text: {
      en: "Your camcorder keeps the moment he got closest. Watch it after the round, save it, send it to a friend.",
      ro: "Camera ta păstrează momentul în care a fost cel mai aproape. Îl vezi după rundă, îl descarci și i-l trimiți cuiva.",
    },
  },
  {
    name: { en: "The Secret Watchman", ro: "Paznicul secret" },
    text: {
      en: "Turn it on and one of your friends isn't really your friend. Same face, same clothes. Only a phone for a light, and a heavier step.",
      ro: "Pornește-l și unul dintre prieteni nu mai e prieten. Aceeași față, aceleași haine. Doar lanterna telefonului și pași mai grei.",
    },
  },
];

const watchmen: { name: string; tell: T }[] = [
  { name: "Walter Hayes", tell: { en: "Counts under his breath. Hears everything, walks slowly.", ro: "Numără în șoaptă. Aude tot, merge încet." } },
  { name: "Emily Carter", tell: { en: "Giggles down the hall. Quick, but can't see far.", ro: "Chicotește pe hol. Rapidă, dar nu vede departe." } },
  { name: "Jake Morrison", tell: { en: "Pans clatter. Never goes near the water.", ro: "Zornăie tigăi. Nu se apropie niciodată de apă." } },
];

function Card({ image, alt, label, title, text }: { image: string; alt: string; label: string; title: string; text: string }) {
  return (
    <div className="flex h-full flex-col border border-white/10 bg-background">
      <figure className="relative aspect-[16/10] overflow-hidden border-b border-white/10 bg-black">
        <Image src={image} alt={alt} fill sizes="(min-width: 768px) 370px, 100vw" className="object-cover transition duration-700 hover:scale-105" />
      </figure>
      <div className="p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-red-500/80">{label}</p>
        <h3 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.03em] text-bone">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/60">{text}</p>
      </div>
    </div>
  );
}

export default async function Update() {
  const t = await getT();
  return (
    <section id="nou" className="relative scroll-mt-24 overflow-hidden border-t border-white/10 px-6 py-20 sm:py-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_10%,rgba(127,29,29,0.22),transparent_55%)]" />
      <div className="relative mx-auto max-w-6xl space-y-14">
        <Reveal>
          <SectionHeading
            label={t({ en: "New · The Sirens update", ro: "Nou · Update-ul Sirene" })}
            title={t({ en: "This time, you fight back.", ro: "De data asta, te aperi." })}
            lead={t({
              en: "Break into his room and watch him on his own cameras. Call for help. Find out which of three Watchmen is hunting you, and whether one of your friends is lying.",
              ro: "Intră în camera lui și urmărește-l pe propriile lui camere. Cheamă ajutor. Află care dintre cei trei Paznici te vânează și dacă unul dintre prieteni minte.",
            })}
          />
        </Reveal>

        <div className="grid items-start gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
          <Reveal>
            <figure className="relative aspect-[16/10] overflow-hidden border border-white/10 bg-black">
              <Image
                src="/site/u-cctv.jpg"
                alt={t({ en: "A black-and-white security camera feed: the Watchman standing in a bedroom", ro: "Imagine alb-negru de pe camera de supraveghere: Paznicul, în picioare, într-un dormitor" })}
                fill
                sizes="(min-width: 1024px) 600px, 100vw"
                loading="eager"
                className="object-cover"
              />
              <div aria-hidden className="pointer-events-none absolute inset-x-4 top-4 flex justify-between font-mono text-[10px] uppercase tracking-[0.3em] text-white/80 sm:text-[11px]">
                <span>{t({ en: "Cam 2 · Bedroom", ro: "Cam 2 · Dormitor" })}</span>
                <span className="flex items-center gap-2 text-red-500">
                  <span className="rec-dot h-2 w-2 rounded-full bg-red-600" />
                  REC
                </span>
              </div>
            </figure>
            <h3 className="mt-6 font-display text-3xl font-semibold uppercase tracking-[0.03em] text-bone">
              {t({ en: "His room", ro: "Camera lui" })}
            </h3>
            <p className="mt-2 max-w-xl leading-relaxed text-white/60">
              {t({
                en: "Every location has a locked door, and behind it, the Watchman's room. His notes, his things, and the monitor where he watches the security cameras. Force the lock and you can watch him for a change. Just don't forget what's behind you.",
                ro: "Fiecare locație are o ușă încuiată, iar în spatele ei e camera Paznicului. Notițele lui, lucrurile lui și monitorul de unde se uită pe camere. Forțează încuietoarea și, pentru o dată, îl urmărești tu pe el. Doar nu uita ce e în spatele tău.",
              })}
            </p>
          </Reveal>

          <ul className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2">
            {tools.map((tool, i) => (
              <li key={tool.name.en} className="bg-background">
                <Reveal delay={i * 0.06} className="h-full p-6">
                  <p className="font-mono text-[10px] tracking-[0.3em] text-white/35">0{i + 1}</p>
                  <p className="mt-2 font-display text-xl uppercase tracking-[0.04em] text-bone">{t(tool.name)}</p>
                  <p className="mt-2 text-sm leading-relaxed text-white/55">{t(tool.text)}</p>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Reveal>
            <Card
              image="/site/u-peek.jpg"
              alt={t({ en: "Through the gap in a sheet: the Watchman and his lantern in a doorway", ro: "Prin crăpătura unui cearșaf: Paznicul cu felinarul, în ușă" })}
              label={t({ en: "When you hide", ro: "Când te ascunzi" })}
              title={t({ en: "Peek through the crack", ro: "Privește prin crăpătură" })}
              text={t({
                en: "Open the door a little and watch him walk past. If his light lands on the gap, he finds you three times faster.",
                ro: "Întredeschide ușa și privește-l cum trece. Dacă lumina lui cade pe crăpătură, te găsește de trei ori mai repede.",
              })}
            />
          </Reveal>

          <Reveal delay={0.1}>
            <div className="flex h-full flex-col border border-white/10 bg-background p-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-red-500/80">{t({ en: "Who is hunting you", ro: "Cine te vânează" })}</p>
              <h3 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.03em] text-bone">{t({ en: "Three Watchmen", ro: "Trei Paznici" })}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">
                {t({
                  en: "Each one hunts differently. Listen for the tell, play to their weakness, and name them at the end for bonus XP.",
                  ro: "Fiecare vânează altfel. Ascultă semnul, joacă pe slăbiciunea fiecăruia și spune numele la final pentru XP în plus.",
                })}
              </p>
              <ul className="mt-6 flex-1 divide-y divide-white/10 border-y border-white/10">
                {watchmen.map((w) => (
                  <li key={w.name} className="py-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-bone">
                      <span aria-hidden className="mr-2 text-red-600">✕</span>
                      {w.name}
                    </p>
                    <p className="mt-1 text-sm text-white/50">{t(w.tell)}</p>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.2}>
            <Card
              image="/site/u-sense.jpg"
              alt={t({ en: "The Watchman's view: a red haze, an exit sign and a closed cabinet", ro: "Ce vede Paznicul: ceață roșie, un semn de ieșire și un dulap închis" })}
              label={t({ en: "When you hunt", ro: "Când vânezi" })}
              title={t({ en: "Sense. Stalk. Warp.", ro: "Simte. Pândește. Dispari." })}
              text={t({
                en: "Three new powers for the Watchman. Make every occupied hiding spot tremble, go silent for six seconds, or step out of the dark somewhere else.",
                ro: "Trei puteri noi pentru Paznic. Fă să tremure fiecare ascunzătoare ocupată, fii tăcut șase secunde sau ieși din întuneric în altă parte.",
              })}
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
