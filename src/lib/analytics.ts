// Research and class analytics (T8, T16). Pure functions over runs, unit-tested.

import type { Run, Scenario } from "./types";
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
