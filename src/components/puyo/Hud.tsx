type Props = {
  score: number;
  bestScore: number;
  chain: number;
  bestChain: number;
  level: number;
};

export function Hud({ score, bestScore, chain, bestChain, level }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <Card label="Score" value={score.toLocaleString()} highlight />
      <Card label="Best Score" value={bestScore.toLocaleString()} small />
      <Card label="Level" value={level.toString()} medium />
      <Card
        label="Chain"
        value={chain > 0 ? `${chain}` : "—"}
        accent={chain > 0 ? "pop" : undefined}
      />
      <Card label="Best Chain" value={bestChain.toString()} small />
    </div>
  );
}

function Card({
  label,
  value,
  highlight,
  small,
  medium,
  accent,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  small?: boolean;
  medium?: boolean;
  accent?: "pop";
}) {
  const valueClass = small
    ? "text-xl"
    : medium
      ? "text-2xl"
      : "text-3xl";
  return (
    <div
      className={`rounded-[20px] px-4 py-3 ${accent === "pop" ? "animate-banner-pop" : ""}`}
      style={{
        background: highlight
          ? "linear-gradient(135deg, #fff2c4 0%, #ffd486 100%)"
          : "linear-gradient(180deg, rgba(255,255,255,0.9), rgba(255,239,222,0.85))",
        boxShadow:
          "0 10px 24px -14px rgba(140,80,50,0.4), inset 0 0 0 2px rgba(255,209,178,0.8)",
      }}
    >
      <div className="text-[10px] font-bold tracking-[0.25em] text-[color:var(--color-caramel)] uppercase">
        {label}
      </div>
      <div
        className={`font-extrabold leading-none mt-1 ${valueClass}`}
        style={{
          color: highlight ? "#7a3a12" : "var(--color-cocoa)",
          textShadow: highlight ? "0 1px 0 rgba(255,255,255,0.6)" : undefined,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {value}
      </div>
    </div>
  );
}
