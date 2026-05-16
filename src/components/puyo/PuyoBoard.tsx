import { Fragment } from "react";
import { Board, COLS, Pair, ROWS, VISIBLE_ROWS } from "@/lib/puyo/types";
import { orbitPosition } from "@/lib/puyo/pair";
import { PuyoCell } from "./PuyoCell";
import { Sparkles } from "./Sparkles";

type Props = {
  board: Board;
  current: Pair | null;
  popping: { row: number; col: number; color: import("@/lib/puyo/types").Color }[];
};

const HIDDEN_ROWS = ROWS - VISIBLE_ROWS;
const CELL = 44;
const GAP = 4;

export function PuyoBoard({ board, current, popping }: Props) {
  const widthPx = COLS * CELL + (COLS + 1) * GAP;
  const heightPx = VISIBLE_ROWS * CELL + (VISIBLE_ROWS + 1) * GAP;

  const popMap = new Map<string, true>();
  for (const p of popping) popMap.set(`${p.row}:${p.col}`, true);

  const overlay: { row: number; col: number; color: import("@/lib/puyo/types").Color }[] = [];
  if (current) {
    overlay.push({ ...current.pivot });
    const o = orbitPosition(current);
    overlay.push({ row: o.row, col: o.col, color: current.orbitColor });
  }

  return (
    <div
      className="relative rounded-[28px] p-3"
      style={{
        width: widthPx + 24,
        background:
          "linear-gradient(180deg, rgba(255,255,255,0.7) 0%, rgba(255,228,205,0.55) 100%)",
        boxShadow:
          "0 22px 50px -20px rgba(140, 80, 50, 0.35), inset 0 2px 0 rgba(255,255,255,0.9), inset 0 0 0 2px rgba(255,209,178,0.85)",
        backdropFilter: "blur(8px)",
      }}
    >
      <div
        className="relative rounded-[22px] overflow-hidden"
        style={{
          width: widthPx,
          height: heightPx,
          background:
            "linear-gradient(180deg, #fff8ef 0%, #ffe8d3 60%, #ffd8b8 100%)",
          boxShadow: "inset 0 0 24px rgba(180, 120, 80, 0.25)",
        }}
      >
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 30%, rgba(255,255,255,0.6) 0 2px, transparent 3px), radial-gradient(circle at 80% 60%, rgba(255,255,255,0.5) 0 2px, transparent 3px), radial-gradient(circle at 50% 85%, rgba(255,255,255,0.5) 0 1.5px, transparent 2.5px)",
            backgroundSize: "120px 120px, 90px 90px, 70px 70px",
          }}
        />

        <div
          className="absolute"
          style={{
            top: GAP,
            left: GAP,
            display: "grid",
            gridTemplateColumns: `repeat(${COLS}, ${CELL}px)`,
            gridTemplateRows: `repeat(${VISIBLE_ROWS}, ${CELL}px)`,
            gap: GAP,
          }}
        >
          {Array.from({ length: VISIBLE_ROWS * COLS }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-[12px]"
              style={{ background: "rgba(255,255,255,0.18)" }}
            />
          ))}
        </div>

        {board.map((row, r) =>
          row.map((cell, c) => {
            if (!cell) return null;
            if (r < HIDDEN_ROWS) return null;
            const popping = popMap.has(`${r}:${c}`);
            return (
              <Fragment key={`b-${r}-${c}`}>
                <div
                  className="absolute"
                  style={{
                    left: GAP + c * (CELL + GAP),
                    top: GAP + (r - HIDDEN_ROWS) * (CELL + GAP),
                    width: CELL,
                    height: CELL,
                  }}
                >
                  <PuyoCell color={cell} state={popping ? "pop" : "idle"} />
                  {popping && <Sparkles count={6} />}
                </div>
              </Fragment>
            );
          }),
        )}

        {overlay.map((p, i) => {
          if (p.row < HIDDEN_ROWS - 1) return null;
          const visibleRow = p.row - HIDDEN_ROWS;
          const top = GAP + visibleRow * (CELL + GAP);
          return (
            <div
              key={`ov-${i}`}
              className="absolute"
              style={{
                left: GAP + p.col * (CELL + GAP),
                top,
                width: CELL,
                height: CELL,
                transition: "left 90ms ease-out, top 90ms linear",
              }}
            >
              <PuyoCell color={p.color} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
