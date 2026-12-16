import type { Metadata } from "next";
import Dossier from "@/components/game/Dossier";

export const metadata: Metadata = { title: "Case file" };

export default function DossierPage() {
  return <Dossier />;
}
