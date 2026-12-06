// Learner score summary (round 5, task 5): averages, best score and skills count only runs the
// trainer has confirmed (review "approved"); pending runs are counted but not scored.
import type { T } from "./i18n-core";
import type { Run } from "./types";

export interface ScoreSummary {
  /** Finished runs, confirmed or not. */
  runs: number;
  confirmed: number;
  pending: number;
  /** Scores of the confirmed runs, oldest first as given. */
  scores: number[];
  /** Rounded mean of the confirmed scores, or null when none is confirmed. */
  average: number | null;
  best: number | null;
}

export const isConfirmed = (r: Pick<Run, "status" | "review">) =>
  r.status === "completed" && r.review === "approved";

export function scoreSummary(
  runs: Pick<Run, "status" | "review" | "score">[],
): ScoreSummary {
  const done = runs.filter((r) => r.status === "completed");
  const scores = done.filter(isConfirmed).map((r) => r.score ?? 0);
  return {
    runs: done.length,
    confirmed: scores.length,
    pending: done.length - scores.length,
    scores,
    average: scores.length
      ? Math.round(scores.reduce((a, v) => a + v, 0) / scores.length)
      : null,
    best: scores.length ? Math.max(...scores) : null,
  };
}

/** "2 runs · 1 confirmed", pluralised in the UI language. Empty when there are no runs. */
export function confirmedLabel(
  t: T,
  s: Pick<ScoreSummary, "runs" | "confirmed">,
) {
  if (!s.runs) return "";
  if (s.confirmed >= s.runs)
    return t.n(s.runs, "1 run · confirmed", "{n} runs · all confirmed");
  if (!s.confirmed)
    return t.n(
      s.runs,
      "1 run · not confirmed yet",
      "{n} runs · none confirmed yet",
    );
  return t.n(
    s.confirmed,
    "{runs} runs · 1 confirmed",
    "{runs} runs · {n} confirmed",
    {
      runs: s.runs,
    },
  );
}

/** "1 waiting for your trainer" when runs are pending, otherwise "confirmed by trainer". */
export function pendingLabel(t: T, s: Pick<ScoreSummary, "runs" | "pending">) {
  if (!s.runs) return t("confirmed by trainer");
  return s.pending
    ? t.n(
        s.pending,
        "1 waiting for your trainer",
        "{n} waiting for your trainer",
      )
    : t("confirmed by trainer");
}
