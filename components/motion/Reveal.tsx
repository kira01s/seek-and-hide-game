"use client";
import * as m from "motion/react-m";

type RevealProps = {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  // rise: urca din ceata (text, carduri); curtain: imaginea se descopera de sus in jos si se apropie incet, ca la film
  variant?: "rise" | "curtain";
};

const EASE = [0.22, 1, 0.36, 1] as const;

// apare o singura data, cand intra in ecran
export default function Reveal({ children, delay = 0, className, variant = "rise" }: RevealProps) {
  // cortina e pe un element din interior: Chrome nu socoteste "in ecran" un element taiat complet de clip-path,
  // asa ca vizibilitatea o masuram pe invelisul de afara, care nu e taiat niciodata
  if (variant === "curtain")
    return (
      <m.div className={className} initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.2 }}>
        <m.div
          className="h-full w-full overflow-hidden"
          variants={{ hidden: { clipPath: "inset(0 0 100% 0)" }, shown: { clipPath: "inset(0 0 0% 0)" } }}
          transition={{ duration: 1.1, delay, ease: EASE }}
        >
          <m.div
            className="h-full w-full"
            variants={{ hidden: { scale: 1.18, filter: "brightness(0.3)" }, shown: { scale: 1, filter: "brightness(1)" } }}
            transition={{ duration: 1.8, delay, ease: EASE }}
          >
            {children}
          </m.div>
        </m.div>
      </m.div>
    );
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 28, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </m.div>
  );
}
