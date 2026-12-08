// Factory editor (spec §7.2), the pure part: templates, undo/redo history, edits on the grid and the
// collision checks. Authors work on a top-down grid of 1 m tiles; nothing here knows about pixels.

import { assetRenderer } from "./assets/registry";
import { assetFootprint, zoneAt } from "./plant";
import { sampleFactory } from "./sample";
import type { Asset, Factory, Hotspot, PersonSlot, StateValue, Zone } from "./types";
import { GRID_MAX } from "./types";

/** Smallest step when moving things on the grid (tiles). */
export const SNAP = 0.5;
export const snap = (v: number, step = SNAP) => Math.round(v / step) * step;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Generic workers have no character behind them; their ids start with this. */
export const GENERIC_WORKER = "worker";
export const isGenericWorker = (agentId: string) => agentId === GENERIC_WORKER || agentId.startsWith(`${GENERIC_WORKER}-`);

// ---------------------------------------------------------------------------------------------
// Templates (spec §7.1: "create from template")

export type TemplateId = "blank" | "woodworking" | "printing";
export const TEMPLATES: { id: TemplateId; name: string; description: string }[] = [
  { id: "blank", name: "Blank", description: "An empty 30 × 20 m floor. Draw the zones yourself." },
  { id: "woodworking", name: "Machine room (woodworking)", description: "Planer, panel saw, sanding line, dust extraction, corridor, compressor room and break room." },
  { id: "printing", name: "Printing hall", description: "Press hall with two presses, paper-roll store, guillotine, dispatch and the exit corridor." },
];

type Draft = Omit<Factory, "id" | "version" | "createdAt" | "updatedAt">;

const a = (id: string, type: string, label: string, zoneId: string, x: number, y: number, state: Record<string, StateValue>, observation: string, rot?: Asset["rot"]): Asset => ({
  id,
  type,
  label,
  zoneId,
  x,
  y,
  ...(rot ? { rot } : {}),
  state,
  observation,
});

const PRINTING: Draft = {
  name: "Printing hall",
  template: "printing",
  grid: { w: 24, h: 16 },
  zones: [
    { id: "z-press", name: "Press hall", rect: { x: 0, y: 0, w: 14, h: 10 }, props: { noiseDbA: 85 }, description: "Two sheet-fed presses with a walkway between them." },
    { id: "z-rolls", name: "Paper-roll store", rect: { x: 14, y: 0, w: 10, h: 8 }, description: "Paper rolls stored on the floor and in a rack." },
    { id: "z-guillotine", name: "Guillotine", rect: { x: 14, y: 8, w: 10, h: 8 }, description: "A paper guillotine and a cutting table." },
    { id: "z-dispatch", name: "Dispatch", rect: { x: 0, y: 10, w: 10, h: 6 }, description: "Packed orders wait on pallets for the van." },
    { id: "z-exit", name: "Exit corridor", rect: { x: 10, y: 10, w: 4, h: 6 }, description: "The corridor to the emergency exit." },
  ],
  assets: [
    a("a-press1", "printing_press", "Press 1", "z-press", 1, 1, { running: true }, "Press 1 is printing a job."),
    a("a-press2", "printing_press", "Press 2", "z-press", 1, 5.5, { running: true }, "Press 2 is printing a job."),
    a("a-ext", "extinguisher", "Fire extinguisher", "z-press", 12.5, 4, { tag: "valid" }, "An extinguisher on the wall bracket."),
    a("a-rolls", "paper_roll_stack", "Paper rolls", "z-rolls", 16, 1.5, {}, "Paper rolls on the floor."),
    a("a-rack", "pallet_rack", "Roll rack", "z-rolls", 20, 1, {}, "A rack with paper rolls."),
    a("a-guillotine", "guillotine", "Guillotine", "z-guillotine", 17, 10, { running: false }, "The guillotine is between jobs."),
    a("a-bin", "bin", "Waste bin", "z-guillotine", 22, 13.5, {}, "A metal bin."),
    a("a-pallet", "pallet", "Pallet of orders", "z-dispatch", 2, 11.5, { load: "boxes" }, "Packed boxes on a pallet."),
    a("a-forklift", "forklift", "Forklift", "z-dispatch", 6, 12, { running: false }, "A parked forklift."),
    a("a-firstaid", "first_aid", "First aid kit", "z-exit", 10.2, 11, { complete: true }, "A first aid kit on the wall."),
    a("a-exit", "exit_door", "Emergency exit", "z-exit", 11.5, 15, { lit: true }, "The exit sign is lit."),
  ],
  people: [],
  hotspots: [],
};

