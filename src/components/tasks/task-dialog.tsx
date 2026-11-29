"use client";

import { CalendarDays, Construction, Plus, Repeat, Trash2 } from "lucide-react";
import * as React from "react";
import { addDaysISO, formatDay, isoWeekday, type ISODate } from "@/lib/dates";
import { defaultRecurrence, type Recurrence } from "@/lib/recurrence";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { useUIStore } from "@/store/ui-store";
import { Button } from "../ui/button";
import { Dialog, DialogContent } from "../ui/dialog";
import { Input, Label, Textarea } from "../ui/input";
import { Segmented } from "../ui/segmented";
import { RecurrenceEditor } from "./recurrence-editor";

interface Draft {
  title: string;
  notes: string;
  categoryId: string | null;
  kind: "oneoff" | "recurring";
  plannedDate: ISODate | null;
  recurrence: Recurrence;
}

export function TaskDialog() {
  const { open, taskId, session } = useUIStore((s) => s.editor);
  const closeEditor = useUIStore((s) => s.closeEditor);
  const task = useAppStore((s) => (taskId ? s.tasks[taskId] : undefined));

  return (
    <Dialog open={open} onOpenChange={(o) => !o && closeEditor()}>
      <DialogContent
        title={task ? "Modifier la tâche" : "Nouvelle tâche"}
        description={task ? undefined : "Ponctuelle (chantier ou date précise) ou récurrente."}
      >
        <TaskForm key={session} task={task} />
      </DialogContent>
    </Dialog>
  );
}

function TaskForm({ task }: { task: Task | undefined }) {
  const defaults = useUIStore((s) => s.editor.defaults);
  const closeEditor = useUIStore((s) => s.closeEditor);
  const today = useAppStore((s) => s.today);
  const [draft, setDraft] = React.useState<Draft>(() =>
    task
      ? {
          title: task.title,
          notes: task.notes ?? "",
          categoryId: task.categoryId,
          kind: task.recurrence ? "recurring" : "oneoff",
          plannedDate: task.plannedDate,
          recurrence: task.recurrence ?? defaultRecurrence(today),
        }
      : {
          title: defaults.title ?? "",
          notes: "",
          categoryId: defaults.categoryId ?? null,
          kind: defaults.kind ?? "oneoff",
          plannedDate: defaults.plannedDate ?? null,
          recurrence: defaultRecurrence(
            defaults.plannedDate && defaults.plannedDate > today ? defaults.plannedDate : today,
          ),
        },
  );

  const update = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const save = () => {
    if (!draft.title.trim()) return;
    const { createTask, updateTask } = useAppStore.getState();
    const payload = {
      title: draft.title.trim(),
      notes: draft.notes.trim() || null,
      categoryId: draft.categoryId,
      recurrence: draft.kind === "recurring" ? draft.recurrence : null,
      plannedDate: draft.kind === "oneoff" ? draft.plannedDate : null,
    };
    if (task) updateTask(task.id, payload);
    else createTask(payload);
    closeEditor();
  };

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="task-title">Titre</Label>
        <Input
          id="task-title"
          autoFocus
          required
          maxLength={500}
          value={draft.title}
          onChange={(e) => update({ title: e.target.value })}
          placeholder="Ex. Préparer la réunion d'équipe"
          className="h-10 text-[15px]"
        />
      </div>

      <CategoryPicker value={draft.categoryId} onChange={(categoryId) => update({ categoryId })} />

      <div className="space-y-2">
        <Label>Type</Label>
        <Segmented
          value={draft.kind}
          onChange={(kind) => update({ kind })}
          ariaLabel="Type de tâche"
          options={[
            {
              value: "oneoff",
              label: (
                <>
                  <Construction /> Ponctuelle
                </>
              ),
            },
            {
              value: "recurring",
              label: (
                <>
                  <Repeat /> Récurrente
                </>
              ),
            },
          ]}
        />
      </div>

      {draft.kind === "oneoff" ? (
        <PlannedDatePicker value={draft.plannedDate} onChange={(plannedDate) => update({ plannedDate })} />
      ) : (
        <RecurrenceEditor value={draft.recurrence} onChange={(recurrence) => update({ recurrence })} />
      )}

      <div className="space-y-1.5">
        <Label htmlFor="task-notes">Notes</Label>
        <Textarea
          id="task-notes"
          maxLength={5000}
          value={draft.notes}
          onChange={(e) => update({ notes: e.target.value })}
          placeholder="Détails, liens, sous-étapes…"
        />
      </div>

      <div className="flex items-center gap-2 border-t border-border pt-4">
        {task ? (
          <Button
            variant="ghost"
            className="text-danger hover:bg-danger-soft hover:text-danger"
            onClick={() => {
              useAppStore.getState().deleteTask(task.id);
              closeEditor();
            }}
          >
            <Trash2 /> Supprimer
          </Button>
        ) : null}
        <span className="flex-1" />
        <Button variant="ghost" onClick={closeEditor}>
          Annuler
        </Button>
        <Button type="submit" variant="primary" disabled={!draft.title.trim()}>
          {task ? "Enregistrer" : "Créer la tâche"}
        </Button>
      </div>
    </form>
  );
}

