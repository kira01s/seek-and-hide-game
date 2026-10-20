"use client";
import * as m from "motion/react-m";

type RevealProps = {
  children: React.ReactNode;
  delay?: number;
  className?: string;
};

// apare o singura data, cand intra in ecran
export default function Reveal({ children, delay = 0, className }: RevealProps) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </m.div>
  );
}
