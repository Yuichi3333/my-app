import { Board, COLS, Color, GameEvent, GameState, Pair, ROWS, VISIBLE_ROWS } from "./types";
import { applyGravity, emptyBoard, findGroups, removeGroups } from "./board";
import {
  hardDropDistance,
  lockPair,
  orbitPosition,
  randomPair,
  spawnPair,
  tryMove,
  tryRotate,
} from "./pair";
import { chainScore } from "./score";
import { fallIntervalForLevel, levelFromCleared } from "./levels";
import { Bests, loadBests, saveBests } from "./persistence";

const SOFT_DROP_INTERVAL_MS = 60;
const POP_FLASH_MS = 360;
const POP_SETTLE_MS = 180;
const QUEUE_SIZE = 3;

function makeQueue(): [Color, Color][] {
  return Array.from({ length: QUEUE_SIZE }, () => randomPair());
}

function freshState(bests: Bests): GameState {
  const next = makeQueue();
  const colors = next.shift()!;
  next.push(randomPair());
  return {
    board: emptyBoard(),
    current: spawnPair(colors),
    next,
    score: 0,
    chain: 0,
    bestChain: bests.bestChain,
    bestScore: bests.bestScore,
    level: 1,
    totalCleared: 0,
    popping: [],
    phase: "falling",
    paused: false,
  };
}

export class PuyoEngine {
  private state: GameState;
  private listeners = new Set<() => void>();
  private eventListeners = new Set<(ev: GameEvent) => void>();
  private tickHandle: ReturnType<typeof setTimeout> | null = null;
  private resolveHandle: ReturnType<typeof setTimeout> | null = null;
  private softDropping = false;
  private disposed = false;
  private resolveToken = 0;

  static readonly DIMS = { COLS, ROWS, VISIBLE_ROWS };

  constructor() {
    this.state = freshState(loadBests());
    this.scheduleTick();
  }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = (): GameState => this.state;

  onEvent = (fn: (ev: GameEvent) => void): (() => void) => {
    this.eventListeners.add(fn);
    return () => this.eventListeners.delete(fn);
  };

  dispose = () => {
    this.disposed = true;
    this.clearTimers();
    this.listeners.clear();
    this.eventListeners.clear();
  };

  move = (dcol: number) => {
    const s = this.state;
    if (s.phase !== "falling" || s.paused || !s.current) return;
    const next = tryMove(s.board, s.current, 0, dcol);
    if (next) {
      this.commit({ current: next });
      this.fire({ type: "move" });
    }
  };

  rotate = (dir: 1 | -1) => {
    const s = this.state;
    if (s.phase !== "falling" || s.paused || !s.current) return;
    const next = tryRotate(s.board, s.current, dir);
    if (next) {
      this.commit({ current: next });
      this.fire({ type: "rotate" });
    }
  };

  softDrop = (on: boolean) => {
    this.softDropping = on;
    if (on) this.scheduleTick(true);
  };

  hardDrop = () => {
    const s = this.state;
    if (s.phase !== "falling" || s.paused || !s.current) return;
    const distance = hardDropDistance(s.board, s.current);
    const dropped: Pair = {
      ...s.current,
      pivot: { ...s.current.pivot, row: s.current.pivot.row + distance },
    };
    const locked = lockPair(s.board, dropped);
    this.softDropping = false;
    this.clearTimers();
    this.resolveToken++;
    this.fire({ type: "lock" });
    this.beginResolve(locked);
  };

  togglePause = () => {
    if (this.state.phase === "over") return;
    this.commit({ paused: !this.state.paused });
  };

  reset = () => {
    saveBests({ bestScore: this.state.bestScore, bestChain: this.state.bestChain });
    this.clearTimers();
    this.softDropping = false;
    this.resolveToken++;
    const bests: Bests = {
      bestScore: this.state.bestScore,
      bestChain: this.state.bestChain,
    };
    this.state = freshState(bests);
    this.emit();
    this.scheduleTick();
  };

  private commit(patch: Partial<GameState>) {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }

  private fire(ev: GameEvent) {
    for (const fn of this.eventListeners) fn(ev);
  }

  private clearTimers() {
    if (this.tickHandle) {
      clearTimeout(this.tickHandle);
      this.tickHandle = null;
    }
    if (this.resolveHandle) {
      clearTimeout(this.resolveHandle);
      this.resolveHandle = null;
    }
  }

