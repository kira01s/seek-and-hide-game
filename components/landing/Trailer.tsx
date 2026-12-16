"use client";
// trailerul: bucati din filmul de la inceput, cu textul deasupra, sincronizat cu imaginea (ca la un trailer de cinema)
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

// [de la secunda, pana la secunda, textul] — fiecare replica sta pe imaginea ei (vezi scripts/film/trailer.py)
const LINES: [number, number, string][] = [
  [0.4, 2.8, "Walter Hayes collected old things."],
  [3.3, 5.8, "One night, he went looking for one more."],
  [6.4, 9.8, "He found a lantern. A book warned him not to touch it."],
  [10.4, 14.8, "It takes your soul, and only lets go when someone takes your place."],
  [15.4, 18.8, "He touched it anyway. Then it made him count."],
  [19.4, 26.2, "Since 1987, everyone who held it has disappeared."],
  [26.8, 32.2, "Now it needs someone new."],
  [32.8, 36.4, "Ready or not."],
];

// member: cine e logat nu mai are nevoie de "gratis"; trailerul se termina cu "Ready or not.", butonul raspunde
export default function Trailer({ member = false }: { member?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [line, setLine] = useState(-1);
  const [still, setStill] = useState(false);

  useEffect(() => {
    // cine a cerut mai putina miscare: fara redare automata, cu butoanele video
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const v = video.current;
    if (!v) return;
    // React nu pune atributul "muted" in pagina; fara el, browserul nu lasa redarea automata
    v.muted = true;
    v.defaultMuted = true;
    if (reduce) {
      const id = window.setTimeout(() => setStill(true), 0);
      return () => window.clearTimeout(id);
    }
    // porneste doar cand ajungi la el, ca sa nu consume date degeaba
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void v.play().catch(() => {}) : v.pause()), { threshold: 0.3 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  // -1: nicio replica (intre doua imagini, ecranul respira)
  const onTime = () => {
    const t = video.current?.currentTime ?? 0;
    const i = LINES.findIndex(([from, to]) => t >= from && t < to);
    if (i !== line) setLine(i);
  };

  return (
    <section id="trailer" className="relative border-t border-white/10 bg-black px-0 py-0">
      {/* pe telefon, banda lata de cinema ar iesi o fasie subtire: acolo e mai inalta (taiata din laterale) */}
      <div className="relative mx-auto aspect-[4/3] max-h-[80vh] w-full max-w-7xl overflow-hidden sm:aspect-[1280/536]">
        <video
          ref={video}
          src="/film/trailer.mp4"
          poster="/site/loc-casa.jpg"
          muted
          loop
          playsInline
          preload="metadata"
          controls={still}
          onTimeUpdate={onTime}
          aria-label="Seek & Hide trailer"
          className="h-full w-full object-cover"
        />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/10 to-black/40" />
        {!still && line >= 0 && (
          <p
            key={line}
            className="trailer-line pointer-events-none absolute inset-x-6 bottom-[24%] mx-auto max-w-3xl text-center text-base font-medium leading-snug text-white sm:bottom-[22%] sm:text-2xl"
            style={{ animationDuration: `${LINES[line][1] - LINES[line][0]}s` }}
            aria-live="off"
          >
            {LINES[line][2]}
          </p>
        )}
        <div className="absolute inset-x-0 bottom-4 flex justify-center sm:bottom-6">
          <Link href="/play" className="bg-bone px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-black transition hover:bg-red-600 hover:text-white sm:px-6 sm:py-3 sm:text-xs sm:tracking-[0.25em]">
            {member ? "Ready or not →" : "Play free"}
          </Link>
        </div>
      </div>
    </section>
  );
}
