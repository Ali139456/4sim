// The rule engine. Plain code: it decides what happens next, how KPIs change and
// how a run is scored. Open answers are scored from the trainer's mark, or the AI
// assessor's suggestion until the trainer marks them.

import { nanoid } from "nanoid";
import type { Block, Competency, DecisionOption, Grade, GradingConfig, KpiDelta, Kpis, Link, Rating, Run, RunEvent, Scenario } from "./types";
import { DEFAULT_GRADING, KPI_KEYS } from "./types";

export const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/**
 * How much of an effect lands, given where the KPI stands (PRD round 4, T9).
 * "linear": all of it (then clamped to 0-100).
 * "diminishing": full effect until the last quarter, then fading to zero at the limit it pushes
 * against, so a few good choices can't max a KPI out early: gains shrink above 75, losses below 25.
 */
export function curvedDelta(current: number, delta: number, curve: "linear" | "diminishing" = "diminishing"): number {
  if (curve === "linear" || !delta) return delta;
  const room = delta > 0 ? (100 - current) / 100 : current / 100;
  return delta * Math.min(1, Math.max(0, 4 * room));
}

export function applyEffects(kpis: Kpis, effects: KpiDelta, curve: "linear" | "diminishing" = "linear"): Kpis {
  const next = { ...kpis };
  for (const k of KPI_KEYS) if (effects[k]) next[k] = clamp(next[k] + curvedDelta(next[k], effects[k] ?? 0, curve));
  return next;
}

