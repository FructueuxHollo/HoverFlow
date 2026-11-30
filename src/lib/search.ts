import type { Category, Task } from "./types";

/** Lowercase and strip accents so "etude" finds "Études". */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export interface SearchHit {
  task: Task;
  score: number;
}

function termScore(term: string, title: string, category: string, notes: string): number {
  if (title.startsWith(term)) return 100;
  if (new RegExp(`(^|[^\\p{L}\\p{N}])${escape(term)}`, "u").test(title)) return 70;
  if (title.includes(term)) return 50;
  if (category.includes(term)) return 30;
  if (notes.includes(term)) return 15;
  return 0;
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Finds tasks whose title, category or notes contain every word of the query.
 * Title matches rank first; finished one-off tasks come after the active ones.
 */
export function searchTasks(
  tasks: Iterable<Task>,
  categories: Record<string, Category>,
  query: string,
  limit = 30,
): SearchHit[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const hits: SearchHit[] = [];
  for (const task of tasks) {
    const title = normalize(task.title);
    const category = task.categoryId ? normalize(categories[task.categoryId]?.name ?? "") : "";
    const notes = normalize(task.notes ?? "");
    let score = 0;
    for (const term of terms) {
      const s = termScore(term, title, category, notes);
      if (!s) {
        score = 0;
        break;
      }
      score += s;
    }
    if (!score) continue;
    if (task.completedOn) score -= 200;
    hits.push({ task, score });
  }
  return hits.sort((a, b) => b.score - a.score || a.task.title.localeCompare(b.task.title, "fr")).slice(0, limit);
}
