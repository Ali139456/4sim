"use client";

// Plant view (spec §3.2): the factory plan in flat isometric SVG. Pan by dragging or with the arrow
// keys, zoom with the wheel, a pinch or +/−, "Fit" shows everything. Zones other than the current one
// are dimmed and their machines cannot be inspected (clicking them walks there instead). Status
// lights use colour, an icon and a label on hover or focus. Anti-spoiler (§3.3): every asset looks and
// behaves the same, and nothing about hotspots is rendered.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { Maximize2, Minus, Plus } from "lucide-react";
import { cn } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { fromIso, iso } from "@/lib/factory/iso";
import { assetRenderer } from "@/lib/factory/assets/registry";
import { PersonFigure, type Pose } from "@/lib/factory/assets/person";
import type { Palette } from "@/lib/factory/assets/palette";
import type { Status } from "@/lib/factory/assets/define";
import type { Factory, PersonSlot, Zone } from "@/lib/factory/types";
import {
  assetFootprint, clampLabel, fitView, panBy, placeLabels, plantBounds, sceneOrder, statusAnchor, zoneAt, zoneLabelAt, zonePolygon, zoneView, zoomAt, type View,
} from "@/lib/factory/plant";

export interface CastMember {
  id: string;
  name: string;
  title?: string;
  color: string;
}

export type PlantTarget = { kind: "asset"; id: string } | { kind: "person"; agentId: string };

/**
 * A marker on the plan (hazard hunt §5.2): a learner's mark while hunting, or, in the debrief, a hit
 * (✓), a missed hazard (○) or a false alarm (×). Never derived from hotspots during a hunt.
 */
export interface PlanMark {
  id: string;
  x: number;
  y: number;
  n: number;
  tone: "mark" | "selected" | "hit" | "miss" | "false";
  /** Screen-reader name. */
  label: string;
}

/** A story event happening on the plant (virtual factory §3.5): the zone or asset gets an alarm. */
export interface PlanAlert {
  id: string;
  zoneId?: string;
  assetId?: string;
  /** Screen-reader name, e.g. "Alarm: Ammonia leak". */
  label: string;
}

const PAN_STEP = 60;
const ZOOM_STEP = 1.25;
const DRAG_PX = 5;

