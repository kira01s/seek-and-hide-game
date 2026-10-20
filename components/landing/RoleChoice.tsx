import Link from "next/link";
import Reveal from "@/components/motion/Reveal";
import SectionHeading from "./SectionHeading";

function FlashlightIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-12 w-12" aria-hidden>
      {/* corpul lanternei, culcat, cu capul in dreapta */}
      <rect x="4" y="20" width="18" height="8" rx="1.5" />
      <path d="M22 18h6v12h-6z" />
      <path d="M10 24h4" strokeLinecap="round" />
      {/* fasciculul */}
      <path d="M28 18l16-8M28 30l16 8" strokeLinecap="round" />
      <path d="M33 24h9" strokeLinecap="round" strokeDasharray="2 3" />
    </svg>
  );
}

function ClosedEyeIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-12 w-12" aria-hidden>
      <path d="M6 22c5 7 11 10 18 10s13-3 18-10" strokeLinecap="round" />
      <path d="M12 29l-3 5M20 32l-1 6M28 32l1 6M36 29l3 5" strokeLinecap="round" />
    </svg>
  );
}

const roles = [
  {
    tag: "Rol A",
    title: "Cel care caută",
    lead: "Ai lumina, dar timpul nu e de partea ta.",
    objective: "Găsește-l înainte să se descarce bateria.",
    risk: "Tot ce rămâne în umbră.",
    cta: "Iau lanterna",
    href: "/play?rol=seek",
    icon: <FlashlightIcon />,
    accent: {
      icon: "text-beam",
      hover: "hover:border-beam/60",
      glow: "bg-[radial-gradient(ellipse_at_top,rgba(255,217,138,0.14),transparent_65%)]",
      cta: "bg-bone text-black group-hover:bg-beam",
    },
  },
  {
    tag: "Rol B",
    title: "Cel care se ascunde",
    lead: "N-ai nimic. Doar întunericul și răbdarea.",
    objective: "Nu te lăsa văzut până se stinge lanterna.",
    risk: "E de ajuns un pas greșit.",
    cta: "Mă ascund",
    href: "/play?rol=hide",
    icon: <ClosedEyeIcon />,
    accent: {
      icon: "text-red-500",
      hover: "hover:border-red-600/60",
      glow: "bg-[radial-gradient(ellipse_at_top,rgba(220,38,38,0.16),transparent_65%)]",
      cta: "bg-bone text-black group-hover:bg-red-600 group-hover:text-white",
    },
  },
];

export default function RoleChoice() {
  return (
    <section id="roluri" className="scroll-mt-24 border-t border-white/10 px-6 py-28 sm:py-36">
      <div className="mx-auto max-w-6xl space-y-16">
        <Reveal>
          <SectionHeading
            label="Dosar 03 / Alegere"
            title="În noaptea asta, tu ce ești?"
            lead="Două roluri, o singură casă. Alege cu grijă: odată începută runda, nu mai poți schimba."
            align="center"
          />
        </Reveal>

        <div className="grid gap-6 md:grid-cols-2">
          {roles.map((role, i) => (
            <Reveal key={role.tag} delay={0.15 + i * 0.15} className="flex">
              <Link
                href={role.href}
                className={`group relative flex flex-1 flex-col overflow-hidden border border-white/10 bg-white/[0.02] p-8 transition duration-500 hover:-translate-y-1 hover:bg-white/[0.035] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600 sm:p-10 ${role.accent.hover}`}
              >
                <div
                  aria-hidden
                  className={`pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 ${role.accent.glow}`}
                />

                <div className="relative flex items-start justify-between">
                  <span className={role.accent.icon}>{role.icon}</span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/40">{role.tag}</span>
                </div>

                <h3 className="relative mt-10 font-display text-4xl font-semibold uppercase tracking-[0.02em] text-bone sm:text-5xl">
                  {role.title}
                </h3>
                <p className="relative mt-4 text-lg text-white/65">{role.lead}</p>

                <dl className="relative mt-10 grid gap-6 border-t border-white/10 pt-6 sm:grid-cols-2">
                  <div className="space-y-1">
                    <dt className="font-mono text-[11px] uppercase tracking-[0.25em] text-white/40">Obiectiv</dt>
                    <dd className="text-white/85">{role.objective}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="font-mono text-[11px] uppercase tracking-[0.25em] text-white/40">Risc</dt>
                    <dd className="text-white/85">{role.risk}</dd>
                  </div>
                </dl>

                {/* mt-auto: butoanele raman aliniate jos, oricat text ar avea cardul */}
                <div className="relative mt-auto pt-10">
                  <span
                    className={`flex items-center justify-between gap-4 px-6 py-4 font-mono text-xs font-bold uppercase tracking-[0.3em] transition-colors duration-300 ${role.accent.cta}`}
                  >
                    {role.cta}
                    <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
                      →
                    </span>
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
