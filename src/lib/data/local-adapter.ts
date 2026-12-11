import type { Snapshot } from "../types";
import { defaultSettings, type DataAdapter } from "./adapter";

const KEY = "hoverflow:data:v1";

function read(): Snapshot {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Snapshot;
  } catch {
    // Corrupted or unavailable storage: start fresh.
  }
  return { tasks: [], categories: [], completions: [], stats: [], settings: defaultSettings() };
}

function write(mutate: (data: Snapshot) => void) {
  const data = read();
  mutate(data);
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked: the in-memory store keeps working for this session.
  }
}

function upsertBy<T>(list: T[], items: T[], key: (item: T) => string) {
  const index = new Map(list.map((item, i) => [key(item), i]));
  for (const item of items) {
    const i = index.get(key(item));
    if (i === undefined) list.push(item);
    else list[i] = item;
  }
}

/** Device-only storage, used when Supabase is not configured (demo / offline mode). */
export function createLocalAdapter(): DataAdapter {
  return {
    mode: "local",
    async load() {
      const data = read();
      // Settings saved before a field existed get its default.
      data.settings = { ...defaultSettings(), ...data.settings };
      if (!localStorage.getItem(KEY)) write(() => {});
      return data;
    },
    async upsertTasks(tasks) {
      write((d) => upsertBy(d.tasks, tasks, (t) => t.id));
    },
    async deleteTask(id) {
      write((d) => {
        d.tasks = d.tasks.filter((t) => t.id !== id);
        d.completions = d.completions.filter((c) => c.taskId !== id);
      });
    },
    async upsertCategories(categories) {
      write((d) => upsertBy(d.categories, categories, (c) => c.id));
    },
    async deleteCategory(id) {
      write((d) => {
        d.categories = d.categories.filter((c) => c.id !== id);
        d.tasks = d.tasks.map((t) => (t.categoryId === id ? { ...t, categoryId: null } : t));
      });
    },
    async upsertCompletion(completion) {
      write((d) => upsertBy(d.completions, [completion], (c) => `${c.taskId}|${c.date}`));
    },
    async deleteCompletion(taskId, date) {
      write((d) => {
        d.completions = d.completions.filter((c) => !(c.taskId === taskId && c.date === date));
      });
    },
    async upsertStats(stats) {
      write((d) => upsertBy(d.stats, stats, (s) => s.date));
    },
    async saveSettings(settings) {
      write((d) => {
        d.settings = settings;
      });
    },
    subscribe(onChange) {
      const handler = (event: StorageEvent) => {
        if (event.key === KEY) onChange();
      };
      window.addEventListener("storage", handler);
      return () => window.removeEventListener("storage", handler);
    },
  };
}
