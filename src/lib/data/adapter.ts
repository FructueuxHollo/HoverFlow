import { DEFAULT_DAY_START_HOUR, type ISODate } from "../dates";
import type { Category, Completion, DailyStat, Settings, Snapshot, Task } from "../types";

/** One-off tasks finished more than this many days ago are not loaded. */
export const HISTORY_DAYS = 120;

/**
 * Persistence boundary. The UI works on an in-memory store and writes through an
 * adapter: Supabase when configured, otherwise the browser's local storage.
 */
export interface DataAdapter {
  readonly mode: "cloud" | "local";
  load(today: ISODate): Promise<Snapshot>;
  upsertTasks(tasks: Task[]): Promise<void>;
  deleteTask(id: string): Promise<void>;
  upsertCategories(categories: Category[]): Promise<void>;
  deleteCategory(id: string): Promise<void>;
  upsertCompletion(completion: Completion): Promise<void>;
  deleteCompletion(taskId: string, date: ISODate): Promise<void>;
  upsertStats(stats: DailyStat[]): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  /** Calls `onChange` when data changed elsewhere (another device or tab). */
  subscribe(onChange: () => void): () => void;
}

export function defaultSettings(): Settings {
  return {
    suggestionsEnabled: true,
    dailyRecapEnabled: true,
    dayStartHour: DEFAULT_DAY_START_HOUR,
    createdAt: new Date().toISOString(),
  };
}
