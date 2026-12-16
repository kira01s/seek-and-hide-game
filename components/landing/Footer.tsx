import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import Logo from "./Logo";
import HomeLink from "./HomeLink";
import { APP_VERSION } from "@/lib/site";

const columns = [
  {
    title: { en: "Game", ro: "Joc" },
    links: [
      { href: "/play", label: { en: "Play free", ro: "Joacă gratuit" } },
      { href: "/#locatii", label: { en: "Locations", ro: "Locații" } },
      { href: "/#paznicul", label: { en: "The Watchman", ro: "Paznicul" } },
      { href: "/whats-new", label: { en: "What's new", ro: "Noutăți" } },
      { href: "/#intrebari", label: { en: "FAQ", ro: "Întrebări" } },
    ],
  },
  {
    title: { en: "Account", ro: "Cont" },
    links: [
      { href: "/signup", label: { en: "Sign up", ro: "Creează cont" } },
      { href: "/login", label: { en: "Log in", ro: "Login" } },
      { href: "/cont", label: { en: "My account", ro: "Contul meu" } },
      { href: "/dosar", label: { en: "Case file", ro: "Dosarul" } },
      { href: "/personaj", label: { en: "Customize character", ro: "Personajul meu" } },
    ],
  },
  {
    title: { en: "About", ro: "Despre" },
    links: [
      { href: "/credits", label: { en: "Credits", ro: "Credite" } },
      { href: "/privacy", label: { en: "Privacy", ro: "Confidențialitate" } },
      { href: "/terms", label: { en: "Terms", ro: "Termeni" } },
    ],
  },
];

export default async function Footer() {
  const t = await getT();
  return (
    <footer className="border-t border-white/10 px-6 pb-10 pt-16">
      <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <HomeLink label={t({ en: "Back to the top", ro: "Înapoi sus" })} className="inline-block">
            <Logo className="text-2xl" />
          </HomeLink>
          <p className="max-w-xs text-sm leading-relaxed text-white/45">
            {t({
              en: "A game about empty houses, an old lantern and whatever is waiting in the dark.",
              ro: "Un joc despre case goale, o lanternă și ce se ascunde în întuneric.",
            })}
          </p>
        </div>

        {columns.map((col) => (
          <div key={col.title.en} className="space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/35">{t(col.title)}</p>
            <ul className="space-y-2.5 text-sm">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-white/65 transition hover:text-white">
                    {t(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-16 flex max-w-6xl flex-col justify-between gap-3 border-t border-white/10 pt-6 font-mono text-[11px] uppercase tracking-[0.25em] text-white/30 sm:flex-row">
        <span>© 2026 Seek &amp; Hide · v{APP_VERSION}</span>
        <span>{t({ en: "Nothing you see here is real. Probably.", ro: "Nimic din ce vezi aici nu e real. Probabil." })}</span>
      </div>
      <p className="mx-auto mt-4 max-w-6xl text-[11px] leading-relaxed text-white/30">
        {t({
          en: "Warning: this game contains flickering and flashing lights, sudden loud noises and jump scares. If you have epilepsy or are sensitive to flashing lights, consult a doctor before playing.",
          ro: "Atenție: jocul conține lumini care pâlpâie și clipesc, zgomote bruște și puternice și sperieturi. Dacă ai epilepsie sau ești sensibil la lumini intermitente, consultă un medic înainte să joci.",
        })}
      </p>
    </footer>
  );
}
