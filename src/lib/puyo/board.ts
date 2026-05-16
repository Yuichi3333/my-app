import { Board, Cell, Color, COLS, ROWS } from "./types";

export function emptyBoard(): Board {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null));
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.slice());
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS;
}

export function applyGravity(board: Board): { board: Board; moved: boolean } {
  const next = cloneBoard(board);
  let moved = false;
  for (let c = 0; c < COLS; c++) {
    let writeRow = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      const v = next[r][c];
      if (v !== null) {
        if (writeRow !== r) {
          next[writeRow][c] = v;
          next[r][c] = null;
          moved = true;
        }
        writeRow--;
      }
    }
  }
  return { board: next, moved };
}

export function findGroups(board: Board, minSize = 4): { color: Color; cells: { row: number; col: number }[] }[] {
  const seen: boolean[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  const groups: { color: Color; cells: { row: number; col: number }[] }[] = [];
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const color = board[r][c];
      if (!color || seen[r][c]) continue;
      const stack = [{ row: r, col: c }];
      const cells: { row: number; col: number }[] = [];
      seen[r][c] = true;
      while (stack.length) {
        const { row, col } = stack.pop()!;
        cells.push({ row, col });
        for (const [dr, dc] of dirs) {
          const nr = row + dr;
          const nc = col + dc;
          if (!inBounds(nr, nc) || seen[nr][nc]) continue;
          if (board[nr][nc] === color) {
            seen[nr][nc] = true;
            stack.push({ row: nr, col: nc });
          }
        }
      }
      if (cells.length >= minSize) groups.push({ color, cells });
    }
  }
  return groups;
}

export function removeGroups(
  board: Board,
  groups: { cells: { row: number; col: number }[] }[],
): Board {
  const next = cloneBoard(board);
  for (const g of groups) {
    for (const { row, col } of g.cells) {
      next[row][col] = null;
    }
  }
  return next;
}
