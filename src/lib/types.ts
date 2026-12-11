import type { ISODate } from "./dates";
import type { Recurrence } from "./recurrence";

export interface Category {
  id: string;
  name: string;
  /** Hex color, e.g. `#3b82f6`. */
  color: string;
  /** Order among top-level items (categories and uncategorized tasks share this space). */
  position: number;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  notes: string | null;
  categoryId: string | null;
  /** Set for recurring tasks; null for one-off ("chantier") tasks. */
  recurrence: Recurrence | null;
  /**
   * One-off tasks only. null = waiting in the Chantier. A date = the task is on that
   * day's to-do and is carried forward every following day until it is done.
   */
  plannedDate: ISODate | null;
  /** One-off tasks only: the day the task was done. */
  completedOn: ISODate | null;
  /** Order inside its category, or among top-level items when uncategorized. */
  position: number;
  /** Recurring tasks can be paused; a paused task produces no occurrence. */
  pausedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** State of one occurrence of a recurring task on a given day. */
export interface Completion {
  taskId: string;
  date: ISODate;
  status: "done" | "skipped";
  doneAt: string;
}

/** Snapshot of a day's to-do, used for the recap and to learn the user's rhythm. */
export interface DailyStat {
  date: ISODate;
  planned: number;
  done: number;
}

export interface Settings {
  suggestionsEnabled: boolean;
  dailyRecapEnabled: boolean;
  /** Hour the day starts at (0–12 that morning, 18–23 the evening before). */
  dayStartHour: number;
  /** When the account started being used: the 30-day observation period starts here. */
  createdAt: string;
  /** Local mode only; with an account the first name lives in the auth profile. */
  displayName?: string;
}

export interface Account {
  email: string;
  firstName: string | null;
}

export interface Snapshot {
  tasks: Task[];
  categories: Category[];
  completions: Completion[];
  stats: DailyStat[];
  settings: Settings;
}

export const isRecurring = (task: Task) => task.recurrence !== null;
