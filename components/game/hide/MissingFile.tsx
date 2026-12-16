"use client";
// te-a gasit: inainte de rezultat, dosarul tau. Un dosar de carton, cu numele tau pe eticheta si "MISSING" stampilat
// peste: unde ai fost vazut ultima data, cine a scapat si ce a spus, daca a sunat cineva la politie,
// si ultimul cadru gasit pe camera ta (daca ai filmat ceva). Se inchide cu un buton (sau Enter / Esc)
import { useEffect, useMemo, useState } from "react";
import { useT } from "@/lib/i18n/client";
import { currentUsername } from "@/lib/auth/account";
import { level, spotById } from "../level/level";
import { useProgressStore } from "../progress";
import { chapterFor } from "../story";
import { caseNumber, placeWords } from "./police";
import { useHideStore } from "./store";
import { myKey } from "@/lib/auth/keys";

// ce spun cei care au scapat (unul, ales dupa nume: acelasi dosar spune mereu acelasi lucru)
const STATEMENTS = [
  { en: "We were all holding our breath. Then one of us stopped.", ro: "Ne țineam toți respirația. Apoi unul dintre noi s-a oprit." },
  { en: "The light stopped moving for a long time. When it moved again, we were one less.", ro: "Lumina a stat pe loc mult timp. Când s-a mișcat din nou, eram cu unul mai puțini." },
  { en: "No scream. Just the lantern, very close, and then nothing.", ro: "Niciun țipăt. Doar felinarul, foarte aproape, și apoi nimic." },
  { en: "Someone said our names, one by one. Not all of them.", ro: "Cineva ne-a spus numele, pe rând. Nu pe toate." },
];