const pts = (p: [number, number][]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A rough pose from the activity text (people slots have no pose field). */
export function poseFor(activity?: string): Pose {
  const a = (activity ?? "").toLowerCase();
  if (/carr|lift/.test(a)) return "carry";
  if (/feed|operat|work|check|adjust|repair/.test(a)) return "operate";
  return "stand";
}

export const STATUS_TEXT: Record<Status, string> = { running: "Running", stopped: "Stopped", alarm: "Alarm" };

function StatusGlyph({ status }: { status: Status }) {
  if (status === "running") return <path d="M-3,-4.5 L4.5,0 L-3,4.5 Z" fill="#fff" />;
  if (status === "stopped") return <rect x={-3.5} y={-3.5} width={7} height={7} fill="#fff" />;
  return (
    <g fill="#fff">
      <rect x={-1.3} y={-5} width={2.6} height={6.5} rx={1} />
      <circle cx={0} cy={3.6} r={1.4} />
    </g>
  );
}

export function PlantView({
  factory,
  people,
  cast,
  zoneId,
  pal,
  onMove,
  onInspect,
  marks = [],
  alerts = [],
  onPlace,
  onPickMark,
  hereLabel,
  className,
}: {
  marks?: PlanMark[];
  alerts?: PlanAlert[];
  /** Mark mode: a click in the current zone places a marker there (tiles) instead of looking closer. */
  onPlace?: (x: number, y: number) => void;
  onPickMark?: (id: string) => void;
  /** Text after the current zone's name; default "You are here" (the debrief says "Shown"). */
  hereLabel?: string;
  factory: Factory;
  /** Visible people (after `visibleWhen`). */
  people: PersonSlot[];
  cast: CastMember[];
  zoneId: string;
  pal: Palette;
  onMove: (zone: Zone) => void;
  onInspect: (t: PlantTarget) => void;
  className?: string;
}) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const bounds = useMemo(() => plantBounds(factory), [factory]);
  const scene = useMemo(() => sceneOrder(factory, people), [factory, people]);
  const zone = factory.zones.find((z) => z.id === zoneId);
  const castOf = useCallback((id: string) => cast.find((c) => c.id === id), [cast]);

  // Measure the viewport; the first view shows the current zone.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!size.w || !size.h || view) return;
    setView(zone ? zoneView(zone, size.w, size.h) : fitView(bounds, size.w, size.h));
  }, [size, view, zone, bounds]);

  const fit = useCallback(() => size.w && setView(fitView(bounds, size.w, size.h)), [bounds, size]);
  const zoom = useCallback((f: number) => setView((v) => (v ? zoomAt(v, f, size.w / 2, size.h / 2) : v)), [size]);

  // Wheel zoom needs a non-passive listener to stop the page from scrolling.
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      setView((v) => (v ? zoomAt(v, Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top) : v));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Drag to pan, two fingers to pinch. A drag never counts as a click.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef({ moved: 0, pinch: 0 });
  const suppressClick = useRef(false);
  function onPointerDown(e: RPointerEvent) {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) drag.current = { moved: 0, pinch: 0 };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      drag.current.pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  }
  function onPointerMove(e: RPointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, next);
    if (pointers.current.size === 2 && drag.current.pinch) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const r = svg.current!.getBoundingClientRect();
      const f = d / drag.current.pinch;
      drag.current.pinch = d;
      drag.current.moved += DRAG_PX;
      setView((v) => (v ? zoomAt(v, f, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top) : v));
      return;
    }
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    drag.current.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.current.moved >= DRAG_PX) {
      if (!svg.current!.hasPointerCapture(e.pointerId)) svg.current!.setPointerCapture(e.pointerId);
      setView((v) => (v ? panBy(v, dx, dy) : v));
    }
  }
  function onPointerUp(e: RPointerEvent) {
    pointers.current.delete(e.pointerId);
    if (drag.current.moved >= DRAG_PX) {
      suppressClick.current = true;
      setTimeout(() => (suppressClick.current = false), 0);
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    const k = e.key;
    if (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown") {
      e.preventDefault();
      const dx = k === "ArrowLeft" ? PAN_STEP : k === "ArrowRight" ? -PAN_STEP : 0;
      const dy = k === "ArrowUp" ? PAN_STEP : k === "ArrowDown" ? -PAN_STEP : 0;
      setView((v) => (v ? panBy(v, dx, dy) : v));
    } else if (k === "+" || k === "=") {
      e.preventDefault();
      zoom(ZOOM_STEP);
    } else if (k === "-" || k === "_") {
      e.preventDefault();
      zoom(1 / ZOOM_STEP);
    } else if (k === "0") {
      e.preventDefault();
      fit();
    }
  }

  const click = (fn: () => void) => () => {
    if (!suppressClick.current) fn();
  };
  /** Mark mode: the clicked floor point, if it is in the current zone. */
  function onSvgClick(e: React.MouseEvent<SVGSVGElement>) {
    if (!onPlace || suppressClick.current || !svg.current) return;
    const r = svg.current.getBoundingClientRect();
    const vv = view ?? { scale: 1, tx: 0, ty: 0 };
    const [x, y] = fromIso((e.clientX - r.left - vv.tx) / vv.scale, (e.clientY - r.top - vv.ty) / vv.scale);
    if (zoneAt(factory, x, y)?.id === zoneId) onPlace(Math.round(x * 10) / 10, Math.round(y * 10) / 10);
  }
  const activate = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      fn();
    }
  };

  const v = view ?? { scale: 1, tx: 0, ty: 0 };
  const screen = ([x, y]: [number, number]): [number, number] => [x * v.scale + v.tx, y * v.scale + v.ty];
  const { w: GW, h: GH } = factory.grid;
  const wallH = 0.35;
  const dim = 0.42;

  // Status lights and labels are drawn on top, in screen pixels, so text stays 14 px at any zoom.
  const overlays = scene.flatMap((it) => {
    if (it.kind !== "asset") return [];
    const a = it.asset;
    const status = assetRenderer(a.type).status(a.state);
    const here = a.zoneId === zoneId;
    const [sx, sy] = screen(statusAnchor(a));
    return [{ a, status, here, sx, sy }];
  });

  return (
    <div ref={box} className={cn("relative h-full w-full overflow-hidden rounded-xl", className)} style={{ background: pal.floorLine }}>
      <svg
        ref={svg}
        role="application"
        aria-label={t("Factory plan: {name}", { name: factory.name })}
        aria-describedby="plant-help"
        tabIndex={0}
        className="block h-full w-full touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset"
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={onSvgClick}
        style={onPlace ? { cursor: "crosshair" } : undefined}
        data-plant
        data-marking={onPlace ? "" : undefined}
      >
        <style>{`
          .fi { cursor: pointer; outline: none; }
          .fi .fi-ring { opacity: 0; }
          .fi:hover .fi-ring, .fi:focus-visible .fi-ring { opacity: 1; }
          .fz { cursor: pointer; }
          [data-marking] .fi { cursor: crosshair; }
          .fa-pulse { animation: fa-pulse 1.4s ease-in-out infinite; }
          @keyframes fa-pulse { 50% { stroke-opacity: 0.2; } }
          @media (prefers-reduced-motion: reduce) { .fa-pulse { animation: none; } }
        `}</style>
        <g transform={`translate(${v.tx.toFixed(1)} ${v.ty.toFixed(1)}) scale(${v.scale.toFixed(4)})`}>
          {/* Back walls along the north-west and north-east edges. */}
          <polygon points={pts([iso(0, 0, wallH), iso(GW, 0, wallH), iso(GW, 0), iso(0, 0)])} fill={pal.wall} stroke={pal.stroke} strokeOpacity={0.4} />
          <polygon points={pts([iso(0, 0, wallH), iso(0, GH, wallH), iso(0, GH), iso(0, 0)])} fill={pal.wall} stroke={pal.stroke} strokeOpacity={0.4} />
          {/* Zone floors with a 1 m grid. */}
          {factory.zones.map((z) => {
            const here = z.id === zoneId;
            const { x, y, w, h } = z.rect;
            return (
              <g key={z.id} className={here ? undefined : "fz"} onClick={here ? undefined : click(() => onMove(z))} data-zone={z.id}>
                <polygon points={pts(zonePolygon(z))} fill={pal.floor} stroke={pal.stroke} strokeOpacity={0.55} strokeWidth={1.5} />
                {Array.from({ length: Math.max(0, Math.ceil(w) - 1) }, (_, i) => (
                  <line key={`u${i}`} x1={iso(x + i + 1, y)[0]} y1={iso(x + i + 1, y)[1]} x2={iso(x + i + 1, y + h)[0]} y2={iso(x + i + 1, y + h)[1]} stroke={pal.floorLine} strokeWidth={0.8} />
                ))}
                {Array.from({ length: Math.max(0, Math.ceil(h) - 1) }, (_, i) => (
                  <line key={`v${i}`} x1={iso(x, y + i + 1)[0]} y1={iso(x, y + i + 1)[1]} x2={iso(x + w, y + i + 1)[0]} y2={iso(x + w, y + i + 1)[1]} stroke={pal.floorLine} strokeWidth={0.8} />
                ))}
                {z.restricted && (
                  <polygon points={pts(zonePolygon(z))} fill="none" stroke={pal.safety} strokeWidth={3} strokeDasharray="10 6" strokeOpacity={0.9} />
                )}
                {!here && <polygon points={pts(zonePolygon(z))} fill="#0F172A" opacity={0.12} />}
              </g>
            );
          })}
          {/* Alarms from story events: a pulsing outline (static with reduced motion). */}
          {alerts.map((al) => {
            const a = al.assetId ? factory.assets.find((x) => x.id === al.assetId) : undefined;
            const z = factory.zones.find((x) => x.id === (al.zoneId ?? a?.zoneId));
            if (a) {
              const fp = assetFootprint(a);
              const ring = [iso(a.x - 0.3, a.y - 0.3), iso(a.x + fp.w + 0.3, a.y - 0.3), iso(a.x + fp.w + 0.3, a.y + fp.h + 0.3), iso(a.x - 0.3, a.y + fp.h + 0.3)] as [number, number][];
              return <polygon key={`o-${al.id}`} className="fa-pulse" points={pts(ring)} fill={pal.danger} fillOpacity={0.12} stroke={pal.danger} strokeWidth={4} data-alert-outline={al.id} />;
            }
            return z ? <polygon key={`o-${al.id}`} className="fa-pulse" points={pts(zonePolygon(z))} fill={pal.danger} fillOpacity={0.08} stroke={pal.danger} strokeWidth={5} data-alert-outline={al.id} /> : null;
          })}
          {/* Assets and people, back to front. */}
          {scene.map((it) => {
            const here = (it.kind === "asset" ? it.asset.zoneId : it.person.zoneId) === zoneId;
            if (it.kind === "asset") {
              const a = it.asset;
              const r = assetRenderer(a.type);
              const fp = assetFootprint(a);
              const status = r.status(a.state);
              const ring = [iso(a.x - 0.1, a.y - 0.1), iso(a.x + fp.w + 0.1, a.y - 0.1), iso(a.x + fp.w + 0.1, a.y + fp.h + 0.1), iso(a.x - 0.1, a.y + fp.h + 0.1)] as [number, number][];
              const z = factory.zones.find((zz) => zz.id === a.zoneId);
              const name = status ? `${a.label}, ${t(STATUS_TEXT[status])}` : a.label;
              return (
                <g
                  key={it.id}
                  data-asset-id={a.id}
                  className="fi"
                  role={here ? "button" : undefined}
                  tabIndex={here ? 0 : undefined}
                  aria-label={here ? name : undefined}
                  opacity={here ? 1 : dim}
                  onClick={click(() => (here ? !onPlace && onInspect({ kind: "asset", id: a.id }) : z && onMove(z)))}
                  onKeyDown={here ? activate(() => onInspect({ kind: "asset", id: a.id })) : undefined}
                  onPointerEnter={() => setHot(a.id)}
                  onPointerLeave={() => setHot((h) => (h === a.id ? null : h))}
                  onFocus={() => setHot(a.id)}
                  onBlur={() => setHot((h) => (h === a.id ? null : h))}
                >
                  <polygon className="fi-ring" points={pts(ring)} fill={pal.info} fillOpacity={0.12} stroke={pal.info} strokeWidth={2.5} />
                  <g transform={`translate(${iso(a.x, a.y).map((n) => n.toFixed(1)).join(" ")})`}>
                    {r.render(a.state, a.size ?? r.spec.size, a.rot ?? 0, { pal, label: a.label })}
                  </g>
                </g>
              );
            }
            const p = it.person;
            const c = castOf(p.agentId);
            const [px, py] = iso(p.x, p.y);
            const z = factory.zones.find((zz) => zz.id === p.zoneId);
            const name = [c?.name ?? p.agentId, c?.title, p.activity].filter(Boolean).join(", ");
            return (
              <g
                key={it.id}
                data-person-id={p.agentId}
                className="fi"
                role={here ? "button" : undefined}
                tabIndex={here ? 0 : undefined}
                aria-label={here ? name : undefined}
                opacity={here ? 1 : dim}
                onClick={click(() => (here ? !onPlace && onInspect({ kind: "person", agentId: p.agentId }) : z && onMove(z)))}
                onKeyDown={here ? activate(() => onInspect({ kind: "person", agentId: p.agentId })) : undefined}
                onPointerEnter={() => setHot(it.id)}
                onPointerLeave={() => setHot((h) => (h === it.id ? null : h))}
                onFocus={() => setHot(it.id)}
                onBlur={() => setHot((h) => (h === it.id ? null : h))}
              >
                <ellipse className="fi-ring" cx={px} cy={py} rx={22} ry={11} fill={pal.info} fillOpacity={0.12} stroke={pal.info} strokeWidth={2.5} />
                <g transform={`translate(${px.toFixed(1)} ${py.toFixed(1)})`}>
                  <PersonFigure ppe={p.ppe} color={c?.color ?? "#64748B"} pal={pal} pose={poseFor(p.activity)} />
                </g>
              </g>
            );
          })}
        </g>
        {/* Screen-space layer: status lights, zone names, hover labels. */}
        <g aria-hidden="true" pointerEvents="none">
          {overlays.map(({ a, status, here, sx, sy }) =>
            status ? (
              <g key={a.id} transform={`translate(${sx.toFixed(1)} ${sy.toFixed(1)})`} opacity={here ? 1 : 0.6} data-status={status}>
                <circle r={9} fill={status === "running" ? pal.ok : status === "alarm" ? pal.danger : pal.machineDark} stroke="#fff" strokeWidth={1.5} />
                <StatusGlyph status={status} />
              </g>
            ) : null,
          )}
          {placeLabels(
            factory.zones.map((z) => {
              const [x, y] = screen(zoneLabelAt(z));
              const here = z.id === zoneId;
              const text = here ? `${z.name} · ${hereLabel ?? t("You are here")}` : z.name;
              const l = { id: z.id, x, y, w: text.length * 7.6 + (here ? 30 : 16), h: 26, here, text };
              return here && size.w ? clampLabel(l, size.w, size.h) : l;
            }),
          ).map(({ id, x, y, w, here, text }) => (
            <g key={id} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} data-zone-label={id} data-here={here || undefined}>
              <rect x={-w / 2} y={-13} width={w} height={26} rx={13} fill={here ? pal.info : "#FFFFFF"} fillOpacity={here ? 1 : 0.85} stroke={pal.stroke} strokeOpacity={here ? 0 : 0.25} />
              {here && <circle cx={-w / 2 + 14} cy={0} r={4} fill="#fff" />}
              <text x={here ? 7 : 0} y={5} textAnchor="middle" fontSize={14} fontWeight={600} fill={here ? "#fff" : "#1E293B"}>
                {text}
              </text>
            </g>
          ))}
          {hot &&
            (() => {
              const o = overlays.find((x) => x.a.id === hot);
              const pi = !o ? scene.find((s) => s.id === hot && s.kind === "person") : undefined;
              let label: string | undefined;
              let at: [number, number] | undefined;
              if (o) {
                label = o.status ? `${o.a.label} · ${t(STATUS_TEXT[o.status])}` : o.a.label;
                at = [o.sx, o.sy - 18];
              } else if (pi && pi.kind === "person") {
                label = castOf(pi.person.agentId)?.name ?? pi.person.agentId;
                at = screen(iso(pi.person.x, pi.person.y, 2.1));
              }
              if (!label || !at) return null;
              const w = label.length * 7.4 + 18;
              return (
                <g transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)})`} data-hover-label>
                  <rect x={-w / 2} y={-24} width={w} height={24} rx={6} fill="#0F172A" fillOpacity={0.9} />
                  <text x={0} y={-7} textAnchor="middle" fontSize={14} fill="#fff">
                    {label}
                  </text>
                </g>
              );
            })()}
        </g>
        {alerts.length > 0 && (
          <g data-alerts>
            {alerts.map((al) => {
              const a = al.assetId ? factory.assets.find((x) => x.id === al.assetId) : undefined;
              const z = factory.zones.find((x) => x.id === (al.zoneId ?? a?.zoneId));
              if (!a && !z) return null;
              const at = a ? screen(iso(a.x + assetFootprint(a).w / 2, a.y + assetFootprint(a).h / 2, 3)) : screen(iso(z!.rect.x + z!.rect.w / 2, z!.rect.y + z!.rect.h / 2, 2.5));
              return (
                <g key={al.id} transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)})`} data-alert={al.id} role="img" aria-label={al.label}>
                  <title>{al.label}</title>
                  <path d="M-11 6 L-8 -8 Q0 -16 8 -8 L11 6 Z" fill={pal.danger} stroke="#fff" strokeWidth={2} />
                  <rect x={-14} y={5} width={28} height={6} rx={2} fill="#1F2937" />
                  <text y={2} textAnchor="middle" fontSize={13} fontWeight={800} fill="#fff">!</text>
                </g>
              );
            })}
          </g>
        )}
        {marks.length > 0 && (
          <g data-marks>
            {marks.map((m) => {
              const [mx, my] = screen(iso(m.x, m.y));
              const color = m.tone === "hit" ? pal.ok : m.tone === "false" ? pal.danger : m.tone === "miss" ? pal.safety : pal.info;
              const pick = onPickMark ? () => onPickMark(m.id) : undefined;
              return (
                <g
                  key={m.id}
                  transform={`translate(${mx.toFixed(1)} ${my.toFixed(1)})`}
                  data-mark={m.id}
                  data-tone={m.tone}
                  role={pick ? "button" : "img"}
                  tabIndex={pick ? 0 : undefined}
                  aria-label={m.label}
                  className={pick ? "fi" : undefined}
                  onClick={(e) => {
                    e.stopPropagation();
                    pick?.();
                  }}
                  onKeyDown={pick ? activate(pick) : undefined}
                >
                  {m.tone === "miss" ? (
                    <circle r={13} fill="#fff" fillOpacity={0.85} stroke={color} strokeWidth={3} strokeDasharray="5 3" />
                  ) : (
                    <>
                      <line x1={0} y1={0} x2={0} y2={-14} stroke={color} strokeWidth={2.5} />
                      <circle cy={-24} r={m.tone === "selected" ? 14 : 12} fill={color} stroke="#fff" strokeWidth={m.tone === "selected" ? 3.5 : 2} />
                    </>
                  )}
                  <text y={m.tone === "miss" ? 5 : -19} textAnchor="middle" fontSize={14} fontWeight={700} fill={m.tone === "miss" ? "#1E293B" : "#fff"}>
                    {m.tone === "hit" ? "✓" : m.tone === "false" ? "×" : m.n}
                  </text>
                </g>
              );
            })}
          </g>
        )}
      </svg>
      <p id="plant-help" className="sr-only">
        {t("Use the arrow keys to move the view, + and − to zoom and 0 to fit. Press Tab to reach the machines and people in your zone, and Enter to look closer.")}
      </p>
      <div className="absolute right-3 top-3 flex flex-col gap-2">
        <button type="button" onClick={() => zoom(ZOOM_STEP)} aria-label={t("Zoom in")} title={t("Zoom in")} className="grid h-11 w-11 place-items-center rounded-lg border border-line bg-surface text-ink shadow-sm hover:bg-subtle">
          <Plus size={18} />
        </button>
        <button type="button" onClick={() => zoom(1 / ZOOM_STEP)} aria-label={t("Zoom out")} title={t("Zoom out")} className="grid h-11 w-11 place-items-center rounded-lg border border-line bg-surface text-ink shadow-sm hover:bg-subtle">
          <Minus size={18} />
        </button>
        <button type="button" onClick={fit} aria-label={t("Fit to screen")} title={t("Fit to screen")} className="grid h-11 w-11 place-items-center rounded-lg border border-line bg-surface text-ink shadow-sm hover:bg-subtle">
          <Maximize2 size={18} />
        </button>
      </div>
    </div>
  );
}
