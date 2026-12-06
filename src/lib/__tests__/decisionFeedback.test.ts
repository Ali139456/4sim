import { describe, expect, it } from "vitest";
import { feedbackMode, playFeedback, weakChoice } from "../decisionFeedback";
import { DEMO_PACKS } from "../demoPacks";
import type { DecisionOption, Scenario } from "../types";

const s = DEMO_PACKS.find((p) => p.scenario.id === "sc-health-joinery")!
  .scenario as Scenario;
const options = s.nodes
  .filter((n) => n.type === "decision")
  .flatMap((n) => n.data.options ?? []);
const good: DecisionOption = {
  id: "g",
  label: "Good",
  effects: { safety: 8, morale: 2 },
  feedback: "Right: above 85 dB(A) the directive requires…",
};
const weak: DecisionOption = {
  id: "w",
  label: "Weak",
  effects: { production: 4, safety: -10 },
  feedback: "Weak: PPE is the last line of defence.",
};

describe("decision feedback by level (round 5, task 18)", () => {
  it("level 1 (full hints) shows feedback after every decision", () => {
    expect(feedbackMode(s, { level: 1 })).toBe("full");
    const withFeedback = options.filter((o) => o.feedback?.trim());
    expect(withFeedback.length).toBeGreaterThan(0);
    for (const o of withFeedback)
      expect(playFeedback(s, { level: 1 }, o)).toBe(o.feedback!.trim());
  });

  it("level 2 (partial) shows it only for weak choices", () => {
    expect(feedbackMode(s, { level: 2 })).toBe("partial");
    expect(playFeedback(s, { level: 2 }, good)).toBeNull();
    expect(playFeedback(s, { level: 2 }, weak)).toBe(weak.feedback);
    expect(
      playFeedback(s, { level: 2 }, { ...good, safetyCritical: true }),
    ).toBe(good.feedback);
  });

  it("level 3 and retention runs show none during play", () => {
    for (const o of options)
      expect(playFeedback(s, { level: 3 }, o)).toBeNull();
    expect(playFeedback(s, { level: 1, mode: "retention" }, good)).toBeNull();
  });

  it("weak = net KPI effect below 0 or safety-critical", () => {
    expect(weakChoice(good)).toBe(false);
    expect(weakChoice(weak)).toBe(true);
    expect(weakChoice({ effects: {}, safetyCritical: true })).toBe(true);
    expect(weakChoice({ effects: {} })).toBe(false);
  });

  it("no feedback written: nothing to show", () => {
    expect(
      playFeedback(s, { level: 1 }, { ...good, feedback: " " }),
    ).toBeNull();
  });
});
