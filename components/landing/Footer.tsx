import Link from "next/link";
import Logo from "./Logo";

const columns = [
  {
    title: "Joc",
    links: [
      { href: "/play", label: "Intră în casă" },
      { href: "/play?mod=guest", label: "Joacă fără cont" },
      { href: "#cum-se-joaca", label: "Cum se joacă" },
      { href: "#moduri", label: "Cu prietenii" },
      { href: "#intrebari", label: "Întrebări" },
    ],
  },
  {
    title: "Cont",
    links: [
      { href: "/signup", label: "Creează cont" },
      { href: "/login", label: "Login" },
      { href: "/cont", label: "Dosarul meu" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-white/10 px-6 pb-10 pt-16">
      <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[2fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo className="text-2xl" />
          <p className="max-w-xs text-sm leading-relaxed text-white/45">
            Un joc despre o casă goală, o lanternă și ce se ascunde în întuneric.
          </p>
        </div>

        {columns.map((col) => (
          <div key={col.title} className="space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/35">{col.title}</p>
            <ul className="space-y-2.5 text-sm">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-white/65 transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-16 flex max-w-6xl flex-col justify-between gap-3 border-t border-white/10 pt-6 font-mono text-[11px] uppercase tracking-[0.25em] text-white/30 sm:flex-row">
        <span>© 2026 Seek &amp; Hide</span>
        <span>Nimic din ce vezi aici nu e real. Probabil.</span>
      </div>
    </footer>
  );
}
