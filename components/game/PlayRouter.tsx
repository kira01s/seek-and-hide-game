"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Logo from "@/components/landing/Logo";
import { loadMap } from "./level/level";
import { MAPS } from "./level/maps";

// three.js e greu: se incarca doar cand chiar intri in joc
function Loading() {
  return (
    <p className="flex h-full items-center justify-center font-mono text-xs uppercase tracking-[0.35em] text-white/40">
      Se deschide ușa…
    </p>
  );
}

const SeekGame = dynamic(() => import("./seek/SeekGame"), { ssr: false, loading: Loading });
const HideGame = dynamic(() => import("./hide/HideGame"), { ssr: false, loading: Loading });

const link =
  "inline-flex items-center justify-center gap-3 px-8 py-4 font-mono text-xs font-bold uppercase tracking-[0.3em] transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600";

function Shell({
  label,
  title,
  lead,
  wide = false,
  children,
}: {
  label: string;
  title: string;
  lead: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-4 py-12 sm:px-6">
      <div className={`w-full space-y-10 ${wide ? "max-w-5xl" : "max-w-lg"}`}>
        <Link href="/" aria-label="Seek & Hide — acasă" className="text-sm">
          <Logo />
        </Link>
        <div className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.35em] text-red-500/80">{label}</p>
          <h1 className="font-display text-4xl font-semibold uppercase tracking-[0.03em] text-bone sm:text-5xl">{title}</h1>
          <p className="max-w-lg leading-relaxed text-white/65">{lead}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

// alegerea locatiei: fiecare are camerele si ascunzatorile ei
function Locations({ role }: { role: string | null }) {
  return (
    <Shell
      label="Dosar 03 / Locația"
      title="Unde jucați?"
      lead="Fiecare loc are camerele lui, ascunzătorile lui și lucruri sub care te poți acoperi."
      wide
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MAPS.map((map, i) => (
          <li key={map.id}>
            <Link
              href={`/play?loc=${map.id}${role ? `&rol=${role}` : ""}`}
              className="group flex h-full flex-col gap-4 border border-white/15 bg-white/[0.02] p-6 transition duration-300 hover:border-red-600/70 hover:bg-red-950/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600"
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.35em] text-white/40">
                {String(i + 1).padStart(2, "0")} · {map.rooms.length} {map.rooms.length === 1 ? "zonă" : "zone"} ·{" "}
                {map.spots.length} ascunzători
              </span>
              <span className="font-display text-2xl uppercase tracking-[0.04em] text-bone group-hover:text-white">{map.name}</span>
              <span className="text-sm leading-relaxed text-white/60">{map.tagline}</span>
              <span className="mt-auto flex flex-wrap gap-2">
                {map.features.map((f) => (
                  <span key={f} className="border border-white/10 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-white/50">
                    {f}
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

export default function PlayRouter() {
  const params = useSearchParams();
  const role = params.get("rol");
  const loc = params.get("loc");

  if (!loc) return <Locations role={role} />;
  // locatia trebuie incarcata inainte sa se deseneze scena (ascunzatorile, peretii, startul)
  const map = loadMap(loc);

  if (role === "seek") return <SeekGame key={map.id} />;
  if (role === "hide") return <HideGame key={map.id} />;

  return (
    <Shell label={`Dosar 03 / ${map.name}`} title="Tu ce ești?" lead="Odată începută runda, nu mai poți schimba.">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href={`/play?loc=${map.id}&rol=seek`} className={`${link} flex-1 bg-bone text-black hover:bg-beam`}>
          Caut
        </Link>
        <Link
          href={`/play?loc=${map.id}&rol=hide`}
          className={`${link} flex-1 bg-bone text-black hover:bg-red-600 hover:text-white`}
        >
          Mă ascund
        </Link>
      </div>
      <Link href="/play" className="inline-block font-mono text-xs uppercase tracking-[0.25em] text-white/45 hover:text-white">
        ← Altă locație
      </Link>
    </Shell>
  );
}
