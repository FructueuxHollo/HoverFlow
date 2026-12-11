"use client";

import { toast } from "sonner";
import { create } from "zustand";
import { defaultSettings, type DataAdapter } from "@/lib/data/adapter";
import { nextCategoryColor } from "@/lib/colors";
import { completionKey, entriesForDay, sortByOrder, statFor } from "@/lib/day";
import { todayISO, type ISODate } from "@/lib/dates";
import { uuid } from "@/lib/ids";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { POSITION_STEP, positionAfterAll, positionBeforeAll, positionBetween } from "@/lib/ordering";
import type { Recurrence } from "@/lib/recurrence";
import type { Account, Category, Completion, DailyStat, Settings, Snapshot, Task } from "@/lib/types";

export type ListId = "day" | "backlog";
export type Neighbor = { kind: "task" | "category"; id: string } | null;

export interface NewTaskInput {
  title: string;
  notes?: string | null;
  categoryId?: string | null;
  recurrence?: Recurrence | null;
  plannedDate?: ISODate | null;
}

interface AppState {
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  mode: "local" | "cloud";
  account: Account | null;
  tasks: Record<string, Task>;
  categories: Record<string, Category>;
  completions: Record<string, Completion>;
  stats: Record<string, DailyStat>;
  settings: Settings;
  today: ISODate;
  selectedDate: ISODate;
  collapsed: Record<string, true>;

  init(adapter: DataAdapter, account?: Account | null): Promise<void>;
  /** Saves the first name used to greet the user (auth profile or local settings). */
  setFirstName(name: string): Promise<void>;
  reload(): void;
  setToday(today: ISODate): void;
  setSelectedDate(date: ISODate): void;
  toggleCollapsed(key: string): void;

  createTask(input: NewTaskInput): Task;
  updateTask(id: string, patch: Partial<Omit<Task, "id" | "createdAt">>): void;
  deleteTask(id: string): void;
  toggleDone(taskId: string, date: ISODate): void;
  skipOccurrence(taskId: string, date: ISODate): void;
  planTask(taskId: string, date: ISODate | null): void;
  dropTask(input: {
    taskId: string;
    toList: ListId;
    date: ISODate;
    parentId: string | null;
    before: Neighbor;
    after: Neighbor;
  }): void;
  dropCategory(input: { categoryId: string; before: Neighbor; after: Neighbor }): void;

  createCategory(name: string, color?: string): Category;
  updateCategory(id: string, patch: Partial<Pick<Category, "name" | "color">>): void;
  deleteCategory(id: string): void;

  updateSettings(patch: Partial<Omit<Settings, "createdAt">>): void;
}

interface ScopeItem {
  kind: "task" | "category";
  id: string;
  position: number;
  createdAt: string;
}

const COLLAPSED_KEY = "hoverflow:collapsed";

let adapter: DataAdapter | null = null;
let pendingWrites = 0;
let reloadQueued = false;
let reloadTimer: ReturnType<typeof setTimeout> | null = null;

function readCollapsed(): Record<string, true> {
  try {
    return JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? "{}");
  } catch {
    return {};
  }
}

const byId = <T extends { id: string }>(items: T[]) => Object.fromEntries(items.map((i) => [i.id, i]));
const now = () => new Date().toISOString();

