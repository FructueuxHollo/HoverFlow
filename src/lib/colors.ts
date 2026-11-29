/** Distinct hues that stay readable on light and dark backgrounds. */
export const CATEGORY_PALETTE = [
  "#6366f1", // indigo
  "#f97316", // orange
  "#10b981", // emerald
  "#ec4899", // pink
  "#0ea5e9", // sky
  "#eab308", // yellow
  "#8b5cf6", // violet
  "#ef4444", // red
  "#14b8a6", // teal
  "#84cc16", // lime
  "#d946ef", // fuchsia
  "#64748b", // slate
] as const;

/** Picks the first unused palette color, or the least used one. */
export function nextCategoryColor(used: string[]): string {
  const counts = new Map<string, number>(CATEGORY_PALETTE.map((c) => [c, 0]));
  for (const color of used) {
    const key = color.toLowerCase();
    if (counts.has(key)) counts.set(key, counts.get(key)! + 1);
  }
  let best: string = CATEGORY_PALETTE[0];
  let bestCount = Infinity;
  for (const color of CATEGORY_PALETTE) {
    const count = counts.get(color)!;
    if (count < bestCount) {
      best = color;
      bestCount = count;
    }
  }
  return best;
}
