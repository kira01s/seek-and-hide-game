import Link from "next/link";
import EnterLink from "./EnterLink";
import SectionHeading from "./SectionHeading";

const kept = [
  { title: "Progresul", text: "Capitolele terminate și locul unde te-ai oprit." },
  { title: "Inventarul", text: "Tot ce ai găsit în casă și ai reușit să păstrezi." },
  { title: "Istoricul", text: "Fiecare rundă: cine a căutat, cine s-a ascuns, cine a scăpat." },
];

const fields = [
  { label: "Nume", value: "—" },
  { label: "Rol", value: "Necunoscut" },
  { label: "Văzut ultima dată", value: "Casa de la capătul străzii" },
  { label: "Ora intrării", value: "23:47" },
  { label: "Martori", value: "Niciunul" },
  { label: "Stadiu", value: "Caz deschis" },
];

export default function Dossier() {
  return (
    <section id="dosar" className="scroll-mt-24 border-t border-white/10 px-6 py-28 sm:py-36">
      <div className="mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div className="space-y-10">
          <SectionHeading
            label="Dosar 04 / Personal"
            title="Dosarul tău"
            lead="Tot ce se întâmplă în casă ajunge în dosar. Cu un cont, nicio noapte nu se pierde."
          />

          <ul className="space-y-5">
            {kept.map((item) => (
              <li key={item.title} className="flex gap-4">
                <span aria-hidden className="mt-2 h-px w-6 shrink-0 bg-red-600" />
                <div>
                  <p className="font-display text-xl uppercase tracking-[0.04em] text-bone">{item.title}</p>
                  <p className="text-white/55">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-6">
            <EnterLink href="/signup">Deschide dosarul</EnterLink>
            <Link
              href="/login"
              className="font-mono text-xs uppercase tracking-[0.3em] text-white/55 underline-offset-4 transition hover:text-white hover:underline"
            >
              Am deja cont
            </Link>
          </div>
        </div>

        {/* fisa de hartie */}
        <div className="relative w-full rotate-[1.5deg] bg-[#cfc8b8] bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.25),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(90,60,20,0.18),transparent_55%)] p-8 font-mono text-sm text-[#1a1a1a] shadow-[0_30px_80px_rgba(0,0,0,0.7)] sm:p-12">
          <div className="flex items-baseline justify-between gap-4 border-b-2 border-[#1a1a1a] pb-3">
            <span className="text-xs font-bold uppercase tracking-[0.3em]">Fișă de caz</span>
            <span className="text-xs tracking-[0.2em]">Nr. 0417</span>
          </div>

          <dl className="mt-6 divide-y divide-dashed divide-[#1a1a1a]/30">
            {fields.map((field) => (
              <div key={field.label} className="grid grid-cols-[9rem_1fr] gap-4 py-2.5">
                <dt className="text-xs uppercase tracking-[0.2em] text-[#1a1a1a]/60">
                  {field.label}
                </dt>
                <dd>{field.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-[#1a1a1a]/60">Observații</p>
            <p className="leading-relaxed">
              Subiectul a intrat de bunăvoie. Lanterna era încărcată.{" "}
              <span aria-hidden className="select-none bg-[#1a1a1a] text-transparent">
                ușa din spate era deschisă
              </span>
              <span className="sr-only">[text redactat]</span> Atât știm.
            </p>
          </div>

          {/* stampila */}
          <span
            aria-hidden
            className="absolute right-4 top-24 rotate-[-12deg] border-[3px] border-red-700/75 px-2 py-0.5 text-xs font-black sm:px-3 sm:py-1 sm:text-lg uppercase tracking-[0.25em] text-red-700/75 mix-blend-multiply sm:right-10 sm:top-32"
          >
            Nerezolvat
          </span>
        </div>
      </div>
    </section>
  );
}
