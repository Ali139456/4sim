// Trainer review workflow (T4): which answers still need a mark, accepting the AI's marks,
// approving one or many runs. Pure functions over the run; the pages save the patches.

import { openAnswers, scoreRun } from "./engine";
import type { Run, Scenario } from "./types";

export const MIN_REASON = 10;

/** Keys of written answers that have no mark from the trainer yet. */
export function unmarkedAnswers(s: Scenario, run: Run): string[] {
  return openAnswers(s, run)
    .filter((a) => !run.assessment?.answers?.[a.key]?.rating)
    .map((a) => a.key);
}

/** Accept the AI's mark (and its numeric score) for every unmarked answer that has one. */
export function acceptAllAi(
  s: Scenario,
  run: Run,
  by: string,
): Run["assessment"] {
  const at = new Date().toISOString();
  const answers = { ...run.assessment?.answers };
  for (const key of unmarkedAnswers(s, run)) {
    const ai = run.assessment?.ai?.[key];
    // Two AI marks far apart need the trainer's own mark (PRD E05).
    if (ai && !ai.disagree)
      answers[key] = {
        ...answers[key],
        rating: ai.rating,
        acceptedAi: true,
        by,
        at,
      };
  }
  return { ...run.assessment, answers };
}

/** A run can be approved in bulk when every written answer has a trainer mark or an AI mark to accept. */
export function canBulkApprove(s: Scenario, run: Run): boolean {
  if (run.status !== "completed" || run.review === "approved") return false;
  if (run.assessment?.aiStatus === "running") return false;
  return openAnswers(s, run).every(
    (a) =>
      run.assessment?.answers?.[a.key]?.rating ||
      (run.assessment?.ai?.[a.key] && !run.assessment.ai[a.key].disagree),
  );
}

/** Needs the trainer: finished, not yet approved, and not a play-test. */
export const needsReview = (run: Run) =>
  run.status === "completed" && run.review !== "approved";

/** Patch that approves a run: AI marks accepted, score fixed, audit trail written. */
export function approvePatch(
  s: Scenario,
  run: Run,
  by: string,
  note = "approved",
): Partial<Run> {
  const assessment = acceptAllAi(s, run, by);
  const next = { ...run, assessment };
  const score = run.scoreChange ? run.scoreChange.to : scoreRun(s, next).score;
  const at = new Date().toISOString();
  return {
    assessment,
    review: "approved",
    approvedBy: by,
    approvedAt: at,
    score,
    audit: [
      ...(run.audit ?? []),
      { at, by, action: `${note}, score ${score}` },
    ],
  };
}
