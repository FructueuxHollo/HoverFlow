import type { SupabaseClient } from "@supabase/supabase-js";
import { addDaysISO, DEFAULT_DAY_START_HOUR, type ISODate } from "../dates";
import type { Recurrence } from "../recurrence";
import type { Category, Completion, DailyStat, Settings, Task } from "../types";
import { defaultSettings, HISTORY_DAYS, type DataAdapter } from "./adapter";

interface TaskRow {
  id: string;
  title: string;
  notes: string | null;
  category_id: string | null;
  recurrence: Recurrence | null;
  planned_date: string | null;
  completed_on: string | null;
  position: number;
  paused_at: string | null;
  created_at: string;
  updated_at: string;
}

const toTask = (r: TaskRow): Task => ({
  id: r.id,
  title: r.title,
  notes: r.notes,
  categoryId: r.category_id,
  recurrence: r.recurrence,
  plannedDate: r.planned_date,
  completedOn: r.completed_on,
  position: r.position,
  pausedAt: r.paused_at,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const fromTask = (t: Task) => ({
  id: t.id,
  title: t.title,
  notes: t.notes,
  category_id: t.categoryId,
  recurrence: t.recurrence,
  planned_date: t.plannedDate,
  completed_on: t.completedOn,
  position: t.position,
  paused_at: t.pausedAt,
  created_at: t.createdAt,
});

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

export function createSupabaseAdapter(supabase: SupabaseClient): DataAdapter {
  return {
    mode: "cloud",

    async load(today: ISODate) {
      const since = addDaysISO(today, -HISTORY_DAYS);
      const [tasks, categories, completions, stats, settings] = await Promise.all([
        supabase.from("tasks").select("*").or(`completed_on.is.null,completed_on.gte.${since}`),
        supabase.from("categories").select("*"),
        supabase.from("completions").select("task_id,date,status,done_at").gte("date", since),
        supabase.from("daily_stats").select("date,planned,done").gte("date", since),
        supabase.from("user_settings").select("*").maybeSingle(),
      ]);

      let userSettings: Settings;
      const s = check(settings);
      if (s) {
        userSettings = {
          suggestionsEnabled: s.suggestions_enabled,
          dailyRecapEnabled: s.daily_recap_enabled,
          dayStartHour: s.day_start_hour ?? DEFAULT_DAY_START_HOUR,
          createdAt: s.created_at,
        };
      } else {
        userSettings = defaultSettings();
        check(await supabase.from("user_settings").insert({}));
      }

      return {
        tasks: ((check(tasks) ?? []) as TaskRow[]).map(toTask),
        categories: (check(categories) ?? []).map((c): Category => ({
          id: c.id,
          name: c.name,
          color: c.color,
          position: c.position,
          createdAt: c.created_at,
        })),
        completions: (check(completions) ?? []).map((c): Completion => ({
          taskId: c.task_id,
          date: c.date,
          status: c.status,
          doneAt: c.done_at,
        })),
        stats: (check(stats) ?? []) as DailyStat[],
        settings: userSettings,
      };
    },

    async upsertTasks(tasks) {
      if (tasks.length) check(await supabase.from("tasks").upsert(tasks.map(fromTask)));
    },
    async deleteTask(id) {
      check(await supabase.from("tasks").delete().eq("id", id));
    },
    async upsertCategories(categories) {
      if (!categories.length) return;
      check(
        await supabase.from("categories").upsert(
          categories.map((c) => ({
            id: c.id,
            name: c.name,
            color: c.color,
            position: c.position,
            created_at: c.createdAt,
          })),
        ),
      );
    },
    async deleteCategory(id) {
      check(await supabase.from("categories").delete().eq("id", id));
    },
    async upsertCompletion(c) {
      check(
        await supabase
          .from("completions")
          .upsert({ task_id: c.taskId, date: c.date, status: c.status, done_at: c.doneAt }),
      );
    },
    async deleteCompletion(taskId, date) {
      check(await supabase.from("completions").delete().eq("task_id", taskId).eq("date", date));
    },
    async upsertStats(stats) {
      if (stats.length) check(await supabase.from("daily_stats").upsert(stats));
    },
    async saveSettings(s) {
      check(
        await supabase
          .from("user_settings")
          .update({
            suggestions_enabled: s.suggestionsEnabled,
            daily_recap_enabled: s.dailyRecapEnabled,
            day_start_hour: s.dayStartHour,
          })
          .not("user_id", "is", null),
      );
    },

    subscribe(onChange) {
      const channel = supabase.channel("hoverflow-sync");
      for (const table of ["tasks", "categories", "completions", "user_settings"]) {
        channel.on("postgres_changes", { event: "*", schema: "public", table }, () => onChange());
      }
      channel.subscribe();
      const onFocus = () => {
        if (document.visibilityState === "visible") onChange();
      };
      document.addEventListener("visibilitychange", onFocus);
      return () => {
        document.removeEventListener("visibilitychange", onFocus);
        void supabase.removeChannel(channel);
      };
    },
  };
}
