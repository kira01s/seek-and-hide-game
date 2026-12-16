"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Logo from "./Logo";
import HomeLink from "./HomeLink";
import { LanguageSwitch, useT } from "@/lib/i18n/client";
import { currentAccount } from "@/lib/auth/account";

// logat: drumurile spre ce e al tau, nu spre sectiunile prezentarii (care nu mai sunt pe pagina)
const memberLinks = [
  { href: "/personaj", label: { en: "Character", ro: "Personaj" } },
  { href: "/dosar", label: { en: "Case file", ro: "Dosar" } },
  { href: "/leaderboard", label: { en: "Leaderboard", ro: "Clasament" } },
  { href: "/history", label: { en: "History", ro: "Istoric" } },
];

const links = [
  { href: "#nou", label: { en: "New", ro: "Nou" } },
  { href: "#locatii", label: { en: "Locations", ro: "Locații" } },
  { href: "#paznicul", label: { en: "The Watchman", ro: "Paznicul" } },
  { href: "#intrebari", label: { en: "FAQ", ro: "Întrebări" } },
];

export default function Nav() {
  const t = useT();
  // transparenta peste hero, fundal inchis dupa ce incepi sa derulezi
  const [scrolled, setScrolled] = useState(false);
  // logat sau nu: "Log in" sau "Account" (pagina e statica, asa ca se afla in browser)
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let alive = true;
    void currentAccount().then((id) => alive && setSignedIn(Boolean(id)));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      // pe telefon bara e mereu plina: Safari (iPhone) ii prelungeste culoarea pana sus, sub bara de adresa,
      // altfel acolo se vede pagina care trece pe dedesubt. Pe ecrane mari: transparenta peste hero, inchisa dupa scroll
      className={`fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#0a0a0a] transition-colors duration-300 ${
        scrolled ? "sm:bg-black/75 sm:backdrop-blur-md" : "sm:border-transparent sm:bg-transparent"
      }`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-2.5 sm:px-6 sm:py-5">
        <HomeLink label={t({ en: "Back to the top", ro: "Înapoi sus" })} className="text-lg">
          <Logo />
        </HomeLink>

        <ul className="hidden items-center gap-6 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.25em] text-white/55 xl:flex">
          {signedIn
            ? memberLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition hover:text-white">
                    {t(link.label)}
                  </Link>
                </li>
              ))
            : links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className={`transition hover:text-white ${link.href === "#nou" ? "text-red-500" : ""}`}>
                    {t(link.label)}
                  </a>
                </li>
              ))}
        </ul>

        <div className="flex items-center gap-4 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.25em]">
          <LanguageSwitch className="hidden sm:flex" />
          {!signedIn && (
            <Link href="/dosar" className="hidden text-white/60 transition hover:text-white md:inline">
              {t({ en: "Case file", ro: "Dosar" })}
            </Link>
          )}
          <Link href={signedIn ? "/cont" : "/login"} className="text-white/60 transition hover:text-white">
            {signedIn ? t({ en: "Account", ro: "Cont" }) : t({ en: "Log in", ro: "Login" })}
          </Link>
          <Link href="/play" className="bg-bone px-3 py-2 font-bold text-black transition hover:bg-red-600 hover:text-white sm:px-4 sm:py-2.5">
            {t({ en: "Play", ro: "Joacă" })}
          </Link>
        </div>
      </nav>
    </header>
  );
}
