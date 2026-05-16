export const COLORS = ["strawberry", "lemon", "melon", "soda", "grape"] as const;
export type Color = (typeof COLORS)[number];

export type Cell = Color | null;
export type Board = Cell[][];

export const COLS = 6;
export const ROWS = 13;
export const VISIBLE_ROWS = 12;

export type Rotation = 0 | 1 | 2 | 3;

export type Pair = {
  pivot: { row: number; col: number; color: Color };
  rotation: Rotation;
  orbitColor: Color;
};

export type Phase = "idle" | "falling" | "locking" | "resolving" | "over";

export type GameState = {
  board: Board;
  current: Pair | null;
  next: [Color, Color][];
  score: number;
  chain: number;
  bestChain: number;
  bestScore: number;
  level: number;
  totalCleared: number;
  popping: { row: number; col: number; color: Color }[];
  phase: Phase;
  paused: boolean;
};

export type GameEvent =
  | { type: "move" }
  | { type: "rotate" }
  | { type: "lock" }
  | { type: "pop"; chain: number }
  | { type: "levelup"; level: number }
  | { type: "gameover" };
