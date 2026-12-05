// The rule engine. Plain code: it decides what happens next, how KPIs change and
// how a run is scored. Open answers are scored from the trainer's mark, or the AI
// assessor's suggestion until the trainer marks them.

import { nanoid } from "nanoid";
import type { Block, DecisionOption, KpiDelta, Kpis, Link, Rating, Run, RunEvent, Scenario } from "./types";
import { KPI_KEYS } from "./types";

export const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function applyEffects(kpis: Kpis, effects: KpiDelta): Kpis {
  const next = { ...kpis };
  for (const k of KPI_KEYS) if (effects[k]) next[k] = clamp(next[k] + (effects[k] ?? 0));
  return next;
}

export function blockById(s: Scenario, id: string | null | undefined): Block | undefined {
  return id ? s.nodes.find((n) => n.id === id) : undefined;
}

export function outgoing(s: Scenario, id: string): Link[] {
  return s.edges.filter((e) => e.source === id);
}

/** Next block id following an edge from `id` (optionally through a handle). */
export function nextId(s: Scenario, id: string, handle?: string | null): string | null {
  const outs = outgoing(s, id);
  const e = handle ? outs.find((o) => o.sourceHandle === handle) : outs.find((o) => !o.sourceHandle) ?? outs[0];
  return e?.target ?? null;
}

export function startBlock(s: Scenario): Block | undefined {
  return s.nodes.find((n) => n.type === "start");
}

export function newRun(s: Scenario, learner: string): Run {
  const start = startBlock(s);
  return {
    id: `run-${nanoid(8)}`,
    scenarioId: s.id,
    learner,
    startedAt: new Date().toISOString(),
    kpis: { ...s.kpis },
    vars: Object.fromEntries((s.variables ?? []).map((v) => [v.key, v.initial])),
    moods: Object.fromEntries(s.cast.map((c) => [c.agentId, c.mood])),
    events: [],
    currentBlockId: start ? nextId(s, start.id) : null,
    status: "in_progress",
    review: "pending",
  };
}

/** A character's stress right now: the run's value, or the cast's starting mood. */
export function moodOf(s: Scenario, run: Pick<Run, "moods">, agentId: string): number {
  return run.moods?.[agentId] ?? s.cast.find((c) => c.agentId === agentId)?.mood ?? 50;
}

/** What choosing an option does to KPIs, variables and moods. */
export function applyOption(s: Scenario, run: Run, o: DecisionOption): Pick<Run, "kpis" | "vars" | "moods"> {
  const vars = { ...Object.fromEntries((s.variables ?? []).map((v) => [v.key, v.initial])), ...run.vars };
  for (const c of o.sets ?? []) if (c.key) vars[c.key] = c.op === "add" ? (vars[c.key] ?? 0) + c.value : c.value;
  const moods = { ...Object.fromEntries(s.cast.map((c) => [c.agentId, c.mood])), ...run.moods };
  for (const [id, d] of Object.entries(o.moods ?? {})) if (d) moods[id] = clamp((moods[id] ?? 50) + d);
  return { kpis: applyEffects(run.kpis, o.effects), vars, moods };
}

const compare = (a: number, op: Block["data"]["op"], b: number) => (op === ">=" ? a >= b : op === "==" ? a === b : a < b);

/** Condition blocks resolve instantly: returns the handle to follow. */
export function evaluateCondition(b: Block, run: Pick<Run, "kpis" | "vars" | "moods" | "events">, s?: Scenario): "yes" | "no" {
  const v = b.data.value ?? 50;
  const d = b.data;
  let pass: boolean;
  switch (d.subject ?? "kpi") {
    case "var": {
      const initial = s?.variables?.find((x) => x.key === d.varKey)?.initial ?? 0;
      pass = compare(run.vars?.[d.varKey ?? ""] ?? initial, d.op, v);
      break;
    }
    case "mood":
      pass = compare(s ? moodOf(s, run, d.agentId ?? "") : (run.moods?.[d.agentId ?? ""] ?? 50), d.op, v);
      break;
    case "chose":
      pass = run.events.some((e) => e.kind === "decision" && e.optionId === d.optionRef);
      break;
    default:
      pass = compare(run.kpis[d.kpi ?? "production"], d.op, v);
  }
  return pass ? "yes" : "no";
}

