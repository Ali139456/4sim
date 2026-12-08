// Hazard hunt (spec §5.2) and factory walk rules (§5.1), as pure functions. During the hunt the page
// only ever gets counts from here, never hotspot positions, kinds or explanations (anti-spoiler §3.3).

import type { BlockData, RunEvent } from "../types";
import { evalCondition, type ConditionCtx } from "./conditions";
import type { Factory, HazardType, Hotspot, Level, Scale5 } from "./types";

/** Match radius when a hotspot has none (tiles). */
export const HUNT_RADIUS = 1.2;
export const DEFAULT_PASS_MARK = 60;
/** "N hazards in this zone remain" shows after this long at level 1 (§3.6). */
export const LEVEL1_COUNT_AFTER_MS = 2 * 60_000;

export interface Mark {
  id: string;
  x: number;
  y: number;
  zoneId: string;
  hazardType?: HazardType;
  likelihood?: Scale5;
  severity?: Scale5;
}

export interface HuntHit {
  markId: string;
  hotspotId: string;
  typeOk: boolean;
  /** Only when the hunt asked for a risk rating. */
  riskOk?: boolean;
}

export interface HuntResult {
  hazards: number;
  hits: HuntHit[];
  /** Hotspot ids not found. */
  misses: string[];
  /** Mark ids that matched nothing. */
  falseAlarms: string[];
  criticalMissed: string[];
  /** Missed hazards marked "caps the score" (spec Hotspot.capsScore). */
  capsMissed: string[];
  recall: number;
  precision: number;
  score: number;
  passMark: number;
  passed: boolean;
  /** The marks as placed, for the annotated plan. */
  marks: Mark[];
}

/** The hazards that count in this hunt: kind hazard, in the step's zones and list, present at the level, not fixed. */
export function huntHazards(f: Factory, d: BlockData, level: Level, ctx?: ConditionCtx): Hotspot[] {
  const zones = d.zones?.length ? d.zones : null;
  const ids = d.hotspotIds?.length ? d.hotspotIds : null;
  return f.hotspots.filter(
    (h) =>
      h.kind === "hazard" &&
      (!zones || zones.includes(h.zoneId)) &&
      (!ids || ids.includes(h.id)) &&
      (!h.levels?.length || h.levels.includes(level)) &&
      !(h.fixedWhen && ctx && evalCondition(h.fixedWhen, ctx)),
  );
}

/** Most marks allowed: the author's number, else hazards + 3. */
export const maxMarks = (d: BlockData, hazards: number) => d.maxMarks ?? hazards + 3;

/** The learner's marks now, replaying mark / unmark events of one hunt. */
export function currentMarks(events: RunEvent[], blockId: string): Mark[] {
  const out = new Map<string, Mark>();
  for (const e of events) {
    if (e.kind === "factory_mark" && e.blockId === blockId) {
      const { markId, x, y, zoneId, hazardType, likelihood, severity } = e;
      out.set(markId, { id: markId, x, y, zoneId, hazardType, likelihood, severity });
    } else if (e.kind === "factory_unmark" && e.blockId === blockId) out.delete(e.markId);
  }
  return [...out.values()];
}

/** Each mark, in the order placed, matches the nearest unmatched hazard within its radius. */
export function matchMarks(marks: Mark[], hazards: Hotspot[]): { pairs: { mark: Mark; hazard: Hotspot }[]; misses: Hotspot[]; falseAlarms: Mark[] } {
  const free = new Set(hazards.map((h) => h.id));
  const pairs: { mark: Mark; hazard: Hotspot }[] = [];
  const falseAlarms: Mark[] = [];
  for (const m of marks) {
    let best: Hotspot | undefined;
    let bestD = Infinity;
    for (const h of hazards) {
      if (!free.has(h.id)) continue;
      const d = Math.hypot(m.x - h.area.x, m.y - h.area.y);
      if (d <= (h.area.r || HUNT_RADIUS) && d < bestD) {
        best = h;
        bestD = d;
      }
    }
    if (best) {
      free.delete(best.id);
      pairs.push({ mark: m, hazard: best });
    } else falseAlarms.push(m);
  }
  return { pairs, misses: hazards.filter((h) => free.has(h.id)), falseAlarms };
}

