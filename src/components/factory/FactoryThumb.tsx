// A small isometric picture of a factory for cards: zone floors and every asset as a shaded block.
// Light enough for a list (no asset drawings), and it never shows hotspots.

import { memo } from "react";
import { iso } from "@/lib/factory/iso";
import { assetFootprint, zonePolygon } from "@/lib/factory/plant";
import { assetRenderer } from "@/lib/factory/assets/registry";
import type { Factory } from "@/lib/factory/types";

const pts = (p: [number, number][]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Block colours per asset category: top, left side, right side. */
const TONES: Record<string, [string, string, string]> = {
  Machines: ["#A5B4FC", "#6366F1", "#4F46E5"],
  "Storage and handling": ["#FCD34D", "#F59E0B", "#D97706"],
  "Safety equipment": ["#FCA5A5", "#EF4444", "#DC2626"],
  Building: ["#CBD5E1", "#94A3B8", "#64748B"],
  Furniture: ["#D6C3A5", "#B08D57", "#94723F"],
  Utilities: ["#7DD3FC", "#0EA5E9", "#0284C7"],
};
const HEIGHT: Record<string, number> = { Machines: 1.1, "Storage and handling": 0.9, "Safety equipment": 0.7, Building: 1.4, Furniture: 0.6, Utilities: 1 };

export const FactoryThumb = memo(function FactoryThumb({ factory, className }: { factory: Factory; className?: string }) {
  const W = factory.grid.w;
  const H = factory.grid.h;
  const corners = [iso(0, 0), iso(W, 0), iso(W, H), iso(0, H), iso(0, 0, 2.2), iso(W, 0, 2.2)];
  const xs = corners.map((p) => p[0]);
  const ys = corners.map((p) => p[1]);
  const pad = 18;
  const vb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad];
  // Back to front, so nearer blocks cover farther ones.
  const assets = [...factory.assets].sort((a, b) => a.x + a.y - (b.x + b.y));
  return (
    <svg viewBox={vb.map((n) => n.toFixed(1)).join(" ")} className={className} aria-hidden data-factory-thumb>
      <defs>
        <linearGradient id={`fl-${factory.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.10" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      {/* Back walls */}
      <polygon points={pts([iso(0, 0, 2.2), iso(W, 0, 2.2), iso(W, 0), iso(0, 0)])} className="fill-slate-300/70 dark:fill-zinc-700/70" />
      <polygon points={pts([iso(0, 0, 2.2), iso(0, H, 2.2), iso(0, H), iso(0, 0)])} className="fill-slate-200/80 dark:fill-zinc-800/80" />
      {/* Floor and zones */}
      <polygon points={pts([iso(0, 0), iso(W, 0), iso(W, H), iso(0, H)])} fill={`url(#fl-${factory.id})`} className="text-slate-500 dark:text-zinc-300" />
      {factory.zones.map((z, i) => (
        <polygon
          key={z.id}
          points={pts(zonePolygon(z))}
          className={
            i % 2
              ? "fill-white/80 stroke-indigo-300/80 dark:fill-zinc-800/80 dark:stroke-indigo-400/30"
              : "fill-indigo-50/90 stroke-indigo-300/80 dark:fill-zinc-700/60 dark:stroke-indigo-400/30"
          }
          strokeWidth={2}
        />
      ))}
      {factory.zones
        .filter((z) => z.restricted)
        .map((z) => (
          <polygon key={`r-${z.id}`} points={pts(zonePolygon(z))} fill="none" stroke="#F59E0B" strokeWidth={3} strokeDasharray="10 6" />
        ))}
      {/* Assets as blocks */}
      {assets.map((a) => {
        const cat = assetRenderer(a.type).spec.category;
        const [top, left, right] = TONES[cat] ?? TONES.Building;
        const fp = assetFootprint(a);
        const h = HEIGHT[cat] ?? 1;
        const { x, y } = a;
        const X = x + fp.w;
        const Y = y + fp.h;
        return (
          <g key={a.id}>
            <polygon points={pts([iso(x, Y), iso(X, Y), iso(X, Y, h), iso(x, Y, h)])} fill={left} />
            <polygon points={pts([iso(X, y), iso(X, Y), iso(X, Y, h), iso(X, y, h)])} fill={right} />
            <polygon points={pts([iso(x, y, h), iso(X, y, h), iso(X, Y, h), iso(x, Y, h)])} fill={top} />
          </g>
        );
      })}
    </svg>
  );
});
