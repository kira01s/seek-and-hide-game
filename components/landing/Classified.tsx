import { getT } from "@/lib/i18n/server";

// anuntul din ziar la care a raspuns Walter Hayes, incercuit cu pixul rosu
export default async function Classified() {
  const t = await getT();
  return (
    <figure className="relative mx-auto w-full max-w-sm -rotate-[1.5deg] bg-[#e9e1cc] px-6 pb-6 pt-5 text-[#2a2620] shadow-[0_30px_60px_rgba(0,0,0,0.6)] [font-family:Georgia,'Times_New_Roman',serif]">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,rgba(120,90,40,0.18),transparent_45%),radial-gradient(circle_at_10%_90%,rgba(120,90,40,0.22),transparent_50%)]" />
      <header className="relative border-b-2 border-double border-[#2a2620]/70 pb-2 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em]">The Harlow Gazette</p>
        <p className="mt-1 flex justify-between text-[10px] uppercase tracking-[0.15em] text-[#2a2620]/70">
          <span>{t({ en: "Classifieds", ro: "Mica publicitate" })}</span>
          <span>{t({ en: "Sept. 14, 1987", ro: "14 sept. 1987" })}</span>
        </p>
      </header>

      <div className="relative mt-4">
        {/* cercul de pix */}
        <div aria-hidden className="pointer-events-none absolute -inset-x-3 -inset-y-2 rotate-[2deg] rounded-[50%] border-2 border-red-700/70" />
        <p className="text-center text-[11px] font-bold uppercase tracking-[0.25em]">{t({ en: "Help wanted", ro: "Angajăm" })}</p>
        <p className="mt-1 text-center text-2xl font-bold uppercase leading-none tracking-wide">{t({ en: "Night Watchman", ro: "Paznic de noapte" })}</p>
        <p className="mt-3 text-[13px] leading-snug">
          {t({
            en: "Whitmore House, 47 Elm Street. Quiet property, no tenants. Hours 10 p.m. to 6 a.m. Walk the halls, keep a light on, and make sure nothing leaves the house. No experience necessary. Your past is not a concern. Must not be afraid of the dark.",
            ro: "Casa Whitmore, Elm Street nr. 47. Proprietate liniștită, fără chiriași. Program 22:00–6:00. Patrulezi pe holuri, ții o lumină aprinsă și ai grijă să nu iasă nimic din casă. Nu e nevoie de experiență. Trecutul tău nu ne interesează. Să nu-ți fie frică de întuneric.",
          })}
        </p>
        <p className="mt-3 text-[13px] font-bold">{t({ en: "$4.25/hr · Lantern provided", ro: "4,25 $/oră · Felinar inclus" })}</p>
        <p className="mt-1 text-[12px] italic">{t({ en: "Apply in person, after dark.", ro: "Prezentarea doar personal, după lăsarea întunericului." })}</p>
      </div>

      <p className="relative mt-5 border-t border-[#2a2620]/30 pt-2 text-[9px] leading-snug text-[#2a2620]/60">
        {t({
          en: "The Whitmore family is not responsible for lost property, lost time, or lost persons.",
          ro: "Familia Whitmore nu răspunde pentru obiecte pierdute, timp pierdut sau persoane pierdute.",
        })}
      </p>
      <figcaption className="sr-only">
        {t({ en: "A 1987 newspaper ad for a night watchman at the Whitmore house", ro: "Anunț din ziar, 1987: se caută paznic de noapte la casa Whitmore" })}
      </figcaption>
    </figure>
  );
}
