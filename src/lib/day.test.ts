import { describe, expect, it } from "vitest";
import { backlogTasks, buildTree, entriesForDay, indexCompletions } from "./day";
import type { Category, Completion, Task } from "./types";

const task = (patch: Partial<Task>): Task => ({
  id: patch.id ?? "t",
  title: "Tâche",
  notes: null,
  categoryId: null,
  recurrence: null,
  plannedDate: null,
  completedOn: null,
  position: 0,
  pausedAt: null,
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
  ...patch,
});

describe("entriesForDay", () => {
  const daily = task({ id: "daily", recurrence: { rule: { freq: "daily", interval: 1 }, start: "2026-11-01" } });

  it("includes recurring occurrences and their completion state", () => {
    const completions: Completion[] = [{ taskId: "daily", date: "2026-11-20", status: "done", doneAt: "" }];
    const idx = indexCompletions(completions);
    expect(entriesForDay([daily], idx, "2026-11-20")[0].done).toBe(true);
    expect(entriesForDay([daily], idx, "2026-11-21")[0].done).toBe(false);
  });

  it("hides skipped and paused recurring tasks", () => {
    const idx = indexCompletions([{ taskId: "daily", date: "2026-11-20", status: "skipped", doneAt: "" }]);
    expect(entriesForDay([daily], idx, "2026-11-20")).toHaveLength(0);
    expect(entriesForDay([{ ...daily, pausedAt: "x" }], new Map(), "2026-11-21")).toHaveLength(0);
  });

  it("carries an unfinished one-off task forward until it is done", () => {
    const t = task({ id: "a", plannedDate: "2026-11-20" });
    expect(entriesForDay([t], new Map(), "2026-11-19")).toHaveLength(0);
    expect(entriesForDay([t], new Map(), "2026-11-20")[0].carriedFrom).toBeNull();
    expect(entriesForDay([t], new Map(), "2026-11-23")[0].carriedFrom).toBe("2026-11-20");

    const done = { ...t, completedOn: "2026-11-22" };
    expect(entriesForDay([done], new Map(), "2026-11-21")[0].done).toBe(false);
    expect(entriesForDay([done], new Map(), "2026-11-22")[0].done).toBe(true);
    expect(entriesForDay([done], new Map(), "2026-11-23")).toHaveLength(0);
  });
});

describe("backlogTasks", () => {
  it("keeps unplanned and future-planned one-off tasks", () => {
    const tasks = [
      task({ id: "free" }),
      task({ id: "future", plannedDate: "2026-12-01" }),
      task({ id: "today", plannedDate: "2026-11-29" }),
      task({ id: "done", completedOn: "2026-11-28" }),
    ];
    expect(backlogTasks(tasks, "2026-11-29").map((t) => t.id)).toEqual(["free", "future"]);
  });
});

describe("buildTree", () => {
  it("interleaves categories and loose tasks by position", () => {
    const cats = new Map<string, Category>([
      ["c1", { id: "c1", name: "Maison", color: "#000", position: 2000, createdAt: "" }],
      ["c2", { id: "c2", name: "Vide", color: "#000", position: 500, createdAt: "" }],
    ]);
    const items = [
      { task: task({ id: "x", position: 1000 }) },
      { task: task({ id: "y", categoryId: "c1", position: 20 }) },
      { task: task({ id: "z", categoryId: "c1", position: 10 }) },
      { task: task({ id: "w", position: 3000 }) },
    ];
    const tree = buildTree(items, cats);
    expect(tree.map((n) => (n.kind === "category" ? n.category.id : n.item.task.id))).toEqual(["x", "c1", "w"]);
    const cat = tree[1];
    expect(cat.kind === "category" && cat.children.map((c) => c.task.id)).toEqual(["z", "y"]);
  });
});
