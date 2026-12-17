import type { CSSProperties } from "react";

const SPARKS = [
  { left: 0, top: -1, delay: 0, duration: 1100, drift: -2 },
  { left: -3, top: 2, delay: 220, duration: 1400, drift: 5 },
  { left: -2, top: -3, delay: 420, duration: 950, drift: -6 },
  { left: -5, top: 1, delay: 640, duration: 1500, drift: 4 },
  { left: -6, top: -1, delay: 820, duration: 1200, drift: -3 },
];

export function CometProgress({
  value,
  max,
  onChange,
  active = true,
  label,
  valueText,
  step = 1,
  compact = false,
  className = "",
}: {
  value: number;
  max: number;
  onChange: (value: number) => void;
  active?: boolean;
  label: string;
  valueText?: string;
  step?: number;
  compact?: boolean;
  className?: string;
}) {
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.min(safeMax, Math.max(0, value));
  const pct = (clamped / safeMax) * 100;
  const style = { "--p": `${pct}%` } as CSSProperties;

  return (
    <div
      className={`comet-slider relative flex h-5 min-w-0 flex-1 items-center ${active ? "" : "is-idle"} ${className}`}
      style={style}
    >
      <div className={`comet-track relative h-[3px] w-full rounded-full bg-ink/15 ${compact ? "comet-compact" : ""}`}>
        <div className="comet-tail absolute inset-y-0 left-0 rounded-full" style={{ width: `${pct}%` }} />
        {pct > 0 && (
          <div className="pointer-events-none absolute top-1/2" style={{ left: `${pct}%` }}>
            {!compact && SPARKS.map((spark, i) => (
              <span
                key={i}
                className="comet-spark"
                style={
                  {
                    "--sx": `${spark.left}px`,
                    "--sy": `${spark.top}px`,
                    "--drift": `${spark.drift}px`,
                    animationDelay: `${spark.delay}ms`,
                    animationDuration: `${spark.duration}ms`,
                  } as CSSProperties
                }
              />
            ))}
            <span className="comet-head absolute left-0 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
          </div>
        )}
      </div>
      <input
        type="range"
        min={0}
        max={safeMax}
        step={step}
        value={clamped}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        aria-label={label}
        aria-valuetext={valueText}
      />
    </div>
  );
}
