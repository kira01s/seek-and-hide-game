"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Logo from "./Logo";

const links = [
  { href: "#cum-se-joaca", label: "Cum se joacă" },
  { href: "#moduri", label: "Moduri" },
  { href: "#roluri", label: "Roluri" },
  { href: "#intrebari", label: "Întrebări" },
];

export default function Nav() {
  // transparenta peste hero, fundal inchis dupa ce incepi sa derulezi
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        scrolled ? "border-b border-white/10 bg-black/75 backdrop-blur-md" : "border-b border-transparent"
      }`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-4 sm:py-5">
        <Link href="/" aria-label="Seek & Hide — acasă" className="text-lg">
          <Logo />
        </Link>

        <ul className="hidden items-center gap-9 font-mono text-[11px] uppercase tracking-[0.3em] text-white/55 lg:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="transition hover:text-white">
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-5 font-mono text-[11px] uppercase tracking-[0.3em]">
          <Link href="/login" className="text-white/60 transition hover:text-white">
            Login
          </Link>
          <Link
            href="/play"
            className="bg-bone px-4 py-2.5 font-bold text-black transition hover:bg-red-600 hover:text-white"
          >
            Joacă
          </Link>
        </div>
      </nav>
    </header>
  );
}
