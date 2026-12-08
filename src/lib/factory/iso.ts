// 2:1 isometric projection (spec §2.1). Grid coordinates are metres on a top-down plan; height z is
// metres above the floor. isoX = (x − y)·tileW/2, isoY = (x + y)·tileH/2 − z·Z_UNIT, tileW = 2·tileH.

export const TILE_H = 32;
export const TILE_W = 2 * TILE_H;
/** Screen pixels per metre of height at 100% zoom. */
export const Z_UNIT = 34;

export type Pt = [number, number];
export type P3 = [number, number, number];

export function iso(x: number, y: number, z = 0): Pt {
  return [((x - y) * TILE_W) / 2, ((x + y) * TILE_H) / 2 - z * Z_UNIT];
}

/** Screen point back to the floor (z = 0). */
export function fromIso(px: number, py: number): Pt {
  const a = (2 * px) / TILE_W;
  const b = (2 * py) / TILE_H;
  return [(a + b) / 2, (b - a) / 2];
}

/** Screen bounds of a box footprint w × d with height h, at origin (0,0). */
export function isoBounds(w: number, d: number, h: number): { x: number; y: number; w: number; h: number } {
  const pts = [iso(0, 0, h), iso(w, 0, 0), iso(0, d, 0), iso(w, d, 0), iso(w, 0, h), iso(0, d, h)];
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** Convex hull (monotone chain) of screen points, for cylinder bodies. */
export function hull(points: Pt[]): Pt[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Pt[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: Pt[] = [];
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export type Rot = 0 | 90 | 180 | 270;

/** A point of a W × D footprint after turning the asset (clockwise on the plan). */
export function rotPoint(u: number, v: number, W: number, D: number, rot: Rot = 0): Pt {
  switch (rot) {
    case 90:
      return [D - v, u];
    case 180:
      return [W - u, D - v];
    case 270:
      return [v, W - u];
    default:
      return [u, v];
  }
}

/** Footprint size on the plan after turning. */
export const rotSize = (w: number, d: number, rot: Rot = 0): { w: number; h: number } =>
  rot === 90 || rot === 270 ? { w: d, h: w } : { w, h: d };
