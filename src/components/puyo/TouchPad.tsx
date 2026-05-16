"use client";

import { PointerEvent, ReactNode, useCallback } from "react";

type Actions = {
  move: (dcol: number) => void;
  rotate: (dir: 1 | -1) => void;
  softDrop: (on: boolean) => void;
  hardDrop: () => void;
};

export function TouchPad({ actions }: { actions: Actions }) {
  const stop = useCallback((e: PointerEvent) => e.preventDefault(), []);
  return (
    <div
      className="grid w-full max-w-md select-none gap-2 rounded-[24px] p-3"
      style={{
        gridTemplateColumns: "1fr 1fr 1fr 1fr",
        background:
          "linear-gradient(180deg, rgba(255,255,255,0.85) 0%, rgba(255,238,220,0.8) 100%)",
        boxShadow:
          "0 12px 30px -16px rgba(140,80,50,0.35), inset 0 0 0 2px rgba(255,209,178,0.8)",
        touchAction: "manipulation",
      }}
    >
      <PadButton
        ariaLabel="左に移動"
        tone="strawberry"
        onPointerDown={() => actions.move(-1)}
        onContextMenu={stop}
      >
        ◀
      </PadButton>
      <PadButton
        ariaLabel="左回転"
        tone="grape"
        onPointerDown={() => actions.rotate(-1)}
        onContextMenu={stop}
      >
        ↺
      </PadButton>
      <PadButton
        ariaLabel="右回転"
        tone="grape"
        onPointerDown={() => actions.rotate(1)}
        onContextMenu={stop}
      >
        ↻
      </PadButton>
      <PadButton
        ariaLabel="右に移動"
        tone="strawberry"
        onPointerDown={() => actions.move(1)}
        onContextMenu={stop}
      >
        ▶
      </PadButton>
      <PadButton
        ariaLabel="ソフトドロップ"
        tone="melon"
        span={2}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLButtonElement).setPointerCapture?.(e.pointerId);
          actions.softDrop(true);
        }}
        onPointerUp={() => actions.softDrop(false)}
        onPointerCancel={() => actions.softDrop(false)}
        onPointerLeave={() => actions.softDrop(false)}
        onContextMenu={stop}
      >
        ▼ Soft
      </PadButton>
      <PadButton
        ariaLabel="ハードドロップ"
        tone="lemon"
        span={2}
        onPointerDown={() => actions.hardDrop()}
        onContextMenu={stop}
      >
        ⏬ Hard
      </PadButton>
    </div>
  );
}

type Tone = "strawberry" | "lemon" | "melon" | "soda" | "grape";

const TONE_STYLES: Record<Tone, { bg: string; color: string; shadow: string }> = {
  strawberry: {
    bg: "linear-gradient(135deg, #ffd1dc 0%, #ff96b3 100%)",
    color: "#5a1f2e",
    shadow: "0 10px 22px -12px rgba(255, 86, 117, 0.7)",
  },
  lemon: {
    bg: "linear-gradient(135deg, #fff3b8 0%, #ffd34a 100%)",
    color: "#6b4a07",
    shadow: "0 10px 22px -12px rgba(255, 201, 64, 0.7)",
  },
  melon: {
    bg: "linear-gradient(135deg, #cdf3d9 0%, #5fd99b 100%)",
    color: "#0d4423",
    shadow: "0 10px 22px -12px rgba(78, 214, 142, 0.7)",
  },
  soda: {
    bg: "linear-gradient(135deg, #d2ecff 0%, #7cc8ff 100%)",
    color: "#0e3a5c",
    shadow: "0 10px 22px -12px rgba(78, 193, 255, 0.7)",
  },
  grape: {
    bg: "linear-gradient(135deg, #e6d2ff 0%, #b97cff 100%)",
    color: "#3c1a64",
    shadow: "0 10px 22px -12px rgba(185, 124, 255, 0.7)",
  },
};

function PadButton({
  children,
  ariaLabel,
  tone,
  span,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onPointerLeave,
  onContextMenu,
}: {
  children: ReactNode;
  ariaLabel: string;
  tone: Tone;
  span?: number;
  onPointerDown?: (e: PointerEvent<HTMLButtonElement>) => void;
  onPointerUp?: (e: PointerEvent<HTMLButtonElement>) => void;
  onPointerCancel?: (e: PointerEvent<HTMLButtonElement>) => void;
  onPointerLeave?: (e: PointerEvent<HTMLButtonElement>) => void;
  onContextMenu?: (e: PointerEvent<HTMLButtonElement>) => void;
}) {
  const s = TONE_STYLES[tone];
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onPointerLeave={onPointerLeave}
      onContextMenu={onContextMenu as React.MouseEventHandler<HTMLButtonElement>}
      className="flex h-14 items-center justify-center rounded-2xl text-xl font-extrabold transition active:scale-95"
      style={{
        gridColumn: span ? `span ${span} / span ${span}` : undefined,
        background: s.bg,
        color: s.color,
        boxShadow: `${s.shadow}, inset 0 0 0 2px rgba(255,255,255,0.7)`,
      }}
    >
      {children}
    </button>
  );
}