/** A new factory's content from a template. Hazards and people are left for the author to add. */
export function templateFactory(id: TemplateId, name?: string): Draft {
  let d: Draft;
  if (id === "woodworking") {
    const src = structuredClone(sampleFactory);
    d = { name: src.name, template: src.template, grid: src.grid, zones: src.zones, assets: src.assets, people: [], hotspots: [] };
  } else if (id === "printing") d = structuredClone(PRINTING);
  else d = { name: "New factory", template: undefined, grid: { w: 30, h: 20 }, zones: [], assets: [], people: [], hotspots: [] };
  return name?.trim() ? { ...d, name: name.trim() } : d;
}

// ---------------------------------------------------------------------------------------------
// Undo / redo

export interface History<T> {
  past: T[];
  present: T;
  future: T[];
  /** Edits with the same key in a row (a drag, typing in one field) make one undo step. */
  lastKey?: string;
}
export const HISTORY_MAX = 100;

export const history = <T>(present: T): History<T> => ({ past: [], present, future: [] });

export function commit<T>(h: History<T>, next: T, key?: string): History<T> {
  if (next === h.present) return h;
  if (key && key === h.lastKey) return { ...h, present: next, future: [] };
  return { past: [...h.past, h.present].slice(-HISTORY_MAX), present: next, future: [], lastKey: key };
}
export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] };
}
export function redo<T>(h: History<T>): History<T> {
  if (!h.future.length) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };
}

// ---------------------------------------------------------------------------------------------
// Selection and edits

export type Selection =
  | { kind: "zone"; id: string }
  | { kind: "asset"; id: string }
  | { kind: "person"; index: number }
  | { kind: "hotspot"; id: string };

/** A free id like "z-3" that the factory does not use yet. */
export function freeId(prefix: string, used: Iterable<string>): string {
  const set = new Set(used);
  for (let n = 1; ; n++) if (!set.has(`${prefix}-${n}`)) return `${prefix}-${n}`;
}
const allIds = (f: Factory) => [...f.zones.map((z) => z.id), ...f.assets.map((x) => x.id), ...f.hotspots.map((h) => h.id)];

export function resizeGrid(f: Factory, w: number, h: number): Factory {
  return { ...f, grid: { w: clamp(Math.round(w), 4, GRID_MAX.w), h: clamp(Math.round(h), 4, GRID_MAX.h) } };
}

/** A zone from two corners (tiles; whole tiles, inside the grid). */
export function zoneRect(f: Factory, x0: number, y0: number, x1: number, y1: number): Zone["rect"] {
  const lx = clamp(Math.floor(Math.min(x0, x1)), 0, f.grid.w - 1);
  const ly = clamp(Math.floor(Math.min(y0, y1)), 0, f.grid.h - 1);
  const hx = clamp(Math.ceil(Math.max(x0, x1)), lx + 1, f.grid.w);
  const hy = clamp(Math.ceil(Math.max(y0, y1)), ly + 1, f.grid.h);
  return { x: lx, y: ly, w: hx - lx, h: hy - ly };
}

