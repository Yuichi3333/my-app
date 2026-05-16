type Props = { count?: number };

export function Sparkles({ count = 5 }: Props) {
  return (
    <div className="pointer-events-none absolute inset-0">
      {Array.from({ length: count }).map((_, i) => {
        const angle = (i / count) * Math.PI * 2;
        const dist = 40 + (i % 2) * 15;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist;
        return (
          <span
            key={i}
            className="absolute left-1/2 top-1/2 animate-sparkle"
            style={{
              width: 10,
              height: 10,
              marginLeft: -5,
              marginTop: -5,
              transform: `translate(${dx}%, ${dy}%)`,
              background:
                "radial-gradient(circle, #fff8d6 0%, #ffd86b 60%, transparent 70%)",
              borderRadius: "50%",
              boxShadow: "0 0 8px rgba(255, 216, 107, 0.9)",
              animationDelay: `${i * 40}ms`,
            }}
          />
        );
      })}
    </div>
  );
}
