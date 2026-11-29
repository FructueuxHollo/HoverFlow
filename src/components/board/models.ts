"use client";

import { useMemo } from "react";
import type { DayEntry } from "@/lib/day";
import type { ISODate } from "@/lib/dates";
import { useAppStore, type ListId } from "@/store/app-store";
import { flattenTree, useBacklog, useDayEntries, useTree } from "@/store/selectors";
import type { FlatNode } from "../dnd/tree-dnd";

export interface ListModel {
  listId: ListId;
  flat: FlatNode[];
  /** Entry for each task id shown in the list. */
  entries: Map<string, DayEntry>;
  /** Task count and done count for each category shown. */
  groups: Map<string, { total: number; done: number }>;
  total: number;
  done: number;
}

function buildModel(listId: ListId, entries: DayEntry[], flat: FlatNode[]): ListModel {
  const byId = new Map(entries.map((e) => [e.task.id, e]));
  const groups = new Map<string, { total: number; done: number }>();
  for (const entry of entries) {
    const categoryId = entry.task.categoryId;
    if (!categoryId) continue;
    const g = groups.get(categoryId) ?? { total: 0, done: 0 };
    g.total++;
    if (entry.done) g.done++;
    groups.set(categoryId, g);
  }
  return {
    listId,
    flat,
    entries: byId,
    groups,
    total: entries.length,
    done: entries.filter((e) => e.done).length,
  };
}

const dayMoves = (e: DayEntry): ListId[] => (!e.task.recurrence && !e.done ? ["backlog"] : []);
const backlogMoves = (): ListId[] => ["day"];

export function useDayModel(date: ISODate): ListModel {
  const entries = useDayEntries(date);
  const tree = useTree(entries);
  const collapsed = useAppStore((s) => s.collapsed);
  return useMemo(
    () => buildModel("day", entries, flattenTree("day", tree, collapsed, dayMoves)),
    [entries, tree, collapsed],
  );
}

export function useBacklogModel(): ListModel {
  const tasks = useBacklog();
  const entries = useMemo(() => tasks.map((task): DayEntry => ({ task, done: false, carriedFrom: null })), [tasks]);
  const tree = useTree(entries);
  const collapsed = useAppStore((s) => s.collapsed);
  return useMemo(
    () => buildModel("backlog", entries, flattenTree("backlog", tree, collapsed, backlogMoves)),
    [entries, tree, collapsed],
  );
}
