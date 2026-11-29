import type { ISODate } from "./dates";
import { occursOn } from "./recurrence";
import type { Category, Completion, DailyStat, Task } from "./types";

export const completionKey = (taskId: string, date: ISODate) => `${taskId}|${date}`;
export type CompletionIndex = Map<string, Completion>;

export function indexCompletions(completions: Iterable<Completion>): CompletionIndex {
  const index: CompletionIndex = new Map();
  for (const c of completions) index.set(completionKey(c.taskId, c.date), c);
  return index;
}

export interface DayEntry {
  task: Task;
  done: boolean;
  /** For a one-off task carried over from a previous day: the day it was first planned. */
  carriedFrom: ISODate | null;
}

/**
 * The to-do of a given day:
 * - every active recurring task whose rule matches the day (unless skipped that day);
 * - every one-off task planned on or before the day that was not done before it
 *   (unfinished tasks are carried to the next day automatically).
 */
export function entriesForDay(tasks: Iterable<Task>, completions: CompletionIndex, date: ISODate): DayEntry[] {
  const entries: DayEntry[] = [];
  for (const task of tasks) {
    if (task.recurrence) {
      if (task.pausedAt || !occursOn(task.recurrence, date)) continue;
      const completion = completions.get(completionKey(task.id, date));
      if (completion?.status === "skipped") continue;
      entries.push({ task, done: completion?.status === "done", carriedFrom: null });
      continue;
    }
    if (!task.plannedDate || task.plannedDate > date) continue;
    if (task.completedOn && task.completedOn < date) continue;
    const done = task.completedOn === date;
    entries.push({ task, done, carriedFrom: !done && task.plannedDate < date ? task.plannedDate : null });
  }
  return entries;
}

/** Tasks waiting in the Chantier: one-off, not done, not on today's to-do yet. */
export function backlogTasks(tasks: Iterable<Task>, today: ISODate): Task[] {
  const result: Task[] = [];
  for (const task of tasks) {
    if (task.recurrence || task.completedOn) continue;
    if (task.plannedDate && task.plannedDate <= today) continue;
    result.push(task);
  }
  return result;
}

export function statFor(date: ISODate, entries: DayEntry[]): DailyStat {
  return { date, planned: entries.length, done: entries.filter((e) => e.done).length };
}

export type TreeNode<T extends { task: Task }> =
  { kind: "category"; category: Category; children: T[] } | { kind: "task"; item: T };

const byOrder = (a: { position: number; createdAt: string; id: string }, b: typeof a) =>
  a.position - b.position || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);

/**
 * Groups items by category. Categories and uncategorized tasks share the same
 * top-level ordering; categories without any item are omitted.
 */
export function buildTree<T extends { task: Task }>(items: T[], categories: Map<string, Category>): TreeNode<T>[] {
  const groups = new Map<string, T[]>();
  const loose: T[] = [];
  for (const item of items) {
    const categoryId = item.task.categoryId;
    if (categoryId && categories.has(categoryId)) {
      const list = groups.get(categoryId) ?? [];
      list.push(item);
      groups.set(categoryId, list);
    } else {
      loose.push(item);
    }
  }
  const top: { order: { position: number; createdAt: string; id: string }; node: TreeNode<T> }[] = [];
  for (const [categoryId, children] of groups) {
    const category = categories.get(categoryId)!;
    children.sort((a, b) => byOrder(a.task, b.task));
    top.push({ order: category, node: { kind: "category", category, children } });
  }
  for (const item of loose) top.push({ order: item.task, node: { kind: "task", item } });
  top.sort((a, b) => byOrder(a.order, b.order));
  return top.map((t) => t.node);
}

export const sortByOrder = byOrder;