export const useAppStore = create<AppState>()((set, get) => {
  /** Writes through the adapter; on failure, warns and resyncs from the source of truth. */
  function persist(write: (a: DataAdapter) => Promise<void>) {
    if (!adapter) return;
    pendingWrites++;
    write(adapter)
      .catch((err: unknown) => {
        console.error(err);
        toast.error("La modification n'a pas pu être enregistrée", {
          description: err instanceof Error ? err.message : undefined,
        });
        reloadQueued = true;
      })
      .finally(() => {
        pendingWrites--;
        if (pendingWrites === 0 && reloadQueued) get().reload();
      });
  }

  function applySnapshot(snapshot: Snapshot) {
    set({
      tasks: byId(snapshot.tasks),
      categories: byId(snapshot.categories),
      completions: Object.fromEntries(snapshot.completions.map((c) => [completionKey(c.taskId, c.date), c])),
      stats: Object.fromEntries(snapshot.stats.map((s) => [s.date, s])),
      settings: snapshot.settings ?? defaultSettings(),
    });
  }

  /** Records the size and progress of past and current days to learn the user's rhythm. */
  function syncStats(dates: ISODate[]) {
    const { tasks, completions, stats, today } = get();
    const changed: DailyStat[] = [];
    const index = new Map(Object.entries(completions));
    for (const date of new Set(dates)) {
      if (date > today) continue;
      const stat = statFor(date, entriesForDay(Object.values(tasks), index, date));
      const prev = stats[date];
      if (!prev || prev.planned !== stat.planned || prev.done !== stat.done) changed.push(stat);
    }
    if (!changed.length) return;
    set({ stats: { ...get().stats, ...Object.fromEntries(changed.map((s) => [s.date, s])) } });
    persist((a) => a.upsertStats(changed));
  }

  function saveTasks(updated: Task[]) {
    if (!updated.length) return;
    set({ tasks: { ...get().tasks, ...byId(updated) } });
    persist((a) => a.upsertTasks(updated));
  }

  /** Siblings sharing an ordering scope: a category's tasks, or the top level. */
  function scopeItems(parentId: string | null): ScopeItem[] {
    const { tasks, categories } = get();
    const items: ScopeItem[] = Object.values(tasks)
      .filter((t) => (parentId ? t.categoryId === parentId : !t.categoryId || !categories[t.categoryId]))
      .map((t) => ({ kind: "task", id: t.id, position: t.position, createdAt: t.createdAt }));
    if (!parentId) {
      for (const c of Object.values(categories)) {
        items.push({ kind: "category", id: c.id, position: c.position, createdAt: c.createdAt });
      }
    }
    return items.sort(sortByOrder);
  }

  function endOfScope(parentId: string | null): number {
    return positionAfterAll(scopeItems(parentId).map((i) => i.position));
  }

  /**
   * Where a task lands by default: at the end of its category, or above everything
   * when it has none, so an uncategorized task can't hide below long categories.
   */
  function defaultPosition(categoryId: string | null): number {
    return categoryId ? endOfScope(categoryId) : positionBeforeAll(scopeItems(null).map((i) => i.position));
  }

  /** Spreads a scope's positions evenly when two neighbours got too close. */
  function rebalance(parentId: string | null) {
    const items = scopeItems(parentId);
    const { tasks, categories } = get();
    const taskUpdates: Task[] = [];
    const categoryUpdates: Category[] = [];
    items.forEach((item, i) => {
      const position = (i + 1) * POSITION_STEP;
      if (item.kind === "task") taskUpdates.push({ ...tasks[item.id], position });
      else categoryUpdates.push({ ...categories[item.id], position });
    });
    saveTasks(taskUpdates);
    if (categoryUpdates.length) {
      set({ categories: { ...get().categories, ...byId(categoryUpdates) } });
      persist((a) => a.upsertCategories(categoryUpdates));
    }
  }

  function positionOf(neighbor: Neighbor): number | null {
    if (!neighbor) return null;
    const { tasks, categories } = get();
    return neighbor.kind === "task"
      ? (tasks[neighbor.id]?.position ?? null)
      : (categories[neighbor.id]?.position ?? null);
  }

  function positionBetweenNeighbors(parentId: string | null, before: Neighbor, after: Neighbor): number {
    const first = positionBetween(positionOf(before), positionOf(after));
    if (first !== null) return first;
    rebalance(parentId);
    return positionBetween(positionOf(before), positionOf(after)) ?? endOfScope(parentId);
  }

  return {
    status: "idle",
    error: null,
    mode: "local",
    account: null,
    tasks: {},
    categories: {},
    completions: {},
    stats: {},
    settings: defaultSettings(),
    today: todayISO(),
    selectedDate: todayISO(),
    collapsed: {},

    async init(a, account = null) {
      adapter = a;
      const today = todayISO();
      set({ status: "loading", mode: a.mode, account, today, selectedDate: today, collapsed: readCollapsed() });
      try {
        applySnapshot(await a.load(today));
        // The day boundary depends on the user's setting, only known once loaded.
        const day = todayISO(get().settings.dayStartHour);
        set({ status: "ready", error: null, today: day, selectedDate: day });
        syncStats([day]);
      } catch (err) {
        console.error(err);
        set({ status: "error", error: err instanceof Error ? err.message : "Erreur inconnue" });
      }
    },

    reload() {
      if (!adapter) return;
      if (pendingWrites > 0) {
        reloadQueued = true;
        return;
      }
      reloadQueued = false;
      if (reloadTimer) clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async () => {
        try {
          const snapshot = await adapter!.load(get().today);
          // A local write started meanwhile: its data is newer, reload again afterwards.
          if (pendingWrites > 0) {
            reloadQueued = true;
            return;
          }
          applySnapshot(snapshot);
        } catch (err) {
          console.error(err);
        }
      }, 350);
    },

    setToday(today) {
      const { today: previous, selectedDate } = get();
      if (today === previous) return;
      set({ today, selectedDate: selectedDate === previous ? today : selectedDate });
      syncStats([previous, today]);
    },

    setSelectedDate(date) {
      set({ selectedDate: date });
    },

    toggleCollapsed(key) {
      const collapsed = { ...get().collapsed };
      if (collapsed[key]) delete collapsed[key];
      else collapsed[key] = true;
      set({ collapsed });
      try {
        localStorage.setItem(COLLAPSED_KEY, JSON.stringify(collapsed));
      } catch {
        // UI preference only.
      }
    },

    createTask(input) {
      const categoryId = input.categoryId && get().categories[input.categoryId] ? input.categoryId : null;
      const timestamp = now();
      const task: Task = {
        id: uuid(),
        title: input.title.trim(),
        notes: input.notes?.trim() || null,
        categoryId,
        recurrence: input.recurrence ?? null,
        plannedDate: input.recurrence ? null : (input.plannedDate ?? null),
        completedOn: null,
        position: defaultPosition(categoryId),
        pausedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      saveTasks([task]);
      syncStats([get().today, get().selectedDate]);
      return task;
    },

    updateTask(id, patch) {
      const current = get().tasks[id];
      if (!current) return;
      const next: Task = { ...current, ...patch, updatedAt: now() };
      if (patch.categoryId !== undefined && patch.categoryId !== current.categoryId && patch.position === undefined) {
        next.position = defaultPosition(patch.categoryId);
      }
      if (next.recurrence) {
        next.plannedDate = null;
        next.completedOn = null;
      }
      saveTasks([next]);
      syncStats([get().today, get().selectedDate]);
    },

    deleteTask(id) {
      const removed = get().tasks[id];
      if (!removed) return;
      const tasks = { ...get().tasks };
      delete tasks[id];
      const removedCompletions = Object.values(get().completions).filter((c) => c.taskId === id);
      const completions = Object.fromEntries(Object.entries(get().completions).filter(([, c]) => c.taskId !== id));
      set({ tasks, completions });
      persist((a) => a.deleteTask(id));
      syncStats([get().today, get().selectedDate]);

      toast("Tâche supprimée", {
        description: removed.title,
        duration: 6000,
        action: {
          label: "Annuler",
          onClick: () => {
            set({
              tasks: { ...get().tasks, [id]: removed },
              completions: {
                ...get().completions,
                ...Object.fromEntries(removedCompletions.map((c) => [completionKey(c.taskId, c.date), c])),
              },
            });
            persist(async (a) => {
              await a.upsertTasks([removed]);
              for (const c of removedCompletions) await a.upsertCompletion(c);
            });
            syncStats([get().today, get().selectedDate]);
          },
        },
      });
    },

    toggleDone(taskId, date) {
      const task = get().tasks[taskId];
      if (!task) return;
      if (task.recurrence) {
        const key = completionKey(taskId, date);
        const completions = { ...get().completions };
        if (completions[key]?.status === "done") {
          delete completions[key];
          set({ completions });
          persist((a) => a.deleteCompletion(taskId, date));
        } else {
          const completion: Completion = { taskId, date, status: "done", doneAt: now() };
          completions[key] = completion;
          set({ completions });
          persist((a) => a.upsertCompletion(completion));
        }
      } else if (task.completedOn === date) {
        saveTasks([{ ...task, completedOn: null, updatedAt: now() }]);
      } else {
        const plannedDate = !task.plannedDate || task.plannedDate > date ? date : task.plannedDate;
        saveTasks([{ ...task, completedOn: date, plannedDate, updatedAt: now() }]);
      }
      syncStats([date, get().today]);
    },

    skipOccurrence(taskId, date) {
      const completion: Completion = { taskId, date, status: "skipped", doneAt: now() };
      set({ completions: { ...get().completions, [completionKey(taskId, date)]: completion } });
      persist((a) => a.upsertCompletion(completion));
      syncStats([date, get().today]);
    },

    planTask(taskId, date) {
      const task = get().tasks[taskId];
      if (!task || task.recurrence) return;
      saveTasks([{ ...task, plannedDate: date, completedOn: null, updatedAt: now() }]);
      syncStats([get().today, get().selectedDate]);
    },

    dropTask({ taskId, toList, date, parentId, before, after }) {
      const task = get().tasks[taskId];
      if (!task) return;
      const next: Task = { ...task, categoryId: parentId, updatedAt: now() };
      // No visible sibling (empty or collapsed group): append to the group.
      next.position =
        !before && !after
          ? task.categoryId === parentId
            ? task.position
            : endOfScope(parentId)
          : positionBetweenNeighbors(parentId, before, after);
      if (!task.recurrence) {
        if (toList === "day" && (!task.plannedDate || task.plannedDate > date)) next.plannedDate = date;
        if (toList === "backlog") {
          next.plannedDate = null;
          next.completedOn = null;
        }
      }
      saveTasks([next]);
      if (next.plannedDate !== task.plannedDate) syncStats([get().today, date]);
    },

    dropCategory({ categoryId, before, after }) {
      const category = get().categories[categoryId];
      if (!category) return;
      const updated = { ...category, position: positionBetweenNeighbors(null, before, after) };
      set({ categories: { ...get().categories, [categoryId]: updated } });
      persist((a) => a.upsertCategories([updated]));
    },

    createCategory(name, color) {
      const category: Category = {
        id: uuid(),
        name: name.trim(),
        color: color ?? nextCategoryColor(Object.values(get().categories).map((c) => c.color)),
        position: endOfScope(null),
        createdAt: now(),
      };
      set({ categories: { ...get().categories, [category.id]: category } });
      persist((a) => a.upsertCategories([category]));
      return category;
    },

    updateCategory(id, patch) {
      const current = get().categories[id];
      if (!current) return;
      const updated = { ...current, ...patch };
      set({ categories: { ...get().categories, [id]: updated } });
      persist((a) => a.upsertCategories([updated]));
    },

    deleteCategory(id) {
      const category = get().categories[id];
      if (!category) return;
      // Its tasks become top-level items, placed where the category was.
      const orphans = Object.values(get().tasks)
        .filter((t) => t.categoryId === id)
        .sort(sortByOrder);
      const step = POSITION_STEP / (orphans.length + 1) / 4;
      const moved = orphans.map((t, i) => ({
        ...t,
        categoryId: null,
        position: category.position + step * i,
        updatedAt: now(),
      }));
      const categories = { ...get().categories };
      delete categories[id];
      set({ categories, tasks: { ...get().tasks, ...byId(moved) } });
      persist(async (a) => {
        await a.upsertTasks(moved);
        await a.deleteCategory(id);
      });
    },

    updateSettings(patch) {
      const settings = { ...get().settings, ...patch };
      set({ settings });
      persist((a) => a.saveSettings(settings));
      if (patch.dayStartHour !== undefined) get().setToday(todayISO(settings.dayStartHour));
    },

    async setFirstName(name) {
      const firstName = name.trim();
      const { account, mode } = get();
      if (mode === "cloud" && account) {
        const previous = account.firstName;
        set({ account: { ...account, firstName: firstName || null } });
        const { error } = await getSupabaseBrowserClient().auth.updateUser({ data: { first_name: firstName } });
        if (error) {
          set({ account: { ...account, firstName: previous } });
          toast.error("Le prénom n'a pas pu être enregistré", { description: error.message });
        }
      } else {
        get().updateSettings({ displayName: firstName || undefined });
      }
    },
  };
});