export function addZone(f: Factory, rect: Zone["rect"], name?: string): { factory: Factory; id: string } {
  const id = freeId("z", allIds(f));
  const zone: Zone = { id, name: name ?? `Zone ${f.zones.length + 1}`, rect, description: "" };
  return { factory: { ...f, zones: [...f.zones, zone] }, id };
}

/** Top-left corner of the first free w × h area of the grid (scanning rows), or 0,0 when it is full. */
export function freeZoneSpot(f: Factory, w: number, h: number): { x: number; y: number } {
  const taken = (x: number, y: number) =>
    f.zones.some((z) => x < z.rect.x + z.rect.w && z.rect.x < x + w && y < z.rect.y + z.rect.h && z.rect.y < y + h);
  for (let y = 0; y + h <= f.grid.h; y++) for (let x = 0; x + w <= f.grid.w; x++) if (!taken(x, y)) return { x, y };
  return { x: 0, y: 0 };
}

/** The zone a point is in, or the nearest zone when it is in none. */
export function zoneFor(f: Factory, x: number, y: number): Zone | undefined {
  const z = zoneAt(f, x, y);
  if (z || !f.zones.length) return z;
  const d = (q: Zone) => Math.hypot(clamp(x, q.rect.x, q.rect.x + q.rect.w) - x, clamp(y, q.rect.y, q.rect.y + q.rect.h) - y);
  return [...f.zones].sort((p, q) => d(p) - d(q))[0];
}

/** Place an asset with its corner at (x, y). Needs a zone at that point. */
export function addAsset(f: Factory, type: string, x: number, y: number): { factory: Factory; id: string } | { error: string } {
  const r = assetRenderer(type);
  const size = r.spec.size;
  const px = clamp(snap(x), 0, Math.max(0, f.grid.w - size.w));
  const py = clamp(snap(y), 0, Math.max(0, f.grid.h - size.h));
  const zone = zoneAt(f, px + size.w / 2, py + size.h / 2) ?? zoneAt(f, x, y);
  if (!zone) return { error: "Draw a zone first: every asset belongs to a zone." };
  const id = freeId(`a-${type.replace(/_/g, "-")}`, allIds(f));
  const same = f.assets.filter((x) => x.type === type).length;
  const name = r.spec.type === "generic_box" && type !== "generic_box" ? type.replace(/_/g, " ") : r.spec.name;
  const asset: Asset = {
    id,
    type,
    label: same ? `${name} ${same + 1}` : name,
    zoneId: zone.id,
    x: px,
    y: py,
    state: { ...(r.spec.examples[0] ?? {}) },
    observation: "",
  };
  return { factory: { ...f, assets: [...f.assets, asset] }, id };
}

export function addPerson(f: Factory, agentId: string, x: number, y: number): { factory: Factory; index: number } | { error: string } {
  const zone = zoneAt(f, x, y);
  if (!zone) return { error: "Draw a zone first: every person stands in a zone." };
  const p: PersonSlot = { agentId, zoneId: zone.id, x: snap(x), y: snap(y), ppe: ["none"] };
  return { factory: { ...f, people: [...f.people, p] }, index: f.people.length };
}

/** The asset whose footprint contains the point, top-most (last drawn) first. */
export function assetAtPoint(f: Factory, x: number, y: number): Asset | undefined {
  return [...f.assets].reverse().find((q) => {
    const fp = assetFootprint(q);
    return x >= q.x && x <= q.x + fp.w && y >= q.y && y <= q.y + fp.h;
  });
}

export function addHotspot(f: Factory, x: number, y: number): { factory: Factory; id: string } | { error: string } {
  const zone = zoneAt(f, x, y);
  if (!zone) return { error: "Draw a zone first: every hotspot is in a zone." };
  const on = assetAtPoint(f, x, y);
  const id = freeId("h", allIds(f));
  const h: Hotspot = {
    id,
    ...(on ? { assetId: on.id } : {}),
    zoneId: zone.id,
    area: { x: snap(x, 0.1), y: snap(y, 0.1), r: 1.2 },
    kind: "hazard",
    explanation: "",
  };
  return { factory: { ...f, hotspots: [...f.hotspots, h] }, id };
}

