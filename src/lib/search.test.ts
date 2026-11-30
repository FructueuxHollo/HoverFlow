import { describe, expect, it } from "vitest";
import { normalize, searchTasks } from "./search";
import type { Category, Task } from "./types";

function task(id: string, title: string, extra: Partial<Task> = {}): Task {
  return {
    id,
    title,
    notes: null,
    categoryId: null,
    recurrence: null,
    plannedDate: null,
    completedOn: null,
    position: 0,
    pausedAt: null,
    createdAt: "",
    updatedAt: "",
    ...extra,
  };
}

const categories: Record<string, Category> = {
  c1: { id: "c1", name: "Études & bourses", color: "#000", position: 0, createdAt: "" },
};

describe("searchTasks", () => {
  it("ignores case and accents", () => {
    expect(normalize("  Études ")).toBe("etudes");
    const hits = searchTasks([task("a", "Préparer le rapport")], {}, "PREPARER");
    expect(hits.map((h) => h.task.id)).toEqual(["a"]);
  });

  it("requires every word and ranks title matches above category and notes", () => {
    const tasks = [
      task("notes", "Envoyer le mail", { notes: "rapport hebdo" }),
      task("cat", "Dossier", { categoryId: "c1" }),
      task("title", "Rapport hebdo"),
    ];
    expect(searchTasks(tasks, categories, "rapport hebdo").map((h) => h.task.id)).toEqual(["title", "notes"]);
    expect(searchTasks(tasks, categories, "bourses").map((h) => h.task.id)).toEqual(["cat"]);
    expect(searchTasks(tasks, categories, "rapport zzz")).toEqual([]);
  });

  it("puts finished one-off tasks last", () => {
    const tasks = [task("done", "Rapport", { completedOn: "2026-11-01" }), task("open", "Rapport final")];
    expect(searchTasks(tasks, {}, "rapport").map((h) => h.task.id)).toEqual(["open", "done"]);
  });

  it("returns nothing for an empty query", () => {
    expect(searchTasks([task("a", "x")], {}, "   ")).toEqual([]);
  });
});
