import type { Metadata } from "next";
import Link from "next/link";
import DocPage from "@/components/legal/DocPage";

export const metadata: Metadata = { title: "Terms", description: "The rules for playing Seek & Hide." };

export default function Terms() {
  return (
    <DocPage kicker="Legal" title="Terms of use" updated="November 27, 2026">
      <p>By playing Seek &amp; Hide you agree to these terms. They&apos;re short, we promise.</p>

      <h2>The game</h2>
      <p>
        Seek &amp; Hide is a free student project. It&apos;s provided as is: it may have bugs, change, or go offline without notice. Your progress is saved, but we
        can&apos;t promise it&apos;ll be kept forever.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Keep your password to yourself. You&apos;re responsible for what happens on your account.</li>
        <li>Pick a username that isn&apos;t offensive and doesn&apos;t pretend to be someone else.</li>
        <li>You can delete your account at any time from My account.</li>
      </ul>

      <h2>Playing with others</h2>
      <ul>
        <li>Be decent in voice chat. No harassment, hate or threats.</li>
        <li>Don&apos;t cheat, exploit bugs on purpose or try to break the servers.</li>
        <li>Only invite people who want to play.</li>
      </ul>
      <p>If someone breaks these rules, we may remove their account.</p>

      <h2>Health warning</h2>
      <p>
        The game has flickering and flashing lights, sudden loud noises and jump scares. If you have epilepsy or are sensitive to flashing lights, talk to a doctor
        before playing. You can reduce flashing in Settings → Accessibility.
      </p>

      <h2>Privacy</h2>
      <p>
        How we handle your data is explained in the <Link href="/privacy">privacy policy</Link>.
      </p>
    </DocPage>
  );
}