const near = (a?: number, b?: number) => a !== undefined && b !== undefined && Math.abs(a - b) <= 1;

/**
 * Rules-only score (§5.2): 100 × (0.7 recall + 0.3 precision), +5 per hit with the right hazard type,
 * +5 per hit whose rating is within ±1 on both scales (when asked), capped at 100.
 */
export function scoreHunt(marks: Mark[], hazards: Hotspot[], opts: { askRisk?: boolean; passMark?: number } = {}): HuntResult {
  const { pairs, misses, falseAlarms } = matchMarks(marks, hazards);
  const hits: HuntHit[] = pairs.map(({ mark, hazard }) => ({
    markId: mark.id,
    hotspotId: hazard.id,
    typeOk: !!mark.hazardType && mark.hazardType === hazard.hazardType,
    ...(opts.askRisk ? { riskOk: near(mark.likelihood, hazard.likelihood) && near(mark.severity, hazard.severity) } : {}),
  }));
  const recall = hazards.length ? hits.length / hazards.length : 1;
  const precision = marks.length ? hits.length / marks.length : hazards.length ? 0 : 1;
  const bonus = hits.filter((h) => h.typeOk).length * 5 + hits.filter((h) => h.riskOk).length * 5;
  const score = Math.min(100, Math.round(100 * (0.7 * recall + 0.3 * precision) + bonus));
  const passMark = opts.passMark ?? DEFAULT_PASS_MARK;
  return {
    hazards: hazards.length,
    hits,
    misses: misses.map((h) => h.id),
    falseAlarms: falseAlarms.map((m) => m.id),
    criticalMissed: misses.filter((h) => h.critical).map((h) => h.id),
    capsMissed: misses.filter((h) => h.capsScore).map((h) => h.id),
    recall: Math.round(recall * 1000) / 1000,
    precision: Math.round(precision * 1000) / 1000,
    score,
    passMark,
    passed: score >= passMark,
    marks,
  };
}

/** Level 1 help: how many hazards in this zone are not yet marked (a count only). */
export function remainingInZone(marks: Mark[], hazards: Hotspot[], zoneId: string): number {
  const { misses } = matchMarks(marks, hazards);
  return misses.filter((h) => h.zoneId === zoneId).length;
}

/** Level 2 help: how many marks found a hazard so far (a count only). */
export const foundSoFar = (marks: Mark[], hazards: Hotspot[]) => matchMarks(marks, hazards).pairs.length;

/** The latest finished result of a hunt in a run. */
export function huntResultOf(events: RunEvent[], blockId: string): HuntResult | undefined {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.kind === "factory_hunt_done" && e.blockId === blockId) return e.result;
  }
  return undefined;
}

/** The latest hunt result in a run: of one hunt block, or of any hunt when no block is given. */
export function latestHunt(events: RunEvent[], blockId?: string): HuntResult | undefined {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.kind === "factory_hunt_done" && (!blockId || e.blockId === blockId)) return e.result;
  }
  return undefined;
}

/** Whether "I'm done here" is unlocked on a walk (§5.1 continue rule), and what is still needed. */
export function walkReady(
  d: BlockData,
  visit: { zoneIds: string[]; assetIds: string[] },
): { ok: true } | { ok: false; inspections: number } | { ok: false; zones: string[] } {
  const rule = d.walkRule ?? (d.minInspections ? "inspections" : "any");
  if (rule === "inspections") {
    const left = (d.minInspections ?? 0) - visit.assetIds.length;
    return left > 0 ? { ok: false, inspections: left } : { ok: true };
  }
  if (rule === "zones") {
    const left = (d.requiredZones ?? []).filter((z) => !visit.zoneIds.includes(z));
    return left.length ? { ok: false, zones: left } : { ok: true };
  }
  return { ok: true };
}
