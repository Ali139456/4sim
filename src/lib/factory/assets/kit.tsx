// Drawing kit for flat isometric assets (spec §4.3). An asset draws in its own footprint coordinates
// (u along its length, v across, z up, in metres); the kit turns the footprint, projects it and sorts
// the parts back to front. Pure: the same state always gives the same drawing.

import type { ReactElement } from "react";
import { hull, iso, isoBounds, rotPoint, rotSize, type P3, type Pt, type Rot } from "../iso";
import type { StateValue } from "../types";
import { faces, STROKE, type Palette } from "./palette";

type State = Record<string, StateValue>;

const pts = (p: Pt[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

export interface Kit {
  pal: Palette;
  W: number;
  D: number;
  /** A solid box. */
  box(u: number, v: number, w: number, d: number, z: number, h: number, color: string, o?: { top?: string; noStroke?: boolean }): void;
  /** A cylinder standing up (axis "z") or lying along u or v. (u, v, z) is the centre of its start. */
  cyl(axis: "z" | "u" | "v", u: number, v: number, z: number, r: number, len: number, color: string): void;
  /** A flat shape on a face or the floor, drawn just after the last solid. */
  poly(points: P3[], fill: string, o?: { stroke?: string; opacity?: number }): void;
  line(a: P3, b: P3, color: string, width?: number): void;
  /** A screen-space dot (lamps, buttons, gauges). */
  dot(p: P3, r: number, fill: string, o?: { stroke?: string }): void;
  /** A gauge dial facing the viewer: green, yellow and red arcs with a needle at value 0–1. */
  gauge(p: P3, r: number, value: number): void;
  /** Any element, drawn after the last solid (for tags and signs). */
  raw(el: (P: (u: number, v: number, z: number) => Pt) => ReactElement): void;
  /** Project a footprint point. */
  P(u: number, v: number, z: number): Pt;
}

/** Draw with a kit and return one <g>. */
export function drawAsset(
  size: { w: number; h: number },
  rot: Rot,
  pal: Palette,
  draw: (k: Kit) => void,
): ReactElement {
  const W = size.w;
  const D = size.h;
  const plan = (u: number, v: number) => rotPoint(u, v, W, D, rot);
  const P = (u: number, v: number, z: number) => {
    const [x, y] = plan(u, v);
    return iso(x, y, z);
  };
  // Solids with their plan bounds; flat details (poly, line, dot, raw) belong to the solid drawn
  // just before them and are painted with it.
  type Solid = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; els: ReactElement[]; n: number };
  const solids: Solid[] = [];
  let n = 0;
  const loose: ReactElement[] = [];
  const attach = (el: ReactElement) => (solids.length ? solids[solids.length - 1].els.push(el) : loose.push(el));
  const solid = (u0: number, v0: number, u1: number, v1: number, z0: number, z1: number, els: ReactElement[]) => {
    const c = [plan(u0, v0), plan(u1, v0), plan(u1, v1), plan(u0, v1)];
    const b: Solid = {
      x0: Math.min(...c.map((p) => p[0])),
      x1: Math.max(...c.map((p) => p[0])),
      y0: Math.min(...c.map((p) => p[1])),
      y1: Math.max(...c.map((p) => p[1])),
      z0,
      z1,
      els,
      n: n++,
    };
    solids.push(b);
    return b;
  };
  const stroke = { stroke: pal.stroke, strokeWidth: STROKE, strokeOpacity: 0.55, strokeLinejoin: "round" as const };

  // 10% floor shadow under the whole footprint.
  const sz = rotSize(W, D, rot);
  const shadow = <polygon key="sh" points={pts([iso(0, 0), iso(sz.w + 0.15, 0), iso(sz.w + 0.15, sz.h + 0.15), iso(0, sz.h + 0.15)])} fill={pal.shadow} />;

  const kit: Kit = {
    pal,
    W,
    D,
    P,
    box(u, v, w, d, z, h, color, o = {}) {
      const b = solid(u, v, u + w, v + d, z, z + h, []);
      const { x0, x1, y0, y1 } = b;
      const f = faces(color);
      const s = o.noStroke ? {} : stroke;
      b.els.push(
        <g key={`b${b.n}`}>
          <polygon points={pts([iso(x0, y1, z), iso(x1, y1, z), iso(x1, y1, z + h), iso(x0, y1, z + h)])} fill={f.left} {...s} />
          <polygon points={pts([iso(x1, y0, z), iso(x1, y1, z), iso(x1, y1, z + h), iso(x1, y0, z + h)])} fill={f.right} {...s} />
          <polygon points={pts([iso(x0, y0, z + h), iso(x1, y0, z + h), iso(x1, y1, z + h), iso(x0, y1, z + h)])} fill={o.top ?? f.top} {...s} />
        </g>,
      );
    },
    cyl(axis, u, v, z, r, len, color) {
      const N = 20;
      const ring = (t: number): P3[] =>
        Array.from({ length: N }, (_, i) => {
          const a = (i / N) * Math.PI * 2;
          const c = r * Math.cos(a);
          const s = r * Math.sin(a);
          if (axis === "z") return [u + c, v + s, z + t];
          if (axis === "u") return [u + t, v + c, z + r + s];
          return [u + c, v + t, z + r + s];
        });
      const ra = ring(0);
      const rb = ring(len);
      const pa = ra.map(([x, y, zz]) => P(x, y, zz));
      const pb = rb.map(([x, y, zz]) => P(x, y, zz));
      const f = faces(color);
      const centre = (ring3: P3[]) => {
        const [x, y] = plan(ring3.reduce((t, p) => t + p[0], 0) / N, ring3.reduce((t, p) => t + p[1], 0) / N);
        return x + y + ring3.reduce((t, p) => t + p[2], 0) / N;
      };
      // The visible cap: the top of a standing cylinder, else the end nearer the viewer.
      const cap = axis === "z" ? pb : centre(rb) >= centre(ra) ? pb : pa;
      const sb =
        axis === "z"
          ? solid(u - r, v - r, u + r, v + r, z, z + len, [])
          : axis === "u"
            ? solid(u, v - r, u + len, v + r, z, z + 2 * r, [])
            : solid(u - r, v, u + r, v + len, z, z + 2 * r, []);
      sb.els.push(
        <g key={`c${sb.n}`}>
          <polygon points={pts(hull([...pa, ...pb]))} fill={axis === "z" ? f.left : f.right} {...stroke} />
          <polygon points={pts(cap)} fill={f.top} {...stroke} />
        </g>,
      );
    },
    poly(p3, fill, o = {}) {
      attach(<polygon key={`p${n++}`} points={pts(p3.map(([x, y, z]) => P(x, y, z)))} fill={fill} stroke={o.stroke} strokeWidth={o.stroke ? STROKE : undefined} opacity={o.opacity} />);
    },
    line(a, b, color, width = STROKE) {
      const [x1, y1] = P(...a);
      const [x2, y2] = P(...b);
      attach(<line key={`l${n++}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} strokeLinecap="round" />);
    },
    dot(p, r, fill, o = {}) {
      const [x, y] = P(...p);
      attach(<circle key={`d${n++}`} cx={x} cy={y} r={r} fill={fill} stroke={o.stroke ?? pal.stroke} strokeWidth={1} />);
    },
    gauge(p, r, value) {
      const [x, y] = P(...p);
      const arc = (a0: number, a1: number, c: string) => {
        const pt = (a: number) => [x + r * 0.78 * Math.cos(a), y + r * 0.78 * Math.sin(a)];
        const [sx, sy] = pt(a0);
        const [ex, ey] = pt(a1);
        return <path d={`M${sx} ${sy} A${r * 0.78} ${r * 0.78} 0 0 1 ${ex} ${ey}`} stroke={c} strokeWidth={r * 0.3} fill="none" />;
      };
      const A = Math.PI;
      const ang = A + Math.max(0, Math.min(1, value)) * A;
      attach(
        <g key={`g${n++}`}>
          <circle cx={x} cy={y} r={r} fill={pal.white} stroke={pal.stroke} strokeWidth={1} />
          {arc(A, A * 1.5, pal.ok)}
          {arc(A * 1.5, A * 1.75, pal.safety)}
          {arc(A * 1.75, A * 2, pal.danger)}
          <line x1={x} y1={y} x2={x + r * 0.85 * Math.cos(ang)} y2={y + r * 0.85 * Math.sin(ang)} stroke={pal.ink} strokeWidth={1.4} strokeLinecap="round" />
        </g>,
      );
    },
    raw(make) {
      attach(<g key={`r${n++}`}>{make(P)}</g>);
    },
  };
  draw(kit);
  return (
    <g>
      {shadow}
      {paintOrder(solids).map((b) => (
        <g key={`s${b.n}`}>{b.els}</g>
      ))}
      {loose}
    </g>
  );
}

type Bounds = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; n: number };

/** Screen rectangle of a solid, for the overlap test. */
function screenRect(b: Bounds) {
  const c = [iso(b.x0, b.y0, b.z1), iso(b.x1, b.y0, b.z0), iso(b.x0, b.y1, b.z0), iso(b.x1, b.y1, b.z0), iso(b.x1, b.y0, b.z1), iso(b.x0, b.y1, b.z1)];
  return { l: Math.min(...c.map((p) => p[0])), r: Math.max(...c.map((p) => p[0])), t: Math.min(...c.map((p) => p[1])), b: Math.max(...c.map((p) => p[1])) };
}

/**
 * Must a be painted before b? Solids separated along an axis: the one with the lower coordinate is
 * further from the viewer. Overlapping solids fall back to their centres.
 */
function behind(a: Bounds, b: Bounds): boolean {
  const e = 1e-6;
  if (a.x1 <= b.x0 + e) return true;
  if (b.x1 <= a.x0 + e) return false;
  if (a.y1 <= b.y0 + e) return true;
  if (b.y1 <= a.y0 + e) return false;
  if (a.z1 <= b.z0 + e) return true;
  if (b.z1 <= a.z0 + e) return false;
  return a.x0 + a.x1 + a.y0 + a.y1 + a.z0 + a.z1 < b.x0 + b.x1 + b.y0 + b.y1 + b.z0 + b.z1;
}

/** Back-to-front order (topological sort over solids that overlap on screen; stable). */
export function paintOrder<B extends Bounds>(solids: B[]): B[] {
  const rects = solids.map(screenRect);
  const before = solids.map(() => new Set<number>());
  for (let i = 0; i < solids.length; i++)
    for (let j = i + 1; j < solids.length; j++) {
      const a = rects[i];
      const b = rects[j];
      if (a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t) continue;
      if (behind(solids[i], solids[j])) before[j].add(i);
      else before[i].add(j);
    }
  const out: B[] = [];
  const done = new Set<number>();
  while (out.length < solids.length) {
    let next = -1;
    for (let i = 0; i < solids.length; i++) if (!done.has(i) && [...before[i]].every((k) => done.has(k))) { next = i; break; }
    // A cycle (rare with flat parts): take the earliest remaining part.
    if (next < 0) next = solids.findIndex((_, i) => !done.has(i));
    done.add(next);
    out.push(solids[next]);
  }
  return out;
}

/** A standalone <svg> of one asset, fitted with some padding (inspect panel, gallery). */
export function assetSvg(
  el: ReactElement,
  size: { w: number; h: number },
  height: number,
  o: { title?: string; pad?: number; className?: string } = {},
): ReactElement {
  const b = isoBounds(size.w + 0.15, size.h + 0.15, height + 0.6);
  const pad = o.pad ?? 16;
  return (
    <svg
      viewBox={`${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}`}
      className={o.className}
      role="img"
      aria-label={o.title}
    >
      {el}
    </svg>
  );
}

export type { State };
