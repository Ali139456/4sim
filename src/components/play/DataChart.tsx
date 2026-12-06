"use client";

import type { DataPanel } from "@/lib/types";

const COLORS = ["var(--brand)", "var(--warn)", "var(--ok)", "var(--ai)"];

/** Small line or bar chart for the data panel (PRD M08). Last 12 points; the newest is labelled. */
export function DataChart({
  panel,
  height = 150,
}: {
  panel: DataPanel;
  height?: number;
}) {
  const n = Math.min(12, panel.labels.length);
  const labels = panel.labels.slice(-n);
  const series = panel.series.map((s) => ({
    ...s,
    values: s.values.slice(-n),
  }));
  const all = series.flatMap((s) => s.values);
  const max = Math.max(1, ...all);
  const min = Math.min(0, ...all);
  const W = 320;
  const H = height;
  const pad = { l: 30, r: 8, t: 8, b: 20 };
  const x = (i: number) =>
    pad.l + (n <= 1 ? 0 : (i * (W - pad.l - pad.r)) / (n - 1));
  const y = (v: number) =>
    pad.t + (1 - (v - min) / (max - min || 1)) * (H - pad.t - pad.b);
  const bw = Math.max(
    3,
    (W - pad.l - pad.r) / Math.max(1, n) / Math.max(1, series.length) - 2,
  );
  return (
    <figure>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`${panel.title}: ${series.map((s) => `${s.name} latest ${s.values.at(-1)}`).join(", ")}`}
      >
        {[0, 0.5, 1].map((f) => {
          const v = min + (max - min) * f;
          return (
            <g key={f}>
              <line
                x1={pad.l}
                x2={W - pad.r}
                y1={y(v)}
                y2={y(v)}
                stroke="var(--line)"
                strokeWidth={1}
              />
              <text
                x={pad.l - 4}
                y={y(v) + 3}
                textAnchor="end"
                fontSize={9}
                fill="var(--muted)"
              >
                {Math.round(v * 10) / 10}
              </text>
            </g>
          );
        })}
        {labels.map((l, i) =>
          i === 0 || i === n - 1 || n <= 6 ? (
            <text
              key={i}
              x={panel.chart === "bar" ? x(i) + (bw * series.length) / 2 : x(i)}
              y={H - 5}
              textAnchor="middle"
              fontSize={9}
              fill="var(--muted)"
            >
              {l.slice(0, 8)}
            </text>
          ) : null,
        )}
        {series.map((s, si) =>
          panel.chart === "bar" ? (
            s.values.map((v, i) => (
              <rect
                key={`${si}-${i}`}
                x={x(i) + si * (bw + 1) - (n > 1 ? 0 : 0)}
                y={Math.min(y(v), y(0))}
                width={bw}
                height={Math.abs(y(0) - y(v))}
                rx={2}
                fill={COLORS[si % 4]}
                opacity={0.85}
              />
            ))
          ) : (
            <g key={si}>
              <polyline
                fill="none"
                stroke={COLORS[si % 4]}
                strokeWidth={2}
                points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
              />
              <circle
                cx={x(n - 1)}
                cy={y(s.values.at(-1) ?? 0)}
                r={3}
                fill={COLORS[si % 4]}
              />
            </g>
          ),
        )}
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-3 text-[11.5px] text-muted">
        {series.map((s, i) => (
          <span key={s.name} className="flex items-center gap-1">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: COLORS[i % 4] }}
            />
            {s.name}: <b className="text-ink">{s.values.at(-1)}</b>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
