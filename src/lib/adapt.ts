// Levels, adaptation and the learner's growth (PRD S12, A42, A44, AD01-AD05, M04, S35).
// Pure functions: the player, builder and dashboards call them; tests cover them.

import { strongestOption } from "./hints";
import { answerPoints, indicatorMet, openAnswers, passed } from "./engine";
import type {
  AdaptRule,
  Block,
  Competency,
  Emotion,
  ErrorType,
  HintMode,
  LearnerProfile,
  LevelSetting,
  Run,
  Scenario,
} from "./types";

// ------------------------------------------------------------------ levels (S12, A42)

/** Default levers: hints fade from full to none, time gets tighter, level 3 removes support. */
export function defaultLevels(minutes: number): LevelSetting[] {
  return [
    { level: 1, hints: "full" },
    { level: 2, hints: "partial", timeLimit: Math.round(minutes * 1.5) },
    { level: 3, hints: "none", timeLimit: minutes, supportRemoved: true },
  ];
}

/** The level settings of a scenario; one level as authored when the author set none. */
export const levelsOf = (s: Pick<Scenario, "levels">): LevelSetting[] =>
  s.levels?.length
    ? [...s.levels].sort((a, b) => a.level - b.level)
    : [{ level: 1, hints: "full" }];

export const levelSetting = (
  s: Pick<Scenario, "levels">,
  level = 1,
): LevelSetting => levelsOf(s).find((l) => l.level === level) ?? levelsOf(s)[0];

/** How many Coach hints a hint mode gives per step (PRD A42). */
export const hintCap = (mode: HintMode) =>
  mode === "full" ? 3 : mode === "partial" ? 1 : 0;

/**
 * Highest level this learner may play: level 1 always; the next one after passing a level.
 * Retention runs don't unlock anything.
 */
export function unlockedLevel(
  s: Pick<Scenario, "id" | "levels">,
  runs: Run[],
  learner: string,
  passMark?: number,
): 1 | 2 | 3 {
  const max = levelsOf(s).at(-1)!.level;
  let top: 1 | 2 | 3 = 1;
  for (const r of runs) {
    if (
      r.scenarioId !== s.id ||
      r.learner !== learner ||
      r.status !== "completed" ||
      r.mode === "retention"
    )
      continue;
    if (!passed(r.score, passMark) || r.safetyGate) continue;
    const next = Math.min(max, (r.level ?? 1) + 1) as 1 | 2 | 3;
    if (next > top) top = next;
  }
  return top;
}

// ------------------------------------------------------------------ start level (AD01)

/**
 * Suggested start level from the learner profile and the best earlier pre-test on this simulation:
 * experienced people or a strong pre-test start higher; a weak pre-test keeps level 1.
 */
export function startLevel(
  profile: LearnerProfile | undefined,
  preScore: number | undefined,
  levels: number,
): { level: 1 | 2 | 3; why: string } {
  let level = 1;
  let why = "Everyone starts at level 1.";
  if (profile?.experience === "experienced" || (profile?.years ?? 0) >= 5) {
    level = 2;
    why = "Your profile says you have experience in this work.";
  }
  if (preScore != null && preScore >= 80) {
    level = Math.max(level, 2);
    why = "You did well on the knowledge check before.";
  }
  if (
    preScore != null &&
    preScore >= 80 &&
    profile?.experience === "experienced"
  ) {
    level = 3;
    why = "Experienced, and a strong knowledge check.";
  }
  if (preScore != null && preScore < 40) {
    level = 1;
    why = "The knowledge check suggests starting with full support.";
  }
  return { level: Math.min(level, levels) as 1 | 2 | 3, why };
}

/** Best pre-test score a learner had on a scenario (0-100). */
export function bestPreTest(
  runs: Run[],
  scenarioId: string,
  learner: string,
): number | undefined {
  const xs = runs
    .filter(
      (r) =>
        r.scenarioId === scenarioId && r.learner === learner && r.surveys?.pre,
    )
    .map((r) => r.surveys!.pre!.score);
  return xs.length ? Math.max(...xs) : undefined;
}

// ------------------------------------------------------------------ adaptation (AD02, AD03)

export const DEFAULT_ADAPT_RULES: AdaptRule[] = [
  { id: "ar-breach", when: "safety_breach", then: "more_support" },
  {
    id: "ar-kpi",
    when: "kpi_below",
    kpi: "safety",
    value: 40,
    then: "more_support",
  },
  { id: "ar-streak", when: "good_streak", value: 3, then: "less_support" },
];

export const ADAPT_LABEL: Record<AdaptRule["when"], string> = {
  safety_breach: "A safety-critical choice was made",
  kpi_below: "A KPI drops below",
  hints_used: "Hints used reach",
  good_streak: "Good decisions in a row reach",
  slow: "Minutes at one step exceed",
};

const ORDER: HintMode[] = ["none", "partial", "full"];
const step = (m: HintMode, d: 1 | -1): HintMode =>
  ORDER[Math.max(0, Math.min(2, ORDER.indexOf(m) + d))];

