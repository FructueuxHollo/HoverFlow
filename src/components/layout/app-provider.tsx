"use client";

import { AlertTriangle } from "lucide-react";
import * as React from "react";
import type { DataAdapter } from "@/lib/data/adapter";
import type { Account } from "@/lib/types";
import { createLocalAdapter } from "@/lib/data/local-adapter";
import { createSupabaseAdapter } from "@/lib/data/supabase-adapter";
import { todayISO } from "@/lib/dates";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { useAppStore } from "@/store/app-store";
import { useDisplayStore } from "@/store/display-store";
import { Button } from "../ui/button";

/** Picks the data source, loads the user's data and keeps it in sync. */
export function AppProvider({ children }: { children: React.ReactNode }) {
  const status = useAppStore((s) => s.status);
  const error = useAppStore((s) => s.error);

  React.useEffect(() => {
    void useDisplayStore.persist.rehydrate();
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    (async () => {
      let adapter: DataAdapter;
      let account: Account | null = null;
      if (isSupabaseConfigured) {
        const supabase = getSupabaseBrowserClient();
        const { data } = await supabase.auth.getUser();
        if (!data.user) {
          window.location.replace("/login");
          return;
        }
        const firstName = data.user.user_metadata?.first_name;
        account = {
          email: data.user.email ?? "",
          firstName: typeof firstName === "string" && firstName ? firstName : null,
        };
        adapter = createSupabaseAdapter(supabase);
      } else {
        adapter = createLocalAdapter();
      }
      if (cancelled) return;
      await useAppStore.getState().init(adapter, account);
      if (cancelled) return;
      unsubscribe = adapter.subscribe(() => useAppStore.getState().reload());
    })();

    // Roll over to the next day at the user's day-start hour, including when the tab wakes up.
    const checkDay = () => {
      const { status, settings, setToday } = useAppStore.getState();
      if (status === "ready") setToday(todayISO(settings.dayStartHour));
    };
    const timer = setInterval(checkDay, 30_000);
    document.addEventListener("visibilitychange", checkDay);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    return () => {
      cancelled = true;
      unsubscribe?.();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", checkDay);
    };
  }, []);

  if (status === "error") {
    return (
      <div className="grid min-h-dvh place-items-center p-6">
        <div className="max-w-sm text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-danger-soft text-danger">
            <AlertTriangle className="size-6" />
          </span>
          <h1 className="mt-4 text-lg font-semibold">Impossible de charger tes tâches</h1>
          <p className="mt-1 text-sm text-muted">{error}</p>
          <Button className="mt-5" variant="primary" onClick={() => window.location.reload()}>
            Réessayer
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
