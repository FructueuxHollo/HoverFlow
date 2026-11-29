"use client";

import { Pause, Play, Plus, Repeat } from "lucide-react";
import * as React from "react";
import { relativeDayLabel } from "@/lib/dates";
import { describeRecurrence, nextOccurrences } from "@/lib/recurrence";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { useTree } from "@/store/selectors";
import { useUIStore } from "@/store/ui-store";
import { Button } from "../ui/button";
import { Tooltip } from "../ui/menu";

export function RecurringPage() {
  const tasks = useAppStore((s) => s.tasks);
  const openEditor = useUIStore((s) => s.openEditor);
  const items = React.useMemo(
    () =>
      Object.values(tasks)
        .filter((t) => t.recurrence)
        .map((task) => ({ task })),
    [tasks],
  );
  const tree = useTree(items);

  return (
    <main className="scroll-thin flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-28 sm:px-8 lg:pt-10">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-muted">Routines et rendez-vous réguliers</p>
            <h1 className="mt-0.5 text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">
              Récurrentes
            </h1>
          </div>
          <Button
            variant="primary"
            onClick={() => openEditor(null, { kind: "recurring" })}
            className="hidden sm:inline-flex"
          >
            <Plus /> Nouvelle
          </Button>
        </header>

        {items.length === 0 ? (
          <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
              <Repeat className="size-6" />
            </span>
            <p className="mt-4 text-sm font-semibold">Aucune tâche récurrente</p>
            <p className="mt-1 max-w-sm text-[13px] text-muted">
              Chaque jour, chaque lundi, le 1er du mois ou selon ton propre schéma : elles s&apos;ajoutent toutes seules
              à tes journées.
            </p>
            <Button variant="primary" className="mt-5" onClick={() => openEditor(null, { kind: "recurring" })}>
              <Plus /> Créer une récurrente
            </Button>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {tree.map((node) =>
              node.kind === "category" ? (
                <section key={node.category.id}>
                  <h2
                    className="mb-1.5 flex items-center gap-2 px-2 text-[13.5px] font-semibold"
                    style={{ color: node.category.color }}
                  >
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: node.category.color }} />
                    {node.category.name}
                  </h2>
                  <ul className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
                    {node.children.map(({ task }) => (
                      <RecurringRow key={task.id} task={task} color={node.category.color} />
                    ))}
                  </ul>
                </section>
              ) : (
                <ul
                  key={node.item.task.id}
                  className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft"
                >
                  <RecurringRow task={node.item.task} />
                </ul>
              ),
            )}
          </div>
        )}
      </div>
    </main>
  );
}

function RecurringRow({ task, color }: { task: Task; color?: string }) {
  const today = useAppStore((s) => s.today);
  const updateTask = useAppStore((s) => s.updateTask);
  const openEditor = useUIStore((s) => s.openEditor);
  const paused = Boolean(task.pausedAt);
  const next = paused ? null : nextOccurrences(task.recurrence!, today, 1)[0];

  return (
    <li className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
      <span
        className="h-8 w-[3px] shrink-0 rounded-full"
        style={{ backgroundColor: color ?? "var(--border-strong)" }}
      />
      <button
        type="button"
        onClick={() => openEditor(task.id)}
        className={cn("min-w-0 flex-1 cursor-pointer text-left", paused && "opacity-55")}
      >
        <p className="truncate text-[14.5px] font-medium">{task.title}</p>
        <p className="mt-0.5 truncate text-xs text-muted">
          {describeRecurrence(task.recurrence!)}
          {paused
            ? " · en pause"
            : next
              ? ` · prochaine : ${relativeDayLabel(next, today).toLowerCase()}`
              : " · terminée"}
        </p>
      </button>
      <Tooltip label={paused ? "Reprendre" : "Mettre en pause"}>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={paused ? `Reprendre ${task.title}` : `Mettre en pause ${task.title}`}
          onClick={() => updateTask(task.id, { pausedAt: paused ? null : new Date().toISOString() })}
        >
          {paused ? <Play /> : <Pause />}
        </Button>
      </Tooltip>
    </li>
  );
}
