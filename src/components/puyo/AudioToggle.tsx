type Props = { muted: boolean; onToggle: () => void };

export function AudioToggle({ muted, onToggle }: Props) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={muted ? "サウンドをオン" : "サウンドをオフ"}
      title={muted ? "Sound: off (M)" : "Sound: on (M)"}
      className="rounded-full px-4 py-2 text-sm font-bold tracking-wider uppercase transition active:scale-95"
      style={{
        background: muted
          ? "linear-gradient(135deg, #f5e1d2 0%, #d6b89c 100%)"
          : "linear-gradient(135deg, #d2ecff 0%, #7cc8ff 100%)",
        color: muted ? "#5a3a23" : "#0e3a5c",
        boxShadow: muted
          ? "0 8px 18px -10px rgba(140, 100, 70, 0.45), inset 0 0 0 2px rgba(255,255,255,0.7)"
          : "0 8px 18px -10px rgba(78, 193, 255, 0.65), inset 0 0 0 2px rgba(255,255,255,0.75)",
      }}
    >
      {muted ? "🔇 Mute" : "🔊 Sound"}
    </button>
  );
}