  private scheduleTick(force = false) {
    if (this.disposed) return;
    if (this.tickHandle && !force) return;
    if (this.tickHandle) {
      clearTimeout(this.tickHandle);
      this.tickHandle = null;
    }
    const interval = this.softDropping
      ? SOFT_DROP_INTERVAL_MS
      : fallIntervalForLevel(this.state.level);
    this.tickHandle = setTimeout(this.tick, interval);
  }

  private tick = () => {
    this.tickHandle = null;
    const s = this.state;
    if (this.disposed) return;
    if (s.paused || s.phase !== "falling" || !s.current) {
      this.scheduleTick();
      return;
    }
    const next = tryMove(s.board, s.current, 1, 0);
    if (next) {
      this.commit({ current: next });
      this.scheduleTick();
    } else {
      this.softDropping = false;
      const locked = lockPair(s.board, s.current);
      this.fire({ type: "lock" });
      this.beginResolve(locked);
    }
  };

  private beginResolve(board: Board) {
    this.resolveToken++;
    const token = this.resolveToken;
    this.commit({ phase: "resolving", current: null, chain: 0 });
    this.resolveStep(board, 0, 0, token);
  }

  private resolveStep(board: Board, chain: number, accScore: number, token: number) {
    if (this.disposed || token !== this.resolveToken) return;
    const { board: settled } = applyGravity(board);
    const groups = findGroups(settled);
    if (groups.length === 0) {
      const next = this.spawnNext(settled);
      const newScore = this.state.score + accScore;
      const newBestScore = Math.max(this.state.bestScore, newScore);
      const newBestChain = Math.max(this.state.bestChain, chain);
      const bestsChanged =
        newBestScore !== this.state.bestScore || newBestChain !== this.state.bestChain;
      this.commit({
        ...next,
        score: newScore,
        popping: [],
        bestChain: newBestChain,
        bestScore: newBestScore,
      });
      if (bestsChanged) {
        saveBests({ bestScore: newBestScore, bestChain: newBestChain });
      }
      if (next.phase === "over") {
        this.fire({ type: "gameover" });
      } else {
        this.scheduleTick();
      }
      return;
    }
    const nextChain = chain + 1;
    const cleared = groups.reduce((s, g) => s + g.cells.length, 0);
    const colors = new Set(groups.map((g) => g.color)).size;
    const groupSizes = groups.map((g) => g.cells.length);
    const gained = chainScore({ chain: nextChain, cleared, colors, groupSizes });
    const popping = groups.flatMap((g) => g.cells.map((c) => ({ ...c, color: g.color })));
    const newTotalCleared = this.state.totalCleared + cleared;
    const newLevel = levelFromCleared(newTotalCleared);
    const leveledUp = newLevel > this.state.level;
    this.commit({
      board: settled,
      popping,
      chain: nextChain,
      phase: "resolving",
      bestChain: Math.max(this.state.bestChain, nextChain),
      totalCleared: newTotalCleared,
      level: newLevel,
    });
    this.fire({ type: "pop", chain: nextChain });
    if (leveledUp) this.fire({ type: "levelup", level: newLevel });
    this.resolveHandle = setTimeout(() => {
      if (this.disposed || token !== this.resolveToken) return;
      const clearedBoard = removeGroups(settled, groups);
      this.commit({ board: clearedBoard, popping: [] });
      this.resolveHandle = setTimeout(() => {
        if (this.disposed || token !== this.resolveToken) return;
        this.resolveStep(clearedBoard, nextChain, accScore + gained, token);
      }, POP_SETTLE_MS);
    }, POP_FLASH_MS);
  }

  private spawnNext(board: Board): Partial<GameState> {
    const next = [...this.state.next];
    const colors = next.shift()!;
    next.push(randomPair());
    const pair = spawnPair(colors);
    const orbit = orbitPosition(pair);
    const fits =
      board[pair.pivot.row]?.[pair.pivot.col] === null &&
      board[orbit.row]?.[orbit.col] === null;
    if (!fits) {
      return { phase: "over", current: null, next, board };
    }
    return { phase: "falling", current: pair, next, board, chain: 0 };
  }
}
