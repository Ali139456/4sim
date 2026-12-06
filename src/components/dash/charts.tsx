"use client";

import type { ReactNode } from "react";
import { fmtToday } from "@/lib/format";
import type { T } from "@/lib/i18n";
import { ArrowUpRight } from "lucide-react";
import { Card, Delta, Progress, Sparkline } from "@/components/ui";

/** Area chart of scores (0–100) in run order, with the pass mark dashed. */
export function ScoreChart({ scores, height = 220 }: { scores: number[]; height?: number }) {
  const W = 640;
  const H = 200;
  const pad = { l: 34, r: 8, t: 10, b: 22 };
  const data = scores.length > 1 ? scores : [scores[0] ?? 0, scores[0] ?? 0];
  const x = (i: number) => pad.l + (i / (data.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / 100) * (H - pad.t - pad.b);
  const line = data.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} preserveAspectRatio="none">
      <defs>
        <linearGradient id="score-area" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--brand)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeDasharray="3 4" />
          <text x={pad.l - 8} y={y(v) + 3.5} textAnchor="end" fill="var(--muted)" className="font-mono text-[10px]">
            {v}
          </text>
        </g>
      ))}
      <line x1={pad.l} x2={W - pad.r} y1={y(70)} y2={y(70)} stroke="var(--ok)" strokeOpacity="0.6" strokeDasharray="5 5" />
      <path d={`${line} L${x(data.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`} fill="url(#score-area)" />
      <path d={line} fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinejoin="round" />
      {data.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r="3" fill="var(--surface)" stroke="var(--brand)" strokeWidth="1.6" />
      ))}
    </svg>
  );
}

/** Vertical bars, e.g. a score distribution. */
export function BarChart({ bars, color = "var(--brand)", height = 200 }: { bars: { label: string; value: number; color?: string }[]; color?: string; height?: number }) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {bars.map((b) => (
        <div key={b.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
          <span className="font-mono text-[11.5px] text-ink-2">{b.value}</span>
          <div
            className="w-full rounded-t-md transition-all duration-500"
            style={{ height: `${(b.value / max) * 78}%`, minHeight: b.value ? 4 : 2, background: b.value ? (b.color ?? color) : "var(--line)" }}
          />
          <span className="font-mono text-[10.5px] text-muted">{b.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Dashboard KPI card: label, big number, green pill, then a sparkline or a progress bar. */
export function StatCard({
  label,
  value,
  icon,
  delta,
  meta,
  bar,
  spark,
  tone = "ok",
  color = "var(--ok)",
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  delta: string;
  meta: string;
  bar?: number;
  spark?: number[];
  tone?: "ok" | "danger" | "brand" | "neutral";
  color?: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-[13px] text-ink-2">
        <span className="text-muted">{icon}</span>
        {label}
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[28px] font-semibold tracking-tight tabular-nums">{value}</div>
          <div className="mt-1 flex items-center gap-1.5 text-[12px] text-muted">
            <Delta tone={tone}>
              <ArrowUpRight size={11} />
              {delta}
            </Delta>
            <span className="truncate">{meta}</span>
          </div>
        </div>
        {spark && spark.length > 1 ? <Sparkline data={spark} color={color} /> : null}
      </div>
      {bar !== undefined && <Progress value={bar} className="mt-3" color={color} />}
    </Card>
  );
}

/** Time-of-day greeting with the first name, in the UI language. */
export function greeting(t: T, name: string) {
  const h = new Date().getHours();
  return t(h < 12 ? "Good morning, {name}" : h < 18 ? "Good afternoon, {name}" : "Good evening, {name}", { name });
}

/**
 * Put a styled node inside a translated sentence: `slot(t("{x} are live."), "{x}", <b>3</b>)`.
 * The marker stays in the translation, so the word order can differ per language.
 */
export function slot(text: string, marker: string, node: ReactNode) {
  const i = text.indexOf(marker);
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      {node}
      {text.slice(i + marker.length)}
    </>
  );
}

export function today() {
  return fmtToday();
}

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, v) => a + v, 0) / xs.length : 0);
export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