function CategoryPicker({ value, onChange }: { value: string | null; onChange: (id: string | null) => void }) {
  const categories = useAppStore((s) => s.categories);
  const createCategory = useAppStore((s) => s.createCategory);
  const [adding, setAdding] = React.useState(false);
  const [name, setName] = React.useState("");
  const sorted = Object.values(categories).sort((a, b) => a.name.localeCompare(b.name, "fr"));

  const add = () => {
    const trimmed = name.trim();
    if (!trimmed) return setAdding(false);
    const existing = sorted.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    onChange(existing ? existing.id : createCategory(trimmed).id);
    setName("");
    setAdding(false);
  };

  const chip =
    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors";

  return (
    <div className="space-y-2">
      <Label>Catégorie</Label>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onChange(null)}
          className={cn(
            chip,
            value === null ? "bg-foreground text-background" : "text-muted ring-1 ring-border hover:text-foreground",
          )}
        >
          Aucune
        </button>
        {sorted.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onChange(c.id)}
            className={cn(chip, value === c.id ? "text-white" : "ring-1 ring-border hover:bg-surface-2")}
            style={value === c.id ? { backgroundColor: c.color } : undefined}
          >
            <span className="size-2 rounded-full" style={{ backgroundColor: value === c.id ? "white" : c.color }} />
            {c.name}
          </button>
        ))}
        {adding ? (
          <Input
            autoFocus
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            onBlur={add}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
              if (e.key === "Escape") {
                e.stopPropagation();
                setAdding(false);
              }
            }}
            placeholder="Nom de la catégorie"
            className="h-8 w-44 rounded-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className={cn(chip, "border border-dashed border-accent/40 text-accent hover:bg-accent-soft")}
          >
            <Plus className="size-3.5" /> Nouvelle
          </button>
        )}
      </div>
    </div>
  );
}

function PlannedDatePicker({ value, onChange }: { value: ISODate | null; onChange: (d: ISODate | null) => void }) {
  const today = useAppStore((s) => s.today);
  const nextMonday = addDaysISO(today, 8 - isoWeekday(today));
  const options = [
    { label: "Chantier", value: null },
    { label: "Aujourd'hui", value: today },
    { label: "Demain", value: addDaysISO(today, 1) },
    { label: `Lundi ${formatDay(nextMonday, "d")}`, value: nextMonday },
  ];
  return (
    <div className="space-y-2">
      <Label htmlFor="task-date">Date préférentielle</Label>
      <div className="flex flex-wrap items-center gap-1.5">
        {options.map((o) => (
          <button
            key={o.label}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center rounded-full px-3 text-[13px] font-medium transition-colors",
              value === o.value
                ? "bg-accent text-accent-foreground"
                : "text-muted ring-1 ring-border hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        ))}
        <div className="relative">
          <CalendarDays className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle" />
          <Input
            id="task-date"
            type="date"
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value || null)}
            className="h-8 w-40 rounded-full pl-8 text-[13px]"
          />
        </div>
      </div>
      <p className="text-xs text-muted">
        {value
          ? `Elle apparaîtra automatiquement dans la to-do du ${formatDay(value, "EEEE d MMMM")} et sera reportée tant qu'elle n'est pas faite.`
          : "Sans date, la tâche reste dans le chantier jusqu'à ce que tu la planifies ou la glisses dans une journée."}
      </p>
    </div>
  );
}
