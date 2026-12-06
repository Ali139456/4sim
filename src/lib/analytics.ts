// Research and class analytics (T8, T16). Pure functions over runs, unit-tested.

import type { KpiKey, Role, Run, Scenario } from "./types";
import { KPI_KEYS } from "./types";
import { mean } from "./surveys";

export interface OptionShare {
  id: string;
  label: string;
  count: number;
  /** % of runs that reached this decision and chose this option. */
  pct: number;
  safetyCritical: boolean;
}
export interface BlockShare {
  scenarioId: string;
  scenario: string;
  blockId: string;
  title: string;
  /** Runs that made this decision. */
  n: number;
  options: OptionShare[];
  /** Runs that chose a safety-critical option here. */
  unsafe: number;
}

/**
 * Shares per decision block: for each block, the % of runs choosing each option.
 * Each run counts once per block (its last choice there, if it passed the block twice).
 */
/**
 * Smallest group shown in aggregate views (PRD G04): with fewer learners a manager could work out
 * who did what. Exports for approved research are not affected.
 */
export const MIN_GROUP = 5;
/**
 * What a role sees of an aggregate over `learners` people (round 5, task 9). Researchers keep
 * k-anonymity (k = MIN_GROUP); educators and admins get a preview of small groups during setup
 * and pilots, shown with a "not for research use" banner.
 */
export function analyticsAccess(role: Role | undefined, learners: number): "full" | "preview" | "hidden" {
  if (learners >= MIN_GROUP) return "full";
  return role === "educator" || role === "admin" ? "preview" : "hidden";
}

export const learnerCount = (runs: Pick<Run, "learner">[]) => new Set(runs.map((r) => r.learner)).size;

export function decisionShares(runs: Run[], scenarios: Scenario[]): BlockShare[] {
  const out: BlockShare[] = [];
  for (const s of scenarios) {
    const mine = runs.filter((r) => r.scenarioId === s.id);
    if (!mine.length) continue;
    for (const b of s.nodes.filter((n) => n.type === "decision")) {
      const chosen = new Map<string, string>(); // run id -> option id
      for (const r of mine)
        for (const e of r.events) if (e.kind === "decision" && e.blockId === b.id) chosen.set(r.id, e.optionId);
      const n = chosen.size;
      if (!n) continue;
      const counts = new Map<string, number>();
      for (const o of chosen.values()) counts.set(o, (counts.get(o) ?? 0) + 1);
      const options: OptionShare[] = (b.data.options ?? []).map((o) => {
        const c = counts.get(o.id) ?? 0;
        return { id: o.id, label: o.label, count: c, pct: Math.round((c / n) * 100), safetyCritical: !!o.safetyCritical };
      });
      out.push({
        scenarioId: s.id,
        scenario: s.title,
        blockId: b.id,
        title: b.data.title || b.data.text?.slice(0, 60) || "Decision",
        n,
        options,
        unsafe: options.filter((o) => o.safetyCritical).reduce((a, o) => a + o.count, 0),
      });
    }
  }
  return out;
}

/** "Common mistakes": decision blocks ordered by the share of runs that chose a safety-critical option. */
export const commonMistakes = (shares: BlockShare[]) =>
  shares.filter((b) => b.unsafe > 0).sort((a, b) => b.unsafe / b.n - a.unsafe / a.n);

/** Averages for a set of runs (class dashboard, T16). */
export function runAverages(runs: Run[]) {
  const pre = runs.filter((r) => r.surveys?.pre && r.surveys?.post);
  return {
    gain: pre.length ? mean(pre.map((r) => r.surveys!.post!.score - r.surveys!.pre!.score)) : null,
    gainN: pre.length,
    sus: (() => {
      const xs = runs.map((r) => r.surveys?.sus?.score).filter((x): x is number => x != null);
      return xs.length ? mean(xs) : null;
    })(),
    tlx: (() => {
      const xs = runs.map((r) => r.surveys?.tlx?.raw).filter((x): x is number => x != null);
      return xs.length ? mean(xs) : null;
    })(),
  };
}

/** One line per KPI that fell a lot, naming the decisions that caused most of it (T9). */
export interface KpiDrop {
  kpi: KpiKey;
  /** End minus start (negative). */
  change: number;
  causes: { block: string; option: string; effect: number }[];
}

export function kpiDrops(s: Scenario, run: Run, min = 8): KpiDrop[] {
  const out: KpiDrop[] = [];
  for (const k of KPI_KEYS) {
    const change = run.kpis[k] - s.kpis[k];
    if (change > -min) continue;
    const causes = run.events
      .flatMap((e) => (e.kind === "decision" && (e.effects[k] ?? 0) < 0 ? [{ e, effect: e.effects[k] ?? 0 }] : []))
      .sort((a, b) => a.effect - b.effect)
      .slice(0, 2)
      .map(({ e, effect }) => {
        const b = s.nodes.find((n) => n.id === e.blockId);
        return { block: b?.data.title ?? "a decision", option: e.label, effect };
      });
    if (causes.length) out.push({ kpi: k, change, causes });
  }
  return out;
}

const short = (t: string, n = 70) => {
  const first = t.split(/(?<=[.;:])\s|,\s(?=[a-z])/)[0];
  return first.length <= n ? first.replace(/[.;:]$/, "") : `${first.slice(0, n - 1).trimEnd()}…`;
};

/** Translate function, e.g. `T` from "@/lib/i18n". Keeps this module free of React/store imports. */
export type Translate = (key: string, vars?: Record<string, string | number>) => string;

/** "Production fell by 32, mostly because you chose “Stop all 4471-B shipments…” (First response, -10)." */
export function dropSentence(d: KpiDrop, label: string, t: Translate): string {
  const parts = d.causes.map((c) =>
    t("“{option}” ({block}, {effect})", { option: short(c.option), block: c.block === "a decision" ? t("a decision") : c.block, effect: c.effect }),
  );
  const vars = { kpi: label, n: -d.change, a: parts[0], b: parts[1] ?? "" };
  return parts.length > 1
    ? t("{kpi} fell by {n}, mostly because you chose {a} and {b}.", vars)
    : t("{kpi} fell by {n}, mostly because you chose {a}.", vars);
}
