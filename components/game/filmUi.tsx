"use client";
// subtitrarile filmelor: galbene, pe fundal negru, jos; cine vorbeste apare inaintea replicii
import { useT } from "@/lib/i18n/client";
import { useEffect, useRef } from "react";
import type { ChatLine, Sub } from "./film";

// replica, cu [cuvintele cheie] evidentiate
export function Line({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\[[^\]]+\])/).map((part, i) =>
        part.startsWith("[") ? (
          <mark
            key={i}
            className="bg-[#ffcc33] px-1.5 text-black [box-decoration-break:clone]"
          >
            {part.slice(1, -1)}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function Subtitle({ sub, text }: { sub: Sub; text: string }) {
  return (
    // dialogul (cineva vorbeste): alb, "Nume: “replica”"; naratorul ramane galben
    <p className={`intro-sub text-lg font-semibold leading-[1.9] sm:text-2xl sm:leading-[1.8] ${sub.who ? "text-white" : "text-[#ffd84d]"}`}>
      <span className="bg-black/75 px-3 py-1 [box-decoration-break:clone]">
        {sub.who ? (
          <>
            <span className="mr-1.5 font-bold">{sub.who}:</span>“<Line text={text} />”
          </>
        ) : (
          <Line text={text} />
        )}
      </span>
    </p>
  );
}

// ---- cadrele fara harta, peste negru ----

const MISSING = [
  { name: "Thomas “Tommy” Reed", age: 9 },
  { name: "Lucy Bell", age: 8 },
  { name: "Danny Ortiz", age: 10 },
];

// afisul de pe stalpii din Harlow, dupa noaptea aceea: hartie ingalbenita, lipita stramb
export function MissingCard() {
  const t = useT();
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center bg-black px-6">
      {/* strambatura pe parinte: animatia de aparitie ii reseteaza transformarea */}
      <div className="w-full max-w-xl -rotate-2">
        <div className="intro-card relative w-full bg-[#e9e0c9] px-6 py-7 text-center text-[#1d1a15] shadow-[0_30px_80px_rgba(0,0,0,0.8)] sm:px-10 sm:py-9">
          {/* banda adeziva si urmele de pe hartie */}
          <span
            aria-hidden
            className="absolute -top-3 left-1/2 h-6 w-28 -translate-x-1/2 rotate-2 bg-[#d8cfae]/80"
          />
          <span
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,transparent_40%,rgba(120,90,40,0.25)_100%)]"
          />
          <p className="relative font-display text-5xl font-bold uppercase tracking-[0.12em] text-[#8f1d14] sm:text-6xl">
            {t({ en: "Missing", ro: "Dispăruți" })}
          </p>
          <p className="relative mt-2 font-mono text-[10px] uppercase tracking-[0.3em] text-[#1d1a15]/70 sm:text-xs">
            Harlow, PA · October 1987
          </p>
          <ul className="relative mt-6 grid grid-cols-3 gap-3 sm:gap-5">
            {MISSING.map((m, i) => (
              <li
                key={m.name}
                className="intro-line space-y-2"
                style={{ animationDelay: `${0.5 + i * 0.35}s` }}
              >
                {/* locul pozei: o silueta, ca pe afisele vechi, fotocopiate */}
                <div
                  aria-hidden
                  className="mx-auto grid aspect-[3/4] w-full place-items-end overflow-hidden bg-[#2a2620]"
                >
                  <svg
                    viewBox="0 0 30 40"
                    className="h-4/5 w-4/5 text-[#5a5244]"
                    fill="currentColor"
                  >
                    <circle cx="15" cy="13" r="7" />
                    <path d="M2 40c0-9 6-14 13-14s13 5 13 14z" />
                  </svg>
                </div>
                <p className="text-xs font-semibold leading-tight sm:text-sm">
                  {m.name}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#1d1a15]/70">
                  {t({ en: `Age ${m.age}`, ro: `${m.age} ani` })}
                </p>
              </li>
            ))}
          </ul>
          <p
            className="intro-line relative mt-6 text-sm leading-relaxed sm:text-base"
            style={{ animationDelay: "1.8s" }}
          >
            {t({
              en: "Last seen at the Whitmore house on Elm Street.",
              ro: "Văzuți ultima dată la casa Whitmore, pe Elm Street.",
            })}
          </p>
        </div>
      </div>
    </div>
  );
}

// titlul de la final: numele jocului apare din intuneric, ca un felinar care se aprinde
export function TitleCard() {
  const t = useT();
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] flex flex-col items-center justify-center gap-5 bg-black px-6 text-center">
      <div
        aria-hidden
        className="intro-glow absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,179,71,0.16),transparent_65%)]"
      />
      <p className="intro-line relative font-display text-6xl font-bold uppercase tracking-[0.1em] text-bone sm:text-8xl">
        Seek<span className="text-red-600">&amp;</span>Hide
      </p>
      <p
        className="intro-line relative font-mono text-xs uppercase tracking-[0.4em] text-[#ffb347]/90 sm:text-sm"
        style={{ animationDelay: "0.9s" }}
      >
        {t({
          en: "Tonight, it’s your turn.",
          ro: "În noaptea asta, e rândul tău.",
        })}
      </p>
    </div>
  );
}

