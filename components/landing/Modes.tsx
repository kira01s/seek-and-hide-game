import Reveal from "@/components/motion/Reveal";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n";
import SectionHeading from "./SectionHeading";

const modes = [
  {
    label: { en: "Available now", ro: "Mod 01 · disponibil acum" },
    title: { en: "Solo", ro: "Singur" },
    text: {
      en: "No one to play with? You won't be alone. Bots hunt and hide alongside you: they run, sneak through the dark and step on broken glass too.",
      ro: "N-ai pe cine chema? Locurile nu rămân goale. Boții caută și se ascund cu tine: fug, se mută pe întuneric și calcă pe cioburi.",
    },
    points: [
      { en: "Bots for both roles", ro: "Boți pentru ambele roluri" },
      { en: "A Watchman who learns how you play", ro: "Un Paznic care învață cum joci" },
      { en: "Secret Watchman: one of the bots is lying", ro: "Paznicul secret: unul dintre boți minte" },
      { en: "Hunt with three powers: Sense, Stalk, Warp", ro: "Vânează cu trei puteri: Simte, Pândește, Dispari" },
    ],
  },
  {
    label: { en: "Coming soon", ro: "Mod 02 · în curând" },
    title: { en: "With friends", ro: "Cu prietenii" },
    text: {
      en: "Create a room and send your friends a code. One of you hunts, the rest hide.",
      ro: "Creezi o cameră și le trimiți prietenilor codul. Unul caută, ceilalți se ascund.",
    },
    points: [
      { en: "Private rooms, invite code only", ro: "Cameră privată, intri doar cu cod" },
      { en: "See who's in before you start", ro: "Vezi cine s-a conectat înainte de start" },
    ],
  },
];

const players: { name: T; role: T; note?: T; accent: string; bot?: boolean }[] = [
  { name: { en: "You", ro: "Tu" }, role: { en: "Hunts", ro: "Caută" }, note: { en: "host", ro: "gazdă" }, accent: "text-beam" },
  { name: { en: "Shadow", ro: "Umbra" }, role: { en: "Hides", ro: "Se ascunde" }, accent: "text-red-400" },
  { name: { en: "Owl", ro: "Bufnița" }, role: { en: "Hides", ro: "Se ascunde" }, accent: "text-red-400" },
  { name: { en: "Bot · Crow", ro: "Bot · Cioara" }, role: { en: "Hides", ro: "Se ascunde" }, note: { en: "bot", ro: "bot" }, accent: "text-red-400", bot: true },
];

// macheta unui lobby; ilustrativa, nu interactiva
function LobbyMock({ t }: { t: (x: T) => string }) {
  return (
    <figure className="relative">
      <figcaption className="sr-only">
        {t({
          en: "A preview of multiplayer, coming soon: four players, one of them a bot, waiting for the round to start.",
          ro: "Previzualizare a modului cu prietenii, care vine în curând: patru jucători, dintre care un bot, așteaptă începerea rundei.",
        })}
      </figcaption>
      <div aria-hidden className="relative overflow-hidden border border-white/10 bg-[#0b0b0b] shadow-[0_40px_100px_rgba(0,0,0,0.6)]">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4 font-mono text-[11px] uppercase tracking-[0.25em] text-white/45">
          <span>{t({ en: "Preview · coming soon", ro: "Previzualizare · în curând" })}</span>
          <span className="flex items-center gap-2 text-beam/80">
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {t({ en: "4 / 4 connected", ro: "4 / 4 conectați" })}
          </span>
        </div>

        <div className="px-6 py-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-white/40">{t({ en: "Invite code", ro: "Cod de invitație" })}</p>
          <div className="mt-3 flex items-center justify-between gap-4 border border-dashed border-white/20 px-5 py-4">
            <span className="whitespace-nowrap font-display text-2xl font-semibold tracking-[0.15em] text-bone sm:text-4xl sm:tracking-[0.2em]">
              {t({ en: "NIGHT-417", ro: "NOAPTE-417" })}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/40">{t({ en: "Copy", ro: "Copiază" })}</span>
          </div>

          <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {players.map((p) => (
              <li key={p.name.en} className="flex items-center justify-between gap-4 py-3.5">
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 items-center justify-center border font-mono text-[11px] ${
                      p.bot ? "border-dashed border-white/25 text-white/50" : "border-white/20 text-white/80"
                    }`}
                  >
                    {p.bot ? "AI" : t(p.name).slice(0, 1)}
                  </span>
                  <span className="text-white/85">{t(p.name)}</span>
                  {p.note && <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/35">{t(p.note)}</span>}
                </span>
                <span className={`font-mono text-[11px] uppercase tracking-[0.2em] ${p.accent}`}>{t(p.role)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex items-center justify-between border border-dashed border-white/20 px-6 py-4 font-mono text-xs font-bold uppercase tracking-[0.3em] text-white/40">
            {t({ en: "Start round · soon", ro: "Pornește runda · în curând" })} <span>→</span>
          </div>
        </div>
      </div>
    </figure>
  );
}

export default async function Modes() {
  const t = await getT();
  return (
    <section id="moduri" className="scroll-mt-24 border-t border-white/10 px-6 py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <div className="space-y-12">
          <Reveal>
            <SectionHeading
              label={t({ en: "Game modes", ro: "Moduri de joc" })}
              title={t({ en: "Solo now. Friends soon.", ro: "Cu prietenii sau singur" })}
              lead={t({
                en: "For now it's you against the bots. Multiplayer is on the way, and it's scarier when you know who's hiding in the closet.",
                ro: "Acum joci singur, cu boți. În curând și cu prietenii: e mai înfricoșător când știi cine stă ascuns în dulap.",
              })}
            />
          </Reveal>

          <div className="space-y-6">
            {modes.map((mode, i) => (
              <Reveal key={mode.title.en} delay={0.1 + i * 0.12}>
                <div className="border-l-2 border-white/15 pl-6 transition-colors hover:border-red-600">
                  <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/40">{t(mode.label)}</p>
                  <h3 className="mt-2 font-display text-3xl font-semibold uppercase tracking-[0.03em] text-bone">{t(mode.title)}</h3>
                  <p className="mt-3 leading-relaxed text-white/65">{t(mode.text)}</p>
                  <ul className="mt-4 space-y-1.5 text-sm text-white/50">
                    {mode.points.map((point) => (
                      <li key={point.en} className="flex gap-3">
                        <span aria-hidden className="text-red-500">—</span>
                        {t(point)}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.2}>
          <LobbyMock t={t} />
        </Reveal>
      </div>
    </section>
  );
}
