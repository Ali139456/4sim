// Route analysis for the builder (PRD B38, round 5 task 8): walks every route from Start to each
// End with simulated KPIs, variables and stress, so condition blocks take the branch a learner
// would really get. Reports, per ending, how many routes reach it, the decision score range and
// the KPI range at that ending, and the checks a successful ending needs. Pure code, no React.

import {
  applyEffects,
  applyOption,
  clamp,
  effectWeight,
  evaluateCondition,
  rawDecisionPoints,
  startBlock,
  validateScenario,
  type Issue,
} from "./engine";
import { makeT, type T } from "./i18n-core";
import type { KpiKey, Kpis, Link, Run, Scenario } from "./types";
import { KPI_KEYS } from "./types";

export type KpiCurve = "linear" | "diminishing";

/** Points between the best routes to two successful endings before they count as uneven (PRD B38). */
export const UNEVEN_POINTS = 15;
/**
 * A successful ending is flagged as near-impossible when a check on the way needs a KPI in the top
 * tenth of what routes reach there (more than 90% of the way from the worst to the best route).
 */
export const TIGHT_SHARE = 0.9;
/** At most this many distinct story states are walked; beyond it the analysis is incomplete. */
export const ROUTE_CAP = 60_000;

export interface EndingRoutes {
  endId: string;
  title: string;
  outcome: "success" | "partial" | "fail";
  /** Number of distinct routes from Start that end here. 0 = the ending can't be reached. */
  routes: number;
  /** Highest and lowest decision score a route to this ending can earn. */
  max: number;
  min: number;
  /** KPIs at the end of the best- and worst-scoring route to this ending. */
  best: Kpis;
  worst: Kpis;
  /** Lowest and highest value of each KPI over all routes that end here. */
  low: Kpis;
  high: Kpis;
  /** Fewest and most decisions on the way. */
  decisions: { min: number; max: number };
}

/** A check on the way to a successful ending that needs a KPI at or above a value. */
export interface Requirement {
  conditionId: string;
  conditionTitle: string;
  endId: string;
  kpi: KpiKey;
  value: number;
  /** Lowest and highest value of that KPI that routes have when they reach the check. */
  reachLow: number;
  reach: number;
}

export interface RouteAnalysis {
  curve: KpiCurve;
  endings: EndingRoutes[];
  /** All routes counted, over every ending. */
  routes: number;
  /** The walk hit the cap: counts are a lower bound and nothing is flagged as unreachable. */
  truncated: boolean;
  requirements: Requirement[];
}

/**
 * What the routes from one story state lead to, per ending. Scores are "raw" (before clamping) and
 * count only the decisions from this state on; the caller adds the decisions made before it.
 */
interface Agg {
  routes: number;
  max: number;
  min: number;
  best: Kpis;
  worst: Kpis;
  low: Kpis;
  high: Kpis;
  dmin: number;
  dmax: number;
}
type Summary = Map<string, Agg>;

interface State {
  kpis: Kpis;
  vars: Record<string, number>;
  moods: Record<string, number>;
  /** Options chosen so far that a "chose" check looks at (sorted). */
  chosen: string[];
}

const kpiMin = (a: Kpis, b: Kpis): Kpis => ({
  production: Math.min(a.production, b.production),
  quality: Math.min(a.quality, b.quality),
  safety: Math.min(a.safety, b.safety),
  morale: Math.min(a.morale, b.morale),
});
const kpiMax = (a: Kpis, b: Kpis): Kpis => ({
  production: Math.max(a.production, b.production),
  quality: Math.max(a.quality, b.quality),
  safety: Math.max(a.safety, b.safety),
  morale: Math.max(a.morale, b.morale),
});

/**
 * Add `from` to `into` (a summary this walk step owns), with `points` and one decision added to
 * every route of `from` when `picked`.
 */
function merge(into: Summary, from: Summary, points = 0, picked = false) {
  const p = picked ? 1 : 0;
  for (const [id, b] of from) {
    const a = into.get(id);
    const max = b.max + points;
    const min = b.min + points;
    if (!a) {
      into.set(id, { ...b, max, min, dmin: b.dmin + p, dmax: b.dmax + p });
      continue;
    }
    a.routes += b.routes;
    if (max > a.max) {
      a.max = max;
      a.best = b.best;
    }
    if (min < a.min) {
      a.min = min;
      a.worst = b.worst;
    }
    a.low = kpiMin(a.low, b.low);
    a.high = kpiMax(a.high, b.high);
    a.dmin = Math.min(a.dmin, b.dmin + p);
    a.dmax = Math.max(a.dmax, b.dmax + p);
  }
}

