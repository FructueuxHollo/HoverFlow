import { ReadyGate } from "@/components/layout/ready-gate";
import type { Metadata } from "next";
import { RecurringPage } from "@/components/pages/recurring-page";

export const metadata: Metadata = { title: "Tâches récurrentes" };

export default function Page() {
  return (
    <ReadyGate>
      <RecurringPage />
    </ReadyGate>
  );
}
