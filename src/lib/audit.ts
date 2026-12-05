"use client";

import { useStore } from "./store";
import type { AccessEntry, Run } from "./types";
import { isTestRun } from "./roles";

/**
 * Write one access-log entry per learner whose results were handled (PRD G09, AM03).
 * Skips play-test runs and people handling their own results.
 */
export function logRuns(runs: Run[], action: AccessEntry["action"], detail?: string) {
  const { session, logAccess } = useStore.getState();
  if (!session) return;
  const byLearner = new Map<string, Run[]>();
  for (const r of runs) {
    if (isTestRun(r) || r.learner === session.name) continue;
    byLearner.set(r.learner, [...(byLearner.get(r.learner) ?? []), r]);
  }
  for (const [learner, list] of byLearner) {
    logAccess({
      learner,
      runId: list.length === 1 ? list[0].id : undefined,
      by: session.name,
      role: session.role,
      action,
      detail: detail ?? (list.length > 1 ? `${list.length} results` : undefined),
    });
  }
}
