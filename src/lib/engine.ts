// The rule engine. Plain code: it decides what happens next, how KPIs change and
// how a run is scored. Open answers are scored from the trainer's mark, or the AI
// assessor's suggestion until the trainer marks them.

import { nanoid } from "nanoid";
import type {
  Block,
  Competency,
  DecisionOption,
  EventTrigger,
  Grade,
  GradingConfig,
  Indicator,
  KpiDelta,
  Kpis,
  Link,
  Rating,
  Run,
  RunEvent,
  Scenario,
  StoryEvent,
} from "./types";
import { DEFAULT_GRADING, KPI_KEYS } from "./types";
import { eventHasMessage } from "./storyEvents";
import { optionPositionBias, shuffleOn } from "./optionOrder";

export const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/**
 * How much of an effect lands, given where the KPI stands (PRD round 4, T9).
 * "linear": all of it (then clamped to 0-100).
 * "diminishing": full effect until the last quarter, then fading to zero at the limit it pushes
 * against, so a few good choices can't max a KPI out early: gains shrink above 75, losses below 25.
 */
export function curvedDelta(
  current: number,
  delta: number,
  curve: "linear" | "diminishing" = "diminishing",
): number {
  if (curve === "linear" || !delta) return delta;
  const room = delta > 0 ? (100 - current) / 100 : current / 100;
  return delta * Math.min(1, Math.max(0, 4 * room));
}

export function applyEffects(
  kpis: Kpis,
  effects: KpiDelta,
  curve: "linear" | "diminishing" = "linear",
): Kpis {
  const next = { ...kpis };
  for (const k of KPI_KEYS)
    if (effects[k])
      next[k] = clamp(next[k] + curvedDelta(next[k], effects[k] ?? 0, curve));
  return next;
}

/** What actually changed between two KPI states (for the "+3" chips). */
export function kpiChange(before: Kpis, after: Kpis): KpiDelta {
  const d: KpiDelta = {};
  for (const k of KPI_KEYS)
    if (after[k] !== before[k]) d[k] = after[k] - before[k];
  return d;
}

export function blockById(
  s: Scenario,
  id: string | null | undefined,
): Block | undefined {
  return id ? s.nodes.find((n) => n.id === id) : undefined;
}

export function outgoing(s: Scenario, id: string): Link[] {
  return s.edges.filter((e) => e.source === id);
}

/** Next block id following an edge from `id` (optionally through a handle). */
export function nextId(
  s: Scenario,
  id: string,
  handle?: string | null,
): string | null {
  const outs = outgoing(s, id);
  const e = handle
    ? outs.find((o) => o.sourceHandle === handle)
    : (outs.find((o) => !o.sourceHandle) ?? outs[0]);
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
    vars: Object.fromEntries(
      (s.variables ?? []).map((v) => [v.key, v.initial]),
    ),
    moods: Object.fromEntries(s.cast.map((c) => [c.agentId, c.mood])),
    events: [],
    currentBlockId: start ? nextId(s, start.id) : null,
    status: "in_progress",
    review: "pending",
    ...(s.advisor ? { advisorSeed: nanoid(10) } : {}),
  };
}

/** A character's stress right now: the run's value, or the cast's starting mood. */
export function moodOf(
  s: Scenario,
  run: Pick<Run, "moods">,
  agentId: string,
): number {
  return (
    run.moods?.[agentId] ??
    s.cast.find((c) => c.agentId === agentId)?.mood ??
    50
  );
}

/** What choosing an option does to KPIs, variables and moods. */
export function applyOption(
  s: Scenario,
  run: Run,
  o: DecisionOption,
): Pick<Run, "kpis" | "vars" | "moods"> {
  const vars = {
    ...Object.fromEntries((s.variables ?? []).map((v) => [v.key, v.initial])),
    ...run.vars,
  };
  for (const c of o.sets ?? [])
    if (c.key)
      vars[c.key] = c.op === "add" ? (vars[c.key] ?? 0) + c.value : c.value;
  const moods = {
    ...Object.fromEntries(s.cast.map((c) => [c.agentId, c.mood])),
    ...run.moods,
  };
  for (const [id, d] of Object.entries(o.moods ?? {}))
    if (d) moods[id] = clamp((moods[id] ?? 50) + d);
  return {
    kpis: applyEffects(run.kpis, o.effects, s.kpiCurve ?? "diminishing"),
    vars,
    moods,
  };
}

