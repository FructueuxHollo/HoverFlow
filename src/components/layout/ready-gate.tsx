"use client";

import { LoaderCircle } from "lucide-react";
import { useAppStore } from "@/store/app-store";

/** Renders a page once the user's data is loaded; the shell around it shows immediately. */
export function ReadyGate({ children }: { children: React.ReactNode }) {
  const ready = useAppStore((s) => s.status === "ready");
  if (ready) return <>{children}</>;
  return (
    <div className="grid flex-1 place-items-center text-muted">
      <LoaderCircle className="size-5 animate-spin" aria-label="Chargement de tes tâches" />
    </div>
  );
}
