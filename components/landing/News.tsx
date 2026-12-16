import Reveal from "@/components/motion/Reveal";
import { getT } from "@/lib/i18n/server";
import SectionHeading from "./SectionHeading";

// jurnalul de actualizari; cel mai nou primul
const posts = [
  {
    date: { en: "Nov 18, 2026", ro: "18 nov 2026" },
    tag: { en: "Mechanics", ro: "Mecanici" },
    title: { en: "Behind the locked door", ro: "În spatele ușii încuiate" },
    text: {
      en: "Every location now has a locked room that belongs to the Watchman: his notes, his things, his security monitor. Break in if you dare. Also new: peeking through the crack, a phone to call the police, three different Watchmen, a Secret Watchman mode and powers when you hunt.",
      ro: "Fiecare locație are acum o cameră încuiată care e a Paznicului: notițele lui, lucrurile lui, monitorul camerelor. Intră, dacă ai curaj. Tot nou: privitul prin crăpătură, un telefon de unde chemi poliția, trei Paznici diferiți, modul Paznicul secret și puteri când vânezi tu.",
    },
  },
  {
    date: { en: "Nov 11, 2026", ro: "11 nov 2026" },
    tag: { en: "Story", ro: "Poveste" },
    title: { en: "The Dare", ro: "Provocarea" },
    text: {
      en: "Two sides of the same night. Hide, and you're one of the friends who came here on a dare. Hunt, and you hear the madman's thoughts: strangers again, disturbing his peace.",
      ro: "Două fețe ale aceleiași nopți. Dacă te ascunzi, ești unul dintre prietenii veniți aici ca să-și demonstreze ceva. Dacă cauți, auzi gândurile nebunului: iar străini, care îi tulbură liniștea.",
    },
  },
  {
    date: { en: "Nov 10, 2026", ro: "10 nov 2026" },
    tag: { en: "Story item", ro: "Poveste" },
    title: { en: "The Lantern", ro: "Lanterna" },
    text: {
      en: "Five places, forty years, one lantern passed from hand to hand. Messages on the walls, scratches inside closets, police reports, and a way to become the Watchman yourself.",
      ro: "Cinci locuri, cinci ani, o lanternă trecută din mână în mână. Mesaje pe pereți, dulapuri zgâriate, dosare de poliție. Și o cale să devii tu Paznicul.",
    },
  },
  {
    date: { en: "Nov 10, 2026", ro: "10 nov 2026" },
    tag: { en: "Mechanics", ro: "Mecanici" },
    title: { en: "Second exits, 5 Nights mode and psychosis", ro: "A doua ieșire, 5 nopți, psihoză" },
    text: {
      en: "Every map now has a second exit, a story item and a Watchman with his own way of hunting. Plus bear traps, vents, A–F grades, levels and weekly challenges.",
      ro: "Fiecare locație are o a doua ieșire, un obiect secret și un Paznic care vânează altfel. Capcane pentru urs, ventilație, note de la A la F, niveluri și provocări săptămânale.",
    },
  },
  {
    date: { en: "Nov 10, 2026", ro: "10 nov 2026" },
    tag: { en: "Characters", ro: "Personaje" },
    title: { en: "Character editor", ro: "Editorul de personaje" },
    text: {
      en: "Real clothes and different body types. The Watchman gets a gaunt frame and a tattered coat. Everything saves automatically.",
      ro: "Haine adevărate și corpuri diferite. Paznicul are acum siluetă slăbănoagă și haină zdrențuită. Totul se salvează singur.",
    },
  },
  {
    date: { en: "Nov 1, 2026", ro: "1 nov 2026" },
    tag: { en: "Locations", ro: "Locații" },
    title: { en: "Five new locations", ro: "Cinci locații noi" },
    text: {
      en: "Alongside the Abandoned House: Home, the School, the Woods and the Diner, each with its own hiding spots.",
      ro: "Pe lângă casa abandonată: Acasă, Școala, Pădurea și Restaurantul. Fiecare cu ascunzătorile ei.",
    },
  },
];

export default async function News() {
  const t = await getT();
  return (
    <section id="noutati" className="scroll-mt-24 border-t border-white/10 px-6 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl space-y-12">
        <Reveal>
          <SectionHeading label={t({ en: "News", ro: "Jurnal / Noutăți" })} title={t({ en: "Latest updates", ro: "Ce s-a schimbat în casă" })} />
        </Reveal>
        <ul className="grid gap-px border border-white/10 bg-white/10 md:grid-cols-2 lg:grid-cols-4">
          {posts.slice(0, 4).map((p, i) => (
            <li key={p.title.en} className="bg-background">
              <Reveal delay={i * 0.1} className="flex h-full flex-col gap-3 p-7">
                <p className="flex justify-between font-mono text-[10px] uppercase tracking-[0.3em]">
                  <span className="text-red-500/80">{t(p.tag)}</span>
                  <time className="text-white/40">{t(p.date)}</time>
                </p>
                <h3 className="font-display text-2xl font-semibold uppercase tracking-[0.03em] text-bone">{t(p.title)}</h3>
                <p className="leading-relaxed text-white/60">{t(p.text)}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