/** Move the selected thing so its anchor (corner for zones and assets, centre otherwise) is at (x, y). */
export function moveTo(f: Factory, sel: Selection, x: number, y: number): Factory {
  if (sel.kind === "zone") {
    return {
      ...f,
      zones: f.zones.map((z) => (z.id === sel.id ? { ...z, rect: { ...z.rect, x: clamp(Math.round(x), 0, f.grid.w - z.rect.w), y: clamp(Math.round(y), 0, f.grid.h - z.rect.h) } } : z)),
    };
  }
  if (sel.kind === "asset") {
    return {
      ...f,
      assets: f.assets.map((q) => {
        if (q.id !== sel.id) return q;
        const fp = assetFootprint(q);
        const nx = clamp(snap(x), 0, Math.max(0, f.grid.w - fp.w));
        const ny = clamp(snap(y), 0, Math.max(0, f.grid.h - fp.h));
        const zone = zoneFor(f, nx + fp.w / 2, ny + fp.h / 2);
        return { ...q, x: nx, y: ny, zoneId: zone?.id ?? q.zoneId };
      }),
    };
  }
  if (sel.kind === "person") {
    return {
      ...f,
      people: f.people.map((p, i) => {
        if (i !== sel.index) return p;
        const nx = clamp(snap(x), 0, f.grid.w);
        const ny = clamp(snap(y), 0, f.grid.h);
        return { ...p, x: nx, y: ny, zoneId: zoneFor(f, nx, ny)?.id ?? p.zoneId };
      }),
    };
  }
  return {
    ...f,
    hotspots: f.hotspots.map((h) => {
      if (h.id !== sel.id) return h;
      const nx = clamp(snap(x, 0.1), 0, f.grid.w);
      const ny = clamp(snap(y, 0.1), 0, f.grid.h);
      return { ...h, area: { ...h.area, x: nx, y: ny }, zoneId: zoneFor(f, nx, ny)?.id ?? h.zoneId };
    }),
  };
}

/** Where the selection's anchor is now. */
export function anchorOf(f: Factory, sel: Selection): [number, number] | undefined {
  if (sel.kind === "zone") {
    const z = f.zones.find((q) => q.id === sel.id);
    return z && [z.rect.x, z.rect.y];
  }
  if (sel.kind === "asset") {
    const q = f.assets.find((x) => x.id === sel.id);
    return q && [q.x, q.y];
  }
  if (sel.kind === "person") {
    const p = f.people[sel.index];
    return p && [p.x, p.y];
  }
  const h = f.hotspots.find((x) => x.id === sel.id);
  return h && [h.area.x, h.area.y];
}

/** Move by a step (arrow keys). */
export function nudge(f: Factory, sel: Selection, dx: number, dy: number): Factory {
  const p = anchorOf(f, sel);
  return p ? moveTo(f, sel, p[0] + dx, p[1] + dy) : f;
}

export function rotateAsset(f: Factory, id: string): Factory {
  return {
    ...f,
    assets: f.assets.map((q) => {
      if (q.id !== id) return q;
      const rot = (((q.rot ?? 0) + 90) % 360) as Asset["rot"];
      const turned = { ...q, rot };
      const fp = assetFootprint(turned);
      return { ...turned, x: clamp(q.x, 0, Math.max(0, f.grid.w - fp.w)), y: clamp(q.y, 0, Math.max(0, f.grid.h - fp.h)) };
    }),
  };
}

