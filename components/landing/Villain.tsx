import Image from "next/image";
import Reveal from "@/components/motion/Reveal";
import Parallax from "@/components/motion/Parallax";
import { getT } from "@/lib/i18n/server";
import FileLabel from "./FileLabel";

// fisa Paznicului, ca la ucigasii din jocurile asimetrice: cine e si ce poate
const powers = [
  {
    name: { en: "The Hunt", ro: "Vânătoarea" },
    text: {
      en: "The lights start to flicker. Then he runs. You have a few seconds to hold your breath.",
      ro: "Din când în când luminile pâlpâie și pornește să alerge. Ai câteva secunde să nu respiri.",
    },
  },
  {
    name: { en: "Traps", ro: "Capcane" },
    text: {
      en: "He remembers where you hid last time and leaves bottles in front of it. In the woods, there are bear traps. If one goes off, you'll hear it. So will he.",
      ro: "Capcane pentru urs prin uși, sticle în fața ascunzătorii tale preferate. Le auzi tu. Și el.",
    },
  },
  {
    name: { en: "He hears everything", ro: "Aude tot" },
    text: {
      en: "Glass, floorboards, bathwater. With your mic on, he hears you talk. Say his name and he'll come looking.",
      ro: "Cioburi, scânduri, crengi, apa din cadă. Cu microfonul pornit, aude și vocea ta.",
    },
  },
  {
    name: { en: "The Cage", ro: "Cușca" },
    text: {
      en: "Anyone he catches goes in the cage. Nobody frees them in 30 seconds? They're gone.",
      ro: "Pe cine prinde, închide în cușcă. Dacă nu vine nimeni după el în 30 de secunde, dispare.",
    },
  },
];

// ultimul update, strans aici: inainte avea o sectiune intreaga si repeta ce scrie mai sus
const sirens = [
  {
    name: { en: "Rooms with friends", ro: "Joc cu prietenii" },
    text: { en: "Make a room, send the link, hide together. Same house, same Watchman.", ro: "Faci o cameră, trimiți linkul, vă ascundeți împreună. Aceeași casă, același Paznic." },
  },
  {
    name: { en: "Proximity chat", ro: "Voce de aproape" },
    text: { en: "You only hear your friends up close. He can hear them too.", ro: "Îi auzi pe prieteni doar de aproape. Și el îi aude." },
  },
  {
    name: { en: "Call the police", ro: "Sună la poliție" },
    text: { en: "Find the old phone and dial. He hears every tone. Then survive 45 seconds.", ro: "Găsește telefonul vechi și formează. El aude fiecare ton. Apoi rezistă 45 de secunde." },
  },
];

export default async function Villain() {
  const t = await getT();
  return (
    <section id="paznicul" className="relative scroll-mt-24 overflow-hidden border-t border-white/10 px-6 py-16 sm:py-20">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_40%,rgba(127,29,29,0.25),transparent_60%)]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <Reveal variant="curtain" className="mx-auto w-full max-w-sm">
          <figure className="relative aspect-[480/700] w-full overflow-hidden border border-white/10 bg-black">
            <Parallax className="absolute inset-0" amount={80}>
              <div className="relative h-full w-full">
            <Image
              src="/site/watchman-front.jpg"
              alt={t({ en: "The Watchman facing you: a cracked white mask with glowing red eyes, a lantern in his hand", ro: "Paznicul, din față: mască albă crăpată, ochi roșii aprinși, felinarul în mână" })}
              fill
              sizes="384px"
              className="object-cover"
            />
              </div>
            </Parallax>
            <figcaption className="absolute inset-x-0 bottom-0 flex justify-between border-t border-white/10 bg-black/70 px-4 py-3 font-mono text-[10px] uppercase tracking-[0.3em] text-white/50">
              <span>{t({ en: "Subject 3 of 3: Jake Morrison", ro: "Subiect 3 din 3: Jake Morrison" })}</span>
              <span className="text-red-500">{t({ en: "Active", ro: "Activ" })}</span>
            </figcaption>
          </figure>
        </Reveal>

        <div className="space-y-10">
          <Reveal className="space-y-5">
            <FileLabel>{t({ en: "Profile: The Watchman", ro: "Dosar / Paznicul" })}</FileLabel>
            <h2 className="font-display text-4xl font-semibold uppercase leading-[1.05] tracking-[0.02em] text-bone sm:text-5xl md:text-6xl">
              {t({ en: "He listens. He learns. He waits.", ro: "Ascultă. Învață. Așteaptă." })}
            </h2>
            <p className="max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">
              {t({
                en: "He always seems to know how close to come. Get comfortable and he drifts nearer. Panic and he backs off, just long enough for you to hope.",
                ro: "Parcă știe mereu cât de aproape să vină. Când te simți în siguranță, se apropie. Când intri în panică, se retrage, exact cât să mai speri.",
              })}
            </p>
          </Reveal>

          <ul className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2">
            {powers.map((p, i) => (
              <li key={p.name.en} className="bg-background">
                <Reveal delay={i * 0.06} className="h-full p-6">
                  <p className="font-display text-xl uppercase tracking-[0.04em] text-bone">
                    <span aria-hidden className="mr-2 text-red-600">✕</span>
                    {t(p.name)}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-white/55">{t(p.text)}</p>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Reveal className="relative mx-auto mt-16 grid max-w-6xl items-center gap-8 border border-white/10 bg-black/40 p-4 sm:p-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-10">
        <figure className="relative aspect-[16/10] overflow-hidden border border-white/10 bg-black">
          <Image
            src="/site/u-cctv.jpg"
            alt={t({ en: "A black-and-white security camera feed: the Watchman standing in a bedroom", ro: "Imagine alb-negru de pe camera de supraveghere: Paznicul, în picioare, într-un dormitor" })}
            fill
            sizes="(min-width: 1024px) 440px, 100vw"
            className="object-cover"
          />
          <div aria-hidden className="pointer-events-none absolute inset-x-3 top-3 flex justify-between font-mono text-[10px] uppercase tracking-[0.3em] text-white/80">
            <span>{t({ en: "Cam 2 · Bedroom", ro: "Cam 2 · Dormitor" })}</span>
            <span className="flex items-center gap-2 text-red-500">
              <span className="rec-dot h-2 w-2 rounded-full bg-red-600" />
              REC
            </span>
          </div>
        </figure>
        {/* tinta linkului "New" din meniu si din Hero */}
        <div id="nou" className="scroll-mt-28 space-y-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-red-500/80">{t({ en: "New · Play together", ro: "Nou · Update-ul Sirene" })}</p>
          <h3 className="font-display text-3xl font-semibold uppercase tracking-[0.03em] text-bone">{t({ en: "Bring your friends. Keep your voice down.", ro: "De data asta, te aperi." })}</h3>
          <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {sirens.map((item) => (
              <li key={item.name.en}>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone">{t(item.name)}</p>
                <p className="mt-1 text-sm leading-relaxed text-white/55">{t(item.text)}</p>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
