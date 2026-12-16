"use client";
// o scena 3D decorativa se deseneaza doar cat se vede pe ecran: altfel ar lua din puterea telefonului si scroll-ul ar merge greu
import { useEffect, useRef, useState } from "react";

export function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView] as const;
}

// telefon / tableta (degetul, nu mouse-ul): umbre si rezolutie mai mici
export const isTouch = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