function hash(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

export default function MissingFile({ onDone }: { onDone: () => void }) {
  const t = useT();
  const account = useProgressStore((s) => s.account);
  const [username, setUsername] = useState<string | null>(null);
  useEffect(() => {
    if (account) void currentUsername().then(setUsername);
  }, [account]);
  // tot ce trebuie, citit o data: runda s-a terminat, nu se mai schimba nimic
  const g = useMemo(() => useHideStore.getState(), []);
  const me = g.players.find((p) => p.you);
  // numele tau: al contului; fara cont, numele de la camera cu prietenii (acelasi pe care il vad ei); altfel "Player"
  const typed = useMemo(() => {
    try {
      return window.localStorage.getItem(myKey("seek-and-hide:name"))?.trim() || null;
    } catch {
      return null;
    }
  }, []);
  const name = username ?? typed ?? t({ en: "Player", ro: "Jucător" });
  const map = level.map;
  const place = chapterFor(map.id).place;
  const where = me?.spot ? t(spotById(me.spot).label) : g.room || t({ en: "in the open", ro: "la vedere" });
  const others = g.players.filter((p) => !p.you);
  const out = others.filter((p) => !p.caught);
  const gone = others.filter((p) => p.caught);
  const caseNo = caseNumber(`${map.id}:missing:${name}`);
  const date = t({
    en: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    ro: new Date().toLocaleDateString("ro-RO", { day: "numeric", month: "short", year: "numeric" }),
  });
  const statement = STATEMENTS[hash(name + map.id) % STATEMENTS.length];
  // "in casa mea" e cum spui tu; in dosar e "in casa"
  const inside = map.id === "acasa" ? { en: "in the house", ro: "în casă" } : placeWords(map.id).inside;
  const police = g.rescueScene?.taken
    ? t({ en: "Called by the missing person. Officers arrived too late.", ro: "Sunată chiar de persoana dispărută. Polițiștii au ajuns prea târziu." })
    : g.policeCall
      ? t({ en: "Called. The car was still on its way when the line went quiet.", ro: "Sunată. Mașina era încă pe drum când linia a amuțit." })
      : t({ en: `Never called. The old phone ${inside.en} was never used.`, ro: `Nesunată. Telefonul vechi ${inside.ro} n-a fost folosit.` });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Enter" || e.code === "Escape" || e.code === "Space") {
        e.preventDefault();
        onDone();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone]);

  const rows: [string, string][] = [
    [t({ en: "Name", ro: "Nume" }), name],
    [t({ en: "Last seen", ro: "Văzut ultima dată" }), `${where} · ${t(map.name)}`],
    [t({ en: "Place", ro: "Locul" }), place],
    [t({ en: "Date", ro: "Data" }), t({ en: `${date}, at night`, ro: `${date}, noaptea` })],
    [
      t({ en: "Reported by", ro: "Raportat de" }),
      out.length ? out.map((p) => p.name).join(", ") : t({ en: "Nobody. Nobody else got out.", ro: "Nimeni. N-a mai scăpat nimeni." }),
    ],
    [t({ en: "Also missing", ro: "Dispăruți tot atunci" }), gone.length ? gone.map((p) => p.name).join(", ") : t({ en: "None", ro: "Niciunul" })],
    [t({ en: "Police", ro: "Poliția" }), police],
    [t({ en: "Suspect", ro: "Suspect" }), t({ en: "Carries an old brass lantern. Never located.", ro: "Poartă un felinar vechi de alamă. Negăsit niciodată." })],
  ];

  return (
    <div className="absolute inset-0 z-[45] flex overflow-y-auto bg-black/85 px-4 py-10" role="dialog" aria-modal aria-label={t({ en: `Missing person file: ${name}`, ro: `Dosar de persoană dispărută: ${name}` })}>
      <div className="intro-card relative m-auto w-full max-w-2xl rotate-[-1deg]">
        {/* eticheta dosarului: numele tau, scris de mana, si ce s-a intamplat */}
        <div className="ml-6 inline-block rounded-t-md bg-[#c9ad78] px-5 pb-1.5 pt-2 font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#3a2a14] sm:text-xs">
          {name} · {t({ en: "Missing", ro: "Dispărut" })}
        </div>
        <div className="relative rounded-md rounded-tl-none bg-[#c9ad78] p-3 shadow-[0_30px_90px_rgba(0,0,0,0.9)] sm:p-4">
          <div className="relative overflow-hidden bg-[#efe6cf] px-5 py-6 text-[#2a2118] sm:px-8 sm:py-7">
            <span aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_10%,transparent_45%,rgba(120,90,40,0.22)_100%)]" />
            <div className="relative flex items-baseline justify-between gap-4 border-b-2 border-[#8a1a10]/60 pb-2">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.3em] text-[#7a2a1a] sm:text-xs">
                {t({ en: "Missing person", ro: "Persoană dispărută" })}
              </p>
              <p className="font-mono text-[11px] tracking-[0.15em] text-[#2a2118]/70">#{caseNo}</p>
            </div>
            <div className="relative mt-5 grid gap-5 sm:grid-cols-[9rem_1fr]">
              {/* poza: ultimul cadru de pe camera ta, sau o silueta */}
              <figure className="space-y-1.5">
                <div className="relative mx-auto aspect-[3/4] w-32 overflow-hidden bg-[#2a2620] shadow-md sm:w-full">
                  {g.clip ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={g.clip} alt="" className="h-full w-full object-cover grayscale contrast-125" />
                  ) : (
                    <svg viewBox="0 0 30 40" className="absolute inset-x-[10%] bottom-0 h-4/5 w-4/5 text-[#5a5244]" fill="currentColor" aria-hidden>
                      <circle cx="15" cy="13" r="7" />
                      <path d="M2 40c0-9 6-14 13-14s13 5 13 14z" />
                    </svg>
                  )}
                  <span aria-hidden className="absolute -top-1 left-3 h-6 w-2.5 rounded-sm border-2 border-[#8a8a8a]" />
                  {/* stampila, batuta stramb peste poza */}
                  <span aria-hidden className="stamp-in pointer-events-none absolute left-1/2 top-1/2 -ml-[3.6rem] -mt-5 w-[7.2rem] rotate-[-14deg] border-[3px] border-[#c4180d] bg-[#efe6cf]/10 py-0.5 text-center font-display text-2xl font-bold uppercase tracking-[0.1em] text-[#d01a0e]">
                    {t({ en: "Missing", ro: "Dispărut" })}
                  </span>
                </div>
                <figcaption className="text-center font-mono text-[9px] uppercase tracking-[0.15em] text-[#2a2118]/60">
                  {g.clip ? t({ en: "Last frame on their camera", ro: "Ultimul cadru de pe camera lor" }) : t({ en: "No photo on file", ro: "Fără fotografie" })}
                </figcaption>
              </figure>
              <dl className="space-y-1.5 text-sm sm:text-[15px]">
                {rows.map(([k, v], i) => (
                  <div key={k} className="intro-line grid grid-cols-[7.5rem_1fr] gap-2 border-b border-[#2a2118]/15 pb-1" style={{ animationDelay: `${0.3 + i * 0.18}s` }}>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#2a2118]/60 sm:text-[11px]">{k}</dt>
                    <dd className="font-serif">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            {out.length > 0 && (
              <blockquote className="intro-line relative mt-5 border-l-2 border-[#8a1a10]/50 pl-4 font-serif text-[15px] italic leading-relaxed" style={{ animationDelay: "2s" }}>
                “{t(statement)}”
                <span className="mt-1 block font-mono text-[10px] not-italic uppercase tracking-[0.2em] text-[#2a2118]/60">— {out[0].name}</span>
              </blockquote>
            )}
            <p className="intro-line relative mt-5 font-mono text-xs font-bold uppercase tracking-[0.25em] text-[#8a1a10]" style={{ animationDelay: "2.3s" }}>
              {t({ en: "Status: missing · search suspended", ro: "Status: dispărut · căutări suspendate" })}
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-center">
          <button type="button" autoFocus onClick={onDone} className="border border-white/30 px-6 py-2.5 font-mono text-xs uppercase tracking-[0.3em] text-white/85 hover:border-white hover:text-white">
            {t({ en: "Close the file", ro: "Închide dosarul" })} →
          </button>
        </div>
      </div>
    </div>
  );
}