/** Plain-language summary of a condition, for the canvas and debrief. */
export function describeCondition(b: Block, s: Scenario, agentName: (id?: string) => string = (id) => id ?? "?"): string {
  const d = b.data;
  const op = d.op === ">=" ? "≥" : d.op === "==" ? "=" : "<";
  switch (d.subject ?? "kpi") {
    case "var":
      return `${s.variables?.find((x) => x.key === d.varKey)?.label ?? d.varKey ?? "variable"} ${op} ${d.value ?? 0}`;
    case "mood":
      return `${agentName(d.agentId)}'s stress ${op} ${d.value ?? 50}`;
    case "chose": {
      const opt = s.nodes.flatMap((n) => n.data.options ?? []).find((o) => o.id === d.optionRef);
      return `Chose "${opt ? (opt.label.length > 34 ? `${opt.label.slice(0, 34)}…` : opt.label) : "?"}"`;
    }
    default:
      return `${d.kpi ?? "production"} ${op} ${d.value ?? 50}`;
  }
}

// --------------------------------------------------------------- scoring
export type Verdict = "Not yet competent" | "Competent" | "Strong";

/** Open answers in a run, with the key used for marks (the event's index). */
export function openAnswers(s: Scenario, run: Run): { key: string; event: Extract<RunEvent, { kind: "learner" }>; block?: Block }[] {
  return run.events.flatMap((e, i) => {
    if (e.kind !== "learner" || !e.blockId) return [];
    const block = s.nodes.find((n) => n.id === e.blockId);
    if (block && block.type !== "question") return [];
    return [{ key: String(i), event: e, block }];
  });
}

const TRAINER_POINTS: Record<Rating, number> = { met: 90, partly: 55, not: 10 };

/** Points for one open answer: the trainer's mark wins, then the AI's suggestion; null = not scored yet. */
export function answerPoints(run: Run, key: string): { points: number; by: "trainer" | "ai" } | null {
  const t = run.assessment?.answers?.[key]?.rating;
  if (t) return { points: TRAINER_POINTS[t], by: "trainer" };
  const ai = run.assessment?.ai?.[key];
  if (ai) return { points: ai.score, by: "ai" };
  return null;
}

export const verdictFor = (score: number, safetyGate = false): Verdict =>
  safetyGate || score < 60 ? "Not yet competent" : score >= 80 ? "Strong" : "Competent";

