import { describe, expect, it } from "vitest";
import { makeT } from "../i18n-core";
import { confirmedLabel, pendingLabel, scoreSummary } from "../learnerStats";
import { skillEstimates } from "../adapt";
import type { Competency, Run } from "../types";
import { run as makeRun, scenario } from "./fixture";

type R = Pick<Run, "status" | "review" | "score">;
const run = (score: number, review: Run["review"]): R => ({
  status: "completed",
  review,
  score,
});

describe("confirmed average (round 5, task 5)", () => {
  const en = makeT("en");

  it("averages and ranks only confirmed runs", () => {
    const s = scoreSummary([
      run(95, "approved"),
      run(40, "pending"),
      { status: "in_progress", review: "pending", score: 10 },
    ]);
    expect(s).toMatchObject({
      runs: 2,
      confirmed: 1,
      pending: 1,
      average: 95,
      best: 95,
      scores: [95],
    });
  });

  it("with 1 approved and 1 pending run, the label says one is pending", () => {
    const s = scoreSummary([run(95, "approved"), run(99, "pending")]);
    expect(confirmedLabel(en, s)).toBe("2 runs · 1 confirmed");
    expect(pendingLabel(en, s)).toBe("1 waiting for your trainer");
    expect(s.best).toBe(95);
  });

  it("has no average or best before anything is confirmed", () => {
    const s = scoreSummary([run(80, "pending"), run(70, "pending")]);
    expect(s.average).toBeNull();
    expect(s.best).toBeNull();
    expect(confirmedLabel(en, s)).toBe("2 runs · none confirmed yet");
    expect(pendingLabel(en, s)).toBe("2 waiting for your trainer");
  });

  it("pluralises in English and in the other languages", () => {
    const one = scoreSummary([run(80, "approved")]);
    const all = scoreSummary([run(80, "approved"), run(60, "approved")]);
    const some = scoreSummary([
      run(80, "approved"),
      run(60, "approved"),
      run(50, "pending"),
    ]);
    expect(confirmedLabel(en, one)).toBe("1 run · confirmed");
    expect(confirmedLabel(en, all)).toBe("2 runs · all confirmed");
    expect(confirmedLabel(en, some)).toBe("3 runs · 2 confirmed");
    expect(pendingLabel(en, all)).toBe("confirmed by trainer");
    expect(confirmedLabel(en, scoreSummary([]))).toBe("");
    expect(confirmedLabel(makeT("fi"), some)).toBe(
      "3 suoritusta · 2 vahvistettua",
    );
    expect(confirmedLabel(makeT("it"), one)).toBe("1 sessione · confermata");
    for (const l of ["fi", "el", "it", "sr", "pt"] as const)
      expect(confirmedLabel(makeT(l), some)).not.toContain("confirmed");
  });
});

describe("My skills count only confirmed runs (round 5, task 5)", () => {
  it("ignores pending runs when confirmedOnly is set", () => {
    const s = scenario();
    s.indicators = [
      {
        id: "ind-1",
        label: "Avoided the unsafe option",
        competencyId: "c-1",
        rule: { kind: "no_safety_breach" },
      },
    ] as typeof s.indicators;
    const comp: Competency = {
      id: "c-1",
      code: "C1",
      name: "Safety",
      description: "",
      levels: [
        { label: "Novice" },
        { label: "Expert" },
      ] as Competency["levels"],
    };
    const pending = makeRun(s, [], { review: "pending" });
    expect(skillEstimates([pending], [s], [comp], "Test Learner")).toHaveLength(
      1,
    );
    expect(
      skillEstimates([pending], [s], [comp], "Test Learner", {
        confirmedOnly: true,
      }),
    ).toEqual([]);
    const approved = makeRun(s, [], { review: "approved" });
    const skills = skillEstimates(
      [pending, approved],
      [s],
      [comp],
      "Test Learner",
      {
        confirmedOnly: true,
      },
    );
    expect(skills[0].n).toBe(1);
  });
});
