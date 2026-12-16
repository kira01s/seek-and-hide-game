"use client";
// imaginea se misca putin mai incet decat pagina cand derulezi: da adancime fara sa distraga
import { useRef } from "react";
import * as m from "motion/react-m";
import { useReducedMotion, useScroll, useTransform } from "motion/react";

export default function Parallax({ children, className, amount = 60 }: { children: React.ReactNode; className?: string; amount?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [-amount / 2, amount / 2]);
  return (
    <div ref={ref} className={`overflow-hidden ${className ?? ""}`}>
      <m.div style={{ y, scale: 1.12 }} className="h-full w-full">
        {children}
      </m.div>
    </div>
  );
}
