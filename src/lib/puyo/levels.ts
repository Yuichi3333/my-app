const PUYOS_PER_LEVEL = 30;
const BASE_INTERVAL_MS = 750;
const SPEED_FACTOR = 0.85;
const MIN_INTERVAL_MS = 120;

export function levelFromCleared(totalCleared: number): number {
  return 1 + Math.floor(totalCleared / PUYOS_PER_LEVEL);
}

export function fallIntervalForLevel(level: number): number {
  return Math.max(
    MIN_INTERVAL_MS,
    Math.round(BASE_INTERVAL_MS * Math.pow(SPEED_FACTOR, level - 1)),
  );
}

export function puyosUntilNextLevel(totalCleared: number): number {
  return PUYOS_PER_LEVEL - (totalCleared % PUYOS_PER_LEVEL);
}
