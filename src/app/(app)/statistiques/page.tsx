import { ReadyGate } from "@/components/layout/ready-gate";
import type { Metadata } from "next";
import { StatsPage } from "@/components/pages/stats-page";

export const metadata: Metadata = { title: "Statistiques" };

export default function Page() {
  return (
    <ReadyGate>
      <StatsPage />
    </ReadyGate>
  );
}
