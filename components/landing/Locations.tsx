"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/motion/Reveal";
import { useT } from "@/lib/i18n/client";
import { chapterFor } from "@/components/game/story";
import SectionHeading from "./SectionHeading";

// fiecare loc ca un "taram": poza mare, povestea lui, camerele si ce il face diferit
const locations = [
  {
    id: "casa",
    n: "01",
    name: { en: "The Abandoned House", ro: "Casa abandonată" },
    lore: {
      en: "The house at the end of Elm Street. Everyone says it's been empty for years. So why do you hear footsteps in the hallway?",
      ro: "Casa de la capătul străzii. Toată lumea zice că e goală de ani buni. Atunci de ce se aude cineva pe hol?",
    },
    rooms: [
      { en: "Long hallway", ro: "Hol lung" },
      { en: "Bedroom", ro: "Dormitor" },
      { en: "Bathroom with tub", ro: "Baie cu cadă" },
      { en: "Storage room", ro: "Debara" },
    ],
    spots: 15,
    signature: { en: "Mannequins", ro: "Manechine" },
    signatureText: {
      en: "Stand perfectly still among the mannequins. He doesn't check them all. But if you breathe…",
      ro: "Stai nemișcat printre manechine. El nu le verifică pe toate. Dar dacă respiri…",
    },
    danger: { en: "Broken glass, creaky floorboards", ro: "Cioburi și scânduri care scârțâie" },
    style: { en: "Grimy · mold · moonlight", ro: "Murdar · mucegai · lumina lunii" },
  },
  {
    id: "scoala",
    n: "02",
    name: { en: "The School", ro: "Școala" },
    lore: {
      en: "The school, at night. The hallway neon won't stop flickering. Somewhere, a locker door creaks.",
      ro: "Școala, noaptea. Neonul de pe coridor nu se mai oprește din pâlpâit. Undeva, o ușă de dulap scârțâie.",
    },
    rooms: [
      { en: "Locker hallway", ro: "Coridor cu dulapuri" },
      { en: "Classroom", ro: "Clasă" },
      { en: "Science lab", ro: "Laborator" },
      { en: "Restrooms", ro: "Toalete" },
      { en: "Gym storage", ro: "Magazia sălii de sport" },
    ],
    spots: 18,
    signature: { en: "The lockers", ro: "Dulapurile" },
    signatureText: {
      en: "Five identical lockers in a row. He opens them one by one. Which one are you in?",
      ro: "Cinci dulapuri la rând, toate la fel. Le deschide pe rând. Al câtelea ești tu?",
    },
    danger: { en: "The power cuts out when he hunts", ro: "Pană de curent când vânează" },
    style: { en: "Neon · tiles · echo", ro: "Neon · gresie · ecou" },
  },
  {
    id: "padure",
    n: "03",
    name: { en: "The Woods", ro: "Pădurea" },
    lore: {
      en: "A clearing, a cabin and a car with its headlights still on. The campfire is still burning, but no one is sitting around it.",
      ro: "O poiană, o cabană și o mașină cu farurile încă aprinse. Focul de tabără arde, dar nu mai e nimeni lângă el.",
    },
    rooms: [
      { en: "The clearing", ro: "Poiana" },
      { en: "Ranger's cabin", ro: "Cabana pădurarului" },
      { en: "Campfire", ro: "Foc de tabără" },
      { en: "Abandoned car", ro: "Mașina părăsită" },
    ],
    spots: 12,
    signature: { en: "The trees", ro: "Copacii" },
    signatureText: {
      en: "Press your back to the trunk and circle away from his light. One wrong step and he'll see you.",
      ro: "Te lipești de trunchi și te rotești după lanterna lui. Un pas greșit și te vede.",
    },
    danger: { en: "Snapping twigs, crows", ro: "Crengi care trosnesc, ciori" },
    style: { en: "Grimy · fog · wet bark", ro: "Murdar · ceață · scoarță udă" },
  },
  {
    id: "restaurant",
    n: "04",
    name: { en: "The Diner", ro: "Restaurantul" },
    lore: {
      en: "Closed for years, but the tables are still set. Something is hanging in the cold room. Don't look.",
      ro: "Închis de ani buni, dar mesele sunt încă puse. În camera frigorifică atârnă ceva. Nu te uita.",
    },
    rooms: [
      { en: "Dining room", ro: "Sala de mese" },
      { en: "Kitchen", ro: "Bucătărie" },
      { en: "Walk-in cooler", ro: "Camera frigorifică" },
      { en: "Coat check", ro: "Garderobă" },
    ],
    spots: 14,
    signature: { en: "The tablecloths", ro: "Fețele de masă" },
    signatureText: {
      en: "The tablecloths hang to the floor. Four tables, four chances. He crouches to check every one.",
      ro: "Fețele de masă ajung până la podea. Patru mese, patru șanse. El se apleacă la fiecare.",
    },
    danger: { en: "He hides and waits for you", ro: "Se ascunde și te așteaptă" },
    style: { en: "Clean · velvet · cold", ro: "Curat · catifea · frig" },
  },
  {
    id: "acasa",
    n: "05",
    name: { en: "Home", ro: "Acasă" },
    lore: {
      en: "An ordinary house with a pool out back. Your house. Tonight the power went out, and it's not coming back.",
      ro: "O casă obișnuită, cu piscină în curte. Casa ta. În noaptea asta, luminile s-au stins de tot.",
    },
    rooms: [
      { en: "Backyard with pool", ro: "Curte cu piscină" },
      { en: "Living room", ro: "Sufragerie" },
      { en: "Kitchen", ro: "Bucătărie" },
      { en: "Bedroom", ro: "Dormitor" },
      { en: "Bathroom", ro: "Baie" },
    ],
    spots: 15,
    signature: { en: "Underwater", ro: "Sub apă" },
    signatureText: {
      en: "Hold your breath at the bottom of the pool or the tub. No one can see you, until you run out of air.",
      ro: "Te scufunzi în piscină sau în cadă. Nu te vede nimeni. Până rămâi fără aer.",
    },
    danger: { en: "Creaky floorboards, motion sensors", ro: "Scânduri, senzori de mișcare" },
    style: { en: "Clean · cold · too quiet", ro: "Curat · rece · prea liniștit" },
  },
];

