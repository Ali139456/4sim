import { describe, expect, it, beforeEach } from "vitest";
import { answerPoints, applyEffects, curvedDelta, kpiChange, passed, scoreRun, setGradingConfig, verdictFor } from "../engine";
import { DEFAULT_GRADING } from "../types";
import { at, run, scenario } from "./fixture";

beforeEach(() => setGradingConfig(DEFAULT_GRADING));

describe("grading bands", () => {
  it("uses the four default bands", () => {
    expect(verdictFor(49)).toBe("Not yet competent");
    expect(verdictFor(50)).toBe("Developing");
    expect(verdictFor(69)).toBe("Developing");
    expect(verdictFor(70)).toBe("Competent");
    expect(verdictFor(84)).toBe("Competent");
    expect(verdictFor(85)).toBe("Strong");
  });
  it("follows the configured bands", () => {
    setGradingConfig({ developing: 40, competent: 60, strong: 80, passMark: 60 });
    expect(verdictFor(45)).toBe("Developing");
    expect(verdictFor(80)).toBe("Strong");
    expect(passed(60)).toBe(true);
    expect(passed(59)).toBe(false);
  });
  it("an assignment's pass mark wins over the global one", () => {
    expect(passed(75, 80)).toBe(false);
    expect(passed(undefined)).toBe(false);
  });
  it("a safety-critical breach is always Not yet competent", () => {
    expect(verdictFor(99, true)).toBe("Not yet competent");
  });
});

describe("safety cap", () => {
  it("caps the score at 45 after a safety-critical choice", () => {
    const s = scenario();
    const good = run(s, [{ kind: "decision", blockId: "d1", optionId: "o1", label: "Contain", effects: { safety: 20, quality: 20 }, at }], {
      kpis: { production: 95, quality: 95, safety: 95, morale: 95 },
      outcome: "success",
    });
    const bad = run(s, [{ kind: "decision", blockId: "d1", optionId: "o2", label: "Ship", effects: { safety: 20, quality: 20 }, safetyCritical: true, at }], {
      kpis: { production: 95, quality: 95, safety: 95, morale: 95 },
      outcome: "success",
    });
    expect(scoreRun(s, good).score).toBeGreaterThan(45);
    const r = scoreRun(s, bad);
    expect(r.safetyGate).toBe(true);
    expect(r.score).toBeLessThanOrEqual(45);
    expect(r.verdict).toBe("Not yet competent");
  });
});

describe("KPI curve", () => {
  it("linear applies the full effect, then clamps", () => {
    expect(curvedDelta(90, 20, "linear")).toBe(20);
    expect(applyEffects({ production: 90, quality: 50, safety: 50, morale: 50 }, { production: 20 }, "linear").production).toBe(100);
  });
  it("diminishing: full effect up to the last quarter, less near the limit", () => {
    expect(curvedDelta(50, 10)).toBe(10);
    expect(curvedDelta(75, 10)).toBe(10);
    expect(curvedDelta(90, 10)).toBeCloseTo(4);
    expect(curvedDelta(100, 10)).toBe(0);
    expect(curvedDelta(10, -10)).toBeCloseTo(-4);
    expect(curvedDelta(90, -10)).toBe(-10);
  });
  it("a few good choices can't max a KPI out", () => {
    let k = { production: 70, quality: 70, safety: 70, morale: 70 };
    for (let i = 0; i < 3; i++) k = applyEffects(k, { quality: 15 }, "diminishing");
    expect(k.quality).toBeLessThan(100);
    expect(k.quality).toBeGreaterThan(90);
  });
  it("8D best path: quality and safety approach 100 only near the end, success is reachable", () => {
    const s = scenario();
    const best = ["d1:o1", "d2:o2", "d3:o1", "d4:o1", "d4b:o1", "d5:o1", "d6:o1", "d7:o1", "d8:o1"];
    let k = { ...s.kpis };
    const trace = best.map((p) => {
      const [b, o] = p.split(":");
      const opt = s.nodes.find((n) => n.id === b)!.data.options!.find((x) => x.id === o)!;
      k = applyEffects(k, opt.effects, "diminishing");
      return { ...k };
    });
    // Halfway (after d4) neither is saturated.
    expect(trace[3].quality).toBeLessThan(95);
    expect(trace[3].safety).toBeLessThan(95);
    for (const t of trace) expect(Math.max(t.quality, t.safety)).toBeLessThan(100);
    // The success ending needs quality >= 95 and safety >= 50 (c2, c3).
    expect(trace.at(-1)!.quality).toBeGreaterThanOrEqual(95);
    expect(trace.at(-1)!.safety).toBeGreaterThanOrEqual(95);
    // Production falls because the best path stops and scraps suspect parts.
    expect(trace.at(-1)!.production).toBeLessThan(s.kpis.production);
  });
  it("kpiChange reports what actually moved", () => {
    expect(kpiChange({ production: 50, quality: 50, safety: 50, morale: 50 }, { production: 55, quality: 50, safety: 48, morale: 50 })).toEqual({ production: 5, safety: -2 });
  });
});

describe("answer points", () => {
  const s = scenario();
  const base = run(s, [{ kind: "learner", blockId: "q1", text: "Quarantine all boxes", at }]);
  const ai = { rating: "partly" as const, score: 62, evidence: "", rationale: "", confidence: "high" as const, at };
  it("uses the AI score until the trainer marks", () => {
    expect(answerPoints({ ...base, assessment: { ai: { "0": ai } } }, "0")).toEqual({ points: 62, by: "ai" });
  });
  it("keeps the AI's finer score when the trainer agrees", () => {
    expect(answerPoints({ ...base, assessment: { ai: { "0": ai }, answers: { "0": { rating: "partly" } } } }, "0")).toEqual({ points: 62, by: "trainer" });
  });
  it("uses the trainer's points when they differ", () => {
    expect(answerPoints({ ...base, assessment: { ai: { "0": ai }, answers: { "0": { rating: "met", reason: "Covers all of it" } } } }, "0")).toEqual({ points: 90, by: "trainer" });
  });
  it("chat messages are not answers", () => {
    const r = run(s, [{ kind: "learner", text: "Kaisa, should we tell Varjo?", to: "ag-kaisa", at }]);
    expect(scoreRun(s, r).ungraded).toBe(0);
  });
});
