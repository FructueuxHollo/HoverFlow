"use client";

import { ArrowRightToLine, Construction, Feather, Flame, Plus, X } from "lucide-react";
import * as React from "react";
import { addDaysISO, type ISODate } from "@/lib/dates";
import { sortByOrder } from "@/lib/day";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { useBacklog } from "@/store/selectors";
import { useLoadAnalysis } from "@/store/use-load";
import type { ListModel } from "../board/models";
import { Button } from "../ui/button";

const dismissKey = (date: ISODate, level: string) => `hoverflow:dismissed:${date}:${level}`;

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

/** Per-device "hide for today" flag. The app renders client-side only, so storage is readable here. */
function useDismissed(key: string): [boolean, () => void] {
  const [dismissedNow, setDismissedNow] = React.useState<string[]>([]);
  const dismissed = dismissedNow.includes(key) || readFlag(key);
  return [
    dismissed,
    () => {
      setDismissedNow((keys) => [...keys, key]);
      try {
        localStorage.setItem(key, "1");
      } catch {
        // Only hides the banner for this session.
      }
    },
  ];
}

/** Suggests adding Chantier tasks to a light day, or postponing some from a heavy one. */
export function LoadSuggestions({ date, model }: { date: ISODate; model: ListModel }) {
  const analysis = useLoadAnalysis(date, model.total);
  const backlog = useBacklog();
  const categories = useAppStore((s) => s.categories);
  const level = analysis.phase === "active" ? analysis.level : "balanced";
  const [dismissed, dismiss] = useDismissed(dismissKey(date, level));

  if (analysis.phase !== "active" || level === "balanced" || dismissed) return null;
  const capacity = Math.round(analysis.capacity);
  const count = Math.abs(analysis.delta);

  if (level === "light") {
    const candidates = [...backlog]
      .sort((a, b) => {
        if (a.plannedDate && b.plannedDate) return a.plannedDate.localeCompare(b.plannedDate);
        if (a.plannedDate) return -1;
        if (b.plannedDate) return 1;
        return a.createdAt.localeCompare(b.createdAt);
      })
      .slice(0, Math.max(count, 3));
    if (!candidates.length) return null;
    return (
      <Banner
        tone="light"
        title="Ta journée est plus légère que d'habitude"
        text={`${model.total} tâche${model.total > 1 ? "s" : ""} prévue${model.total > 1 ? "s" : ""}, alors que tu en termines environ ${capacity} un jour comme celui-ci. Tu pourrais en ajouter ${count} du chantier :`}
        onDismiss={dismiss}
      >
        {candidates.map((task) => (
          <Chip
            key={task.id}
            color={task.categoryId ? categories[task.categoryId]?.color : undefined}
            label={task.title}
          >
            <Button size="sm" variant="soft" onClick={() => useAppStore.getState().planTask(task.id, date)}>
              <Plus /> Ajouter
            </Button>
          </Chip>
        ))}
      </Banner>
    );
  }

  const removable = model.flat
    .filter((n) => n.kind === "task")
    .map((n) => model.entries.get(n.entityId)!)
    .filter((e) => e && !e.task.recurrence && !e.done)
    .reverse()
    .slice(0, count);
  if (!removable.length) return null;
  const tomorrow = addDaysISO(date, 1);
  return (
    <Banner
      tone="heavy"
      title="Ta journée est très chargée"
      text={`${model.total} tâches prévues, alors que tu en termines environ ${capacity} un jour comme celui-ci. Tu pourrais en reporter ${count} :`}
      onDismiss={dismiss}
      action={
        removable.length > 1 ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => removable.forEach((e) => useAppStore.getState().planTask(e.task.id, tomorrow))}
          >
            Tout reporter à demain
          </Button>
        ) : null
      }
    >
      {removable
        .sort((a, b) => sortByOrder(a.task, b.task))
        .map(({ task }) => (
          <Chip
            key={task.id}
            color={task.categoryId ? categories[task.categoryId]?.color : undefined}
            label={task.title}
          >
            <Button
              size="sm"
              variant="ghost"
              onClick={() => useAppStore.getState().planTask(task.id, tomorrow)}
              aria-label={`Reporter « ${task.title} » à demain`}
            >
              <ArrowRightToLine />
              <span className="hidden sm:inline">Demain</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => useAppStore.getState().planTask(task.id, null)}
              aria-label={`Remettre « ${task.title} » au chantier`}
            >
              <Construction />
              <span className="hidden sm:inline">Chantier</span>
            </Button>
          </Chip>
        ))}
    </Banner>
  );
}

function Banner({
  tone,
  title,
  text,
  children,
  action,
  onDismiss,
}: {
  tone: "light" | "heavy";
  title: string;
  text: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  onDismiss: () => void;
}) {
  const Icon = tone === "light" ? Feather : Flame;
  return (
    <section
      className={cn(
        "animate-pop-in rounded-2xl border p-4",
        tone === "light" ? "border-accent/25 bg-accent-soft/50" : "border-warning/30 bg-warning/8",
      )}
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-lg",
            tone === "light" ? "bg-accent/15 text-accent" : "bg-warning/15 text-warning",
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="mt-0.5 text-[13px] text-muted">{text}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="grid size-7 cursor-pointer place-items-center rounded-md text-subtle hover:bg-surface-2 hover:text-foreground"
          aria-label="Masquer la suggestion pour aujourd'hui"
        >
          <X className="size-4" />
        </button>
      </div>
      <ul className="mt-3 space-y-1.5 sm:pl-11">{children}</ul>
      {action ? <div className="mt-3 sm:pl-11">{action}</div> : null}
    </section>
  );
}

function Chip({ label, color, children }: { label: string; color?: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2 rounded-xl bg-surface px-3 py-1.5 shadow-soft">
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color ?? "var(--border-strong)" }} />
      <span className="min-w-0 flex-1 truncate text-[13.5px]">{label}</span>
      <span className="flex shrink-0 items-center gap-1">{children}</span>
    </li>
  );
}
