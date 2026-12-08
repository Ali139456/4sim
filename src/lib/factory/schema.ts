// zod schema for factories (spec §2). Used on import, on Co-Builder output and on store load:
// invalid data gives readable messages, never a crash.

import { z } from "zod";
import type { Condition, Factory } from "./types";
import { FACTORY_MAX_BYTES, GRID_MAX, HAZARD_TYPES, PPE_ITEMS } from "./types";

const id = z.string().trim().min(1, "is missing");
const text = z.string();
const num = z.number().finite();
const nonNeg = num.min(0, "can't be negative");
const stateValue = z.union([z.string(), z.number().finite(), z.boolean()]);
const scale5 = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]);
const level = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const conditionSchema: z.ZodType<Condition> = z.lazy(() =>
  z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("assetState"), assetId: id, key: id, op: z.enum(["==", "!=", "<", ">"]), value: stateValue }),
    z.object({ kind: z.literal("flag"), name: id, op: z.enum(["==", "!="]), value: stateValue }),
    z.object({ kind: z.literal("and"), items: z.array(conditionSchema) }),
    z.object({ kind: z.literal("or"), items: z.array(conditionSchema) }),
  ]),
);

const tile = { x: nonNeg, y: nonNeg };

export const zoneSchema = z.object({
  id,
  name: id,
  rect: z.object({ ...tile, w: num.positive("must be bigger than 0"), h: num.positive("must be bigger than 0") }),
  props: z
    .object({
      noiseDbA: num.min(0).max(160).optional(),
      lux: nonNeg.optional(),
      tempC: num.min(-60).max(80).optional(),
      floor: z.enum(["dry", "wet", "oily"]).optional(),
    })
    .optional(),
  restricted: z.boolean().optional(),
  description: text,
});

export const assetSchema = z.object({
  id,
  type: id,
  label: id,
  zoneId: id,
  ...tile,
  rot: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional(),
  size: z.object({ w: num.positive(), h: num.positive() }).optional(),
  state: z.record(stateValue),
  observation: text,
  docIds: z.array(id).optional(),
  stationId: z.string().optional(),
  observableSequence: z.array(z.object({ label: id, minutes: num.positive() })).optional(),
});

export const personSchema = z.object({
  agentId: id,
  zoneId: id,
  ...tile,
  ppe: z.array(z.enum(PPE_ITEMS)),
  activity: z.string().optional(),
  visibleWhen: conditionSchema.optional(),
  layers: z
    .array(
      z.object({
        when: conditionSchema,
        ppe: z.array(z.enum(PPE_ITEMS)).optional(),
        activity: z.string().optional(),
        levels: z.array(z.union([z.literal(1), z.literal(2), z.literal(3)])).optional(),
      }),
    )
    .optional(),
});

export const hotspotSchema = z.object({
  id,
  assetId: z.string().optional(),
  zoneId: id,
  area: z.object({ ...tile, r: num.positive("must be bigger than 0") }),
  kind: z.enum(["hazard", "distractor", "info"]),
  hazardType: z.enum(HAZARD_TYPES).optional(),
  severity: scale5.optional(),
  likelihood: scale5.optional(),
  critical: z.boolean().optional(),
  capsScore: z.boolean().optional(),
  explanation: text,
  fixedWhen: conditionSchema.optional(),
  levels: z.array(level).optional(),
});

const modifierSchema = z.object({
  when: conditionSchema,
  set: z
    .object({
      cycleSec: nonNeg, changeoverMin: nonNeg, mtbfMin: nonNeg, mttrMin: nonNeg,
      scrapPct: num.min(0).max(100), noiseDbA: nonNeg, riskPerHour: nonNeg,
    })
    .partial()
    .optional(),
  multiply: z.object({ riskPerHour: nonNeg, scrapPct: nonNeg, noiseDbA: nonNeg }).partial().optional(),
});

