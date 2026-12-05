"use client";

import { useStore } from "./store";
import { openAnswers, scoreRun } from "./engine";
import { assessRun } from "./ai/client";
import type { Run, Scenario } from "./types";

/** The run with its stored score brought up to date (a trainer's score change always wins). */
export function rescored(scenario: Scenario, run: Run): Run {
  return { ...run, score: run.scoreChange ? run.scoreChange.to : scoreRun(scenario, run).score };
}

const inFlight = new Set<string>();

/** Grade a finished run's open answers with the AI assessor and save the marks and new score. */
export async function assessAndSave(runId: string) {
  const st = useStore.getState();
  const run = st.runs.find((r) => r.id === runId);
  const scenario = st.scenarios.find((s) => s.id === run?.scenarioId);
  if (!run || !scenario || run.status !== "completed" || inFlight.has(runId)) return;
  if (!openAnswers(scenario, run).some((a) => !run.assessment?.ai?.[a.key])) return;

  inFlight.add(runId);
  st.updateRun(runId, { assessment: { ...run.assessment, aiStatus: "running" } });
  try {
    const { marks, status } = await assessRun(run, scenario, st.lang, st.competencies);
    const latest = useStore.getState().runs.find((r) => r.id === runId);
    if (!latest) return;
    const next = rescored(scenario, { ...latest, assessment: { ...latest.assessment, ai: { ...latest.assessment?.ai, ...marks }, aiStatus: status } });
    useStore.getState().updateRun(runId, { assessment: next.assessment, score: next.score });
  } finally {
    inFlight.delete(runId);
  }
}
