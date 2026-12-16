"use client";
// detectorul de miscare (ca la Alien: Isolation): cat il tii (R), vezi un punct unde se misca Paznicul,
// dar restul ecranului se incetoseaza; daca sta pe loc, nu apare
import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/client";

// scris de lumea jocului la fiecare cadru, citit de ecran
export const tracker = { active: false, px: 0, pz: 0, yaw: 0, sx: 0, sz: 0, moving: false };

// pana unde vede detectorul
export const TRACKER_RANGE = 16;

export function MotionTracker() {
  const t = useT();
  const [view, setView] = useState({ active: false, x: 0, y: 0, on: false, d: 0 });

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 66) return;
      last = now;
      const dx = tracker.sx - tracker.px;
      const dz = tracker.sz - tracker.pz;
      const d = Math.hypot(dx, dz);
      // in coordonatele privirii tale: sus pe radar = in fata ta
      const right = dx * Math.cos(tracker.yaw) - dz * Math.sin(tracker.yaw);
      const ahead = -dx * Math.sin(tracker.yaw) - dz * Math.cos(tracker.yaw);
      setView({ active: tracker.active, x: right / TRACKER_RANGE, y: -ahead / TRACKER_RANGE, on: tracker.moving && d < TRACKER_RANGE, d });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!view.active) return null;
  return (
    <>
      {/* restul lumii se incetoseaza: vezi detectorul, nu camera */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-[6] backdrop-blur-[6px]" />
      <div className="pointer-events-none absolute bottom-24 left-1/2 z-[7] -translate-x-1/2 md:bottom-28">
        <div className="relative h-44 w-44 overflow-hidden rounded-full border-2 border-[#6fe0a0]/50 bg-[#03140a]/85 shadow-[0_0_40px_rgba(80,220,140,0.25)]">
          {/* cercuri de distanta si conul privirii */}
          {[0.33, 0.66].map((r) => (
            <div
              key={r}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#6fe0a0]/20"
              style={{ width: `${r * 100}%`, height: `${r * 100}%` }}
            />
          ))}
          <div className="absolute left-1/2 top-0 h-1/2 w-px -translate-x-1/2 bg-[#6fe0a0]/25" />
          <div className="tracker-sweep absolute inset-0 rounded-full" />
          <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 bg-[#6fe0a0]" />
          {view.on && (
            <span
              className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-[#9fffc4]"
              style={{ left: `${50 + view.x * 50}%`, top: `${50 + view.y * 50}%` }}
            />
          )}
        </div>
        <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-[0.25em] text-[#6fe0a0]/80">
          {view.on ? `${t({ en: "Movement", ro: "Mișcare" })} · ${Math.round(view.d)} m` : t({ en: "Nothing is moving", ro: "Nimic nu se mișcă" })}
        </p>
      </div>
    </>
  );
}
