"use client";

import type { ISODate } from "@/lib/dates";
import { useAppStore } from "@/store/app-store";
import type { FlatNode, SortableRenderProps } from "../dnd/tree-dnd";
import { CategoryRow } from "../tasks/category-row";
import { TaskRow } from "../tasks/task-row";
import type { ListModel } from "./models";

/** Renders one row (category header or task) of a sortable list. */
export function ListNode({
  model,
  date,
  props,
  overlay,
  onAddInCategory,
}: {
  model: ListModel;
  date: ISODate;
  props?: SortableRenderProps;
  overlay?: FlatNode;
  onAddInCategory?: (categoryId: string) => void;
}) {
  const node = props?.node ?? overlay!;
  const depth = props?.depth ?? node.depth;
  const categories = useAppStore((s) => s.categories);
  const tasks = useAppStore((s) => s.tasks);

  if (node.kind === "category") {
    const category = categories[node.entityId];
    if (!category) return null;
    const counts = model.groups.get(category.id) ?? { total: 0, done: 0 };
    return (
      <CategoryRow
        category={category}
        listId={model.listId}
        total={counts.total}
        done={counts.done}
        collapsed={node.collapsed}
        onAddTask={onAddInCategory ? () => onAddInCategory(category.id) : undefined}
        overlay={Boolean(overlay)}
        isDragging={props?.isDragging}
        setNodeRef={props?.setNodeRef}
        style={props?.style}
        handleProps={props?.handleProps}
      />
    );
  }

  const entry = model.entries.get(node.entityId);
  const task = entry?.task ?? tasks[node.entityId];
  if (!task) return null;
  const color = depth === 1 && task.categoryId ? categories[task.categoryId]?.color : undefined;
  return (
    <TaskRow
      task={task}
      listId={node.listId}
      date={date}
      done={entry?.done}
      carriedFrom={entry?.carriedFrom}
      depth={depth}
      color={color}
      overlay={Boolean(overlay)}
      isDragging={props?.isDragging}
      setNodeRef={props?.setNodeRef}
      style={props?.style}
      handleProps={props?.handleProps}
    />
  );
}
