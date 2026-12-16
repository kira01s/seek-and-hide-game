import type { Metadata } from "next";
import DocPage from "@/components/legal/DocPage";
import { LeaderboardView } from "@/components/game/Leaderboard";

export const metadata: Metadata = { title: "Leaderboard", description: "Today's challenge and the best scores in every location of Seek & Hide." };

export default function LeaderboardPage() {
  return (
    <DocPage kicker="Leaderboard" title="Best of the night">
      <LeaderboardView />
    </DocPage>
  );
}
