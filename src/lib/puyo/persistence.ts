const KEY = "puyo-parfait/bests/v1";

export type Bests = { bestScore: number; bestChain: number };

export const EMPTY_BESTS: Bests = { bestScore: 0, bestChain: 0 };

export function loadBests(): Bests {
  if (typeof window === "undefined") return EMPTY_BESTS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY_BESTS;
    const parsed = JSON.parse(raw) as Partial<Bests>;
    return {
      bestScore: typeof parsed.bestScore === "number" ? parsed.bestScore : 0,
      bestChain: typeof parsed.bestChain === "number" ? parsed.bestChain : 0,
    };
  } catch {
    return EMPTY_BESTS;
  }
}

export function saveBests(bests: Bests): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(bests));
  } catch {
    // localStorage may be disabled (private mode, quota) — ignore
  }
}
