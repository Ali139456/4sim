import { describe, expect, it } from "vitest";
import { positionBias, shuffleOrder, testScore } from "../surveys";
import { spreadCorrect } from "../cobuild";
import { scenario } from "./fixture";

describe("test-item shuffle", () => {
  const items = scenario().testItems!;
  it("is a permutation of each item's options", () => {
    for (const [i, order] of shuffleOrder(items, "learner-1").entries()) expect([...order].sort()).toEqual(items[i].options.map((_, k) => k));
  });
  it("is stable per seed and differs between learners", () => {
    expect(shuffleOrder(items, "a")).toEqual(shuffleOrder(items, "a"));
    expect(JSON.stringify(shuffleOrder(items, "a"))).not.toBe(JSON.stringify(shuffleOrder(items, "b")));
  });
  it("scores on original indices, whatever the display order", () => {
    expect(testScore(items, items.map((it) => it.correct))).toBe(100);
  });
  it("warns when the correct answer sits in one position too often", () => {
    const same = items.map((it) => ({ ...it, correct: 1 }));
    expect(positionBias(same)?.position).toBe(1);
    expect(positionBias(spreadCorrect(same))).toBeNull();
  });
});
