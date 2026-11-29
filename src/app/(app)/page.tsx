import { ReadyGate } from "@/components/layout/ready-gate";
import { TodayBoard } from "@/components/board/board";

export default function TodayPage() {
  return (
    <ReadyGate>
      <TodayBoard />
    </ReadyGate>
  );
}