/** Does the graph have a loop reachable from `from`? Then a route may not visit a block twice. */
function hasLoop(s: Scenario, from: string): boolean {
  const state = new Map<string, 1 | 2>();
  const visit = (id: string): boolean => {
    state.set(id, 1);
    for (const e of s.edges)
      if (e.source === id) {
        const st = state.get(e.target);
        if (st === 1) return true;
        if (!st && visit(e.target)) return true;
      }
    state.set(id, 2);
    return false;
  };
  return visit(from);
}

/**
 * Every route from Start to each End, with conditions evaluated against the simulated state
 * (KPIs moved with `curve`, by default the scenario's own). Routes that reach a block in the same
 * state are walked once, so long scenarios with many decisions are counted in full.
 * Timed story events are not simulated (they depend on the clock).
 */
export function analyzeRoutes(
  s: Scenario,
  opts: { curve?: KpiCurve; cap?: number } = {},
): RouteAnalysis {
  const curve: KpiCurve = opts.curve ?? s.kpiCurve ?? "diminishing";
  const cap = opts.cap ?? ROUTE_CAP;
  const sc: Scenario = { ...s, kpiCurve: curve };
  const ends = s.nodes.filter((n) => n.type === "end");
  const start = startBlock(s);
  const result = (total: Summary = new Map()) =>
    ends.map((n): EndingRoutes => {
      const a = total.get(n.id);
      return {
        endId: n.id,
        title: n.data.title || "End",
        outcome: n.data.outcome ?? "partial",
        routes: a?.routes ?? 0,
        max: a ? clamp(a.max) : 0,
        min: a ? clamp(a.min) : 0,
        best: a?.best ?? { ...s.kpis },
        worst: a?.worst ?? { ...s.kpis },
        low: a?.low ?? { ...s.kpis },
        high: a?.high ?? { ...s.kpis },
        decisions: { min: a?.dmin ?? 0, max: a?.dmax ?? 0 },
      };
    });
  if (!start)
    return {
      curve,
      endings: result(),
      routes: 0,
      truncated: false,
      requirements: [],
    };

  const checks = s.nodes.filter((n) => n.type === "condition");
  const usesVars = checks.some((n) => n.data.subject === "var");
  const usesMoods = checks.some((n) => n.data.subject === "mood");
  const watched = new Set(
    s.nodes
      .filter((n) => n.type === "condition" && n.data.subject === "chose")
      .map((n) => n.data.optionRef ?? ""),
  );
  const outcomeOf = new Map(
    ends.map((n) => [n.id, n.data.outcome ?? "partial"]),
  );
  // Points one unit of effect weight adds to the decision score (the score is linear in it).
  const perWeight =
    rawDecisionPoints(s.kpis, 1, "partial") -
    rawDecisionPoints(s.kpis, 0, "partial");
  const loop = hasLoop(s, start.id);
  const memo = new Map<string, Summary>();
  const reachLow = new Map<string, Kpis>();
  const reachHigh = new Map<string, Kpis>();
  const reqs = new Map<string, Omit<Requirement, "reach" | "reachLow">>();
  let steps = 0;
  let truncated = false;

  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const outs = new Map<string, Link[]>();
  for (const e of s.edges)
    outs.set(e.source, [...(outs.get(e.source) ?? []), e]);
  // Same rule as nextId in the engine, on a prebuilt edge index.
  const follow = (id: string, handle?: string) => {
    const list = outs.get(id) ?? [];
    const e = handle
      ? list.find((o) => o.sourceHandle === handle)
      : (list.find((o) => !o.sourceHandle) ?? list[0]);
    return e?.target ?? null;
  };
  const NONE: Summary = new Map();

  const walk = (from: string, st: State, seenIn: Set<string>): Summary => {
    // Plain blocks (narration, lines, questions, scenes) just pass on to the next one.
    let id = from;
    let seen = seenIn;
    let b = byId.get(id);
    while (
      b &&
      b.type !== "decision" &&
      b.type !== "condition" &&
      b.type !== "end"
    ) {
      if (seen.has(id)) return NONE;
      seen = loop ? new Set(seen).add(id) : seen;
      const t = follow(id);
      if (!t) return NONE;
      id = t;
      b = byId.get(id);
    }
    if (!b || seen.has(id)) return NONE;
    // Variables and stress only make two states differ when a check looks at them.
    const key = `${id}|${KPI_KEYS.map((k) => st.kpis[k]).join(",")}|${usesVars ? JSON.stringify(st.vars) : ""}|${usesMoods ? JSON.stringify(st.moods) : ""}|${st.chosen.join(",")}${loop ? `|${[...seen].sort().join(",")}` : ""}`;
    const hit = memo.get(key);
    if (hit) return hit;
    if (steps >= cap) {
      truncated = true;
      return NONE;
    }
    steps++;
    const out: Summary = new Map();

    if (b.type === "end") {
      const raw = rawDecisionPoints(st.kpis, 0, b.data.outcome ?? "partial");
      out.set(b.id, {
        routes: 1,
        max: raw,
        min: raw,
        best: st.kpis,
        worst: st.kpis,
        low: st.kpis,
        high: st.kpis,
        dmin: 0,
        dmax: 0,
      });
    } else if (b.type === "decision") {
      const next = loop ? new Set(seen).add(id) : seen;
      for (const o of b.data.options ?? []) {
        const t = follow(b.id, o.id);
        if (!t) continue;
        // Variables and stress only need tracking when a check reads them.
        const after: Partial<Pick<Run, "vars" | "moods">> & { kpis: Kpis } =
          usesVars || usesMoods
            ? applyOption(
                sc,
                { ...shell(s), kpis: st.kpis, vars: st.vars, moods: st.moods },
                o,
              )
            : { kpis: applyEffects(st.kpis, o.effects, curve) };
        const sub = walk(
          t,
          {
            kpis: after.kpis,
            vars: after.vars ?? st.vars,
            moods: after.moods ?? st.moods,
            chosen: watched.has(o.id)
              ? [...new Set([...st.chosen, o.id])].sort()
              : st.chosen,
          },
          next,
        );
        merge(out, sub, effectWeight(o.effects) * perWeight, true);
      }
    } else if (b.type === "condition") {
      reachLow.set(b.id, kpiMin(reachLow.get(b.id) ?? st.kpis, st.kpis));
      reachHigh.set(b.id, kpiMax(reachHigh.get(b.id) ?? st.kpis, st.kpis));
      const h = evaluateCondition(
        b,
        {
          kpis: st.kpis,
          vars: st.vars,
          moods: st.moods,
          events: st.chosen.map((optionId) => ({
            kind: "decision" as const,
            blockId: "",
            optionId,
            label: "",
            effects: {},
            at: "",
          })),
        },
        sc,
      );
      const t = follow(b.id, h);
      if (t) {
        const sub = walk(t, st, loop ? new Set(seen).add(id) : seen);
        merge(out, sub);
        // The branch taken here means "KPI ≥ value": a requirement for the successful endings behind it.
        const d = b.data;
        const atLeast =
          (d.subject ?? "kpi") === "kpi" &&
          ((d.op === "<" && h === "no") || (d.op === ">=" && h === "yes"));
        if (atLeast)
          for (const [endId, agg] of sub)
            if (agg.routes && outcomeOf.get(endId) === "success")
              reqs.set(`${b.id}|${endId}`, {
                conditionId: b.id,
                conditionTitle: d.title || "Check",
                endId,
                kpi: d.kpi ?? "production",
                value: d.value ?? 50,
              });
      }
    }
    memo.set(key, out);
    return out;
  };

  const endings = result(
    walk(
      start.id,
      {
        kpis: { ...s.kpis },
        vars: Object.fromEntries(
          (s.variables ?? []).map((v) => [v.key, v.initial]),
        ),
        moods: Object.fromEntries(s.cast.map((c) => [c.agentId, c.mood])),
        chosen: [],
      },
      new Set(),
    ),
  );
  return {
    curve,
    endings,
    routes: endings.reduce((n, e) => n + e.routes, 0),
    truncated,
    requirements: [...reqs.values()].map((r) => ({
      ...r,
      reachLow: reachLow.get(r.conditionId)?.[r.kpi] ?? 0,
      reach: reachHigh.get(r.conditionId)?.[r.kpi] ?? 0,
    })),
  };
}

