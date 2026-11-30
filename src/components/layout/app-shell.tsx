"use client";

import {
  BarChart3,
  CalendarCheck2,
  Construction,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Repeat,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import * as React from "react";
import { addDaysISO } from "@/lib/dates";
import { useMounted } from "@/lib/use-mounted";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { useDisplayStore } from "@/store/display-store";
import { useBacklog, useDayEntries } from "@/store/selectors";
import { useUIStore } from "@/store/ui-store";
import { DailyRecapDialog } from "../day/daily-recap";
import { SearchDialog } from "../search/search-dialog";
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
  const navCollapsed = useDisplayStore((s) => s.navCollapsed);
  const { toggleNav, setSearchOpen } = useDisplayStore.getState();

  // Keyboard shortcuts: N = new task, T = today, ←/→ = previous/next day,
  // / or Ctrl+K = search, [ = menu, ] = Chantier panel.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        useDisplayStore.getState().setSearchOpen(true);
        return;
      }
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        target.closest("input, textarea, select, [contenteditable], [role=dialog]")
      )
        return;
      const { selectedDate, setSelectedDate, today } = useAppStore.getState();
      const display = useDisplayStore.getState();
      if (e.key === "/") {
        e.preventDefault();
        display.setSearchOpen(true);
      } else if (e.key === "[") {
        display.toggleNav();
      } else if (e.key === "]") {
        display.toggleChantier();
      } else if (e.key === "n" || e.key === "N") {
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
      {/* Desktop sidebar: full width, or an icon rail when collapsed ([). */}
      <nav
        className={cn(
          "hidden shrink-0 flex-col border-r border-border bg-surface/60 py-5 transition-[width] duration-200 md:flex",
          navCollapsed ? "w-16 px-2" : "w-60 px-3",
        )}
        aria-label="Navigation principale"
      >
        <div className={cn("flex items-center", navCollapsed ? "flex-col gap-3" : "gap-2.5 pl-2")}>
          <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="HoverFlow">
            <Logo className="size-8 shrink-0" />
            {navCollapsed ? null : <span className="text-[17px] font-semibold tracking-tight">HoverFlow</span>}
          </Link>
          <Tooltip label={navCollapsed ? "Déplier le menu  [" : "Replier le menu  ["}>
            <Button
              size="icon-sm"
              variant="ghost"
              className={navCollapsed ? "" : "ml-auto"}
              onClick={toggleNav}
              aria-label={navCollapsed ? "Déplier le menu" : "Replier le menu"}
              aria-expanded={!navCollapsed}
            >
              {navCollapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>
          </Tooltip>
        </div>

        {navCollapsed ? (
          <div className="mt-5 flex flex-col items-center gap-1.5">
            <Tooltip label="Nouvelle tâche  N">
              <Button variant="primary" size="icon" onClick={newTask} aria-label="Nouvelle tâche">
                <Plus />
              </Button>
            </Tooltip>
            <Tooltip label="Rechercher  /">
              <Button variant="ghost" size="icon" onClick={() => setSearchOpen(true)} aria-label="Rechercher">
                <Search />
              </Button>
            </Tooltip>
          </div>
        ) : (
          <>
            <Button variant="primary" className="mt-6 w-full justify-start" onClick={newTask}>
              <Plus /> Nouvelle tâche
              <kbd className="ml-auto rounded bg-white/20 px-1.5 text-[11px] font-medium">N</kbd>
            </Button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="mt-2 flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface px-2.5 text-[14px] text-subtle transition-colors hover:border-border-strong hover:text-foreground"
            >
              <Search className="size-4" /> Rechercher
              <kbd className="ml-auto rounded bg-surface-2 px-1.5 text-[11px] font-medium">/</kbd>
            </button>
          </>
        )}

        <ul className={cn("mt-5 space-y-0.5", navCollapsed && "flex flex-col items-center")}>
          {NAV.slice(0, 4).map((item) => (
            <NavItem
              key={item.href}
              {...item}
              active={pathname === item.href}
              count={counts[item.href]}
              compact={navCollapsed}
            />
          ))}
        </ul>

        <div className={cn("mt-auto space-y-3", navCollapsed && "flex flex-col items-center")}>
          <ul>
            <NavItem {...NAV[4]} active={pathname === NAV[4].href} compact={navCollapsed} />
          </ul>
          {navCollapsed ? null : (
            <>
              <ThemeToggle />
              <p className="truncate px-2.5 text-xs text-subtle" title={account?.email}>
                {mode === "local" ? "Mode local · données sur cet appareil" : account?.email}
              </p>
            </>
          )}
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

      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        className={cn(
          "fixed right-5 z-40 grid size-11 cursor-pointer place-items-center rounded-full border border-border bg-surface/90 text-muted shadow-soft backdrop-blur-xl transition-transform active:scale-95 md:hidden",
          pathname !== "/parametres" && pathname !== "/statistiques"
            ? "bottom-[calc(148px+env(safe-area-inset-bottom))]"
            : "bottom-[calc(76px+env(safe-area-inset-bottom))]",
        )}
        aria-label="Rechercher une tâche"
      >
        <Search className="size-5" />
      </button>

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
      <SearchDialog />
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
  compact = false,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  count?: number;
  compact?: boolean;
}) {
  const className = cn(
    "relative flex h-9 items-center rounded-lg text-[14px] font-medium transition-colors",
    compact ? "w-10 justify-center" : "gap-2.5 px-2.5",
    active ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-foreground",
  );
  if (compact) {
    return (
      <li>
        <Tooltip label={count ? `${label} · ${count}` : label}>
          <Link href={href} aria-current={active ? "page" : undefined} aria-label={label} className={className}>
            <Icon className="size-[18px]" />
            {count ? <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-accent" /> : null}
          </Link>
        </Tooltip>
      </li>
    );
  }
  return (
    <li>
      <Link href={href} aria-current={active ? "page" : undefined} className={className}>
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
