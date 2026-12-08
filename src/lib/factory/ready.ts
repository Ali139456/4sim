// Ready checks for a factory (spec §7.2). Errors block publishing a version; warnings are shown but do
// not block. Texts are English keys for t() with {name} placeholders. Pure functions.

import type { BlockData } from "../types";
import { collisions, isGenericWorker, type Selection } from "./editor";
import { DEFAULT_PASS_MARK, huntHazards, maxMarks } from "./hunt";
import { factoryWarnings, validateFactory } from "./schema";
import type { Factory, Level } from "./types";

export interface ReadyProblem {
  text: string;
  vars?: Record<string, string | number>;
  /** What to select in the editor to fix it. */
  target?: Selection;
}

export interface ReadyCheck {
  key: string;
  /** What the check asks, e.g. "Every hazard has an explanation". */
  label: string;
  level: "error" | "warning";
  problems: ReadyProblem[];
}

export interface ReadyContext {
  /** Ids of every character in the store. */
  agentIds: Iterable<string>;
  /** Ids in the cast of the scenarios that use this factory (people should be among them). */
  castIds?: Iterable<string>;
}

/** Words that give a hazard away in neutral texts (warning only, spec §7.2). */
export const SPOILER_WORDS = /\b(hazard\w*|unsafe|violat\w*|danger\w*)\b/i;

export function readyChecks(f: Factory, ctx: ReadyContext): ReadyCheck[] {
  const agents = new Set(ctx.agentIds);
  const cast = ctx.castIds ? new Set(ctx.castIds) : undefined;
  const checks: ReadyCheck[] = [];
  const add = (key: string, label: string, level: ReadyCheck["level"], problems: ReadyProblem[]) => checks.push({ key, label, level, problems });

  const v = validateFactory(f);
  add("schema", "The factory data is complete", "error", v.ok ? [] : v.errors.map((e) => ({ text: "{error}", vars: { error: e } })));

  add("zones", "There is at least one zone", "error", f.zones.length ? [] : [{ text: "Draw a zone on the grid." }]);

  add(
    "explanations",
    "Every hazard has an explanation",
    "error",
    f.hotspots
      .filter((h) => h.kind === "hazard" && !h.explanation.trim())
      .map((h) => ({ text: "Hazard {id} has no explanation.", vars: { id: h.id }, target: { kind: "hotspot", id: h.id } })),
  );

  add(
    "people",
    "Every person is a character",
    "error",
    f.people.flatMap((p, index): ReadyProblem[] => {
      if (isGenericWorker(p.agentId)) return [];
      if (!agents.has(p.agentId)) return [{ text: "{id} is not a character.", vars: { id: p.agentId }, target: { kind: "person", index } }];
      if (cast && !cast.has(p.agentId)) return [{ text: "{id} is not in the cast of the scenario that uses this factory.", vars: { id: p.agentId }, target: { kind: "person", index } }];
      return [];
    }),
  );

  const label = (id: string) => f.assets.find((a) => a.id === id)?.label ?? id;
  const hits = collisions(f);
  const exits = f.assets.filter((a) => a.type === "exit_door");
  add("exits", "Every exit is clear", "error", [
    ...hits
      .filter((c) => c.kind === "exit")
      .map((c) => ({ text: "{a} stands in front of {b}.", vars: { a: label(c.a), b: label(c.b) }, target: { kind: "asset", id: c.a } as Selection })),
  ]);
  add("exit-present", "There is an emergency exit", "warning", f.zones.length && !exits.length ? [{ text: "Place an emergency exit (Building › Emergency exit)." }] : []);

  add(
    "overlap",
    "No assets overlap",
    "warning",
    hits.filter((c) => c.kind === "overlap").map((c) => ({ text: "{a} overlaps {b}.", vars: { a: label(c.a), b: label(c.b) }, target: { kind: "asset", id: c.a } as Selection })),
  );

  add(
    "hazard-kind",
    "Every hazard has a kind",
    "warning",
    f.hotspots
      .filter((h) => h.kind === "hazard" && !h.hazardType)
      .map((h) => ({ text: "Hazard {id} has no kind, so “right kind” points can't be given.", vars: { id: h.id }, target: { kind: "hotspot", id: h.id } })),
  );

  add("neutral", "Observation texts stay neutral", "warning", [
    ...f.assets
      .filter((a) => SPOILER_WORDS.test(a.observation))
      .map((a) => ({ text: "The observation of {name} uses a word like “hazard” or “unsafe”.", vars: { name: a.label }, target: { kind: "asset", id: a.id } as Selection })),
    ...f.zones
      .filter((z) => SPOILER_WORDS.test(z.description))
      .map((z) => ({ text: "The description of {name} uses a word like “hazard” or “unsafe”.", vars: { name: z.name }, target: { kind: "zone", id: z.id } as Selection })),
  ]);

  add("size", "The factory is small enough", "warning", factoryWarnings(f).map((w) => ({ text: "{error}", vars: { error: w } })));
  return checks;
}

/** No errors left: the factory may be published. */
export const isReady = (checks: ReadyCheck[]) => checks.every((c) => c.level !== "error" || !c.problems.length);

/**
 * Can a learner reach the hunt's pass mark at every level (spec §7.2)? The best case: every hazard
 * found with the right kind (and risk, when asked), within the most marks allowed.
 */
export function huntPassReachable(f: Factory, d: BlockData): { ok: boolean; passMark: number; best: number; level: Level; hazards: number } {
  const passMark = d.passMark ?? DEFAULT_PASS_MARK;
  const byLevel = ([1, 2, 3] as Level[]).map((level) => {
    const n = huntHazards(f, d, level).length;
    const hits = Math.min(n, maxMarks(d, n));
    const recall = n ? hits / n : 1;
    const bonus = hits * 5 * (d.askRisk ? 2 : 1);
    return { level, hazards: n, best: Math.min(100, Math.round(100 * (0.7 * recall + 0.3)) + bonus) };
  });
  const worst = byLevel.reduce((p, q) => (q.best < p.best ? q : p));
  return { ok: worst.best >= passMark, passMark, ...worst };
}
