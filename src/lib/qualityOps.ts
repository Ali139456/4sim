// Quality operations (PRD Q03, Q09, L06): sampled evaluations, translation sampling and the monthly report.
// Pure functions; the Quality page calls the AI and stores the records.

import type {
  Agent,
  Evaluation,
  OpsRecord,
  RegressionRun,
  Run,
  Scenario,
  TranslationSample,
} from "./types";
import { CALIBRATION_TARGET, TRANSLATION_TARGET } from "./types";
import { calibrationStatus } from "./calibration";
import { collectTexts } from "./translateScenario";

/** Small seeded generator so a sample can be reproduced. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
function pick<T>(xs: T[], n: number, seed: number): T[] {
  const r = rng(seed);
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

export interface ReplyRef {
  runId: string;
  event: number;
  agentId: string;
  reply: string;
  message?: string;
  scenarioId: string;
}

/** AI replies not evaluated yet, sampled at random (PRD Q03: a sample, not every line). */
export function sampleReplies(
  runs: Run[],
  ops: OpsRecord[],
  n: number,
  seed = Date.now(),
): ReplyRef[] {
  const done = new Set(
    ops
      .filter((o): o is Evaluation => o.type === "evaluation")
      .map((e) => `${e.runId}#${e.event}`),
  );
  const all: ReplyRef[] = [];
  for (const r of runs) {
    let message: string | undefined;
    r.events.forEach((e, i) => {
      if (e.kind === "learner") message = e.text;
      if (e.kind !== "agent" || !e.ai || done.has(`${r.id}#${i}`)) return;
      all.push({
        runId: r.id,
        event: i,
        agentId: e.agentId,
        reply: e.text,
        message,
        scenarioId: r.scenarioId,
      });
    });
  }
  return pick(all, n, seed);
}

export const EVAL_DIMS = ["accuracy", "role", "rules", "pedagogy"] as const;

/** Mean score per dimension (1-5), overall and per character. */
export function evalAverages(evals: Evaluation[]) {
  const avg = (xs: Evaluation[]) =>
    Object.fromEntries(
      EVAL_DIMS.map((d) => [
        d,
        xs.length
          ? Math.round(
              (xs.reduce((t, e) => t + e.scores[d], 0) / xs.length) * 10,
            ) / 10
          : 0,
      ]),
    ) as Record<(typeof EVAL_DIMS)[number], number>;
  const byAgent = new Map<string, Evaluation[]>();
  for (const e of evals)
    byAgent.set(e.agentId, [...(byAgent.get(e.agentId) ?? []), e]);
  return {
    all: avg(evals),
    n: evals.length,
    byAgent: [...byAgent].map(([agentId, xs]) => ({
      agentId,
      n: xs.length,
      ...avg(xs),
    })),
  };
}

/** Pairs of source text and translation for a language copy, sampled for a reviewer (PRD L06). */
export function sampleTranslation(
  source: Scenario,
  copy: Scenario,
  n = 20,
  seed = Date.now(),
): TranslationSample["items"] {
  const tr = new Map(collectTexts(copy).map((t) => [t.id, t.text]));
  const pairs = collectTexts(source)
    .filter((t) => tr.has(t.id) && t.text.trim().length > 3)
    .map((t) => ({ source: t.text, text: tr.get(t.id)! }));
  return pick(pairs, n, seed);
}

/** Share of reviewed texts judged correct, 0-1; null when nothing is reviewed. */
export function translationAccuracy(
  items: TranslationSample["items"],
): number | null {
  const rated = items.filter((i) => i.ok != null);
  return rated.length ? rated.filter((i) => i.ok).length / rated.length : null;
}

const inMonth = (iso: string | undefined, month: string) =>
  !!iso && iso.slice(0, 7) === month;
const pct = (a: number, b: number) =>
  b ? `${Math.round((a / b) * 100)}%` : "–";

