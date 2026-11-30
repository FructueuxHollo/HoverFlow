"use client";

import { useAppStore } from "@/store/app-store";
import { useDisplayStore } from "@/store/display-store";
import { DayView } from "../day/day-view";
import { TreeDndProvider, type FlatNode, type TreeDrop } from "../dnd/tree-dnd";
import { ChantierPanel } from "./chantier-panel";
import { ListNode } from "./list-rows";
import { useBacklogModel, useDayModel, type ListModel } from "./models";

function useDropHandler() {
  const selectedDate = useAppStore((s) => s.selectedDate);
  const today = useAppStore((s) => s.today);
  return ({ node, toList, parentId, before, after }: TreeDrop) => {
    const { dropCategory, dropTask } = useAppStore.getState();
    if (node.kind === "category") dropCategory({ categoryId: node.entityId, before, after });
    else
      dropTask({
        taskId: node.entityId,
        toList,
        date: toList === "day" ? selectedDate : today,
        parentId,
        before,
        after,
      });
  };
}

function Overlay({ node, models }: { node: FlatNode; models: Record<string, ListModel> }) {
  const today = useAppStore((s) => s.today);
  const selectedDate = useAppStore((s) => s.selectedDate);
  const model = models[node.listId] ?? models.day;
  return (
    <div className="w-full max-w-[min(680px,90vw)]">
      <ListNode model={model} date={node.listId === "day" ? selectedDate : today} overlay={node} />
    </div>
  );
}

/** Day to-do with the Chantier as a sidebar on large screens, sharing one drag-and-drop context. */
export function TodayBoard() {
  const selectedDate = useAppStore((s) => s.selectedDate);
  const day = useDayModel(selectedDate);
  const backlog = useBacklogModel();
  const onDrop = useDropHandler();
  const chantierHidden = useDisplayStore((s) => s.chantierHidden);
  const models = { day, backlog };

  return (
    <TreeDndProvider
      lists={{ day: day.flat, backlog: backlog.flat }}
      onDrop={onDrop}
      renderOverlay={(node) => <Overlay node={node} models={models} />}
    >
      <div className="flex min-h-0 flex-1">
        <main className="scroll-thin min-w-0 flex-1 overflow-y-auto">
          <DayView model={day} date={selectedDate} />
        </main>
        {chantierHidden ? null : (
          <aside className="hidden w-[340px] shrink-0 border-l border-border bg-surface/60 lg:block xl:w-[380px]">
            <ChantierPanel model={backlog} variant="sidebar" />
          </aside>
        )}
      </div>
    </TreeDndProvider>
  );
}

export function ChantierBoard() {
  const backlog = useBacklogModel();
  const onDrop = useDropHandler();
  return (
    <TreeDndProvider
      lists={{ backlog: backlog.flat }}
      onDrop={onDrop}
      renderOverlay={(node) => <Overlay node={node} models={{ backlog }} />}
    >
      <main className="scroll-thin min-w-0 flex-1 overflow-y-auto">
        <ChantierPanel model={backlog} variant="page" />
      </main>
    </TreeDndProvider>
  );
}