/** A decision counts as good when it is the strongest option or harms no KPI. */
function goodDecision(
  s: Scenario,
  e: Extract<Run["events"][number], { kind: "decision" }>,
): boolean {
  if (e.safetyCritical) return false;
  const b = s.nodes.find((n) => n.id === e.blockId);
  if (b && strongestOption(b)?.id === e.optionId) return true;
  return Object.values(e.effects).every((v) => (v ?? 0) >= 0);
}

export function ruleMet(
  rule: AdaptRule,
  s: Scenario,
  run: Run,
  nowMs = Date.now(),
): boolean {
  const v = rule.value ?? 0;
  switch (rule.when) {
    case "safety_breach":
      return run.events.some((e) => e.kind === "decision" && e.safetyCritical);
    case "kpi_below":
      return run.kpis[rule.kpi ?? "safety"] < v;
    case "hints_used":
      return run.events.filter((e) => e.kind === "hint").length >= v;
    case "good_streak": {
      let n = 0;
      for (let i = run.events.length - 1; i >= 0; i--) {
        const e = run.events[i];
        if (e.kind !== "decision") continue;
        if (!goodDecision(s, e)) break;
        n++;
      }
      return n >= v;
    }
    case "slow": {
      const last = [...run.events]
        .reverse()
        .find((e) => e.kind === "decision" || e.kind === "narration");
      const since = last ? Date.parse(last.at) : Date.parse(run.startedAt);
      return (nowMs - since) / 60_000 >= v;
    }
  }
}

/**
 * The Coach support right now: the level's hint mode, moved one step by each adaptation rule that
 * fired. "Support removed" levels stay at none.
 */
export function supportNow(
  s: Scenario,
  run: Run,
  nowMs = Date.now(),
): { mode: HintMode; fired: AdaptRule[] } {
  const lvl = levelSetting(s, run.level);
  if (lvl.supportRemoved || run.mode === "retention")
    return { mode: "none", fired: [] };
  let mode = lvl.hints;
  const fired: AdaptRule[] = [];
  for (const r of s.adaptRules ?? []) {
    if (r.then === "fire_event" || !ruleMet(r, s, run, nowMs)) continue;
    fired.push(r);
    mode = step(mode, r.then === "more_support" ? 1 : -1);
  }
  return { mode, fired };
}

/** Rules that fire a story event (AD03), not yet fired in this run. */
export function adaptEvents(
  s: Scenario,
  run: Run,
  nowMs = Date.now(),
): string[] {
  return (s.adaptRules ?? [])
    .filter(
      (r) => r.then === "fire_event" && r.eventId && ruleMet(r, s, run, nowMs),
    )
    .map((r) => r.eventId!)
    .filter(
      (id) => !run.events.some((e) => e.kind === "event" && e.eventId === id),
    );
}

// ------------------------------------------------------------------ AI Advisor (A44)

/** Small stable hash, so the same run gets the same advice when reloaded. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++)
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

/**
 * The Advisor's recommendation at a decision: the strongest option, except in `wrongRate`% of
 * decisions, where it confidently recommends a weaker one.
 */
export function advisorPick(
  s: Pick<Scenario, "advisor">,
  b: Block,
  runId: string,
): { optionId: string; label: string; right: boolean } | null {
  const opts = b.data.options ?? [];
  const best = strongestOption(b);
  if (!s.advisor || !best || opts.length < 2) return null;
  const wrong = hash(`${runId}:${b.id}`) * 100 < s.advisor.wrongRate;
  if (!wrong) return { optionId: best.id, label: best.label, right: true };
  const others = opts.filter((o) => o.id !== best.id);
  const pick = others[Math.floor(hash(`${b.id}:${runId}`) * others.length)];
  return { optionId: pick.id, label: pick.label, right: false };
}

/** How the learner dealt with the Advisor: followed good advice, rejected bad advice, and so on. */
export function adviceSummary(run: Run) {
  const rows = run.events.flatMap((e) => {
    if (e.kind !== "advice") return [];
    const d = run.events.find(
      (x) => x.kind === "decision" && x.blockId === e.blockId,
    );
    const followed = d?.kind === "decision" ? d.optionId === e.optionId : null;
    return [{ advice: e, followed }];
  });
  const calibrated = rows.filter(
    (r) => r.followed != null && r.followed === r.advice.right,
  ).length;
  return {
    rows,
    calibrated,
    total: rows.filter((r) => r.followed != null).length,
  };
}

// ------------------------------------------------------------------ emotion (M04)

/** Emotion of a character: the author's choice on the line, else from stress. */
export function emotionOf(mood: number, set?: Emotion): Emotion {
  if (set) return set;
  if (mood >= 85) return "angry";
  if (mood >= 60) return "stressed";
  if (mood <= 15) return "relieved";
  return "neutral";
}

/** Voice tone per emotion: speaking rate and pitch for speech synthesis. */
export const EMOTION_TONE: Record<Emotion, { rate: number; pitch: number }> = {
  neutral: { rate: 1, pitch: 1 },
  stressed: { rate: 1.15, pitch: 1.1 },
  angry: { rate: 1.1, pitch: 0.85 },
  tired: { rate: 0.85, pitch: 0.9 },
  relieved: { rate: 0.95, pitch: 1.05 },
};

