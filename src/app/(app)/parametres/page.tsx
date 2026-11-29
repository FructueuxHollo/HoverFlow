import { ReadyGate } from "@/components/layout/ready-gate";
import type { Metadata } from "next";
import { SettingsPage } from "@/components/pages/settings-page";

export const metadata: Metadata = { title: "Paramètres" };

export default function Page() {
  return (
    <ReadyGate>
      <SettingsPage />
    </ReadyGate>
  );
}
