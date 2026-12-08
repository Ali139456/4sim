"use client";

// Top-down grid for the factory editor (spec §7.2): 1 tile = 1 m. Select and drag things (snapping to
// half a tile), or draw a zone by dragging a rectangle. Keyboard work happens through the item list
// and the shortcuts on the page; this canvas is the mouse view of the same data.

import { useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { useT } from "@/lib/i18n";
import { assetFootprint } from "@/lib/factory/plant";
import { assetRenderer } from "@/lib/factory/assets/registry";
import { anchorOf, zoneRect, type Selection } from "@/lib/factory/editor";
import type { Factory, Zone } from "@/lib/factory/types";

export type EditorTool = "select" | "zone";

const CATEGORY_FILL: Record<string, string> = {
  Machines: "#CBD5E1",
  "Storage and handling": "#FDE68A",
  "Safety equipment": "#FECACA",
  Building: "#BBF7D0",
  Furniture: "#E7E5E4",
  Utilities: "#DDD6FE",
};
const KIND_MARK: Record<string, { letter: string; stroke: string }> = {
  hazard: { letter: "H", stroke: "#C2410C" },
  distractor: { letter: "D", stroke: "#57534E" },
  info: { letter: "i", stroke: "#1D4ED8" },
};

const same = (a: Selection | undefined, b: Selection) =>
  !!a && a.kind === b.kind && (a.kind === "person" ? a.index === (b as { index: number }).index : (a as { id: string }).id === (b as { id: string }).id);

export function GridCanvas({
  factory: f,
  cell,
  tool,
  selection,
  warnIds,
  nameOf,
  onSelect,
  onMove,
  onZoneDrawn,
}: {
  factory: Factory;
  /** Pixels per tile. */
  cell: number;
  tool: EditorTool;
  selection?: Selection;
  /** Assets with a collision warning (outlined and marked "!"). */
  warnIds: Set<string>;
  nameOf: (agentId: string) => string;
  onSelect: (s: Selection | undefined) => void;
  /** Dragging: the selection's new anchor; `drag` is the same for one drag (one undo step). */
  onMove: (s: Selection, x: number, y: number, drag: string) => void;
  onZoneDrawn: (rect: Zone["rect"]) => void;
}) {
  const t = useT();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ sel: Selection; dx: number; dy: number; id: string } | null>(null);
  const [draft, setDraft] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const W = f.grid.w * cell;
  const H = f.grid.h * cell;

  const tileAt = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = svg.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / cell, (e.clientY - r.top) / cell];
  };

  function grab(e: RPointerEvent, sel: Selection) {
    if (tool !== "select") return;
    e.stopPropagation();
    onSelect(sel);
    const p = anchorOf(f, sel);
    if (!p) return;
    const [x, y] = tileAt(e);
    drag.current = { sel, dx: x - p[0], dy: y - p[1], id: `drag-${Date.now()}` };
    svg.current?.setPointerCapture(e.pointerId);
  }

  function down(e: RPointerEvent<SVGSVGElement>) {
    const [x, y] = tileAt(e);
    if (tool === "zone") {
      setDraft({ x0: x, y0: y, x1: x, y1: y });
      svg.current?.setPointerCapture(e.pointerId);
    } else onSelect(undefined);
  }
  function move(e: RPointerEvent<SVGSVGElement>) {
    const [x, y] = tileAt(e);
    if (draft) setDraft({ ...draft, x1: x, y1: y });
    else if (drag.current) onMove(drag.current.sel, x - drag.current.dx, y - drag.current.dy, drag.current.id);
  }
  function up() {
    if (draft) {
      const r = zoneRect(f, draft.x0, draft.y0, draft.x1, draft.y1);
      setDraft(null);
      if (r.w >= 1 && r.h >= 1 && (Math.abs(draft.x1 - draft.x0) > 0.4 || Math.abs(draft.y1 - draft.y0) > 0.4)) onZoneDrawn(r);
    }
    drag.current = null;
  }

  const selRing = "#4F46E5";
  const preview = draft && zoneRect(f, draft.x0, draft.y0, draft.x1, draft.y1);

  return (
    <svg
      ref={svg}
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      role="application"
      aria-label={t("Factory floor grid, {w} × {h} m", { w: f.grid.w, h: f.grid.h })}
      data-editor-grid
      data-tool={tool}
      className="mx-auto block touch-none select-none rounded-2xl bg-white shadow-sm ring-1 ring-line dark:bg-zinc-950"
      style={{ cursor: tool === "zone" ? "crosshair" : "default" }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <defs>
        <filter id="fe-shadow" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#0F172A" floodOpacity="0.25" />
        </filter>
      </defs>
      {/* Tile grid */}
      <g className="stroke-slate-400 dark:stroke-slate-600" strokeOpacity={0.35} strokeWidth={1}>
        {Array.from({ length: f.grid.w + 1 }, (_, i) => (
          <line key={`v${i}`} x1={i * cell} y1={0} x2={i * cell} y2={H} strokeOpacity={i % 5 === 0 ? 0.6 : 0.3} />
        ))}
        {Array.from({ length: f.grid.h + 1 }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={i * cell} x2={W} y2={i * cell} strokeOpacity={i % 5 === 0 ? 0.6 : 0.3} />
        ))}
      </g>

      {/* Zones */}
      {f.zones.map((z) => {
        const sel = same(selection, { kind: "zone", id: z.id });
        return (
          <g key={z.id} data-editor-zone={z.id} onPointerDown={(e) => grab(e, { kind: "zone", id: z.id })}>
            <rect
              x={z.rect.x * cell}
              y={z.rect.y * cell}
              width={z.rect.w * cell}
              height={z.rect.h * cell}
              rx={6}
              className={
                z.restricted
                  ? "fill-amber-100/70 stroke-amber-500 dark:fill-amber-400/10"
                  : "fill-indigo-50/80 stroke-indigo-400 dark:fill-indigo-400/10 dark:stroke-indigo-400/70"
              }
              style={sel ? { stroke: selRing } : undefined}
              strokeWidth={sel ? 3 : 1.5}
              strokeDasharray={z.restricted ? "6 4" : undefined}
            />
            <text
              x={z.rect.x * cell + 8}
              y={z.rect.y * cell + 18}
              fontSize={13}
              fontWeight={650}
              paintOrder="stroke"
              strokeWidth={4}
              strokeLinejoin="round"
              className={
                z.restricted
                  ? "fill-amber-800 stroke-amber-50 dark:fill-amber-300 dark:stroke-zinc-950"
                  : "fill-indigo-900 stroke-indigo-50 dark:fill-indigo-200 dark:stroke-zinc-950"
              }
            >
              {z.name}
              {z.restricted ? ` (${t("restricted")})` : ""}
            </text>
          </g>
        );
      })}

      {preview && (
        <rect x={preview.x * cell} y={preview.y * cell} width={preview.w * cell} height={preview.h * cell} fill="#6366F1" fillOpacity={0.15} stroke="#4F46E5" strokeDasharray="5 3" strokeWidth={2} data-zone-draft />
      )}

      {/* Assets */}
      {f.assets.map((a) => {
        const fp = assetFootprint(a);
        const r = assetRenderer(a.type);
        const sel = same(selection, { kind: "asset", id: a.id });
        const warn = warnIds.has(a.id);
        const x = a.x * cell;
        const y = a.y * cell;
        const w = fp.w * cell;
        const h = fp.h * cell;
        // The front edge: where the asset faces after turning.
        const rot = a.rot ?? 0;
        const front =
          rot === 0 ? [x, y + h, x + w, y + h] : rot === 90 ? [x, y, x, y + h] : rot === 180 ? [x, y, x + w, y] : [x + w, y, x + w, y + h];
        return (
          <g key={a.id} data-editor-asset={a.id} onPointerDown={(e) => grab(e, { kind: "asset", id: a.id })} style={{ cursor: tool === "select" ? "move" : undefined }}>
            <rect x={x} y={y} width={w} height={h} rx={5} filter="url(#fe-shadow)" fill={a.type === "exit_door" ? "#86EFAC" : CATEGORY_FILL[r.spec.category] ?? "#E5E7EB"} stroke={warn ? "#DC2626" : sel ? selRing : "#475569"} strokeOpacity={warn || sel ? 1 : 0.55} strokeWidth={sel || warn ? 2.5 : 1} strokeDasharray={warn ? "4 3" : undefined} />
            <line x1={front[0]} y1={front[1]} x2={front[2]} y2={front[3]} stroke="#1E293B" strokeWidth={3} strokeLinecap="round" />
            <text x={x + 5} y={y + Math.min(h - 4, 15)} fontSize={Math.max(10, Math.min(12, cell * 0.45))} fontWeight={500} fill="#0F172A">
              {warn ? "! " : ""}
              {a.label.length > Math.max(4, (w / 6.5) | 0) ? `${a.label.slice(0, Math.max(3, (w / 6.5) | 0) - 1)}…` : a.label}
            </text>
            <title>{a.label}</title>
          </g>
        );
      })}

      {/* Hotspots (author view only; never rendered for learners) */}
      {f.hotspots.map((hs) => {
        const k = KIND_MARK[hs.kind];
        const sel = same(selection, { kind: "hotspot", id: hs.id });
        return (
          <g key={hs.id} data-editor-hotspot={hs.id} onPointerDown={(e) => grab(e, { kind: "hotspot", id: hs.id })}>
            <circle cx={hs.area.x * cell} cy={hs.area.y * cell} r={hs.area.r * cell} fill={k.stroke} fillOpacity={0.08} stroke={sel ? selRing : k.stroke} strokeWidth={sel ? 3 : 1.5} strokeDasharray="5 4" />
            <circle cx={hs.area.x * cell} cy={hs.area.y * cell} r={10} fill="#fff" stroke={k.stroke} strokeWidth={2} filter="url(#fe-shadow)" />
            <text x={hs.area.x * cell} y={hs.area.y * cell + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={k.stroke}>
              {k.letter}
            </text>
          </g>
        );
      })}

      {/* People */}
      {f.people.map((p, i) => {
        const sel = same(selection, { kind: "person", index: i });
        const name = nameOf(p.agentId);
        const initials = name
          .split(/\s+/)
          .map((s) => s[0])
          .join("")
          .slice(0, 2)
          .toUpperCase();
        return (
          <g key={`${p.agentId}-${i}`} data-editor-person={i} onPointerDown={(e) => grab(e, { kind: "person", index: i })}>
            <circle cx={p.x * cell} cy={p.y * cell} r={Math.max(10, cell * 0.38)} fill="#0D9488" stroke={sel ? selRing : "#fff"} strokeWidth={sel ? 3 : 2} filter="url(#fe-shadow)" />
            <text x={p.x * cell} y={p.y * cell + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">
              {initials}
            </text>
            <title>{name}</title>
          </g>
        );
      })}
    </svg>
  );
}
