// Loads the 8D test scenario (sc-8d-brackets) used by every test.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Agent, KnowledgeDoc, Run, RunEvent, Scenario } from "../types";
import { migrateScenario } from "../migrations";

export const bundle = JSON.parse(readFileSync(join(__dirname, "../../../4SiM_scenario_8D_cracked_brackets.json"), "utf-8")) as {
  scenario: Scenario;
  agents: Agent[];
  knowledge: KnowledgeDoc[];
};
export const scenario = (): Scenario => migrateScenario(structuredClone(bundle.scenario));

export function run(s: Scenario, events: RunEvent[], patch: Partial<Run> = {}): Run {
  return {
    id: `run-${Math.random().toString(36).slice(2, 8)}`,
    scenarioId: s.id,
    learner: "Test Learner",
    startedAt: "2026-12-01T10:00:00.000Z",
    finishedAt: "2026-12-01T10:30:00.000Z",
    currentBlockId: null,
    kpis: { ...s.kpis },
    vars: {},
    moods: {},
    events,
    status: "completed",
    review: "pending",
    ...patch,
  } as Run;
}

export const at = "2026-12-01T10:05:00.000Z";
