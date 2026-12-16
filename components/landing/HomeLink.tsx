"use client";
// logoul: de pe alta pagina te duce acasa; daca esti deja pe prima pagina, te urca lin sus de tot
import Link from "next/link";

export default function HomeLink({ children, className, label }: { children: React.ReactNode; className?: string; label: string }) {
  return (
    <Link
      href="/"
      aria-label={label}
      className={className}
      onClick={(e) => {
        if (window.location.pathname !== "/") return;
        e.preventDefault();
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const from = window.scrollY;
        // urcarea o facem noi, cadru cu cadru: "smooth" din browser nu merge peste tot la fel
        if (calm || from < 10) window.scrollTo({ top: 0, behavior: "instant" });
        else {
          const start = performance.now();
          const time = Math.min(900, 300 + from / 8);
          const step = (now: number) => {
            const k = Math.min(1, (now - start) / time);
            const ease = 1 - Math.pow(1 - k, 3);
            window.scrollTo({ top: from * (1 - ease), behavior: "instant" });
            if (k < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
          // plasa de siguranta: daca browserul a sarit cadre (tab in fundal, laptop incet), ajungi sus oricum
          window.setTimeout(() => {
            if (window.scrollY > 2) window.scrollTo({ top: 0, behavior: "instant" });
          }, time + 150);
        }
        // scoate si #sectiunea din adresa, ca la reincarcare sa ramai sus
        if (window.location.hash) window.history.replaceState(null, "", "/");
      }}
    >
      {children}
    </Link>
  );
}
