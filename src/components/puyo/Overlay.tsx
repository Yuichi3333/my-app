type Props = {
  paused: boolean;
  over: boolean;
  onResume: () => void;
  onReset: () => void;
};

export function Overlay({ paused, over, onResume, onReset }: Props) {
  if (!paused && !over) return null;
  return (
    <div
      className="absolute inset-0 flex items-center justify-center rounded-[28px]"
      style={{
        background:
          "linear-gradient(180deg, rgba(58,42,38,0.55) 0%, rgba(58,42,38,0.75) 100%)",
        backdropFilter: "blur(4px)",
      }}
    >
      <div
        className="animate-banner-pop rounded-[24px] px-8 py-6 text-center"
        style={{
          background:
            "linear-gradient(135deg, #fff8ef 0%, #ffd486 100%)",
          boxShadow:
            "0 30px 60px -20px rgba(0,0,0,0.5), inset 0 0 0 3px rgba(255,255,255,0.9)",
        }}
      >
        <div
          className="text-3xl font-black tracking-wider mb-3"
          style={{ color: "#7a3a12" }}
        >
          {over ? "Game Over" : "Paused"}
        </div>
        <div className="text-sm mb-4 text-[color:var(--color-cocoa)]/80">
          {over ? "ぷよぷよが天井まで届いちゃった！" : "ひと休み中…"}
        </div>
        <button
          type="button"
          onClick={over ? onReset : onResume}
          className="rounded-full px-6 py-2 text-sm font-bold tracking-wider uppercase transition active:scale-95"
          style={{
            background:
              "linear-gradient(135deg, #ff96b3 0%, #ff5675 100%)",
            color: "white",
            boxShadow:
              "0 10px 24px -12px rgba(255,86,117,0.8), inset 0 0 0 2px rgba(255,255,255,0.8)",
          }}
        >
          {over ? "↺ もう一度" : "▶ つづける"}
        </button>
      </div>
    </div>
  );
}