// ---- stilurile filmelor de capitol ----

// caseta video: dungi orizontale, o banda care urca, PLAY in colt, data si ora (ticaie odata cu filmul)
export function VhsOverlay({ stampRef, noise }: { stampRef: React.RefObject<HTMLSpanElement | null>; noise: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[6] overflow-hidden">
      <div className="vhs-lines absolute inset-0" />
      <div className="vhs-band absolute inset-x-0 h-[9%]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(10,0,30,0.55)_100%)] mix-blend-multiply" />
      <p className="vhs-text absolute left-[6%] top-[15vh] font-mono text-xl font-bold tracking-[0.12em] text-white sm:text-3xl">PLAY ►</p>
      <p className="vhs-text absolute bottom-[calc(11vh+5.5rem)] right-[6%] text-right font-mono text-lg font-bold tracking-[0.1em] text-white sm:text-2xl">
        <span ref={stampRef} />
      </p>
      {noise && <VhsNoise />}
    </div>
  );
}

// banda s-a stricat: purici, din ce in ce mai multi
function VhsNoise() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    c.width = 160;
    c.height = 100;
    const img = g.createImageData(c.width, c.height);
    let raf = 0;
    const draw = () => {
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={canvas} className="vhs-noise absolute inset-0 h-full w-full [image-rendering:pixelated]" />;
}

// ecranul telefonului: grupul, mesajele care apar pe rand (ale tale in dreapta)
export function PhoneChat({ title, lines, shown }: { title: string; lines: ChatLine[]; shown: number }) {
  const t = useT();
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center bg-black px-6">
      <div className="intro-card flex h-[62vh] w-full max-w-[22rem] flex-col overflow-hidden rounded-[2.2rem] border-[6px] border-[#1c1c1e] bg-[#0b0b0d] shadow-[0_30px_90px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between px-6 pb-2 pt-3 font-sans text-[11px] font-semibold text-white/80">
          <span>11:47</span>
          <span className="h-4 w-16 rounded-full bg-black" />
          <span>▮▮▮ 12%</span>
        </div>
        <div className="border-b border-white/10 px-5 pb-3 text-center font-sans">
          <p className="text-sm font-semibold text-white">{title}</p>
          <p className="text-[11px] text-white/45">{t({ en: "3 people", ro: "3 persoane" })}</p>
        </div>
        <div className="flex flex-1 flex-col justify-end gap-2 px-4 pb-5 font-sans">
          {lines.slice(0, shown).map((l, i) => (
            <div key={i} className={`intro-line flex flex-col ${l.me ? "items-end" : "items-start"}`}>
              {!l.me && <span className="mb-0.5 ml-3 text-[10px] text-white/45">{l.who}</span>}
              <span className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-[15px] leading-snug ${l.me ? "rounded-br-md bg-[#0a84ff] text-white" : "rounded-bl-md bg-[#2c2c2e] text-white"}`}>
                {t(l.text)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// notificarea de sus, peste imagine
export function PhoneNotice({ from, text }: { from: string; text: string }) {
  return (
    <div className="intro-line pointer-events-none absolute left-1/2 top-[calc(11vh+1rem)] z-[6] w-[min(92vw,24rem)] -translate-x-1/2 rounded-2xl bg-[#2c2c2e]/90 px-4 py-3 font-sans text-white shadow-[0_10px_40px_rgba(0,0,0,0.7)] backdrop-blur">
      <p className="flex justify-between text-[11px] text-white/55">
        <span className="font-semibold uppercase tracking-wide">Messages</span>
        <span>now</span>
      </p>
      <p className="mt-1 text-sm font-semibold">{from}</p>
      <p className="text-[15px]">{text}</p>
    </div>
  );
}

// registrul de rezervari, de aproape: hartie ingalbenita, scris de mana
export function LedgerPage({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center bg-black/70 px-6">
      <div className="intro-card w-full max-w-lg -rotate-1 bg-[#ece2c8] px-7 py-6 text-[#2a2118] shadow-[0_30px_80px_rgba(0,0,0,0.85)] sm:px-10">
        <p className="border-b-2 border-[#9a3a2a]/60 pb-2 text-center font-mono text-xs font-bold uppercase tracking-[0.35em] text-[#7a2a1a]">{title}</p>
        <ul className="mt-3 space-y-1.5 font-serif text-base italic sm:text-lg">
          {lines.map((l, i) => (
            <li
              key={i}
              className={`intro-line border-b border-[#2a2118]/15 pb-1 ${i === lines.length - 1 ? "font-bold not-italic text-[#8a1a10]" : ""}`}
              style={{ animationDelay: `${0.25 + i * 0.35}s` }}
            >
              {l}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
