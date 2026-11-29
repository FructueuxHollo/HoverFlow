"use client";

import * as React from "react";
import { greeting } from "@/lib/greeting";
import { useAppStore } from "./app-store";

export function useFirstName(): string | null {
  const mode = useAppStore((s) => s.mode);
  const accountName = useAppStore((s) => s.account?.firstName ?? null);
  const localName = useAppStore((s) => s.settings.displayName ?? null);
  return mode === "cloud" ? accountName : localName;
}

function useHour(): number {
  const [hour, setHour] = React.useState(() => new Date().getHours());
  React.useEffect(() => {
    const timer = setInterval(() => setHour(new Date().getHours()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return hour;
}

/** "Bonjour, Awa", "Bon après-midi, Awa"… refreshed every minute. */
export function useGreeting(): string {
  return greeting(useHour(), useFirstName());
}