export function scoreRun(
  s: Scenario,
  run: Run,
): { score: number; verdict: Verdict; safetyGate: boolean; decisionScore: number; answerScore: number | null; ungraded: number } {
  const safetyGate = run.events.some((e) => e.kind === "decision" && e.safetyCritical);
  const decisions = run.events.filter((e) => e.kind === "decision");

  // Decision quality: how much the learner's choices moved KPIs, safety weighted double.
  let delta = 0;
  for (const d of decisions) {
    if (d.kind !== "decision") continue;
    for (const k of KPI_KEYS) delta += (d.effects[k] ?? 0) * (k === "safety" ? 2 : 1);
  }
  const avgEnd = KPI_KEYS.reduce((a, k) => a + run.kpis[k], 0) / 4;
  const outcomeBonus = run.outcome === "success" ? 12 : run.outcome === "partial" ? 0 : -12;
  const decisionScore = clamp(avgEnd * 0.7 + 15 + delta * 0.4 + outcomeBonus);

  // Open answers count for 40% once marked (by the trainer, or provisionally by the AI assessor).
  const answers = openAnswers(s, run);
  const marked = answers.map((a) => answerPoints(run, a.key)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const answerScore = marked.length ? marked.reduce((t, p) => t + p.points, 0) / marked.length : null;
  let score = answerScore == null ? decisionScore : clamp(decisionScore * 0.6 + answerScore * 0.4);
  if (safetyGate) score = Math.min(score, 45);
  return { score, verdict: verdictFor(score, safetyGate), safetyGate, decisionScore, answerScore, ungraded: answers.length - marked.length };
}

// ------------------------------------------------------------ validation
export interface Issue {
  level: "error" | "warning";
  text: string;
  blockId?: string;
}

export function validateScenario(s: Scenario): Issue[] {
  const issues: Issue[] = [];
  const start = startBlock(s);
  if (!start) issues.push({ level: "error", text: "There is no Start block." });
  if (!s.nodes.some((n) => n.type === "end")) issues.push({ level: "error", text: "Add at least one End block." });
  const castIds = new Set(s.cast.map((c) => c.agentId));

  for (const n of s.nodes) {
    const outs = outgoing(s, n.id);
    if (n.type !== "end" && outs.length === 0)
      issues.push({ level: "error", text: `"${n.data.title ?? n.type}" leads nowhere.`, blockId: n.id });
    if ((n.type === "agent" || n.type === "question") && !n.data.agentId)
      issues.push({ level: "error", text: `"${n.data.title ?? n.type}" has no speaker.`, blockId: n.id });
    if ((n.type === "agent" || n.type === "question") && n.data.agentId && !castIds.has(n.data.agentId))
      issues.push({ level: "warning", text: `The speaker in "${n.data.title}" is not in the cast.`, blockId: n.id });
    if (n.type === "decision") {
      const opts = n.data.options ?? [];
      if (opts.length < 2) issues.push({ level: "warning", text: `"${n.data.title}" has fewer than two options.`, blockId: n.id });
      if (n.data.image && opts.some((o) => o.x === undefined))
        issues.push({ level: "warning", text: `"${n.data.title}" has a picture but not every option is placed on it; learners will see buttons.`, blockId: n.id });
      for (const o of opts)
        if (!outs.some((e) => e.sourceHandle === o.id))
          issues.push({ level: "error", text: `Option "${o.label.slice(0, 40)}" is not linked.`, blockId: n.id });
    }
    if (n.type === "condition") {
      for (const h of ["yes", "no"])
        if (!outs.some((e) => e.sourceHandle === h))
          issues.push({ level: "error", text: `Condition "${n.data.title}" needs a "${h}" link.`, blockId: n.id });
      const d = n.data;
      if (d.subject === "var" && !s.variables?.some((v) => v.key === d.varKey))
        issues.push({ level: "error", text: `"${d.title}" checks a variable that doesn't exist.`, blockId: n.id });
      if (d.subject === "mood" && !castIds.has(d.agentId ?? ""))
        issues.push({ level: "error", text: `"${d.title}" checks the mood of someone not in the cast.`, blockId: n.id });
      if (d.subject === "chose" && !s.nodes.some((x) => x.data.options?.some((o) => o.id === d.optionRef)))
        issues.push({ level: "error", text: `"${d.title}" checks a choice that no longer exists.`, blockId: n.id });
    }
    for (const o of n.data.options ?? [])
      for (const c of o.sets ?? [])
        if (c.key && !s.variables?.some((v) => v.key === c.key))
          issues.push({ level: "warning", text: `Option "${o.label.slice(0, 30)}" changes an unknown variable "${c.key}".`, blockId: n.id });
  }

  // Reachability from start
  if (start) {
    const seen = new Set<string>([start.id]);
    const queue = [start.id];
    while (queue.length) {
      const id = queue.shift()!;
      for (const e of outgoing(s, id)) if (!seen.has(e.target)) {
        seen.add(e.target);
        queue.push(e.target);
      }
    }
    for (const n of s.nodes)
      if (!seen.has(n.id))
        issues.push({ level: "warning", text: `"${n.data.title ?? n.type}" can't be reached from Start.`, blockId: n.id });
  }
  if (s.cast.length === 0) issues.push({ level: "warning", text: "No characters are cast in this simulation yet." });
  return issues;
}

// ---------------------------------------------------------------- layout
/** Simple left-to-right layered layout for generated graphs. */
export function autoLayout(nodes: Block[], edges: Link[]): Block[] {
  const start = nodes.find((n) => n.type === "start") ?? nodes[0];
  if (!start) return nodes;
  const depth = new Map<string, number>([[start.id, 0]]);
  const queue = [start.id];
  while (queue.length) {
    const id = queue.shift()!;
    for (const e of edges.filter((x) => x.source === id)) {
      if (!depth.has(e.target)) {
        depth.set(e.target, (depth.get(id) ?? 0) + 1);
        queue.push(e.target);
      }
    }
  }
  const cols = new Map<number, string[]>();
  for (const n of nodes) {
    const d = depth.get(n.id) ?? 0;
    cols.set(d, [...(cols.get(d) ?? []), n.id]);
  }
  return nodes.map((n) => {
    const d = depth.get(n.id) ?? 0;
    const col = cols.get(d)!;
    const i = col.indexOf(n.id);
    return { ...n, position: { x: d * 300, y: (i - (col.length - 1) / 2) * 190 + 160 } };
  });
}
