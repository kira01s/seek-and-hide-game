"use client";
// titlurile se aprind ca un bec vechi: palpaie de cateva ori, apoi raman aprinse
import * as m from "motion/react-m";
import { useReducedMotion } from "motion/react";

export default function Flicker({ children, className }: { children: React.ReactNode; className?: string }) {
  // cine a cerut mai putina miscare (sau e sensibil la lumini care clipesc): doar un fade linistit
  const calm = useReducedMotion();
  if (calm)
    return (
      <m.span className={className ?? "block"} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
        {children}
      </m.span>
    );
  return (
    <m.span
      className={className ?? "block"}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: [0, 0.9, 0.15, 0.7, 0.05, 1, 0.6, 1] }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 1.3, times: [0, 0.08, 0.16, 0.3, 0.38, 0.55, 0.7, 1], ease: "linear" }}
    >
      {children}
    </m.span>
  );
}
