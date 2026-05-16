import { Board, COLORS, COLS, Color, Pair, Rotation } from "./types";
import { cloneBoard, inBounds } from "./board";

const ORBIT_OFFSET: Record<Rotation, [number, number]> = {
  0: [-1, 0],
  1: [0, 1],
  2: [1, 0],
  3: [0, -1],
};

export function orbitPosition(pair: Pair): { row: number; col: number } {
  const [dr, dc] = ORBIT_OFFSET[pair.rotation];
  return { row: pair.pivot.row + dr, col: pair.pivot.col + dc };
}

export function randomColor(): Color {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

export function randomPair(): [Color, Color] {
  return [randomColor(), randomColor()];
}

export function spawnPair(colors: [Color, Color]): Pair {
  return {
    pivot: { row: 1, col: 2, color: colors[0] },
    rotation: 0,
    orbitColor: colors[1],
  };
}

function fits(board: Board, row: number, col: number): boolean {
  if (col < 0 || col >= COLS) return false;
  if (row < 0) return true;
  if (row >= board.length) return false;
  return board[row][col] === null;
}

export function pairFits(board: Board, pair: Pair): boolean {
  const orbit = orbitPosition(pair);
  return (
    fits(board, pair.pivot.row, pair.pivot.col) &&
    fits(board, orbit.row, orbit.col)
  );
}

export function tryMove(board: Board, pair: Pair, drow: number, dcol: number): Pair | null {
  const moved: Pair = {
    ...pair,
    pivot: { ...pair.pivot, row: pair.pivot.row + drow, col: pair.pivot.col + dcol },
  };
  return pairFits(board, moved) ? moved : null;
}

export function tryRotate(board: Board, pair: Pair, dir: 1 | -1): Pair | null {
  const nextRotation = (((pair.rotation + dir) % 4) + 4) % 4 as Rotation;
  const candidates: [number, number][] = [
    [0, 0],
    [0, dir === 1 ? -1 : 1],
    [0, dir === 1 ? 1 : -1],
    [-1, 0],
  ];
  for (const [dr, dc] of candidates) {
    const candidate: Pair = {
      ...pair,
      rotation: nextRotation,
      pivot: { ...pair.pivot, row: pair.pivot.row + dr, col: pair.pivot.col + dc },
    };
    if (pairFits(board, candidate)) return candidate;
  }
  return null;
}

export function lockPair(board: Board, pair: Pair): Board {
  const next = cloneBoard(board);
  const orbit = orbitPosition(pair);
  if (inBounds(pair.pivot.row, pair.pivot.col)) {
    next[pair.pivot.row][pair.pivot.col] = pair.pivot.color;
  }
  if (inBounds(orbit.row, orbit.col)) {
    next[orbit.row][orbit.col] = pair.orbitColor;
  }
  return next;
}

export function hardDropDistance(board: Board, pair: Pair): number {
  let d = 0;
  while (tryMove(board, { ...pair, pivot: { ...pair.pivot, row: pair.pivot.row + d } }, 1, 0)) {
    d++;
  }
  return d;
}
