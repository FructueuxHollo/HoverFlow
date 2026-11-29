export const POSITION_STEP = 1024;
const MIN_GAP = 1e-6;

/**
 * Fractional index between two neighbours (either may be missing).
 * Returns null when the neighbours are too close: the caller must rebalance.
 */
export function positionBetween(before: number | null, after: number | null): number | null {
  if (before === null && after === null) return POSITION_STEP;
  if (before === null) return after! - POSITION_STEP;
  if (after === null) return before + POSITION_STEP;
  if (after - before < MIN_GAP) return null;
  return (before + after) / 2;
}

export function positionAfterAll(positions: number[]): number {
  return positions.length ? Math.max(...positions) + POSITION_STEP : POSITION_STEP;
}

export function positionBeforeAll(positions: number[]): number {
  return positions.length ? Math.min(...positions) - POSITION_STEP : POSITION_STEP;
}
