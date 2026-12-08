// Plant view logic (spec §3.2, §10.1): what to draw in which order, how to fit and zoom the view,
// walking time between zones and the list-view order. Pure functions; the React view calls them.

import { iso, rotSize, TILE_H, TILE_W, Z_UNIT, type Rot } from "./iso";
import { paintOrder } from "./assets/kit";
import { assetRenderer } from "./assets/registry";
import type { Asset, Factory, PersonSlot, Zone } from "./types";

/** Seconds of simulated walking per tile (spec §3.2). */
export const WALK_SEC_PER_TILE = 1.2;
export const ZOOM_MIN = 0.35;
export const ZOOM_MAX = 3;
/** Height of a person for paint order, metres. */
const PERSON_H = 1.75;

export const zoneCentre = (z: Zone): [number, number] => [z.rect.x + z.rect.w / 2, z.rect.y + z.rect.h / 2];

/** Simulated walking time between two zones: centre-to-centre distance × 1.2 s per tile. */
export function walkSeconds(from: Zone | undefined, to: Zone): number {
  if (!from || from.id === to.id) return 0;
  const [ax, ay] = zoneCentre(from);
  const [bx, by] = zoneCentre(to);
  return Math.round(Math.hypot(bx - ax, by - ay) * WALK_SEC_PER_TILE * 10) / 10;
}

/** The zone that contains a grid point (first match; zones should not overlap). */
export const zoneAt = (f: Factory, x: number, y: number): Zone | undefined =>
  f.zones.find((z) => x >= z.rect.x && x < z.rect.x + z.rect.w && y >= z.rect.y && y < z.rect.y + z.rect.h);

/** Footprint of an asset on the plan after turning. */
export function assetFootprint(a: Asset): { w: number; h: number } {
  const size = a.size ?? assetRenderer(a.type).spec.size;
  return rotSize(size.w, size.h, (a.rot ?? 0) as Rot);
}

export type SceneItem =
  | { kind: "asset"; id: string; n: number; asset: Asset; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
  | { kind: "person"; id: string; n: number; person: PersonSlot; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };

/** Assets and people, back to front, so nearer things cover further ones. */
export function sceneOrder(f: Factory, people: PersonSlot[] = f.people): SceneItem[] {
  const items: SceneItem[] = [
    ...f.assets.map((a, n): SceneItem => {
      const fp = assetFootprint(a);
      return { kind: "asset", id: a.id, n, asset: a, x0: a.x, x1: a.x + fp.w, y0: a.y, y1: a.y + fp.h, z0: 0, z1: assetRenderer(a.type).spec.height };
    }),
    ...people.map((p, i): SceneItem => ({ kind: "person", id: `person-${p.agentId}`, n: f.assets.length + i, person: p, x0: p.x - 0.2, x1: p.x + 0.2, y0: p.y - 0.2, y1: p.y + 0.2, z0: 0, z1: PERSON_H })),
  ];
  return paintOrder(items);
}

/** Screen bounds of the whole plan at zoom 1, with room for tall machines and labels. */
export function plantBounds(f: Factory) {
  const { w, h } = f.grid;
  const left = iso(0, h)[0];
  const right = iso(w, 0)[0];
  const top = iso(0, 0, 3.2)[1];
  const bottom = iso(w, h)[1];
  const pad = 24;
  return { x: left - pad, y: top - pad, w: right - left + pad * 2, h: bottom - top + pad * 2 };
}

export interface View {
  /** Screen pixels per plan pixel. */
  scale: number;
  /** Translation in screen pixels. */
  tx: number;
  ty: number;
}

export const clampScale = (s: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, s));

/** A view that shows the whole plan centred in a viewport. */
export function fitView(b: { x: number; y: number; w: number; h: number }, vw: number, vh: number): View {
  const scale = clampScale(Math.min(vw / b.w, vh / b.h));
  return { scale, tx: vw / 2 - (b.x + b.w / 2) * scale, ty: vh / 2 - (b.y + b.h / 2) * scale };
}

