import type { Run, RunSurveys, Scenario, TestItem } from "./types";

/**
 * Research questionnaires (PRD R10-R14).
 * - Knowledge test: the same multiple-choice items before and after a simulation (pre/post).
 * - SUS: System Usability Scale, 10 items, 1-5, scored 0-100 (Brooke 1996). Asked once per learner.
 * - NASA-TLX (raw): six workload scales 0-100, mean = raw TLX (Hart & Staveland 1988).
 * - Motivation and self-efficacy: four short items, 1-7.
 */

export const SUS_ITEMS = [
  "I think that I would like to use this system frequently.",
  "I found the system unnecessarily complex.",
  "I thought the system was easy to use.",
  "I think that I would need the support of a technical person to be able to use this system.",
  "I found the various functions in this system were well integrated.",
  "I thought there was too much inconsistency in this system.",
  "I would imagine that most people would learn to use this system very quickly.",
  "I found the system very cumbersome to use.",
  "I felt very confident using the system.",
  "I needed to learn a lot of things before I could get going with this system.",
];

/** SUS score 0-100 from ten answers on 1-5. */
export function susScore(a: number[]): number {
  const sum = a.reduce((s, v, i) => s + (i % 2 === 0 ? v - 1 : 5 - v), 0);
  return Math.round(sum * 2.5 * 10) / 10;
}

export const TLX_SCALES = [
  {
    key: "mental",
    label: "Mental demand",
    q: "How mentally demanding was the task?",
    low: "Very low",
    high: "Very high",
  },
  {
    key: "physical",
    label: "Physical demand",
    q: "How physically demanding was the task?",
    low: "Very low",
    high: "Very high",
  },
  {
    key: "temporal",
    label: "Time pressure",
    q: "How hurried or rushed was the pace of the task?",
    low: "Very low",
    high: "Very high",
  },
  {
    key: "performance",
    label: "Performance",
    q: "How successful were you in doing what you were asked to do?",
    low: "Perfect",
    high: "Failure",
  },
  {
    key: "effort",
    label: "Effort",
    q: "How hard did you have to work to reach your level of performance?",
    low: "Very low",
    high: "Very high",
  },
  {
    key: "frustration",
    label: "Frustration",
    q: "How insecure, discouraged, irritated, stressed or annoyed were you?",
    low: "Very low",
    high: "Very high",
  },
] as const;
export type TlxKey = (typeof TLX_SCALES)[number]["key"];

export const MOTIVATION_ITEMS = [
  "I want to use what I practised here in my real work.",
  "This simulation felt relevant to my job.",
  "I am confident I could handle a situation like this at work.",
  "I know what to do next time something like this happens.",
];

export const mean = (a: number[]) =>
  a.length
    ? Math.round((a.reduce((s, v) => s + v, 0) / a.length) * 10) / 10
    : 0;

/** Percentage of knowledge-test items answered correctly. */
export function testScore(items: TestItem[], answers: number[]): number {
  if (!items.length) return 0;
  const right = items.filter((it, i) => answers[i] === it.correct).length;
  return Math.round((right / items.length) * 100);
}

export type ResearchSettings = NonNullable<Scenario["research"]>;
/** Defaults: knowledge test whenever items exist; TLX and motivation after each run; SUS once per learner. */
export function researchOf(s: Scenario): Required<ResearchSettings> {
  const items = (s.testItems ?? []).length > 0;
  return {
    pre: items,
    post: items,
    sus: true,
    tlx: true,
    motivation: true,
    ...s.research,
  } as Required<ResearchSettings>;
}

/** Which after-run questionnaires this learner still owes for this run. */
export function postSurveysDue(s: Scenario, run: Run, allRuns: Run[]) {
  const r = researchOf(s);
  const susDone = allRuns.some(
    (x) => x.learner === run.learner && x.surveys?.sus,
  );
  return {
    post: r.post && (s.testItems ?? []).length > 0 && !run.surveys?.post,
    tlx: r.tlx && !run.surveys?.tlx,
    motivation: r.motivation && !run.surveys?.motivation,
    sus: r.sus && !susDone && !run.surveys?.sus,
  };
}

