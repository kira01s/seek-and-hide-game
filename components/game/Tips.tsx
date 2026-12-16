"use client";
// ecranul de incarcare: un sfat util cat se deschide usa
import { useEffect, useState } from "react";

const TIPS = [
  "Crouch (C) to move quietly. Running leaves footprints he can follow.",
  "Hear him close? Hold Space to hold your breath.",
  "Throw a bottle (V) to send him the other way.",
  "Close a door behind you. He can't see through it, but he'll notice it's shut.",
  "Lean around corners with Z and X instead of stepping out.",
  "Every hiding spot has a weakness. Don't use the same one twice.",
  "Your night vision only lasts a minute. Save it.",
  "If a friend gets caged, you have 30 seconds to get them out.",
  "With your mic on, he can hear you. Don't say his name.",
  "Out of breath? Stop running for a few seconds and you'll get it back.",
];

export default function Tips({ label = "Opening the door…" }: { label?: string }) {
  const [i, setI] = useState(() => Math.floor(Math.random() * TIPS.length));
  useEffect(() => {
    const id = window.setInterval(() => setI((n) => (n + 1) % TIPS.length), 4500);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 px-6 text-center">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-white/70" aria-hidden />
      <p className="font-mono text-xs uppercase tracking-[0.35em] text-white/40">{label}</p>
      <p className="max-w-md text-sm leading-relaxed text-white/70" aria-live="polite">
        <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.3em] text-red-500/80">Tip</span>
        {TIPS[i]}
      </p>
    </div>
  );
}