/** Remove the selection. A zone takes what is inside it along; an asset takes its hotspots' link. */
export function removeSelected(f: Factory, sel: Selection): Factory {
  if (sel.kind === "zone") {
    const gone = new Set(f.assets.filter((q) => q.zoneId === sel.id).map((q) => q.id));
    return {
      ...f,
      zones: f.zones.filter((z) => z.id !== sel.id),
      assets: f.assets.filter((q) => q.zoneId !== sel.id),
      people: f.people.filter((p) => p.zoneId !== sel.id),
      hotspots: f.hotspots.filter((h) => h.zoneId !== sel.id).map((h) => (h.assetId && gone.has(h.assetId) ? { ...h, assetId: undefined } : h)),
    };
  }
  if (sel.kind === "asset") {
    return {
      ...f,
      assets: f.assets.filter((q) => q.id !== sel.id),
      hotspots: f.hotspots.map((h) => (h.assetId === sel.id ? { ...h, assetId: undefined } : h)),
    };
  }
  if (sel.kind === "person") return { ...f, people: f.people.filter((_, i) => i !== sel.index) };
  return { ...f, hotspots: f.hotspots.filter((h) => h.id !== sel.id) };
}

export const patchZone = (f: Factory, id: string, p: Partial<Zone>): Factory => ({ ...f, zones: f.zones.map((z) => (z.id === id ? { ...z, ...p } : z)) });
export const patchAsset = (f: Factory, id: string, p: Partial<Asset>): Factory => ({ ...f, assets: f.assets.map((q) => (q.id === id ? { ...q, ...p } : q)) });
export const patchPerson = (f: Factory, index: number, p: Partial<PersonSlot>): Factory => ({ ...f, people: f.people.map((q, i) => (i === index ? { ...q, ...p } : q)) });
export const patchHotspot = (f: Factory, id: string, p: Partial<Hotspot>): Factory => ({ ...f, hotspots: f.hotspots.map((h) => (h.id === id ? { ...h, ...p } : h)) });

// ---------------------------------------------------------------------------------------------
// Collisions (spec §7.2: warn when assets overlap or block an exit)

/** Assets that hang on walls and may share a tile with others. */
const WALL_MOUNTED = new Set(["sign", "extinguisher", "first_aid", "eyewash", "alarm_beacon", "sensor", "control_panel"]);

const rectOf = (q: Asset) => {
  const fp = assetFootprint(q);
  return { x: q.x, y: q.y, w: fp.w, h: fp.h };
};
const overlap = (p: { x: number; y: number; w: number; h: number }, q: { x: number; y: number; w: number; h: number }) =>
  p.x < q.x + q.w - 1e-6 && q.x < p.x + p.w - 1e-6 && p.y < q.y + q.h - 1e-6 && q.y < p.y + p.h - 1e-6;

export interface Collision {
  a: string;
  b: string;
  /** "exit": b is an exit door that a stands on. */
  kind: "overlap" | "exit";
}

export function collisions(f: Factory): Collision[] {
  const out: Collision[] = [];
  const list = f.assets;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const p = list[i];
      const q = list[j];
      if (!overlap(rectOf(p), rectOf(q))) continue;
      const exitP = p.type === "exit_door";
      const exitQ = q.type === "exit_door";
      if (exitP !== exitQ) {
        const [door, other] = exitP ? [p, q] : [q, p];
        if (other.type !== "sign") out.push({ a: other.id, b: door.id, kind: "exit" });
        continue;
      }
      if (WALL_MOUNTED.has(p.type) || WALL_MOUNTED.has(q.type)) continue;
      out.push({ a: p.id, b: q.id, kind: "overlap" });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Export / import

export const FACTORY_FILE_FORMAT = "4sim-factory";
export const factoryFile = (f: Factory) => ({ format: FACTORY_FILE_FORMAT, formatVersion: 1, factory: f });
/** The factory inside an export file, or the data itself when it is a bare factory. */
export const unwrapFactoryFile = (data: unknown): unknown =>
  data && typeof data === "object" && (data as { format?: string }).format === FACTORY_FILE_FORMAT ? (data as { factory: unknown }).factory : data;
