"use client";
// un clip din joc, nu din film: Paznicul cu lanterna pe hol, dulapul din dormitor, cine era inauntru
// fara sunet, in bucla; porneste doar cand ajungi la el (si deloc, pentru cine a cerut mai putina miscare)
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";

// member: cine e logat primeste un indemn din joc, nu "gratis"
export default function Gameplay({ member = false }: { member?: boolean }) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = window.setTimeout(() => setStill(true), 0);
      return () => window.clearTimeout(id);
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void v.play().catch(() => {}) : v.pause()), { threshold: 0.4 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <section aria-label={t({ en: "Gameplay", ro: "Din joc" })} className="border-t border-white/10 px-6 py-16 sm:py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[1.4fr_1fr]">
        <div className="relative overflow-hidden border border-white/10">
          <video
            ref={video}
            src="/site/gameplay-seek.webm"
            poster="/site/gameplay-seek.jpg"
            muted
            loop
            playsInline
            preload="none"
            controls={still}
            aria-label={t({ en: "Gameplay: the Watchman searches the bedroom wardrobe", ro: "Din joc: Paznicul verifică dulapul din dormitor" })}
            className="aspect-video w-full object-cover"
          />
          <span className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-white/70">
            <span className="rec-dot h-2 w-2 rounded-full bg-red-600" />
            {t({ en: "Real gameplay", ro: "Din joc" })}
          </span>
        </div>
        <div className="space-y-5">
          <p className="font-mono text-xs uppercase tracking-[0.35em] text-red-500/80">{t({ en: "As the Watchman", ro: "Ca Paznic" })}</p>
          <h2 className="font-display text-3xl font-semibold uppercase tracking-[0.03em] text-bone sm:text-4xl">
            {t({ en: "Every closet looks empty", ro: "Toate dulapurile par goale" })}
          </h2>
          <p className="leading-relaxed text-white/65">
            {t({
              en: "Count to twenty with your eyes shut, then go looking. Your lantern is the only thing that gives them away: a breath, a twitch, a creak from inside. Open the wrong door and your light gets weaker.",
              ro: "Numeri până la douăzeci cu ochii închiși, apoi pleci să-i cauți. Doar lanterna îi trădează: o respirație, o mișcare, un scârțâit dinăuntru. Deschizi ușa greșită și lumina ta slăbește.",
            })}
          </p>
          <Link href="/play" className="inline-block bg-bone px-6 py-3 font-mono text-xs font-bold uppercase tracking-[0.25em] text-black transition hover:bg-red-600 hover:text-white">
            {member ? t({ en: "Take the lantern →", ro: "Ia felinarul →" }) : t({ en: "Play free", ro: "Joacă gratis" })}
          </Link>
        </div>
      </div>
    </section>
  );
}