/** The monthly quality report (PRD Q09): one row per measure, for CSV or print. */
export function monthlyReport(
  month: string,
  runs: Run[],
  ops: OpsRecord[],
  agents: Agent[],
): { section: string; measure: string; value: string; target?: string }[] {
  const rs = runs.filter((r) => inMonth(r.startedAt, month));
  let ai = 0;
  let fallbacks = 0;
  let stops = 0;
  const ms: number[] = [];
  for (const r of rs) {
    const aiOn = r.events.some((e) => e.kind === "agent" && e.ai);
    for (const e of r.events) {
      if (e.kind !== "agent") continue;
      if (e.ai) ai++;
      else if (aiOn) fallbacks++;
      if (e.trace) {
        ms.push(e.trace.ms);
        if (e.trace.safety !== "pass") stops++;
      }
    }
  }
  ms.sort((a, b) => a - b);
  const q = (p: number) =>
    ms.length
      ? `${(ms[Math.min(ms.length - 1, Math.floor(p * ms.length))] / 1000).toFixed(1)} s`
      : "–";
  const flags = runs.flatMap((r) => r.flags ?? []);
  const opened = flags.filter((f) => inMonth(f.at, month)).length;
  const resolved = flags.filter((f) => inMonth(f.resolved?.at, month)).length;
  const evals = ops.filter(
    (o): o is Evaluation => o.type === "evaluation" && inMonth(o.at, month),
  );
  const ev = evalAverages(evals);
  const regs = ops.filter(
    (o): o is RegressionRun =>
      o.type === "regression" && inMonth(o.at, month) && o.results.length > 0,
  );
  const judged = regs.flatMap((r) => r.results).filter((x) => x.pass != null);
  const cal = calibrationStatus(ops);
  const samples = ops.filter(
    (o): o is TranslationSample =>
      o.type === "translation" && inMonth(o.updatedAt, month),
  );
  const trItems = samples.flatMap((s) => s.items);
  const tr = translationAccuracy(trItems);
  const testsBad = agents.reduce(
    (a, g) => a + (g.tests ?? []).filter((t) => t.verdict === "bad").length,
    0,
  );
  return [
    { section: "Use", measure: "Runs started", value: String(rs.length) },
    {
      section: "Use",
      measure: "Runs completed",
      value: `${rs.filter((r) => r.status === "completed").length} (${pct(rs.filter((r) => r.status === "completed").length, rs.length)})`,
    },
    { section: "AI replies", measure: "AI replies", value: String(ai) },
    {
      section: "AI replies",
      measure: "Fallback rate",
      value: pct(fallbacks, ai + fallbacks),
      target: "< 5%",
    },
    {
      section: "AI replies",
      measure: "Reply time p50 / p95",
      value: `${q(0.5)} / ${q(0.95)}`,
      target: "p95 < 3 s",
    },
    {
      section: "Safety",
      measure: "Replies stopped by the safety check",
      value: String(stops),
    },
    {
      section: "Safety",
      measure: "Lines reported / checked",
      value: `${opened} / ${resolved}`,
    },
    {
      section: "Evaluation",
      measure: "Sampled replies evaluated",
      value: String(ev.n),
    },
    ...(ev.n
      ? (["accuracy", "role", "rules", "pedagogy"] as const).map((d) => ({
          section: "Evaluation",
          measure: `Mean ${d} (1-5)`,
          value: String(ev.all[d]),
          target: "≥ 4",
        }))
      : []),
    {
      section: "Regression",
      measure: "Regression runs",
      value: String(regs.length),
    },
    {
      section: "Regression",
      measure: "Probes passed",
      value: `${judged.filter((x) => x.pass).length} / ${judged.length}`,
    },
    {
      section: "Regression",
      measure: "Test Bench lines rated not OK (all time)",
      value: String(testsBad),
    },
    {
      section: "Assessment",
      measure: "AI marker agreement with experts",
      value:
        cal.set?.agreement != null
          ? `${Math.round(cal.set.agreement * 100)}% (MAE ${cal.set.mae})`
          : "not calibrated",
      target: `≥ ${Math.round(CALIBRATION_TARGET * 100)}%`,
    },
    {
      section: "Languages",
      measure: "Translation accuracy (sampled)",
      value:
        tr == null
          ? "not sampled"
          : `${Math.round(tr * 100)}% of ${trItems.filter((i) => i.ok != null).length}`,
      target: `≥ ${Math.round(TRANSLATION_TARGET * 100)}%`,
    },
  ];
}