/** Flat research columns for exports (empty string when not answered). */
export function surveyColumns(run: Run) {
  const s = run.surveys ?? {};
  const tlx = s.tlx?.scores;
  return {
    pre_test: s.pre?.score ?? "",
    post_test: s.post?.score ?? "",
    test_gain: s.pre && s.post ? s.post.score - s.pre.score : "",
    sus: s.sus?.score ?? "",
    tlx_raw: s.tlx?.raw ?? "",
    ...Object.fromEntries(
      TLX_SCALES.map((x) => [`tlx_${x.key}`, tlx?.[x.key] ?? ""]),
    ),
    motivation: s.motivation?.mean ?? "",
    survey_skipped: s.skipped ? 1 : 0,
    retention_score: run.retention?.score ?? "",
    days_after: run.retention?.daysAfter ?? "",
  } as Record<string, string | number>;
}

/** Seeded pseudo-random numbers (mulberry32), so a learner's shuffle can be reproduced. */
export function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    const t = (h ^= h >>> 16) >>> 0;
    return t / 4294967296;
  };
}

/**
 * Option order per question for one learner (T11): order[i][shownPosition] = original option index.
 * Answers are always stored as original indices, so scoring and pre/post comparison don't change.
 */
export function shuffleOrder(items: TestItem[], seed: string): number[][] {
  const r = rng(seed);
  return items.map((it) => {
    const idx = it.options.map((_, k) => k);
    for (let k = idx.length - 1; k > 0; k--) {
      const j = Math.floor(r() * (k + 1));
      [idx[k], idx[j]] = [idx[j], idx[k]];
    }
    return idx;
  });
}

/** Builder warning: the correct answer sits in the same position in more than 60% of items. */
export function positionBias(
  items: TestItem[],
): { position: number; share: number } | null {
  if (items.length < 3) return null;
  const counts = new Map<number, number>();
  for (const it of items)
    counts.set(it.correct, (counts.get(it.correct) ?? 0) + 1);
  const [position, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  const share = n / items.length;
  return share > 0.6 ? { position, share } : null;
}

// ------------------------------------------------------------------ after-run pages (round 5, task 16)

export type PostPage = "post" | "tlx" | "motivation" | "sus";
export interface PostAnswers {
  post: number[];
  tlx: Record<string, number>;
  motivation: number[];
  sus: number[];
}

/** The after-run pages to show, in order. */
export const postPages = (due: Record<PostPage, boolean>): PostPage[] =>
  (["post", "tlx", "motivation", "sus"] as const).filter((k) => due[k]);

/** Every question on this page is answered. */
export function pageComplete(
  page: PostPage,
  a: PostAnswers,
  items: TestItem[],
): boolean {
  if (page === "post") return items.every((_, i) => a.post[i] !== undefined);
  if (page === "tlx")
    return TLX_SCALES.every((s) => a.tlx[s.key] !== undefined);
  if (page === "motivation")
    return MOTIVATION_ITEMS.every((_, i) => a.motivation[i] !== undefined);
  return SUS_ITEMS.every((_, i) => a.sus[i] !== undefined);
}

/**
 * What one page adds to the run's surveys, saved when the learner leaves it (Next, or "Skip the rest").
 * A page that is not fully answered adds nothing: a half-done test would give a misleading score.
 */
export function postPagePatch(
  page: PostPage,
  a: PostAnswers,
  items: TestItem[],
  order: number[][] | undefined,
  at: string,
): RunSurveys {
  if (!pageComplete(page, a, items)) return {};
  if (page === "post")
    return {
      post: {
        answers: a.post,
        score: testScore(items, a.post),
        at,
        ...(order ? { order } : {}),
      },
    };
  if (page === "tlx")
    return { tlx: { scores: a.tlx, raw: mean(Object.values(a.tlx)), at } };
  if (page === "motivation")
    return {
      motivation: { answers: a.motivation, mean: mean(a.motivation), at },
    };
  return { sus: { answers: a.sus, score: susScore(a.sus), at } };
}