export const processSchema = z.object({
  period: z.object({ shiftMin: num.positive(), shiftsPerDay: num.positive(), daysPerWeek: num.positive().max(7) }),
  products: z.array(z.object({ id, demandPerWeek: nonNeg, batchSize: num.positive() })),
  stations: z.array(
    z.object({
      id,
      name: id,
      cycleSec: num.positive(),
      changeoverMin: nonNeg.optional(),
      mtbfMin: num.positive().optional(),
      mttrMin: nonNeg.optional(),
      scrapPct: num.min(0).max(100).optional(),
      operators: nonNeg.optional(),
      noiseDbA: nonNeg.optional(),
      riskPerHour: nonNeg.optional(),
      stateModifiers: z.array(modifierSchema).optional(),
    }),
  ),
  buffers: z.array(z.object({ id, from: id, to: id, start: nonNeg, cap: num.positive().optional() })),
  routing: z.array(id),
  inspection: z.object({ stationId: id, detectPct: num.min(0).max(100) }).optional(),
});

const weight = num.min(0);
export const kpiMapSchema = z.object({
  production: z.object({ metric: z.literal("throughputVsDemand"), weight }).optional(),
  quality: z.object({ metric: z.enum(["firstPassYield", "escapeRate"]), weight }).optional(),
  safety: z.object({ metric: z.enum(["riskIndex", "noiseLEX8h"]), weight }).optional(),
  morale: z.object({ metric: z.enum(["overtimeHours", "manualLiftsPerShift"]), weight }).optional(),
  maxDeltaPerRun: num.positive(),
});