/**
 * Checks a successful ending needs that only a near-perfect run meets: the value sits in the top
 * tenth of what routes reach there (round 5 task 8, "more than about 90% of the maximum").
 */
export const tightRequirements = (a: RouteAnalysis) =>
  a.requirements.filter(
    (r) =>
      r.reach > r.reachLow &&
      r.value > r.reachLow + TIGHT_SHARE * (r.reach - r.reachLow),
  );

/**
 * Builder checks that come from the route walk (round 5 task 8): endings no route reaches, a
 * successful ending that needs a near-perfect run, and uneven successful routes (PRD B38).
 */
export function routeIssues(
  s: Scenario,
  a: RouteAnalysis = analyzeRoutes(s),
  t: T = makeT("en"),
): Issue[] {
  const issues: Issue[] = [];
  if (!startBlock(s)) return issues;
  if (!a.truncated)
    for (const e of a.endings)
      if (!e.routes)
        issues.push({
          level: "warning",
          text: t('Ending "{title}" cannot be reached on any route.', {
            title: e.title,
          }),
          blockId: e.endId,
        });
  for (const r of tightRequirements(a)) {
    const end = a.endings.find((e) => e.endId === r.endId);
    issues.push({
      level: "warning",
      text: t(
        'Ending "{title}" needs {kpi} ≥ {value} at "{check}", but routes reach {low}–{high} there: only a near-perfect run gets there.',
        {
          title: end?.title ?? "End",
          kpi: t(r.kpi),
          value: r.value,
          check: r.conditionTitle,
          low: r.reachLow,
          high: r.reach,
        },
      ),
      blockId: r.conditionId,
    });
  }
  const wins = a.endings.filter((r) => r.outcome === "success" && r.routes);
  if (wins.length > 1) {
    const best = Math.max(...wins.map((r) => r.max));
    for (const r of wins.filter((x) => best - x.max > UNEVEN_POINTS))
      issues.push({
        level: "warning",
        text: t(
          'Uneven routes: the best way to "{title}" scores at most {max}, {gap} points below another successful ending.',
          { title: r.title, max: r.max, gap: best - r.max },
        ),
        blockId: r.endId,
      });
  }
  return issues;
}

