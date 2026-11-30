"use client";

import { CalendarClock, CheckCheck, Construction, Pause, Repeat, Search } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import * as React from "react";
import { formatDay, relativeDayLabel } from "@/lib/dates";
import { describeRecurrence } from "@/lib/recurrence";
import { searchTasks } from "@/lib/search";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { useDisplayStore } from "@/store/display-store";
import { useUIStore } from "@/store/ui-store";

/** Ctrl+K / "/" palette: find any task by title, category or notes, then open it. */
export function SearchDialog() {
  const open = useDisplayStore((s) => s.searchOpen);
  const setOpen = useDisplayStore((s) => s.setSearchOpen);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
        <DialogPrimitive.Content
          className={cn(
            "fixed z-50 flex flex-col overflow-hidden border border-border bg-surface shadow-lift outline-none data-[state=open]:animate-pop-in",
            "inset-x-3 top-3 max-h-[70dvh] rounded-2xl sm:inset-x-auto sm:top-[12vh] sm:left-1/2 sm:w-full sm:max-w-xl sm:-translate-x-1/2",
          )}
        >
          <DialogPrimitive.Title className="sr-only">Rechercher une tâche</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Cherche par titre, catégorie ou note, puis appuie sur Entrée pour ouvrir la tâche.
          </DialogPrimitive.Description>
          {/* Mounted only while open, so every opening starts with an empty query. */}
          <SearchBody onPick={() => setOpen(false)} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function SearchBody({ onPick }: { onPick: () => void }) {
  const tasks = useAppStore((s) => s.tasks);
  const categories = useAppStore((s) => s.categories);
  const openEditor = useUIStore((s) => s.openEditor);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const listRef = React.useRef<HTMLUListElement>(null);

  const hits = React.useMemo(() => searchTasks(Object.values(tasks), categories, query), [tasks, categories, query]);
  const current = Math.min(active, Math.max(hits.length - 1, 0));

  const pick = (task: Task) => {
    onPick();
    openEditor(task.id);
  };

  React.useEffect(() => {
    listRef.current?.querySelector(`[data-index="${current}"]`)?.scrollIntoView({ block: "nearest" });
  }, [current]);

  return (
    <>
      <div className="flex items-center gap-3 border-b border-border px-4">
        <Search className="size-4 shrink-0 text-subtle" />
        <input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive(Math.min(current + 1, hits.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive(Math.max(current - 1, 0));
            } else if (e.key === "Enter" && hits[current]) {
              e.preventDefault();
              pick(hits[current].task);
            }
          }}
          placeholder="Rechercher une tâche, une catégorie, une note…"
          className="h-13 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-subtle"
          role="combobox"
          aria-expanded={hits.length > 0}
          aria-controls="search-results"
          aria-activedescendant={hits[current] ? `search-hit-${hits[current].task.id}` : undefined}
          aria-label="Rechercher une tâche"
        />
        <kbd className="hidden rounded bg-surface-2 px-1.5 text-[11px] font-medium text-subtle sm:block">Échap</kbd>
      </div>

      {query.trim() === "" ? (
        <p className="px-4 py-8 text-center text-sm text-muted">
          Cherche parmi tes {Object.keys(tasks).length} tâches : titre, catégorie ou note.
        </p>
      ) : hits.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-muted">Aucune tâche ne correspond à « {query.trim()} ».</p>
      ) : (
        <ul id="search-results" ref={listRef} role="listbox" className="scroll-thin overflow-y-auto p-1.5">
          {hits.map(({ task }, i) => (
            <li
              key={task.id}
              id={`search-hit-${task.id}`}
              data-index={i}
              role="option"
              aria-selected={i === current}
              onMouseMove={() => i !== current && setActive(i)}
              onClick={() => pick(task)}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2",
                i === current && "bg-surface-2",
              )}
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: task.categoryId ? categories[task.categoryId]?.color : "var(--color-border-strong)",
                }}
              />
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate text-[14.5px]", task.completedOn && "text-muted")}>
                  {task.title}
                </span>
                <TaskWhere task={task} categoryName={task.categoryId ? categories[task.categoryId]?.name : undefined} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function TaskWhere({ task, categoryName }: { task: Task; categoryName?: string }) {
  const today = useAppStore((s) => s.today);
  let icon: React.ReactNode;
  let label: string;
  if (task.recurrence) {
    icon = task.pausedAt ? <Pause className="size-3" /> : <Repeat className="size-3" />;
    label = task.pausedAt ? "En pause" : describeRecurrence(task.recurrence);
  } else if (task.completedOn) {
    icon = <CheckCheck className="size-3" />;
    label = `Faite le ${formatDay(task.completedOn, "d MMM")}`;
  } else if (task.plannedDate) {
    icon = <CalendarClock className="size-3" />;
    label =
      task.plannedDate <= today
        ? "Dans ta journée"
        : `Prévue ${relativeDayLabel(task.plannedDate, today).toLowerCase()}`;
  } else {
    icon = <Construction className="size-3" />;
    label = "Chantier";
  }
  return (
    <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-subtle">
      {icon}
      <span className="truncate">
        {label}
        {categoryName ? ` · ${categoryName}` : ""}
      </span>
    </span>
  );
}
