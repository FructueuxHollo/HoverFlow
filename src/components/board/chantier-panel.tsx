"use client";

import { Construction, Hammer, PanelRightClose } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { useDisplayStore } from "@/store/display-store";
import { useUIStore } from "@/store/ui-store";
import { SortableTreeList } from "../dnd/tree-dnd";
import { QuickAdd } from "../tasks/quick-add";
import { Button } from "../ui/button";
import { Tooltip } from "../ui/menu";
import { ListNode } from "./list-rows";
import type { ListModel } from "./models";

export function ChantierPanel({ model, variant }: { model: ListModel; variant: "sidebar" | "page" }) {
  const today = useAppStore((s) => s.today);
  const openEditor = useUIStore((s) => s.openEditor);

  return (
    <div
      className={cn(
        "flex min-h-0 flex-col",
        variant === "sidebar" ? "h-full" : "mx-auto w-full max-w-3xl px-4 pt-6 pb-28 sm:px-8",
      )}
    >
      <header className={cn("flex items-center gap-3", variant === "sidebar" ? "px-5 pt-6" : "")}>
        <span className="grid size-9 place-items-center rounded-xl bg-warning/12 text-warning">
          <Construction className="size-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <h2
            className={cn(
              "font-semibold tracking-tight",
              variant === "page" ? "text-[28px] leading-tight" : "text-base",
            )}
          >
            Chantier
          </h2>
          <p className="text-xs text-muted">
            {model.total} tâche{model.total > 1 ? "s" : ""} en attente
            {variant === "sidebar" ? " · glisse-les dans ta journée" : ""}
          </p>
        </div>
        {variant === "sidebar" ? (
          <Tooltip label="Masquer le chantier  ]">
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => useDisplayStore.getState().toggleChantier()}
              aria-label="Masquer le chantier"
            >
              <PanelRightClose />
            </Button>
          </Tooltip>
        ) : null}
      </header>

      <div className={cn(variant === "sidebar" ? "px-4 pt-4" : "pt-5")}>
        <QuickAdd plannedDate={null} placeholder="Nouvelle idée, projet, tâche…" />
      </div>

      <div className={cn("min-h-0 flex-1", variant === "sidebar" && "scroll-thin overflow-y-auto px-3 pb-6")}>
        <SortableTreeList
          listId="backlog"
          className="mt-3 min-h-full rounded-2xl pb-10 transition-colors data-[over]:bg-warning/6"
          render={(props) => (
            <ListNode
              key={props.node.id}
              model={model}
              date={today}
              props={props}
              onAddInCategory={(categoryId) => openEditor(null, { kind: "oneoff", plannedDate: null, categoryId })}
            />
          )}
          empty={
            <div className="mx-1 flex flex-col items-center rounded-2xl border border-dashed border-border px-5 py-10 text-center">
              <Hammer className="size-5 text-subtle" />
              <p className="mt-3 text-[13px] font-medium">Le chantier est vide</p>
              <p className="mt-1 text-xs text-muted">
                Note ici ce qui n&apos;a pas encore de date. Tu pourras le planifier ou le glisser dans une journée.
              </p>
            </div>
          }
        />
      </div>
    </div>
  );
}
