import type { Metadata } from "next";
import EditorLoader from "@/components/game/character/EditorLoader";

export const metadata: Metadata = { title: "Your character" };

export default function CharacterPage() {
  return (
    <main className="min-h-svh bg-black">
      <EditorLoader />
    </main>
  );
}
