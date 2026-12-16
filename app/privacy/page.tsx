import type { Metadata } from "next";
import Link from "next/link";
import DocPage from "@/components/legal/DocPage";

export const metadata: Metadata = { title: "Privacy", description: "What Seek & Hide collects, why, and how to delete it." };

export default function Privacy() {
  return (
    <DocPage kicker="Legal" title="Privacy policy" updated="November 27, 2026">
      <p>
        Short version: we only keep what the game needs to work. No ads, no tracking, and we never sell anything. You can delete your account and everything in it
        at any time.
      </p>

      <h2>Your account</h2>
      <p>
        When you sign up we store your <strong>username</strong>, <strong>email</strong> and a securely hashed password (handled by{" "}
        <a href="https://supabase.com">Supabase</a>). We also save your level, story progress, character and finished rounds, so they follow you to any device.
      </p>

      <h2>Settings on your device</h2>
      <p>Your settings (volume, keys, sensitivity, tutorial progress) are stored only in your browser. They never leave your device.</p>

      <h2>Microphone</h2>
      <p>The microphone stays off unless you turn it on. When it&apos;s on:</p>
      <ul>
        <li>
          <strong>Loudness</strong> is measured in your browser so the Watchman can “hear” you. The sound itself isn&apos;t recorded or sent anywhere.
        </li>
        <li>
          <strong>Voice recognition</strong> uses your browser&apos;s built-in speech service. In Chrome and Edge, that service is run by Google or Microsoft, and
          your audio is sent to them to be transcribed. You can turn it off in Settings → Accessibility.
        </li>
        <li>
          <strong>Voice chat</strong> with friends goes directly between your browsers (WebRTC). We don&apos;t record it. To connect, your browser shares your IP
          address with the other players and with a public connection server.
        </li>
      </ul>

      <h2>Playing with friends</h2>
      <p>
        In a room, your chosen name and your position in the house are shared with the other players through Supabase Realtime. Nothing from a room is stored
        after everyone leaves.
      </p>

      <h2>Error reports</h2>
      <p>
        If the game crashes, we receive the error message, the page, your browser type and the game version. Nothing that identifies you. We only use it to fix
        bugs.
      </p>
      <p>
        At the end of each round we also receive how smoothly it ran: frames per second, how many frames stuttered, the location, your graphics setting, the
        name of your graphics card and the width of your screen. Nothing that identifies you. We use it to make the game run better on more computers.
      </p>

      <h2>Leaderboard</h2>
      <p>
        If you&apos;re logged in, each round you finish puts your score on the leaderboard under your username. Anyone can see the leaderboard: your username,
        score, grade, location and when you played.
      </p>

      <h2>Deleting your data</h2>
      <p>
        You can delete your account from <Link href="/cont">My account</Link>. It removes your profile, progress and rounds for good.
      </p>

      <h2>Age</h2>
      <p>
        The game is meant for players 13 and older. If you&apos;re under the age of digital consent where you live, ask a parent before you create an account.
      </p>

      <h2>Changes</h2>
      <p>If this policy changes, we&apos;ll update the date at the top of this page.</p>
    </DocPage>
  );
}