/** What actually changed between two KPI states (for the "+3" chips). */
export function kpiChange(before: Kpis, after: Kpis): KpiDelta {
  const d: KpiDelta = {};
  for (const k of KPI_KEYS) if (after[k] !== before[k]) d[k] = after[k] - before[k];
  return d;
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
    scenarioVersion: s.version ?? 1,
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
  return { kpis: applyEffects(run.kpis, o.effects, s.kpiCurve ?? "diminishing"), vars, moods };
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
export type Verdict = Grade;

// One grading scale for the whole app (T4). The store keeps it in sync with Settings.
let grading: GradingConfig = DEFAULT_GRADING;
export const setGradingConfig = (g?: Partial<GradingConfig>) => {
  grading = { ...DEFAULT_GRADING, ...g };
};
export const gradingConfig = () => grading;

/** Open answers in a run, with the key used for marks (the event's index). */
export function openAnswers(s: Scenario, run: Run): { key: string; event: Extract<RunEvent, { kind: "learner" }>; block?: Block }[] {
  return run.events.flatMap((e, i) => {
    if (e.kind !== "learner" || !e.blockId) return [];
    const block = s.nodes.find((n) => n.id === e.blockId);
    if (block && block.type !== "question") return [];
    return [{ key: String(i), event: e, block }];
  });
}

export const TRAINER_POINTS: Record<Rating, number> = { met: 90, partly: 55, not: 10 };

/**
 * Points for one open answer: the trainer's mark wins, then the AI's suggestion; null = not scored yet.
 * When the trainer agrees with the AI's mark, the AI's finer numeric score is kept (T4).
 */
export function answerPoints(run: Run, key: string): { points: number; by: "trainer" | "ai" } | null {
  const mark = run.assessment?.answers?.[key];
  const ai = run.assessment?.ai?.[key];
  if (mark?.rating) {
    if (ai && (mark.acceptedAi || mark.rating === ai.rating)) return { points: ai.score, by: "trainer" };
    return { points: TRAINER_POINTS[mark.rating], by: "trainer" };
  }
  if (ai) return { points: ai.score, by: "ai" };
  return null;
}

/** Competency level per competency, from the marks on the open answers linked to it (T5, T19). */
export function competencyLevels(s: Scenario, run: Run, competencies: Competency[]) {
  return competencies
    .map((c) => {
      const marks = openAnswers(s, run)
        .filter((a) => a.block?.data.competencyId === c.id)
        .map((a) => answerPoints(run, a.key))
        .filter((p): p is NonNullable<typeof p> => Boolean(p));
      if (!marks.length) return null;
      const points = marks.reduce((t, m) => t + m.points, 0) / marks.length;
      const level = Math.min(c.levels.length - 1, Math.floor((points / 100) * c.levels.length));
      // One answer is too little evidence for a firm level until the trainer confirms it.
      const confirmed = marks.every((m) => m.by === "trainer");
      return { c, points, level, n: marks.length, provisional: !confirmed, early: marks.length === 1 && !confirmed };
    })
    .filter((r): r is NonNullable<typeof r> => Boolean(r));
}

/** Grade band for a score. A safety-critical breach is always "Not yet competent". */
export const verdictFor = (score: number, safetyGate = false, g: GradingConfig = grading): Verdict =>
  safetyGate || score < g.developing ? "Not yet competent" : score < g.competent ? "Developing" : score < g.strong ? "Competent" : "Strong";

/** Colour token for a grade. */
export const gradeTone = (v?: Verdict | null) =>
  v === "Strong" ? "ok" : v === "Competent" ? "brand" : v === "Developing" ? "warn" : "danger";

/** Did a score pass? The assignment's pass mark wins, then the one in Settings. */
export const passed = (score: number | undefined, passScore?: number, g: GradingConfig = grading) =>
  score != null && score >= (passScore ?? g.passMark);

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
/**
 * "Tidy" layout (T18): left to right in layers, wrapped into rows of `wrap` steps so a long
 * scenario reads like text instead of one long line; branches stack vertically within a step.
 * Depth is the longest path from the start, so blocks where branches rejoin come after both.
 */
export function autoLayout(nodes: Block[], edges: Link[], wrap = 6): Block[] {
  const start = nodes.find((n) => n.type === "start") ?? nodes[0];
  if (!start) return nodes;
  const ids = new Set(nodes.map((n) => n.id));
  const out = new Map<string, string[]>();
  for (const e of edges) if (ids.has(e.source) && ids.has(e.target)) out.set(e.source, [...(out.get(e.source) ?? []), e.target]);
  // Longest-path depth, ignoring edges that close a loop.
  const depth = new Map<string, number>([[start.id, 0]]);
  const order: string[] = [];
  const state = new Map<string, 1 | 2>();
  const visit = (id: string) => {
    state.set(id, 1);
    for (const t of out.get(id) ?? []) if (!state.has(t)) visit(t);
    state.set(id, 2);
    order.push(id);
  };
  visit(start.id);
  order.reverse();
  const rank = new Map(order.map((id, i) => [id, i]));
  for (const id of order)
    for (const t of out.get(id) ?? [])
      if ((rank.get(t) ?? -1) > (rank.get(id) ?? 0)) depth.set(t, Math.max(depth.get(t) ?? 0, (depth.get(id) ?? 0) + 1));
  const maxD = Math.max(0, ...depth.values());
  // Unreached blocks go in one extra step at the end.
  for (const n of nodes) if (!depth.has(n.id)) depth.set(n.id, maxD + 1);

  const cols = new Map<number, string[]>();
  for (const n of nodes) {
    const d = depth.get(n.id)!;
    cols.set(d, [...(cols.get(d) ?? []), n.id]);
  }
  // Order each column by its parents' positions, to limit crossing links.
  const parents = new Map<string, string[]>();
  for (const [src, ts] of out) for (const t of ts) parents.set(t, [...(parents.get(t) ?? []), src]);
  const slot = new Map<string, number>();
  for (const d of [...cols.keys()].sort((a, b) => a - b)) {
    const col = cols.get(d)!;
    const key = (id: string) => {
      const ps = (parents.get(id) ?? []).map((p) => slot.get(p)).filter((x): x is number => x != null);
      return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 0;
    };
    col.sort((a, b) => key(a) - key(b));
    col.forEach((id, i) => slot.set(id, i));
  }

  const W = 300, H = 190, GAP = 120;
  const last = Math.max(...cols.keys());
  const bandTop: number[] = [];
  let y = 0;
  for (let band = 0; band * wrap <= last; band++) {
    bandTop[band] = y;
    let tallest = 1;
    for (let d = band * wrap; d < (band + 1) * wrap; d++) tallest = Math.max(tallest, cols.get(d)?.length ?? 0);
    y += tallest * H + GAP;
  }
  return nodes.map((n) => {
    const d = depth.get(n.id)!;
    const band = Math.floor(d / wrap);
    const col = cols.get(d)!;
    return { ...n, position: { x: (d % wrap) * W, y: bandTop[band] + col.indexOf(n.id) * H } };
  });
}