/** A view centred on one zone, at a zoom that shows it whole (but not closer than 1.4×). */
export function zoneView(z: Zone, vw: number, vh: number): View {
  const corners = [iso(z.rect.x, z.rect.y, 2.6), iso(z.rect.x + z.rect.w, z.rect.y), iso(z.rect.x, z.rect.y + z.rect.h), iso(z.rect.x + z.rect.w, z.rect.y + z.rect.h)];
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  // 56 px above for the zone's label, 40 px on the other sides.
  const b = { x: Math.min(...xs) - 40, y: Math.min(...ys) - 56, w: Math.max(...xs) - Math.min(...xs) + 80, h: Math.max(...ys) - Math.min(...ys) + 96 };
  const v = fitView(b, vw, vh);
  return v.scale > 1.4 ? centreOn(b, vw, vh, 1.4) : v;
}

function centreOn(b: { x: number; y: number; w: number; h: number }, vw: number, vh: number, scale: number): View {
  return { scale, tx: vw / 2 - (b.x + b.w / 2) * scale, ty: vh / 2 - (b.y + b.h / 2) * scale };
}

/** Zoom by a factor around a screen point, keeping that point still. */
export function zoomAt(v: View, factor: number, sx: number, sy: number): View {
  const scale = clampScale(v.scale * factor);
  const k = scale / v.scale;
  return { scale, tx: sx - (sx - v.tx) * k, ty: sy - (sy - v.ty) * k };
}

export const panBy = (v: View, dx: number, dy: number): View => ({ ...v, tx: v.tx + dx, ty: v.ty + dy });

/** Floor polygon of a zone in plan pixels. */
export function zonePolygon(z: Zone): [number, number][] {
  const { x, y, w, h } = z.rect;
  return [iso(x, y), iso(x + w, y), iso(x + w, y + h), iso(x, y + h)];
}

/** Where a zone's name sits: its north corner, just inside. */
export const zoneLabelAt = (z: Zone): [number, number] => {
  const [x, y] = iso(z.rect.x + 0.4, z.rect.y + 0.4);
  return [x, y + TILE_H / 2];
};

/** Screen anchor of an asset's status light: above the middle of its footprint. */
export function statusAnchor(a: Asset): [number, number] {
  const fp = assetFootprint(a);
  const h = assetRenderer(a.type).spec.height;
  return iso(a.x + fp.w / 2, a.y + fp.h / 2, h + 0.45);
}

/** Plan-pixel point of a grid position (for people). */
export const at = (x: number, y: number): [number, number] => iso(x, y);

export interface ListZone {
  zone: Zone;
  assets: Asset[];
  people: PersonSlot[];
}

/**
 * The list view (spec §10.1): zones in plan order, then assets and people alphabetically by label.
 * The order never depends on hotspots, so it cannot reveal hazards.
 */
export function listView(f: Factory, people: PersonSlot[], nameOf: (agentId: string) => string): ListZone[] {
  const byLabel = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base", numeric: true });
  return f.zones.map((zone) => ({
    zone,
    assets: f.assets.filter((a) => a.zoneId === zone.id).sort((a, b) => byLabel(a.label, b.label) || byLabel(a.id, b.id)),
    people: people.filter((p) => p.zoneId === zone.id).sort((a, b) => byLabel(nameOf(a.agentId), nameOf(b.agentId))),
  }));
}

/** Pixel sizes used by the view, exported for tests. */
export const PLAN = { TILE_W, TILE_H, Z_UNIT };

/** Move labels down until no two overlap (greedy, top to bottom). Rectangles are centred on (x, y). */
/** Keep a label wholly inside the viewport (the "You are here" label must never be cut off). */
export function clampLabel<L extends { x: number; y: number; w: number; h: number }>(l: L, vw: number, vh: number, margin = 6): L {
  const cl = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(Math.max(v, lo), hi));
  return { ...l, x: cl(l.x, l.w / 2 + margin, vw - l.w / 2 - margin), y: cl(l.y, l.h / 2 + margin, vh - l.h / 2 - margin) };
}

export function placeLabels<L extends { x: number; y: number; w: number; h: number }>(labels: L[], gap = 4): L[] {
  const out = labels.map((l) => ({ ...l }));
  const order = out.map((_, i) => i).sort((a, b) => out[a].y - out[b].y || out[a].x - out[b].x);
  const placed: L[] = [];
  for (const i of order) {
    const l = out[i];
    for (let guard = 0; guard < 50; guard++) {
      const hit = placed.find((p) => Math.abs(p.x - l.x) < (p.w + l.w) / 2 + gap && Math.abs(p.y - l.y) < (p.h + l.h) / 2 + gap);
      if (!hit) break;
      l.y = hit.y + (hit.h + l.h) / 2 + gap;
    }
    placed.push(l);
  }
  return out;
}
