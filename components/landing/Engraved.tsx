"use client";
import * as m from "motion/react-m";

// un rand scrijelit pe manerul de alama: apare de la stanga la dreapta, ca si cum l-ar zgaria cineva acum.
// Cine urmareste daca e pe ecran e parintele: randul, cat e decupat de tot, nu "se vede" pentru browser
export default function Engraved({ children, delay = 0, ember = false }: { children: React.ReactNode; delay?: number; ember?: boolean }) {
  return (
    <m.div initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.6 }}>
      <m.p
        className={`font-display text-2xl font-semibold uppercase leading-tight tracking-[0.06em] sm:text-4xl ${
          ember ? "ember text-[#ff6a3d]" : "text-[#3a2a14] [text-shadow:0_1px_0_rgba(255,236,190,0.55),0_-1px_0_rgba(0,0,0,0.45)]"
        }`}
        variants={{
          hidden: { clipPath: "inset(0 100% 0 0)" },
          shown: { clipPath: "inset(0 0% 0 0)", transition: { duration: 1.3, delay, ease: [0.45, 0, 0.55, 1] } },
        }}
      >
        {children}
      </m.p>
    </m.div>
  );
}
