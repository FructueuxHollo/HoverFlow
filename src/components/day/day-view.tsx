"use client";

import { CalendarDays, ChevronLeft, ChevronRight, PanelRightOpen, PartyPopper, Sunrise } from "lucide-react";
import * as React from "react";
import { addDaysISO, capitalize, formatDay, relativeDayLabel, type ISODate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { useDisplayStore } from "@/store/display-store";
import { useGreeting } from "@/store/use-greeting";
import { useUIStore } from "@/store/ui-store";
import { ListNode } from "../board/list-rows";
import type { ListModel } from "../board/models";
import { SortableTreeList } from "../dnd/tree-dnd";
import { QuickAdd } from "../tasks/quick-add";
import { Button } from "../ui/button";
import { Tooltip } from "../ui/menu";
import { ProgressRing } from "../ui/progress-ring";
import { LoadSuggestions } from "./load-suggestions";

export function DayView({ model, date }: { model: ListModel; date: ISODate }) {
  const today = useAppStore((s) => s.today);
  const openEditor = useUIStore((s) => s.openEditor);
  const greetingText = useGreeting();
  const ratio = model.total ? model.done / model.total : 0;
  const allDone = model.total > 0 && model.done === model.total;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-28 sm:px-8 lg:pt-10">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-muted">
            {date === today ? (
              <>
                <span className="text-accent">{greetingText}</span>
                <span aria-hidden> · </span>
                {formatDay(date, "EEEE d MMMM")}
              </>
            ) : (
              capitalize(formatDay(date, "EEEE d MMMM yyyy"))
            )}
          </p>
          <h1 className="mt-0.5 truncate text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">
            {capitalize(relativeDayLabel(date, today))}
          </h1>
        </div>
        <DayNavigator date={date} />
      </header>

      <div className="mt-5 flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-soft">
        <ProgressRing value={ratio} size={52} stroke={5} label={`${Math.round(ratio * 100)}%`} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {model.total === 0
              ? "Rien de prévu pour l'instant"
              : allDone
                ? "Tout est fait, bravo !"
                : `${model.done} sur ${model.total} tâche${model.total > 1 ? "s" : ""} accomplie${model.total > 1 ? "s" : ""}`}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-500",
                allDone ? "bg-success" : "bg-accent",
              )}
              style={{ width: `${ratio * 100}%` }}
            />
          </div>
        </div>
        {allDone ? <PartyPopper className="size-5 text-success" /> : null}
      </div>

      {date === today ? (
        <div className="mt-4">
          <LoadSuggestions date={date} model={model} />
        </div>
      ) : null}

      <QuickAdd
        className="mt-5"
        plannedDate={date}
        placeholder={
          date === today
            ? "Ajouter une tâche pour aujourd'hui…  (#catégorie)"
            : "Ajouter une tâche pour ce jour…  (#catégorie)"
        }
      />

      <SortableTreeList
        listId="day"
        className="mt-3 min-h-40 rounded-2xl transition-colors data-[over]:bg-accent-soft/30"
        render={(props) => (
          <ListNode
            key={props.node.id}
            model={model}
            date={date}
            props={props}
            onAddInCategory={(categoryId) => openEditor(null, { kind: "oneoff", plannedDate: date, categoryId })}
          />
        )}
        empty={
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
              <Sunrise className="size-6" />
            </span>
            <p className="mt-4 text-sm font-semibold">Une journée toute neuve</p>
            <p className="mt-1 max-w-xs text-[13px] text-muted">
              Ajoute une tâche ci-dessus, crée une tâche récurrente, ou glisse ici des tâches du chantier.
            </p>
          </div>
        }
      />
    </div>
  );
}

function DayNavigator({ date }: { date: ISODate }) {
  const today = useAppStore((s) => s.today);
  const setSelectedDate = useAppStore((s) => s.setSelectedDate);
  const pickerRef = React.useRef<HTMLInputElement>(null);
  const chantierHidden = useDisplayStore((s) => s.chantierHidden);

  return (
    <div className="flex shrink-0 items-center gap-1">
      {date !== today ? (
        <Button size="sm" variant="soft" onClick={() => setSelectedDate(today)} className="mr-1">
          Aujourd&apos;hui
        </Button>
      ) : null}
      <Tooltip label="Jour précédent">
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setSelectedDate(addDaysISO(date, -1))}
          aria-label="Jour précédent"
        >
          <ChevronLeft />
        </Button>
      </Tooltip>
      <Tooltip label="Choisir une date">
        <Button
          size="icon"
          variant="ghost"
          aria-label="Choisir une date"
          className="relative"
          onClick={() => pickerRef.current?.showPicker?.()}
        >
          <CalendarDays />
          <input
            ref={pickerRef}
            type="date"
            value={date}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="pointer-events-none absolute inset-0 opacity-0"
            tabIndex={-1}
            aria-hidden
          />
        </Button>
      </Tooltip>
      <Tooltip label="Jour suivant">
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setSelectedDate(addDaysISO(date, 1))}
          aria-label="Jour suivant"
        >
          <ChevronRight />
        </Button>
      </Tooltip>
      {chantierHidden ? (
        <Tooltip label="Afficher le chantier  ]">
          <Button
            size="icon"
            variant="ghost"
            className="ml-1 hidden lg:inline-flex"
            onClick={() => useDisplayStore.getState().toggleChantier()}
            aria-label="Afficher le chantier"
          >
            <PanelRightOpen />
          </Button>
        </Tooltip>
      ) : null}
    </div>
  );
}
