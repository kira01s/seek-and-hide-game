import { getT } from "@/lib/i18n/server";

const stats = [
  { value: "5", unit: { en: "locations", ro: "locații" }, label: { en: "each with its own rules", ro: "fiecare cu regulile ei" } },
  { value: "74", unit: { en: "hiding spots", ro: "ascunzători" }, label: { en: "from closets to the swimming pool", ro: "de la dulap la piscină" } },
  { value: "1", unit: { en: "vs 3", ro: "contra 3" }, label: { en: "one hunts, three hide", ro: "unul caută, trei se ascund" } },
  { value: "3", unit: { en: "Watchmen", ro: "Paznici" }, label: { en: "each one hunts differently", ro: "fiecare vânează altfel" } },
];

export default async function Stats() {
  const t = await getT();
  return (
    <section aria-label={t({ en: "By the numbers", ro: "Pe scurt" })} className="border-y border-white/10 bg-white/[0.015]">
      <dl className="mx-auto grid max-w-6xl grid-cols-2 md:grid-cols-4">
        {stats.map((stat, i) => (
          <div
            key={stat.value + i}
            className={`flex flex-col gap-2 px-6 py-10 sm:py-12 ${i > 0 ? "md:border-l md:border-white/10" : ""} ${
              i % 2 === 1 ? "border-l border-white/10 md:border-l" : ""
            } ${i > 1 ? "border-t border-white/10 md:border-t-0" : ""}`}
          >
            <dt className="order-2 font-mono text-[11px] uppercase tracking-[0.25em] text-white/45">{t(stat.label)}</dt>
            <dd className="order-1 flex items-baseline gap-2">
              <span className="font-display text-5xl font-semibold text-bone sm:text-6xl">{stat.value}</span>
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-beam/80">{t(stat.unit)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