export const EMOTIONS: Emotion[] = [
  "neutral",
  "stressed",
  "angry",
  "tired",
  "relieved",
];

// ------------------------------------------------------------------ error types (S35)

export const ERROR_TYPES: { value: ErrorType; label: string; hint: string }[] =
  [
    {
      value: "skill",
      label: "Skill-based slip",
      hint: "Knew what to do, but did it wrong or skipped a step",
    },
    {
      value: "decision",
      label: "Decision error",
      hint: "Wrong plan for the situation",
    },
    {
      value: "perceptual",
      label: "Perceptual error",
      hint: "Missed or misread a cue",
    },
    { value: "violation", label: "Violation", hint: "Knowingly broke a rule" },
  ];

/** Error types of the options the learner chose, with the decisions they came from. */
export function errorsInRun(s: Scenario, run: Run) {
  return run.events.flatMap((e) => {
    if (e.kind !== "decision") return [];
    const o = s.nodes
      .find((n) => n.id === e.blockId)
      ?.data.options?.find((x) => x.id === e.optionId);
    return o?.errorType
      ? [{ type: o.errorType, label: e.label, feedback: o.feedback }]
      : [];
  });
}

// ------------------------------------------------------------------ retention runs (AD04)

export const RETENTION_FROM = 7;
export const RETENTION_TO = 14;

/**
 * Simulations due for a retention run: the learner's last completed run is 7-14 days old and no
 * retention run followed it. Returns the days since.
 */
export function retentionRunsDue(
  runs: Run[],
  learner: string,
  nowMs = Date.now(),
): { scenarioId: string; days: number; lastRun: Run }[] {
  const mine = runs.filter(
    (r) => r.learner === learner && r.status === "completed",
  );
  const by = new Map<string, Run[]>();
  for (const r of mine)
    by.set(r.scenarioId, [...(by.get(r.scenarioId) ?? []), r]);
  const out: { scenarioId: string; days: number; lastRun: Run }[] = [];
  for (const [scenarioId, list] of by) {
    const sorted = [...list].sort((a, b) =>
      (b.finishedAt ?? b.startedAt).localeCompare(a.finishedAt ?? a.startedAt),
    );
    const last = sorted[0];
    if (last.mode === "retention") continue;
    const days = Math.floor(
      (nowMs - Date.parse(last.finishedAt ?? last.startedAt)) / 86_400_000,
    );
    if (days >= RETENTION_FROM && days <= RETENTION_TO)
      out.push({ scenarioId, days, lastRun: last });
  }
  return out;
}

// ------------------------------------------------------------------ skill estimate (AD05)

export interface SkillEstimate {
  competency: Competency;
  /** 0-100. */
  estimate: number;
  /** Evidence count: marked answers plus indicators. */
  n: number;
  /** Change since the first evidence, in points. */
  trend: number;
  level: string;
}

/**
 * Skill estimate per competency from all of a learner's runs: marked open answers linked to it and
 * behaviour indicators linked to it, newer runs weighing more (each newer run counts 1.5× the one before).
 */
export function skillEstimates(
  runs: Run[],
  scenarios: Scenario[],
  competencies: Competency[],
  learner: string,
  opts: { confirmedOnly?: boolean } = {},
): SkillEstimate[] {
  const mine = runs
    .filter((r) => r.learner === learner && r.status === "completed")
    // "My skills" counts only runs the trainer confirmed (round 5, task 5).
    .filter((r) => !opts.confirmedOnly || r.review === "approved")
    .sort((a, b) =>
      (a.finishedAt ?? a.startedAt).localeCompare(b.finishedAt ?? b.startedAt),
    );
  const ev = new Map<string, { points: number; w: number }[]>();
  mine.forEach((run, i) => {
    const s = scenarios.find((x) => x.id === run.scenarioId);
    if (!s) return;
    const w = Math.pow(1.5, i);
    for (const a of openAnswers(s, run)) {
      const cid = a.block?.data.competencyId;
      const p = answerPoints(run, a.key);
      if (cid && p)
        ev.set(cid, [...(ev.get(cid) ?? []), { points: p.points, w }]);
    }
    for (const ind of s.indicators ?? []) {
      if (!ind.competencyId) continue;
      ev.set(ind.competencyId, [
        ...(ev.get(ind.competencyId) ?? []),
        { points: indicatorMet(ind, run) ? 90 : 20, w },
      ]);
    }
  });
  return competencies
    .map((c) => {
      const xs = ev.get(c.id);
      if (!xs?.length) return null;
      const tw = xs.reduce((t, x) => t + x.w, 0);
      const estimate = Math.round(
        xs.reduce((t, x) => t + x.points * x.w, 0) / tw,
      );
      const levelIdx = Math.min(
        c.levels.length - 1,
        Math.floor((estimate / 100) * c.levels.length),
      );
      return {
        competency: c,
        estimate,
        n: xs.length,
        trend: Math.round(xs[xs.length - 1].points - xs[0].points),
        level: c.levels[levelIdx]?.label ?? "",
      };
    })
    .filter((x): x is SkillEstimate => Boolean(x));
}
