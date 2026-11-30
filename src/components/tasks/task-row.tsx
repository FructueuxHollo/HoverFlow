"use client";

import {
  ArrowRightToLine,
  CalendarArrowUp,
  CalendarClock,
  CalendarPlus,
  Construction,
  EllipsisVertical,
  GripVertical,
  NotebookText,
  Pencil,
  Repeat,
  SkipForward,
  Trash2,
} from "lucide-react";
import * as React from "react";
import { addDaysISO, formatDay, type ISODate } from "@/lib/dates";
import { describeRecurrence } from "@/lib/recurrence";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore, type ListId } from "@/store/app-store";
import { useDisplayStore } from "@/store/display-store";
import { useUIStore } from "@/store/ui-store";
import { INDENT } from "../dnd/tree-dnd";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
} from "../ui/menu";
import { CheckBox } from "./check-box";

export interface TaskRowProps {
  task: Task;
  listId: ListId;
  /** The day shown by the list (today for the Chantier). */
  date: ISODate;
  done?: boolean;
  carriedFrom?: ISODate | null;
  depth: 0 | 1;
  color?: string;
  isDragging?: boolean;
  overlay?: boolean;
  setNodeRef?: (el: HTMLElement | null) => void;
  style?: React.CSSProperties;
  handleProps?: Record<string, unknown>;
}

export function TaskRow({
  task,
  listId,
  date,
  done = false,
  carriedFrom,
  depth,
  color,
  isDragging,
  overlay,
  setNodeRef,
  style,
  handleProps,
}: TaskRowProps) {
  const toggleDone = useAppStore((s) => s.toggleDone);
  const today = useAppStore((s) => s.today);
  const openEditor = useUIStore((s) => s.openEditor);

  return (
    <div
      ref={setNodeRef}
      style={{ ...style, paddingLeft: depth * INDENT + 8 }}
      className={cn(
        "group relative flex min-h-11 touch-manipulation items-center gap-3 rounded-xl py-1.5 pr-1.5 outline-none select-none",
        "transition-colors hover:bg-surface-2 focus-visible:bg-surface-2",
        isDragging && "opacity-40",
        overlay && "cursor-grabbing bg-surface shadow-lift ring-1 ring-border",
      )}
      {...handleProps}
    >
      {depth === 1 ? (
        <span
          aria-hidden
          className="absolute top-0 bottom-0 w-[2px] rounded-full opacity-50"
          style={{ left: INDENT / 2 + 4, backgroundColor: color }}
        />
      ) : null}
      <GripVertical
        aria-hidden
        className="absolute top-1/2 -left-4 hidden size-4 -translate-y-1/2 text-subtle opacity-0 transition-opacity group-hover:opacity-100 lg:block"
      />
      <CheckBox
        checked={done}
        onToggle={() => toggleDone(task.id, listId === "day" ? date : today)}
        label={task.title}
        color={color}
      />

      <button
        type="button"
        onClick={() => openEditor(task.id)}
        className={cn("flex min-w-0 flex-1 cursor-pointer flex-col items-start text-left", done && "text-muted")}
      >
        <span className="w-full truncate text-[14.5px] leading-snug">{task.title}</span>
        <TaskBadges task={task} listId={listId} carriedFrom={carriedFrom} />
      </button>

      {!overlay ? <TaskMenu task={task} listId={listId} date={date} done={done} /> : null}
    </div>
  );
}

function TaskBadges({ task, listId, carriedFrom }: { task: Task; listId: ListId; carriedFrom?: ISODate | null }) {
  // Frequency and note marker are optional (Paramètres → Affichage); carry-over and
  // planned date stay visible because they say where the task stands.
  const showDetails = useDisplayStore((s) => s.showTaskDetails);
  const items: React.ReactNode[] = [];
  if (showDetails && task.recurrence) {
    items.push(
      <span key="r" className="inline-flex items-center gap-1">
        <Repeat className="size-3" />
        {describeRecurrence(task.recurrence)}
      </span>,
    );
  }
  if (carriedFrom) {
    items.push(
      <span key="c" className="inline-flex items-center gap-1 text-warning">
        <CalendarArrowUp className="size-3" />
        Reportée depuis le {formatDay(carriedFrom, "d MMM")}
      </span>,
    );
  }
  if (listId === "backlog" && task.plannedDate) {
    items.push(
      <span key="p" className="inline-flex items-center gap-1 text-accent">
        <CalendarClock className="size-3" />
        Prévue {formatDay(task.plannedDate, "EEE d MMM")}
      </span>,
    );
  }
  if (showDetails && task.notes) {
    items.push(
      <span key="n" className="inline-flex items-center gap-1">
        <NotebookText className="size-3" />
        Note
      </span>,
    );
  }
  if (!items.length) return null;
  return <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-subtle">{items}</span>;
}

function TaskMenu({ task, listId, date, done }: { task: Task; listId: ListId; date: ISODate; done: boolean }) {
  const { planTask, skipOccurrence, deleteTask, today } = useAppStore.getState();
  const openEditor = useUIStore((s) => s.openEditor);
  const oneOff = !task.recurrence;

  return (
    <DropdownMenu>
      <Tooltip label="Actions">
        <DropdownMenuTrigger
          onPointerDown={(e) => e.stopPropagation()}
          className="grid size-8 shrink-0 place-items-center rounded-lg text-subtle opacity-100 transition-opacity hover:bg-border/60 hover:text-foreground data-[state=open]:opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100"
          aria-label={`Actions pour « ${task.title} »`}
        >
          <EllipsisVertical className="size-4" />
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent>
        <DropdownMenuItem onSelect={() => openEditor(task.id)}>
          <Pencil /> Modifier
        </DropdownMenuItem>
        {listId === "day" && oneOff && !done ? (
          <>
            <DropdownMenuItem onSelect={() => planTask(task.id, addDaysISO(date, 1))}>
              <ArrowRightToLine /> Reporter au lendemain
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => planTask(task.id, null)}>
              <Construction /> Remettre au chantier
            </DropdownMenuItem>
          </>
        ) : null}
        {listId === "day" && !oneOff && !done ? (
          <DropdownMenuItem onSelect={() => skipOccurrence(task.id, date)}>
            <SkipForward /> Ignorer pour ce jour
          </DropdownMenuItem>
        ) : null}
        {listId === "backlog" ? (
          <>
            <DropdownMenuItem onSelect={() => planTask(task.id, today)}>
              <CalendarPlus /> Faire aujourd&apos;hui
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => planTask(task.id, addDaysISO(today, 1))}>
              <ArrowRightToLine /> Faire demain
            </DropdownMenuItem>
          </>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={() => deleteTask(task.id)}>
          <Trash2 /> Supprimer
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