const baseFactory = z.object({
  id,
  version: z.number().int().min(0),
  name: id,
  template: z.string().optional(),
  grid: z.object({
    w: z.number().int().min(1).max(GRID_MAX.w, `can be at most ${GRID_MAX.w} tiles`),
    h: z.number().int().min(1).max(GRID_MAX.h, `can be at most ${GRID_MAX.h} tiles`),
  }),
  zones: z.array(zoneSchema),
  assets: z.array(assetSchema),
  people: z.array(personSchema),
  hotspots: z.array(hotspotSchema),
  process: processSchema.optional(),
  kpiMap: kpiMapSchema.optional(),
  validatedBy: z.object({ name: z.string(), date: z.string() }).optional(),
  demoRev: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Conditions inside a factory, for the reference check. */
function conditionAssets(c: Condition | undefined, out: string[] = []): string[] {
  if (!c) return out;
  if (c.kind === "assetState") out.push(c.assetId);
  else if (c.kind === "and" || c.kind === "or") c.items.forEach((i) => conditionAssets(i, out));
  return out;
}

/** The full schema: shape plus the references between parts (zones, assets, stations). */
export const factorySchema = baseFactory.superRefine((f, ctx) => {
  const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });
  const dupes = (list: { id: string }[], what: string, key: string) => {
    const seen = new Set<string>();
    list.forEach((x, i) => {
      if (seen.has(x.id)) issue([key, i, "id"], `${what} id "${x.id}" is used twice`);
      seen.add(x.id);
    });
  };
  dupes(f.zones, "Zone", "zones");
  dupes(f.assets, "Asset", "assets");
  dupes(f.hotspots, "Hotspot", "hotspots");

  const zones = new Set(f.zones.map((z) => z.id));
  const assets = new Set(f.assets.map((a) => a.id));
  const inGrid = (x: number, y: number) => x <= f.grid.w && y <= f.grid.h;

  f.zones.forEach((z, i) => {
    if (z.rect.x + z.rect.w > f.grid.w || z.rect.y + z.rect.h > f.grid.h) issue(["zones", i, "rect"], `zone "${z.name}" goes outside the ${f.grid.w} × ${f.grid.h} grid`);
  });
  f.assets.forEach((a, i) => {
    if (!zones.has(a.zoneId)) issue(["assets", i, "zoneId"], `asset "${a.label}" is in zone "${a.zoneId}", which doesn't exist`);
    if (!inGrid(a.x + (a.size?.w ?? 1) - 1, a.y + (a.size?.h ?? 1) - 1)) issue(["assets", i], `asset "${a.label}" is outside the grid`);
  });
  f.people.forEach((p, i) => {
    if (!zones.has(p.zoneId)) issue(["people", i, "zoneId"], `person "${p.agentId}" is in zone "${p.zoneId}", which doesn't exist`);
    if (!inGrid(p.x, p.y)) issue(["people", i], `person "${p.agentId}" is outside the grid`);
    for (const a of conditionAssets(p.visibleWhen)) if (!assets.has(a)) issue(["people", i, "visibleWhen"], `condition uses asset "${a}", which doesn't exist`);
    p.layers?.forEach((l, j) => {
      for (const a of conditionAssets(l.when)) if (!assets.has(a)) issue(["people", i, "layers", j, "when"], `condition uses asset "${a}", which doesn't exist`);
    });
  });
  f.hotspots.forEach((h, i) => {
    if (!zones.has(h.zoneId)) issue(["hotspots", i, "zoneId"], `hotspot "${h.id}" is in zone "${h.zoneId}", which doesn't exist`);
    if (h.assetId && !assets.has(h.assetId)) issue(["hotspots", i, "assetId"], `hotspot "${h.id}" points to asset "${h.assetId}", which doesn't exist`);
    if (!inGrid(h.area.x, h.area.y)) issue(["hotspots", i, "area"], `hotspot "${h.id}" is outside the grid`);
    for (const a of conditionAssets(h.fixedWhen)) if (!assets.has(a)) issue(["hotspots", i, "fixedWhen"], `condition uses asset "${a}", which doesn't exist`);
  });
  if (f.process) {
    const stations = new Set(f.process.stations.map((s) => s.id));
    f.process.routing.forEach((s, i) => {
      if (!stations.has(s)) issue(["process", "routing", i], `routing uses station "${s}", which doesn't exist`);
    });
    f.process.buffers.forEach((b, i) => {
      if (!stations.has(b.from) || !stations.has(b.to)) issue(["process", "buffers", i], `buffer "${b.id}" connects a station that doesn't exist`);
    });
    if (f.process.inspection && !stations.has(f.process.inspection.stationId)) issue(["process", "inspection"], "the inspection station doesn't exist");
    f.process.stations.forEach((s, i) =>
      s.stateModifiers?.forEach((m, j) => {
        for (const a of conditionAssets(m.when)) if (!assets.has(a)) issue(["process", "stations", i, "stateModifiers", j], `condition uses asset "${a}", which doesn't exist`);
      }),
    );
    f.assets.forEach((a, i) => {
      if (a.stationId && !stations.has(a.stationId)) issue(["assets", i, "stationId"], `asset "${a.label}" is linked to station "${a.stationId}", which doesn't exist`);
    });
  }
});

export type FactoryCheck = { ok: true; factory: Factory } | { ok: false; errors: string[] };

/** "assets 3 zoneId" → "assets › 3 › zoneId". */
const where = (path: (string | number)[]) => (path.length ? `${path.join(" › ")}: ` : "");

/** Validate unknown data as a factory. Never throws; errors are plain sentences (at most 20). */
export function validateFactory(data: unknown): FactoryCheck {
  const r = factorySchema.safeParse(data);
  if (r.success) return { ok: true, factory: r.data as Factory };
  const errors = r.error.issues.slice(0, 20).map((i) => `${where(i.path)}${i.message}`);
  return { ok: false, errors };
}

/** JSON size of a factory in bytes (UTF-8). */
export const factoryBytes = (f: Factory) => new TextEncoder().encode(JSON.stringify(f)).length;

/** Problems that are not schema errors but must be fixed before shipping (budget §2.5). */
export function factoryWarnings(f: Factory): string[] {
  const out: string[] = [];
  const size = factoryBytes(f);
  if (size > FACTORY_MAX_BYTES) out.push(`This factory is ${Math.round(size / 1000)} KB; keep it under ${FACTORY_MAX_BYTES / 1000} KB.`);
  if (/data:image\//.test(JSON.stringify(f))) out.push("Pictures can't be stored inside a factory.");
  return out;
}
