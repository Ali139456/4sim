// The rule engine. Plain code, no AI: it decides what happens next, how KPIs
// change and how a run is scored. The AI only voices the characters.

import { nanoid } from "nanoid";
import type { Block, KpiDelta, Kpis, Link, Run, Scenario } from "./types";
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
    events: [],
    currentBlockId: start ? nextId(s, start.id) : null,
    status: "in_progress",
    review: "pending",
  };
}

/** Condition blocks resolve instantly: returns the handle to follow. */
export function evaluateCondition(b: Block, kpis: Kpis): "yes" | "no" {
  const k = b.data.kpi ?? "production";
  const v = b.data.value ?? 50;
  const pass = b.data.op === ">=" ? kpis[k] >= v : kpis[k] < v;
  return pass ? "yes" : "no";
}

// --------------------------------------------------------------- scoring
export type Verdict = "Not yet competent" | "Competent" | "Strong";

export function scoreRun(s: Scenario, run: Run): { score: number; verdict: Verdict; safetyGate: boolean } {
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
  let score = clamp(avgEnd * 0.7 + 15 + delta * 0.4 + outcomeBonus);
  if (safetyGate) score = Math.min(score, 45);
  const verdict: Verdict = safetyGate || score < 60 ? "Not yet competent" : score >= 80 ? "Strong" : "Competent";
  return { score, verdict, safetyGate };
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
      for (const o of opts)
        if (!outs.some((e) => e.sourceHandle === o.id))
          issues.push({ level: "error", text: `Option "${o.label.slice(0, 40)}" is not linked.`, blockId: n.id });
    }
    if (n.type === "condition") {
      for (const h of ["yes", "no"])
        if (!outs.some((e) => e.sourceHandle === h))
          issues.push({ level: "error", text: `Condition "${n.data.title}" needs a "${h}" link.`, blockId: n.id });
    }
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
