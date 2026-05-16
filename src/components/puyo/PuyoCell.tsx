import { Color } from "@/lib/puyo/types";

const COLOR_STYLES: Record<
  Color,
  { base: string; light: string; eye: string; aura: string }
> = {
  strawberry: {
    base: "#ff5675",
    light: "#ffd1dc",
    eye: "#5a1f2e",
    aura: "rgba(255, 86, 117, 0.45)",
  },
  lemon: {
    base: "#ffc940",
    light: "#fff3b8",
    eye: "#6b4a07",
    aura: "rgba(255, 201, 64, 0.5)",
  },
  melon: {
    base: "#4ed68e",
    light: "#cdf3d9",
    eye: "#0d4423",
    aura: "rgba(78, 214, 142, 0.45)",
  },
  soda: {
    base: "#4ec1ff",
    light: "#d2ecff",
    eye: "#0e3a5c",
    aura: "rgba(78, 193, 255, 0.45)",
  },
  grape: {
    base: "#b97cff",
    light: "#e6d2ff",
    eye: "#3c1a64",
    aura: "rgba(185, 124, 255, 0.45)",
  },
};

type Props = {
  color: Color;
  state?: "idle" | "spawn" | "pop";
  ghost?: boolean;
  size?: number;
  eyes?: boolean;
};

export function PuyoCell({ color, state = "idle", ghost = false, size, eyes = true }: Props) {
  const c = COLOR_STYLES[color];
  const animationClass =
    state === "pop"
      ? "animate-puyo-pop"
      : state === "spawn"
        ? "animate-puyo-squish"
        : "";
  const inlineSize = size ? { width: size, height: size } : undefined;
  return (
    <div
      className={`relative w-full h-full ${animationClass}`}
      style={{
        ...inlineSize,
        opacity: ghost ? 0.35 : 1,
        filter: ghost ? "saturate(0.7)" : undefined,
      }}
    >
      <div
        className="absolute inset-[6%] rounded-full"
        style={{
          background: `radial-gradient(circle at 32% 28%, ${c.light} 0%, ${c.base} 55%, ${c.base} 100%)`,
          boxShadow: ghost
            ? `inset 0 -4px 0 rgba(0,0,0,0.05)`
            : `inset 0 -5px 8px rgba(0,0,0,0.15), 0 6px 14px ${c.aura}, 0 0 0 2px rgba(255,255,255,0.4)`,
        }}
      />
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          left: "18%",
          top: "14%",
          width: "32%",
          height: "22%",
          background: "rgba(255,255,255,0.85)",
          filter: "blur(2px)",
          opacity: ghost ? 0.4 : 0.9,
        }}
      />
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          right: "20%",
          bottom: "18%",
          width: "18%",
          height: "10%",
          background: "rgba(255,255,255,0.55)",
          filter: "blur(2px)",
        }}
      />
      {eyes && !ghost && (
        <>
          <Eye left="28%" top="38%" color={c.eye} />
          <Eye left="60%" top="38%" color={c.eye} />
        </>
      )}
    </div>
  );
}

function Eye({ left, top, color }: { left: string; top: string; color: string }) {
  return (
    <div
      className="absolute rounded-full"
      style={{
        left,
        top,
        width: "14%",
        height: "18%",
        background: "white",
        boxShadow: `0 1px 2px rgba(0,0,0,0.2)`,
      }}
    >
      <div
        className="absolute rounded-full"
        style={{
          left: "20%",
          top: "30%",
          width: "60%",
          height: "60%",
          background: color,
        }}
      />
    </div>
  );
}