/** Everything the builder's "Ready" button checks: the scenario rules plus the route walk. */
export function scenarioIssues(
  s: Scenario,
  a: RouteAnalysis = analyzeRoutes(s),
  t: T = makeT("en"),
): Issue[] {
  return [...validateScenario(s), ...routeIssues(s, a, t)];
}

function shell(s: Scenario): Run {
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

/** The parts of a scenario the route walk depends on (not block positions or texts). */
function routeSignature(s: Scenario, curve?: KpiCurve): string {
  return JSON.stringify([
    curve ?? s.kpiCurve,
    s.kpis,
    s.variables,
    s.cast.map((c) => [c.agentId, c.mood]),
    s.nodes.map((n) => [
      n.id,
      n.type,
      n.data.title,
      n.data.outcome,
      n.data.subject,
      n.data.kpi,
      n.data.op,
      n.data.value,
      n.data.varKey,
      n.data.optionRef,
      n.data.agentId,
      n.data.options?.map((o) => [o.id, o.effects, o.sets, o.moods]),
    ]),
    s.edges.map((e) => [e.source, e.sourceHandle, e.target]),
  ]);
}

const cache = new Map<string, RouteAnalysis>();

/**
 * analyzeRoutes, remembered for the last few scenario shapes, so dragging blocks or typing text
 * in the builder doesn't walk every route again.
 */
export function analyzeRoutesCached(
  s: Scenario,
  curve?: KpiCurve,
): RouteAnalysis {
  const key = routeSignature(s, curve);
  const hit = cache.get(key);
  if (hit) return hit;
  const a = analyzeRoutes(s, { curve });
  cache.set(key, a);
  if (cache.size > 8) cache.delete(cache.keys().next().value!);
  return a;
}
