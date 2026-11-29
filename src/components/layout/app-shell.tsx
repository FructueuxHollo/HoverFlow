"use client";

import { BarChart3, CalendarCheck2, Construction, Monitor, Moon, Plus, Repeat, Settings, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import * as React from "react";
import { addDaysISO } from "@/lib/dates";
import { useMounted } from "@/lib/use-mounted";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { useBacklog, useDayEntries } from "@/store/selectors";
import { useUIStore } from "@/store/ui-store";
import { DailyRecapDialog } from "../day/daily-recap";
import { TaskDialog } from "../tasks/task-dialog";
import { Button } from "../ui/button";
import { Tooltip } from "../ui/menu";
import { Logo } from "./logo";

const NAV = [
  { href: "/", label: "Aujourd'hui", short: "Jour", icon: CalendarCheck2 },
  { href: "/chantier", label: "Chantier", short: "Chantier", icon: Construction },
  { href: "/recurrentes", label: "Récurrentes", short: "Récurrentes", icon: Repeat },
  { href: "/statistiques", label: "Statistiques", short: "Stats", icon: BarChart3 },
  { href: "/parametres", label: "Paramètres", short: "Réglages", icon: Settings },
] as const;

function useCounts() {
  const today = useAppStore((s) => s.today);
  const entries = useDayEntries(today);
  const backlog = useBacklog();
  const recurring = useAppStore((s) => s.tasks);
  return {
    "/": entries.filter((e) => !e.done).length,
    "/chantier": backlog.length,
    "/recurrentes": Object.values(recurring).filter((t) => t.recurrence && !t.pausedAt).length,
  } as Record<string, number>;
}

function useNewTask() {
  const pathname = usePathname();
  const openEditor = useUIStore((s) => s.openEditor);
  return React.useCallback(() => {
    const { selectedDate } = useAppStore.getState();
    if (pathname === "/recurrentes") openEditor(null, { kind: "recurring" });
    else if (pathname === "/chantier") openEditor(null, { kind: "oneoff", plannedDate: null });
    else openEditor(null, { kind: "oneoff", plannedDate: selectedDate });
  }, [pathname, openEditor]);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const counts = useCounts();
  const newTask = useNewTask();
  const mode = useAppStore((s) => s.mode);
  const account = useAppStore((s) => s.account);
  const today = useAppStore((s) => s.today);
  const ready = useAppStore((s) => s.status === "ready");

  // Keyboard shortcuts: N = new task, T = today, ←/→ = previous/next day.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        target.closest("input, textarea, select, [contenteditable], [role=dialog]")
      )
        return;
      const { selectedDate, setSelectedDate, today } = useAppStore.getState();
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        newTask();
      } else if (e.key === "t" || e.key === "T") {
        setSelectedDate(today);
        if (pathname !== "/") router.push("/");
      } else if (pathname === "/" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        setSelectedDate(addDaysISO(selectedDate, e.key === "ArrowLeft" ? -1 : 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newTask, pathname, router]);

  return (
    <div className="flex h-dvh overflow-hidden">
      {/* Desktop sidebar */}
      <nav
        className="hidden w-60 shrink-0 flex-col border-r border-border bg-surface/60 px-3 py-5 md:flex"
        aria-label="Navigation principale"
      >
        <Link href="/" className="flex items-center gap-2.5 px-2">
          <Logo className="size-8" />
          <span className="text-[17px] font-semibold tracking-tight">HoverFlow</span>
        </Link>

        <Button variant="primary" className="mt-6 w-full justify-start" onClick={newTask}>
          <Plus /> Nouvelle tâche
          <kbd className="ml-auto rounded bg-white/20 px-1.5 text-[11px] font-medium">N</kbd>
        </Button>

        <ul className="mt-5 space-y-0.5">
          {NAV.slice(0, 4).map((item) => (
            <NavItem key={item.href} {...item} active={pathname === item.href} count={counts[item.href]} />
          ))}
        </ul>

        <div className="mt-auto space-y-3">
          <ul>
            <NavItem {...NAV[4]} active={pathname === NAV[4].href} />
          </ul>
          <ThemeToggle />
          <p className="truncate px-2.5 text-xs text-subtle" title={account?.email}>
            {mode === "local" ? "Mode local · données sur cet appareil" : account?.email}
          </p>
        </div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">{children}</div>

      {/* Mobile tab bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
        aria-label="Navigation principale"
      >
        <ul className="grid grid-cols-5">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "relative flex h-15 flex-col items-center justify-center gap-1 text-[10.5px] font-medium",
                    active ? "text-accent" : "text-muted",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className="size-5" strokeWidth={active ? 2.3 : 1.8} />
                  {item.short}
                  {counts[item.href] ? (
                    <span className="absolute top-1.5 left-1/2 ml-2 min-w-4 rounded-full bg-accent px-1 text-center text-[10px] leading-4 text-accent-foreground">
                      {counts[item.href]}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {pathname !== "/parametres" && pathname !== "/statistiques" ? (
        <button
          type="button"
          onClick={newTask}
          className="fixed right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 grid size-14 cursor-pointer place-items-center rounded-2xl bg-accent text-accent-foreground shadow-lift transition-transform active:scale-95 md:hidden"
          aria-label="Nouvelle tâche"
        >
          <Plus className="size-6" />
        </button>
      ) : null}

      <TaskDialog />
      {ready ? <DailyRecapDialog key={today} /> : null}
    </div>
  );
}

function NavItem({
  href,
  label,
  icon: Icon,
  active,
  count,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  count?: number;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[14px] font-medium transition-colors",
          active ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-foreground",
        )}
      >
        <Icon className="size-[18px]" />
        {label}
        {count ? <span className="ml-auto text-xs tabular-nums opacity-80">{count}</span> : null}
      </Link>
    </li>
  );
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const options = [
    { value: "light", label: "Clair", icon: Sun },
    { value: "dark", label: "Sombre", icon: Moon },
    { value: "system", label: "Système", icon: Monitor },
  ];
  return (
    <div className="flex rounded-lg bg-surface-2 p-0.5" role="radiogroup" aria-label="Thème">
      {options.map(({ value, label, icon: Icon }) => (
        <Tooltip key={value} label={label}>
          <button
            type="button"
            role="radio"
            aria-checked={mounted && theme === value}
            aria-label={label}
            onClick={() => setTheme(value)}
            className={cn(
              "grid h-7 flex-1 cursor-pointer place-items-center rounded-md transition-colors",
              mounted && theme === value
                ? "bg-surface text-foreground shadow-soft"
                : "text-subtle hover:text-foreground",
            )}
          >
            <Icon className="size-3.5" />
          </button>
        </Tooltip>
      ))}
    </div>
  );
}
