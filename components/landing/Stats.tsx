const stats = [
  { value: "60", unit: "sec", label: "până să te găsească" },
  { value: "1", unit: "lanternă", label: "și o singură baterie" },
  { value: "2", unit: "roluri", label: "cauți sau te ascunzi" },
  { value: "1", unit: "casă", label: "și nicio ieșire" },
];

export default function Stats() {
  return (
    <section aria-label="Pe scurt" className="border-y border-white/10 bg-white/[0.015]">
      <dl className="mx-auto grid max-w-6xl grid-cols-2 md:grid-cols-4">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className={`flex flex-col gap-2 px-6 py-10 sm:py-12 ${i > 0 ? "md:border-l md:border-white/10" : ""} ${
              i % 2 === 1 ? "border-l border-white/10 md:border-l" : ""
            } ${i > 1 ? "border-t border-white/10 md:border-t-0" : ""}`}
          >
            <dt className="order-2 font-mono text-[11px] uppercase tracking-[0.25em] text-white/45">{stat.label}</dt>
            <dd className="order-1 flex items-baseline gap-2">
              <span className="font-display text-5xl font-semibold text-bone sm:text-6xl">{stat.value}</span>
              {stat.unit && (
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-beam/80">{stat.unit}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
