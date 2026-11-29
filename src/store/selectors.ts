"use client";

import { useMemo } from "react";
import { backlogTasks, buildTree, entriesForDay, type DayEntry, type TreeNode } from "@/lib/day";
import type { ISODate } from "@/lib/dates";
import type { Category, Task } from "@/lib/types";
import type { FlatNode } from "@/components/dnd/tree-dnd";
import { useAppStore, type ListId } from "./app-store";

export function useCategoryMap(): Map<string, Category> {
  const categories = useAppStore((s) => s.categories);
  return useMemo(() => new Map(Object.entries(categories)), [categories]);
}

export function useDayEntries(date: ISODate): DayEntry[] {
  const tasks = useAppStore((s) => s.tasks);
  const completions = useAppStore((s) => s.completions);
  return useMemo(
    () => entriesForDay(Object.values(tasks), new Map(Object.entries(completions)), date),
    [tasks, completions, date],
  );
}

export function useBacklog(): Task[] {
  const tasks = useAppStore((s) => s.tasks);
  const today = useAppStore((s) => s.today);
  return useMemo(() => backlogTasks(Object.values(tasks), today), [tasks, today]);
}

/** Flattens a category tree into the rows a sortable list renders. */
export function flattenTree<T extends { task: Task }>(
  listId: ListId,
  tree: TreeNode<T>[],
  collapsed: Record<string, true>,
  canMoveTo: (item: T) => ListId[],
): FlatNode[] {
  const rows: FlatNode[] = [];
  for (const node of tree) {
    if (node.kind === "category") {
      const isCollapsed = Boolean(collapsed[`${listId}:${node.category.id}`]);
      rows.push({
        id: `${listId}:c:${node.category.id}`,
        kind: "category",
        entityId: node.category.id,
        parentId: null,
        depth: 0,
        listId,
        collapsed: isCollapsed,
      });
      if (isCollapsed) continue;
      for (const child of node.children) {
        rows.push({
          id: `t:${child.task.id}`,
          kind: "task",
          entityId: child.task.id,
          parentId: node.category.id,
          depth: 1,
          listId,
          canMoveTo: canMoveTo(child),
        });
      }
    } else {
      rows.push({
        id: `t:${node.item.task.id}`,
        kind: "task",
        entityId: node.item.task.id,
        parentId: null,
        depth: 0,
        listId,
        canMoveTo: canMoveTo(node.item),
      });
    }
  }
  return rows;
}

export function useTree<T extends { task: Task }>(items: T[]): TreeNode<T>[] {
  const categories = useCategoryMap();
  return useMemo(() => buildTree(items, categories), [items, categories]);
}
