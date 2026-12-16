import type { Metadata } from "next";
import DocPage from "@/components/legal/DocPage";
import { HistoryView } from "@/components/game/History";

export const metadata: Metadata = { title: "Match history", robots: { index: false, follow: false } };

export default function HistoryPage() {
  return (
    <DocPage kicker="Match history" title="Your nights">
      <HistoryView />
    </DocPage>
  );
}
