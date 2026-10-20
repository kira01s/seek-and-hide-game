import Reveal from "@/components/motion/Reveal";
import SectionHeading from "./SectionHeading";

const modes = [
  {
    label: "Mod 01",
    title: "Cu prietenii",
    text: "Creezi o cameră și le trimiți prietenilor codul. Unul caută, ceilalți se ascund.",
    points: ["Cameră privată, intri doar cu cod", "Vezi cine s-a conectat înainte de start"],
  },
  {
    label: "Mod 02",
    title: "Singur",
    text: "N-ai pe cine chema? Casa nu rămâne goală. Boții caută și se ascund în locul prietenilor.",
    points: ["Boți pentru ambele roluri", "Bun ca să înveți casa pe de rost"],
  },
];

const players = [
  { name: "Tu", role: "Caută", note: "gazdă", accent: "text-beam" },
  { name: "Umbra", role: "Se ascunde", accent: "text-red-400" },
  { name: "Bufnița", role: "Se ascunde", accent: "text-red-400" },
  { name: "Bot · Paznicul", role: "Se ascunde", note: "bot", accent: "text-red-400", bot: true },
];

// macheta unui lobby; ilustrativa, nu interactiva
function LobbyMock() {
  return (
    <figure className="relative">
      <figcaption className="sr-only">
        Exemplu de cameră: patru jucători, dintre care un bot, așteaptă începerea rundei.
      </figcaption>
      <div aria-hidden className="relative overflow-hidden border border-white/10 bg-[#0b0b0b] shadow-[0_40px_100px_rgba(0,0,0,0.6)]">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4 font-mono text-[11px] uppercase tracking-[0.25em] text-white/45">
          <span>Cameră privată</span>
          <span className="flex items-center gap-2 text-beam/80">
            <span className="h-1.5 w-1.5 rounded-full bg-current" />4 / 4 conectați
          </span>
        </div>

        <div className="px-6 py-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-white/40">Cod de invitație</p>
          <div className="mt-3 flex items-center justify-between gap-4 border border-dashed border-white/20 px-5 py-4">
            <span className="whitespace-nowrap font-display text-2xl font-semibold tracking-[0.15em] text-bone sm:text-4xl sm:tracking-[0.2em]">
              NOAPTE-417
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/40">Copiază</span>
          </div>

          <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {players.map((p) => (
              <li key={p.name} className="flex items-center justify-between gap-4 py-3.5">
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 items-center justify-center border font-mono text-[11px] ${
                      p.bot ? "border-dashed border-white/25 text-white/50" : "border-white/20 text-white/80"
                    }`}
                  >
                    {p.bot ? "AI" : p.name.slice(0, 1)}
                  </span>
                  <span className="text-white/85">{p.name}</span>
                  {p.note && (
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/35">{p.note}</span>
                  )}
                </span>
                <span className={`font-mono text-[11px] uppercase tracking-[0.2em] ${p.accent}`}>{p.role}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex items-center justify-between bg-bone px-6 py-4 font-mono text-xs font-bold uppercase tracking-[0.3em] text-black">
            Pornește runda <span>→</span>
          </div>
        </div>
      </div>
    </figure>
  );
}

export default function Modes() {
  return (
    <section id="moduri" className="scroll-mt-24 border-t border-white/10 px-6 py-28 sm:py-36">
      <div className="mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <div className="space-y-12">
          <Reveal>
            <SectionHeading
              label="Moduri de joc"
              title="Cu prietenii sau singur"
              lead="Casa e mai înfricoșătoare când știi că cineva cunoscut stă ascuns în ea. Dar nici singur nu ești singur."
            />
          </Reveal>

          <div className="space-y-6">
            {modes.map((mode, i) => (
              <Reveal key={mode.title} delay={0.1 + i * 0.12}>
                <div className="border-l-2 border-white/15 pl-6 transition-colors hover:border-red-600">
                  <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/40">{mode.label}</p>
                  <h3 className="mt-2 font-display text-3xl font-semibold uppercase tracking-[0.03em] text-bone">
                    {mode.title}
                  </h3>
                  <p className="mt-3 leading-relaxed text-white/65">{mode.text}</p>
                  <ul className="mt-4 space-y-1.5 text-sm text-white/50">
                    {mode.points.map((point) => (
                      <li key={point} className="flex gap-3">
                        <span aria-hidden className="text-red-500">—</span>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.2}>
          <LobbyMock />
        </Reveal>
      </div>
    </section>
  );
}
