import { describe, expect, it } from "vitest";
import { scoreRun, shownScore } from "../engine";
import { DEMO_PACKS } from "../demoPacks";
import type { Run, Scenario } from "../types";

const sc = DEMO_PACKS.find((p) => p.scenario.id === "sc-lean-smed")!
  .scenario as Scenario;
const run = (patch: Partial<Run>): Run =>
  ({
    id: "r1",
    scenarioId: sc.id,
    learner: "L",
    startedAt: "2026-12-01T00:00:00Z",
    kpis: { production: 50, quality: 50, safety: 50, morale: 50 },
    events: [],
    currentBlockId: null,
    status: "completed",
    review: "pending",
    ...patch,
  }) as Run;

describe("the score shown for a run", () => {
  it("an approved run keeps the score it was approved with", () => {
    expect(shownScore(sc, run({ review: "approved", score: 98 }))).toBe(98);
  });
  it("a pending run follows the current scoring rules", () => {
    const r = run({ score: 98 });
    expect(shownScore(sc, r)).toBe(scoreRun(sc, r).score);
  });
  it("a trainer's score change always wins", () => {
    const r = run({
      review: "approved",
      score: 98,
      scoreChange: { from: 98, to: 70, reason: "x", by: "T", at: "now" },
    } as Partial<Run>);
    expect(shownScore(sc, r)).toBe(70);
  });
});