export const compare = (a: number, op: Block["data"]["op"], b: number) =>
  op === ">=" ? a >= b : op === "==" ? a === b : a < b;

/** Condition blocks resolve instantly: returns the handle to follow. */
export function evaluateCondition(
  b: Block,
  run: Pick<Run, "kpis" | "vars" | "moods" | "events">,
  s?: Scenario,
): "yes" | "no" {
  const v = b.data.value ?? 50;
  const d = b.data;
  let pass: boolean;
  switch (d.subject ?? "kpi") {
    case "var": {
      const initial =
        s?.variables?.find((x) => x.key === d.varKey)?.initial ?? 0;
      pass = compare(run.vars?.[d.varKey ?? ""] ?? initial, d.op, v);
      break;
    }
    case "mood":
      pass = compare(
        s
          ? moodOf(s, run, d.agentId ?? "")
          : (run.moods?.[d.agentId ?? ""] ?? 50),
        d.op,
        v,
      );
      break;
    case "chose":
      pass = run.events.some(
        (e) => e.kind === "decision" && e.optionId === d.optionRef,
      );
      break;
    default:
      pass = compare(run.kpis[d.kpi ?? "production"], d.op, v);
  }
  return pass ? "yes" : "no";
}

/** Plain-language summary of a condition, for the canvas and debrief. */
export function describeCondition(
  b: Block,
  s: Scenario,
  agentName: (id?: string) => string = (id) => id ?? "?",
): string {
  const d = b.data;
  const op = d.op === ">=" ? "≥" : d.op === "==" ? "=" : "<";
  switch (d.subject ?? "kpi") {
    case "var":
      return `${s.variables?.find((x) => x.key === d.varKey)?.label ?? d.varKey ?? "variable"} ${op} ${d.value ?? 0}`;
    case "mood":
      return `${agentName(d.agentId)}'s stress ${op} ${d.value ?? 50}`;
    case "chose": {
      const opt = s.nodes
        .flatMap((n) => n.data.options ?? [])
        .find((o) => o.id === d.optionRef);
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
export function openAnswers(
  s: Scenario,
  run: Run,
): {
  key: string;
  event: Extract<RunEvent, { kind: "learner" }>;
  block?: Block;
}[] {
  return run.events.flatMap((e, i) => {
    if (e.kind !== "learner" || !e.blockId) return [];
    const block = s.nodes.find((n) => n.id === e.blockId);
    if (block && block.type !== "question") return [];
    return [{ key: String(i), event: e, block }];
  });
}

export const TRAINER_POINTS: Record<Rating, number> = {
  met: 90,
  partly: 55,
  not: 10,
};

/**
 * Points for one open answer: the trainer's mark wins, then the AI's suggestion; null = not scored yet.
 * When the trainer agrees with the AI's mark, the AI's finer numeric score is kept (T4).
 */
export function answerPoints(
  run: Run,
  key: string,
): { points: number; by: "trainer" | "ai" } | null {
  const mark = run.assessment?.answers?.[key];
  const ai = run.assessment?.ai?.[key];
  if (mark?.rating) {
    if (ai && (mark.acceptedAi || mark.rating === ai.rating))
      return { points: ai.score, by: "trainer" };
    return { points: TRAINER_POINTS[mark.rating], by: "trainer" };
  }
  if (ai) return { points: ai.score, by: "ai" };
  return null;
}

/** Competency level per competency, from the marks on the open answers linked to it (T5, T19). */
export function competencyLevels(
  s: Scenario,
  run: Run,
  competencies: Competency[],
) {
  return competencies
    .map((c) => {
      const marks = openAnswers(s, run)
        .filter((a) => a.block?.data.competencyId === c.id)
        .map((a) => answerPoints(run, a.key))
        .filter((p): p is NonNullable<typeof p> => Boolean(p));
      if (!marks.length) return null;
      const points = marks.reduce((t, m) => t + m.points, 0) / marks.length;
      const level = Math.min(
        c.levels.length - 1,
        Math.floor((points / 100) * c.levels.length),
      );
      // One answer is too little evidence for a firm level until the trainer confirms it.
      const confirmed = marks.every((m) => m.by === "trainer");
      return {
        c,
        points,
        level,
        n: marks.length,
        provisional: !confirmed,
        early: marks.length === 1 && !confirmed,
      };
    })
    .filter((r): r is NonNullable<typeof r> => Boolean(r));
}

/** Grade band for a score. A safety-critical breach is always "Not yet competent". */
export const verdictFor = (
  score: number,
  safetyGate = false,
  g: GradingConfig = grading,
): Verdict =>
  safetyGate || score < g.developing
    ? "Not yet competent"
    : score < g.competent
      ? "Developing"
      : score < g.strong
        ? "Competent"
        : "Strong";

/** Colour token for a grade. */
export const gradeTone = (v?: Verdict | null) =>
  v === "Strong"
    ? "ok"
    : v === "Competent"
      ? "brand"
      : v === "Developing"
        ? "warn"
        : "danger";

/** Did a score pass? The assignment's pass mark wins, then the one in Settings. */
export const passed = (
  score: number | undefined,
  passScore?: number,
  g: GradingConfig = grading,
) => score != null && score >= (passScore ?? g.passMark);

export function scoreRun(
  s: Scenario,
  run: Run,
): {
  score: number;
  verdict: Verdict;
  safetyGate: boolean;
  decisionScore: number;
  answerScore: number | null;
  ungraded: number;
} {
  const safetyGate = run.events.some(
    (e) => e.kind === "decision" && e.safetyCritical,
  );
  const decisions = run.events.filter((e) => e.kind === "decision");

  // Decision quality: how much the learner's choices moved KPIs, safety weighted double.
  let delta = 0;
  for (const d of decisions) {
    if (d.kind !== "decision") continue;
    for (const k of KPI_KEYS)
      delta += (d.effects[k] ?? 0) * (k === "safety" ? 2 : 1);
  }
  const avgEnd = KPI_KEYS.reduce((a, k) => a + run.kpis[k], 0) / 4;
  const outcomeBonus =
    run.outcome === "success" ? 12 : run.outcome === "partial" ? 0 : -12;
  const decisionScore = clamp(avgEnd * 0.7 + 15 + delta * 0.4 + outcomeBonus);

  // Open answers count for 40% once marked (by the trainer, or provisionally by the AI assessor).
  const answers = openAnswers(s, run);
  const marked = answers
    .map((a) => answerPoints(run, a.key))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const answerScore = marked.length
    ? marked.reduce((t, p) => t + p.points, 0) / marked.length
    : null;
  let score =
    answerScore == null
      ? decisionScore
      : clamp(decisionScore * 0.6 + answerScore * 0.4);
  if (safetyGate) score = Math.min(score, 45);
  return {
    score,
    verdict: verdictFor(score, safetyGate),
    safetyGate,
    decisionScore,
    answerScore,
    ungraded: answers.length - marked.length,
  };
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
  if (!s.nodes.some((n) => n.type === "end"))
    issues.push({ level: "error", text: "Add at least one End block." });
  const castIds = new Set(s.cast.map((c) => c.agentId));

  for (const n of s.nodes) {
    const outs = outgoing(s, n.id);
    if (n.type !== "end" && outs.length === 0)
      issues.push({
        level: "error",
        text: `"${n.data.title ?? n.type}" leads nowhere.`,
        blockId: n.id,
      });
    if ((n.type === "agent" || n.type === "question") && !n.data.agentId)
      issues.push({
        level: "error",
        text: `"${n.data.title ?? n.type}" has no speaker.`,
        blockId: n.id,
      });
    if (
      (n.type === "agent" || n.type === "question") &&
      n.data.agentId &&
      !castIds.has(n.data.agentId)
    )
      issues.push({
        level: "warning",
        text: `The speaker in "${n.data.title}" is not in the cast.`,
        blockId: n.id,
      });
    if (n.type === "decision") {
      const opts = n.data.options ?? [];
      if (opts.length < 2)
        issues.push({
          level: "warning",
          text: `"${n.data.title}" has fewer than two options.`,
          blockId: n.id,
        });
      if (n.data.image && opts.some((o) => o.x === undefined))
        issues.push({
          level: "warning",
          text: `"${n.data.title}" has a picture but not every option is placed on it; learners will see buttons.`,
          blockId: n.id,
        });
      for (const o of opts)
        if (!outs.some((e) => e.sourceHandle === o.id))
          issues.push({
            level: "error",
            text: `Option "${o.label.slice(0, 40)}" is not linked.`,
            blockId: n.id,
          });
    }
    if (n.type === "condition") {
      for (const h of ["yes", "no"])
        if (!outs.some((e) => e.sourceHandle === h))
          issues.push({
            level: "error",
            text: `Condition "${n.data.title}" needs a "${h}" link.`,
            blockId: n.id,
          });
      const d = n.data;
      if (d.subject === "var" && !s.variables?.some((v) => v.key === d.varKey))
        issues.push({
          level: "error",
          text: `"${d.title}" checks a variable that doesn't exist.`,
          blockId: n.id,
        });
      if (d.subject === "mood" && !castIds.has(d.agentId ?? ""))
        issues.push({
          level: "error",
          text: `"${d.title}" checks the mood of someone not in the cast.`,
          blockId: n.id,
        });
      if (
        d.subject === "chose" &&
        !s.nodes.some((x) => x.data.options?.some((o) => o.id === d.optionRef))
      )
        issues.push({
          level: "error",
          text: `"${d.title}" checks a choice that no longer exists.`,
          blockId: n.id,
        });
    }
    for (const o of n.data.options ?? [])
      for (const c of o.sets ?? [])
        if (c.key && !s.variables?.some((v) => v.key === c.key))
          issues.push({
            level: "warning",
            text: `Option "${o.label.slice(0, 30)}" changes an unknown variable "${c.key}".`,
            blockId: n.id,
          });
  }

  // Reachability from start
  if (start) {
    const seen = new Set<string>([start.id]);
    const queue = [start.id];
    while (queue.length) {
      const id = queue.shift()!;
      for (const e of outgoing(s, id))
        if (!seen.has(e.target)) {
          seen.add(e.target);
          queue.push(e.target);
        }
    }
    for (const n of s.nodes)
      if (!seen.has(n.id))
        issues.push({
          level: "warning",
          text: `"${n.data.title ?? n.type}" can't be reached from Start.`,
          blockId: n.id,
        });
  }
  if (s.cast.length === 0)
    issues.push({
      level: "warning",
      text: "No characters are cast in this simulation yet.",
    });

  // Facts the Co-Builder added without a source (PRD B13).
  for (const n of s.nodes)
    if (n.data.needsCheck && !n.data.checkedBy)
      issues.push({
        level: "error",
        text: `"${n.data.title ?? n.type}" needs an expert check: ${n.data.needsCheck}`,
        blockId: n.id,
      });

  // Story events (PRD S11).
  for (const ev of s.events ?? []) {
    const tr = ev.trigger;
    if (tr.kind === "var" && !s.variables?.some((v) => v.key === tr.varKey))
      issues.push({
        level: "error",
        text: `Event "${ev.title}" checks a variable that doesn't exist.`,
      });
    if (tr.kind === "mood" && !castIds.has(tr.agentId ?? ""))
      issues.push({
        level: "error",
        text: `Event "${ev.title}" checks someone not in the cast.`,
      });
    if (
      tr.kind === "chose" &&
      !s.nodes.some((x) => x.data.options?.some((o) => o.id === tr.optionRef))
    )
      issues.push({
        level: "error",
        text: `Event "${ev.title}" waits for a choice that no longer exists.`,
      });
    if (!eventHasMessage(ev))
      issues.push({
        level: "error",
        text: `Event "${ev.title}" has no message for the learner. Write a message, or a line a character says.`,
      });
    if (ev.agentId && ev.line && !castIds.has(ev.agentId))
      issues.push({
        level: "warning",
        text: `The speaker in event "${ev.title}" is not in the cast.`,
      });
    if (ev.insertBlockId) {
      const b = s.nodes.find((x) => x.id === ev.insertBlockId);
      if (!b)
        issues.push({
          level: "error",
          text: `Event "${ev.title}" inserts a block that no longer exists.`,
        });
      else if (!INSERTABLE.includes(b.type))
        issues.push({
          level: "error",
          text: `Event "${ev.title}" can only insert a narration, character line or scene block.`,
        });
    }
  }

  // The best option written in the same place too often (round 5, task 19).
  const bias = optionPositionBias(s);
  if (bias)
    issues.push({
      level: "warning",
      text: `The highest-scoring option is option ${String.fromCharCode(65 + bias.position)} in ${Math.round(bias.share * 100)}% of decisions. Mix up the order${shuffleOn(s) ? " (learners see the options shuffled, but the debrief and exports use your order)" : ', or turn on "Shuffle answer options"'}.`,
    });

  // Uneven routes (PRD B38): one successful route is worth far more than another.
  const budget = routeBudget(s);
  const wins = budget.filter((r) => r.outcome === "success" && r.routes > 0);
  if (wins.length > 1) {
    const best = Math.max(...wins.map((r) => r.max));
    const low = wins.filter((r) => best - r.max > UNEVEN_POINTS);
    for (const r of low)
      issues.push({
        level: "warning",
        text: `Uneven routes: the best way to "${r.title}" scores at most ${r.max}, ${best - r.max} points below another successful ending.`,
        blockId: r.endId,
      });
  }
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
  for (const e of edges)
    if (ids.has(e.source) && ids.has(e.target))
      out.set(e.source, [...(out.get(e.source) ?? []), e.target]);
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
      if ((rank.get(t) ?? -1) > (rank.get(id) ?? 0))
        depth.set(t, Math.max(depth.get(t) ?? 0, (depth.get(id) ?? 0) + 1));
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
  for (const [src, ts] of out)
    for (const t of ts) parents.set(t, [...(parents.get(t) ?? []), src]);
  const slot = new Map<string, number>();
  for (const d of [...cols.keys()].sort((a, b) => a - b)) {
    const col = cols.get(d)!;
    const key = (id: string) => {
      const ps = (parents.get(id) ?? [])
        .map((p) => slot.get(p))
        .filter((x): x is number => x != null);
      return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 0;
    };
    col.sort((a, b) => key(a) - key(b));
    col.forEach((id, i) => slot.set(id, i));
  }

  const W = 300,
    H = 190,
    GAP = 120;
  const last = Math.max(...cols.keys());
  const bandTop: number[] = [];
  let y = 0;
  for (let band = 0; band * wrap <= last; band++) {
    bandTop[band] = y;
    let tallest = 1;
    for (let d = band * wrap; d < (band + 1) * wrap; d++)
      tallest = Math.max(tallest, cols.get(d)?.length ?? 0);
    y += tallest * H + GAP;
  }
  return nodes.map((n) => {
    const d = depth.get(n.id)!;
    const band = Math.floor(d / wrap);
    const col = cols.get(d)!;
    return {
      ...n,
      position: { x: (d % wrap) * W, y: bandTop[band] + col.indexOf(n.id) * H },
    };
  });
}

// ---------------------------------------------------------- story events
/** Blocks an event may insert: they play and the story carries on where it was. */
export const INSERTABLE: Block["type"][] = ["message", "agent", "scene"];

/** Is an event's trigger met right now? `minutes` = minutes since the run started. */
export function triggerMet(
  tr: EventTrigger,
  run: Pick<Run, "kpis" | "vars" | "moods" | "events">,
  s: Scenario,
  minutes: number,
): boolean {
  const v = tr.value ?? 0;
  switch (tr.kind) {
    case "minutes":
      return minutes >= v;
    case "kpi":
      return compare(run.kpis[tr.kpi ?? "safety"], tr.op ?? "<", v);
    case "var": {
      const initial =
        s.variables?.find((x) => x.key === tr.varKey)?.initial ?? 0;
      return compare(run.vars?.[tr.varKey ?? ""] ?? initial, tr.op ?? ">=", v);
    }
    case "mood":
      return compare(moodOf(s, run, tr.agentId ?? ""), tr.op ?? ">=", v);
    case "chose":
      return run.events.some(
        (e) => e.kind === "decision" && e.optionId === tr.optionRef,
      );
    case "decisions":
      return run.events.filter((e) => e.kind === "decision").length >= v;
  }
}

/** Events whose trigger is met and that haven't fired yet (or may repeat once their trigger clears). */
export function dueEvents(
  s: Scenario,
  run: Run,
  nowMs = Date.now(),
): StoryEvent[] {
  const minutes = (nowMs - Date.parse(run.startedAt)) / 60_000;
  return (s.events ?? []).filter((ev) => {
    // Extra factors only appear at the levels they are set for (PRD S12).
    if (ev.levels?.length && !ev.levels.includes(run.level ?? 1)) return false;
    const fired = run.events.filter(
      (e) => e.kind === "event" && e.eventId === ev.id,
    );
    if (fired.length && !ev.repeat) return false;
    if (!triggerMet(ev.trigger, run, s, minutes)) return false;
    // A repeating event fires again only after something else happened since the last time.
    if (fired.length && ev.repeat) {
      const last = run.events.lastIndexOf(fired[fired.length - 1]);
      return run.events.slice(last + 1).some((e) => e.kind === "decision");
    }
    return true;
  });
}

/** What an event does to KPIs, variables and stress. */
export function applyStoryEvent(
  s: Scenario,
  run: Run,
  ev: StoryEvent,
): Pick<Run, "kpis" | "vars" | "moods"> {
  return applyOption(s, run, {
    id: ev.id,
    label: ev.title,
    effects: ev.effects ?? {},
    sets: ev.sets,
    moods: ev.moods,
  });
}

export function describeTrigger(
  tr: EventTrigger,
  s: Scenario,
  agentName: (id?: string) => string = (id) => id ?? "?",
): string {
  const op = tr.op === ">=" ? "≥" : tr.op === "==" ? "=" : "<";
  switch (tr.kind) {
    case "minutes":
      return `After ${tr.value ?? 0} min`;
    case "kpi":
      return `${tr.kpi ?? "safety"} ${op} ${tr.value ?? 0}`;
    case "var":
      return `${s.variables?.find((x) => x.key === tr.varKey)?.label ?? tr.varKey ?? "variable"} ${op} ${tr.value ?? 0}`;
    case "mood":
      return `${agentName(tr.agentId)}'s stress ${op} ${tr.value ?? 0}`;
    case "chose": {
      const o = s.nodes
        .flatMap((n) => n.data.options ?? [])
        .find((x) => x.id === tr.optionRef);
      return `Chose "${o?.label.slice(0, 40) ?? "?"}"`;
    }
    case "decisions":
      return `After ${tr.value ?? 1} decision${(tr.value ?? 1) === 1 ? "" : "s"}`;
  }
}

// ------------------------------------------------------ behaviour indicators
/** Index of the first event that reached a block, or Infinity if it never did. */
function reachedAt(run: Run, blockId?: string): number {
  if (!blockId) return Infinity;
  const i = run.events.findIndex(
    (e) =>
      "blockId" in e &&
      e.blockId === blockId &&
      e.kind !== "hint" &&
      e.kind !== "intent",
  );
  return i < 0 ? Infinity : i;
}

/** Did the learner show this behaviour? (PRD AS04) */
export function indicatorMet(ind: Indicator, run: Run): boolean {
  const r = ind.rule;
  switch (r.kind) {
    case "chose":
      return run.events.some(
        (e) => e.kind === "decision" && e.optionId === r.optionRef,
      );
    case "avoided":
      return !run.events.some(
        (e) => e.kind === "decision" && e.optionId === r.optionRef,
      );
    case "asked": {
      const limit = reachedAt(run, r.beforeBlock);
      return run.events.some(
        (e, i) =>
          i < limit && e.kind === "learner" && !e.blockId && e.to === r.agentId,
      );
    }
    case "opened": {
      const limit = reachedAt(run, r.beforeBlock);
      return run.events.some(
        (e, i) => i < limit && e.kind === "doc_open" && e.docId === r.docId,
      );
    }
    case "kpi_end":
      return compare(run.kpis[r.kpi], r.op, r.value);
    case "no_safety_breach":
      return !run.events.some((e) => e.kind === "decision" && e.safetyCritical);
    case "hints_max":
      return run.events.filter((e) => e.kind === "hint").length <= r.value;
  }
}

export function evaluateIndicators(
  s: Scenario,
  run: Run,
): { indicator: Indicator; met: boolean }[] {
  return (s.indicators ?? []).map((indicator) => ({
    indicator,
    met: indicatorMet(indicator, run),
  }));
}

export function describeIndicator(
  ind: Indicator,
  s: Scenario,
  agentName: (id?: string) => string = (id) => id ?? "?",
  docTitle: (id: string) => string = (id) => id,
): string {
  const r = ind.rule;
  const opt = (id: string) =>
    s.nodes
      .flatMap((n) => n.data.options ?? [])
      .find((o) => o.id === id)
      ?.label.slice(0, 40) ?? "?";
  const before = (b?: string) =>
    b ? ` before "${s.nodes.find((n) => n.id === b)?.data.title ?? "?"}"` : "";
  switch (r.kind) {
    case "chose":
      return `Chose "${opt(r.optionRef)}"`;
    case "avoided":
      return `Did not choose "${opt(r.optionRef)}"`;
    case "asked":
      return `Asked ${agentName(r.agentId)}${before(r.beforeBlock)}`;
    case "opened":
      return `Opened "${docTitle(r.docId)}"${before(r.beforeBlock)}`;
    case "kpi_end":
      return `${r.kpi} ${r.op === ">=" ? "≥" : "<"} ${r.value} at the end`;
    case "no_safety_breach":
      return "No safety-critical choice";
    case "hints_max":
      return `Used at most ${r.value} hint${r.value === 1 ? "" : "s"}`;
  }
}

// ------------------------------------------------------------ score budget
/** Points between the best routes to two successful endings before they count as uneven (PRD B38). */
export const UNEVEN_POINTS = 15;

export interface RouteBudget {
  endId: string;
  title: string;
  outcome: "success" | "partial" | "fail";
  /** Number of distinct routes from Start to this ending (capped). */
  routes: number;
  /** Highest and lowest decision score a route to this ending can earn. */
  max: number;
  min: number;
  /** KPIs at the end of the best route. */
  best: Kpis;
  decisions: { min: number; max: number };
}

/**
 * Every route from Start to each End, with the decision score it can earn (PRD B38).
 * Checks follow both branches; loops are cut; at most `cap` routes are walked.
 */
export function routeBudget(s: Scenario, cap = 3000): RouteBudget[] {
  const start = startBlock(s);
  const out = new Map<string, RouteBudget>();
  for (const n of s.nodes)
    if (n.type === "end")
      out.set(n.id, {
        endId: n.id,
        title: n.data.title || "End",
        outcome: n.data.outcome ?? "partial",
        routes: 0,
        max: -1,
        min: 101,
        best: { ...s.kpis },
        decisions: { min: Infinity, max: 0 },
      });
  if (!start) return [...out.values()];
  let walked = 0;
  const curve = s.kpiCurve ?? "diminishing";
  const walk = (
    id: string,
    kpis: Kpis,
    picks: { o: DecisionOption; block: string }[],
    seen: Set<string>,
  ) => {
    if (walked >= cap) return;
    const b = blockById(s, id);
    if (!b || seen.has(id)) return;
    if (b.type === "end") {
      walked++;
      const r = out.get(b.id)!;
      const events: RunEvent[] = picks.map((p) => ({
        kind: "decision",
        blockId: p.block,
        optionId: p.o.id,
        label: p.o.label,
        effects: p.o.effects,
        safetyCritical: p.o.safetyCritical,
        at: "",
      }));
      const { decisionScore } = scoreRun(s, {
        ...newRunShell(s),
        kpis,
        events,
        outcome: b.data.outcome ?? "partial",
      });
      r.routes++;
      if (decisionScore > r.max) {
        r.max = decisionScore;
        r.best = kpis;
      }
      r.min = Math.min(r.min, decisionScore);
      r.decisions = {
        min: Math.min(r.decisions.min, picks.length),
        max: Math.max(r.decisions.max, picks.length),
      };
      return;
    }
    const next = new Set(seen).add(id);
    if (b.type === "decision") {
      for (const o of b.data.options ?? []) {
        const t = nextId(s, b.id, o.id);
        if (t)
          walk(
            t,
            applyEffects(kpis, o.effects, curve),
            [...picks, { o, block: b.id }],
            next,
          );
      }
      return;
    }
    if (b.type === "condition") {
      for (const h of ["yes", "no"]) {
        const t = nextId(s, b.id, h);
        if (t) walk(t, kpis, picks, next);
      }
      return;
    }
    const t = nextId(s, b.id);
    if (t) walk(t, kpis, picks, next);
  };
  walk(start.id, { ...s.kpis }, [], new Set());
  return [...out.values()].map((r) =>
    r.routes ? r : { ...r, max: 0, min: 0, decisions: { min: 0, max: 0 } },
  );
}

function newRunShell(s: Scenario): Run {
  return {
    id: "",
    scenarioId: s.id,
    learner: "",
    startedAt: "",
    kpis: { ...s.kpis },
    events: [],
    currentBlockId: null,
    status: "completed",
    review: "pending",
  };
}
