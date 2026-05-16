import { Color } from "@/lib/puyo/types";
import { PuyoCell } from "./PuyoCell";

type Props = { queue: [Color, Color][] };

export function NextQueue({ queue }: Props) {
  return (
    <div
      className="rounded-[22px] p-4 flex flex-col items-center gap-3"
      style={{
        background:
          "linear-gradient(180deg, rgba(255,255,255,0.85) 0%, rgba(255,238,220,0.8) 100%)",
        boxShadow:
          "0 12px 30px -16px rgba(140,80,50,0.35), inset 0 0 0 2px rgba(255,209,178,0.8)",
      }}
    >
      <div className="text-xs font-bold tracking-[0.2em] text-[color:var(--color-caramel)] uppercase">
        Next
      </div>
      <div className="flex flex-col gap-2">
        {queue.map(([a, b], i) => (
          <div
            key={i}
            className="flex flex-col items-center gap-[2px]"
            style={{ opacity: 1 - i * 0.22 }}
          >
            <div style={{ width: i === 0 ? 36 : 28, height: i === 0 ? 36 : 28 }}>
              <PuyoCell color={b} eyes={i === 0} />
            </div>
            <div style={{ width: i === 0 ? 36 : 28, height: i === 0 ? 36 : 28 }}>
              <PuyoCell color={a} eyes={i === 0} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
