import FileLabel from "./FileLabel";

type RoleBriefProps = {
  id?: string;
  code: string;
  title: string;
  lead: string;
  facts: { label: string; value: string }[];
  accent?: "beam" | "red";
  // true = elementul vizual in stanga, textul in dreapta
  reverse?: boolean;
  // true = fundal rosu (ex: cand expira timerul de la Hide)
  alarm?: boolean;
  // elementul vizual al rolului (bateria, timerul)
  children?: React.ReactNode;
};

export default function RoleBrief({
  id,
  code,
  title,
  lead,
  facts,
  accent = "beam",
  reverse = false,
  alarm = false,
  children,
}: RoleBriefProps) {
  return (
    <section
      id={id}
      data-alarm={alarm || undefined}
      className="group relative overflow-hidden border-t border-white/10 px-6 py-28 transition-colors duration-700 data-[alarm]:bg-red-800 sm:py-36"
    >
      {/* cuvantul mare din fundal */}
      <span
        aria-hidden
        className={`pointer-events-none absolute top-10 select-none font-display text-[38vw] font-bold uppercase leading-none text-white/[0.03] md:text-[20rem] ${
          reverse ? "-left-6" : "-right-6"
        }`}
      >
        {title}
      </span>

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-2 md:gap-20">
        <div className={`space-y-8 ${reverse ? "md:order-2" : ""}`}>
          <div className="space-y-5">
            <FileLabel>{code}</FileLabel>
            <h2 className="font-display text-7xl font-bold uppercase leading-none tracking-[0.03em] text-bone sm:text-8xl">
              {title}
            </h2>
            <span
              aria-hidden
              className={`block h-1 w-16 ${accent === "beam" ? "bg-beam shadow-[0_0_20px_#ffd98a]" : "bg-red-600 shadow-[0_0_20px_#dc2626]"} group-data-[alarm]:bg-white group-data-[alarm]:shadow-none`}
            />
            <p className="max-w-md text-lg leading-relaxed text-white/70 group-data-[alarm]:text-white/90">{lead}</p>
          </div>

          <dl className="divide-y divide-white/10 border-y border-white/10 group-data-[alarm]:divide-white/25 group-data-[alarm]:border-white/25">
            {facts.map((fact) => (
              <div key={fact.label} className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-6">
                <dt className="font-mono text-[11px] uppercase tracking-[0.25em] text-white/40 group-data-[alarm]:text-white/60">
                  {fact.label}
                </dt>
                <dd className="text-white/85 group-data-[alarm]:text-white">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {children && <div className={reverse ? "md:order-1" : ""}>{children}</div>}
      </div>
    </section>
  );
}
