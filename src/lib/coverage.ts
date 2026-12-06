// Factor coverage across published simulations (PRD F04) and the Co-Builder's review of a draft (PRD B10).

import type { Factor, Scenario } from "./types";

const codeOf = (entry: string) => entry.split(/\s+/)[0];

/** Published copies only: a draft of a new version still counts with its published content. */
const published = (scenarios: Scenario[]) =>
  scenarios
    .filter((s) => s.status === "published" || s.live)
    .map((s) => (s.live ? { ...s.live, id: s.id } : s));

export interface CoverageRow {
  factor: Factor;
  scenarios: { id: string; title: string }[];
}

/** Each factor with the published simulations that train it; factors with none are the gaps. */
export function factorCoverage(
  factors: Factor[],
  scenarios: Scenario[],
): CoverageRow[] {
  const pub = published(scenarios).filter((s) => !s.sourceId);
  return factors.map((factor) => ({
    factor,
    scenarios: pub
      .filter((s) => s.factors.some((f) => codeOf(f) === factor.code))
      .map((s) => ({ id: s.id, title: s.title })),
  }));
}

/** Coverage per factor group: how many of the group's factors at least one simulation trains. */
export function coverageByGroup(rows: CoverageRow[]) {
  const groups = new Map<string, { covered: number; total: number }>();
  for (const r of rows) {
    const g = groups.get(r.factor.group) ?? { covered: 0, total: 0 };
    g.total++;
    if (r.scenarios.length) g.covered++;
    groups.set(r.factor.group, g);
  }
  return [...groups].map(([group, v]) => ({ group, ...v }));
}

const words = (text: string) => text.toLowerCase().match(/[a-zà-ÿ]{5,}/g) ?? [];
const STOP = new Set([
  "about",
  "their",
  "there",
  "which",
  "other",
  "would",
  "could",
  "should",
  "these",
  "those",
  "under",
  "after",
  "before",
]);

/** Factors a scenario trains: the ones the author tagged, plus ones its text clearly deals with. */
export function factorsInDraft(
  s: Scenario,
  factors: Factor[],
): { factor: Factor; tagged: boolean; evidence?: string }[] {
  const tagged = new Set(s.factors.map(codeOf));
  const text = [
    s.title,
    s.summary,
    s.briefing,
    ...s.nodes.flatMap((n) => [
      n.data.title,
      n.data.text,
      n.data.rubric,
      ...(n.data.options ?? []).map((o) => o.label),
    ]),
  ]
    .filter(Boolean)
    .join(" ");
  const bag = new Set(words(text));
  const out: { factor: Factor; tagged: boolean; evidence?: string }[] = [];
  for (const f of factors) {
    if (tagged.has(f.code)) {
      out.push({ factor: f, tagged: true });
      continue;
    }
    const keys = words(f.name).filter((w) => !STOP.has(w));
    const hits = keys.filter(
      (k) => bag.has(k) || [...bag].some((b) => b.startsWith(k.slice(0, 6))),
    );
    if (keys.length && hits.length >= Math.min(2, keys.length))
      out.push({ factor: f, tagged: false, evidence: hits.join(", ") });
  }
  return out;
}

/**
 * One or two improvements for a draft, most useful first (PRD B10). Rules of thumb from how good
 * simulations are built: a real dilemma, a safety trap, a written answer, consequences over time.
 */
export function suggestImprovements(s: Scenario): string[] {
  const decisions = s.nodes.filter((n) => n.type === "decision");
  const questions = s.nodes.filter((n) => n.type === "question");
  const ends = s.nodes.filter((n) => n.type === "end");
  const out: string[] = [];
  if (decisions.length < 2)
    out.push(
      "Add a second decision so the learner faces a real trade-off, not a single choice.",
    );
  if (!decisions.some((d) => d.data.options?.some((o) => o.safetyCritical)))
    out.push(
      "Add a tempting but unsafe option to one decision and mark it safety-critical, so the debrief can show the risk.",
    );
  if (!questions.length)
    out.push(
      'Ask for one written answer ("What would you do and why?") linked to a competency, so reasoning is assessed, not only choices.',
    );
  if (!s.events?.length)
    out.push(
      "Add an event that happens on its own (a call, an alarm, a deadline) so the situation changes while the learner thinks.",
    );
  if (!decisions.some((d) => d.data.options?.some((o) => o.errorType)))
    out.push(
      "Tag the wrong options with an error type (slip, decision error, missed cue, violation) so the debrief can name the kind of mistake.",
    );
  if (ends.length < 2)
    out.push(
      "Give the story at least two endings so choices visibly lead somewhere different.",
    );
  if (!s.indicators?.length)
    out.push(
      'Add a behaviour indicator (e.g. "Asked the quality engineer before deciding") to make good practice visible in the debrief.',
    );
  if (!s.cast.some((c) => c.hidden?.trim()))
    out.push(
      "Give one character something they only share when asked well, so questioning pays off.",
    );
  if (!s.levels?.length)
    out.push(
      "Set levels 1-3 so learners can repeat the simulation with fewer hints and less time.",
    );
  return out.slice(0, 2);
}
