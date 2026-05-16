"use client";

import { usePuyoGame } from "@/hooks/usePuyoGame";
import { PuyoBoard } from "./PuyoBoard";
import { NextQueue } from "./NextQueue";
import { Hud } from "./Hud";
import { Controls } from "./Controls";
import { Overlay } from "./Overlay";
import { TouchPad } from "./TouchPad";

export function PuyoGame() {
  const { state, muted, actions } = usePuyoGame();
  return (
    <div className="flex flex-col items-center gap-6">
      <header className="text-center animate-rise">
        <h1
          className="text-4xl sm:text-5xl font-black tracking-tight"
          style={{
            background:
              "linear-gradient(135deg, #ff5675 0%, #ff9a3c 45%, #ffd34a 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            filter: "drop-shadow(0 4px 12px rgba(255, 154, 60, 0.35))",
          }}
        >
          ぷよぷよパフェ
        </h1>
        <p className="mt-1 text-sm text-[color:var(--color-caramel)] font-medium tracking-widest uppercase">
          Puyo Puyo Parfait
        </p>
      </header>

      <div className="flex flex-row items-start gap-6">
        <div className="hidden sm:block">
          <Hud
            score={state.score}
            bestScore={state.bestScore}
            chain={state.chain}
            bestChain={state.bestChain}
            level={state.level}
          />
        </div>
        <div className="relative">
          <PuyoBoard
            board={state.board}
            current={state.current}
            popping={state.popping}
          />
          <Overlay
            paused={state.paused}
            over={state.phase === "over"}
            onResume={actions.togglePause}
            onReset={actions.reset}
          />
        </div>
        <div className="hidden sm:flex flex-col gap-4">
          <NextQueue queue={state.next} />
          <Controls
            paused={state.paused}
            over={state.phase === "over"}
            muted={muted}
            onTogglePause={actions.togglePause}
            onReset={actions.reset}
            onToggleMute={actions.toggleMute}
          />
        </div>
      </div>

      <div className="flex w-full max-w-md flex-col gap-3 sm:hidden">
        <div className="flex flex-row gap-3">
          <div className="flex-1">
            <Hud
              score={state.score}
              bestScore={state.bestScore}
              chain={state.chain}
              bestChain={state.bestChain}
              level={state.level}
            />
          </div>
          <div className="flex flex-col gap-4">
            <NextQueue queue={state.next} />
            <Controls
              paused={state.paused}
              over={state.phase === "over"}
              muted={muted}
              onTogglePause={actions.togglePause}
              onReset={actions.reset}
              onToggleMute={actions.toggleMute}
            />
          </div>
        </div>
        <TouchPad
          actions={{
            move: actions.move,
            rotate: actions.rotate,
            softDrop: actions.softDrop,
            hardDrop: actions.hardDrop,
          }}
        />
      </div>
    </div>
  );
}
