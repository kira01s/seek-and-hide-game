import type { Metadata } from "next";
import DocPage from "@/components/legal/DocPage";
import AdminView from "@/components/admin/AdminView";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <DocPage kicker="Admin" title="Players, scores & performance">
      <AdminView />
    </DocPage>
  );
}