export default function Locations() {
  const t = useT();
  const [active, setActive] = useState(0);
  const loc = locations[active];
  const chapter = chapterFor(loc.id);

  return (
    <section id="locatii" className="scroll-mt-24 border-t border-white/10 px-6 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl space-y-12">
        <Reveal>
          <SectionHeading
            label={t({ en: "Locations", ro: "Locații / 5 hărți" })}
            title={t({ en: "Five places. Five sets of rules.", ro: "Cinci locuri. Fiecare cu regulile lui." })}
            lead={t({
              en: "New rooms. New hiding spots. New ways to give yourself away.",
              ro: "Nicio hartă nu se joacă la fel. Alte camere, alte ascunzători, alte lucruri care te dau de gol.",
            })}
          />
        </Reveal>

        <Reveal delay={0.1}>
          <div role="tablist" aria-label={t({ en: "Locations", ro: "Locații" })} className="flex gap-2 overflow-x-auto pb-1">
            {locations.map((l, i) => (
              <button
                key={l.id}
                type="button"
                role="tab"
                id={`loc-tab-${l.id}`}
                aria-selected={i === active}
                aria-controls="loc-panel"
                onClick={() => setActive(i)}
                className={`shrink-0 border px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.25em] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 ${
                  i === active ? "border-red-600 bg-red-600/10 text-bone" : "border-white/10 text-white/50 hover:border-white/30 hover:text-white"
                }`}
              >
                <span className="mr-2 text-white/35">{l.n}</span>
                {t(l.name)}
              </button>
            ))}
          </div>
        </Reveal>

        <div id="loc-panel" role="tabpanel" aria-labelledby={`loc-tab-${loc.id}`} className="grid gap-px overflow-hidden border border-white/10 bg-white/10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="relative aspect-[16/10] bg-black lg:aspect-auto lg:min-h-[540px]">
            <Image
              key={loc.id}
              src={`/site/loc-${loc.id}.jpg`}
              alt={t({ en: loc.name.en, ro: loc.name.ro })}
              fill
              sizes="(min-width: 1024px) 680px, 100vw"
              className="loc-image object-cover"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="absolute inset-x-6 bottom-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-beam/80">
                {chapter.place} · {chapter.year}
              </p>
              <h3 className="mt-2 font-display text-4xl font-semibold uppercase tracking-[0.03em] text-bone sm:text-5xl">{t(loc.name)}</h3>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.3em] text-white/45">{t(loc.style)}</p>
            </div>
          </div>

          <div className="flex flex-col gap-7 bg-background p-7 sm:p-9">
            <p className="text-lg leading-relaxed text-white/75">{t(loc.lore)}</p>

            <dl className="grid grid-cols-2 gap-px border border-white/10 bg-white/10 text-sm">
              <div className="bg-background p-4">
                <dt className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/40">{t({ en: "Hiding spots", ro: "Ascunzători" })}</dt>
                <dd className="mt-1 font-display text-3xl text-bone">{loc.spots}</dd>
              </div>
              <div className="bg-background p-4">
                <dt className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/40">{t({ en: "What gives you away", ro: "Te dă de gol" })}</dt>
                <dd className="mt-1 text-white/70">{t(loc.danger)}</dd>
              </div>
            </dl>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/40">{t({ en: "Rooms", ro: "Camere" })}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {loc.rooms.map((r) => (
                  <li key={r.en} className="border border-white/10 px-2.5 py-1 text-sm text-white/65">
                    {t(r)}
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-l-2 border-red-600 pl-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-red-500/80">
                {t({ en: "Unique to this map", ro: "Specific" })}: {t(loc.signature)}
              </p>
              <p className="mt-1 leading-relaxed text-white/65">{t(loc.signatureText)}</p>
            </div>

            <Link
              href={`/play?loc=${loc.id}`}
              className="mt-auto inline-flex items-center justify-between bg-bone px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.3em] text-black transition hover:bg-red-600 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600"
            >
              {t({ en: "Play this map", ro: "Joacă aici" })} <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
