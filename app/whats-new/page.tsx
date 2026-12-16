import type { Metadata } from "next";
import DocPage from "@/components/legal/DocPage";
import { CHANGELOG } from "@/lib/changelog";

export const metadata: Metadata = { title: "What's new", description: "Every update to Seek & Hide, newest first." };

export default function WhatsNew() {
  return (
    <DocPage kicker="Updates" title="What's new">
      {CHANGELOG.map((r) => (
        <section key={r.version} className="border-t border-white/10 pt-6 first:border-0 first:pt-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-white/40">
            v{r.version} · {r.date}
          </p>
          <h2 className="!mt-2">{r.title}</h2>
          <ul className="mt-3">
            {r.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
    </DocPage>
  );
}
