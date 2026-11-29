import { ReadyGate } from "@/components/layout/ready-gate";
import type { Metadata } from "next";
import { ChantierBoard } from "@/components/board/board";

export const metadata: Metadata = { title: "Chantier" };

export default function ChantierPage() {
  return (
    <ReadyGate>
      <ChantierBoard />
    </ReadyGate>
  );
}
