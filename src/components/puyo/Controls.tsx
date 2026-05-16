import { AudioToggle } from "./AudioToggle";

type Props = {
  paused: boolean;
  over: boolean;
  muted: boolean;
  onTogglePause: () => void;
  onReset: () => void;
  onToggleMute: () => void;
};

export function Controls({
  paused,
  over,
  muted,
  onTogglePause,
  onReset,
  onToggleMute,
}: Props) {
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={onTogglePause}
        disabled={over}
        className="rounded-full px-4 py-2 text-sm font-bold tracking-wider uppercase transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
        style={{
          background: "linear-gradient(135deg, #ffd1dc 0%, #ff96b3 100%)",
          color: "#5a1f2e",
          boxShadow:
            "0 8px 18px -10px rgba(255, 86, 117, 0.65), inset 0 0 0 2px rgba(255,255,255,0.75)",
        }}
      >
        {paused ? "▶ Resume" : "⏸ Pause"}
      </button>
      <button
        type="button"
        onClick={onReset}
        className="rounded-full px-4 py-2 text-sm font-bold tracking-wider uppercase transition active:scale-95"
        style={{
          background: "linear-gradient(135deg, #cdf3d9 0%, #5fd99b 100%)",
          color: "#0d4423",
          boxShadow:
            "0 8px 18px -10px rgba(78, 214, 142, 0.7), inset 0 0 0 2px rgba(255,255,255,0.75)",
        }}
      >
        ↺ Restart
      </button>
      <AudioToggle muted={muted} onToggle={onToggleMute} />
      <div
        className="rounded-2xl p-3 text-[11px] leading-relaxed text-[color:var(--color-cocoa)]/80"
        style={{
          background: "rgba(255,255,255,0.6)",
          boxShadow: "inset 0 0 0 2px rgba(255,209,178,0.7)",
        }}
      >
        <div className="font-bold mb-1 uppercase tracking-wider text-[color:var(--color-caramel)]">
          Keys
        </div>
        <div className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5">
          <span className="font-mono">←/→</span><span>Move</span>
          <span className="font-mono">↓</span><span>Soft drop</span>
          <span className="font-mono">↑/X</span><span>Rotate ↻</span>
          <span className="font-mono">Z</span><span>Rotate ↺</span>
          <span className="font-mono">Space</span><span>Hard drop</span>
          <span className="font-mono">P</span><span>Pause</span>
          <span className="font-mono">M</span><span>Mute</span>
          <span className="font-mono">R</span><span>Restart</span>
        </div>
      </div>
    </div>
  );
}
