import { describe, expect, it } from "vitest";
import {
  advisorPick,
  eligibleDecisions,
  plausibleWrongOption,
  wrongAdviceBlocks,
  wrongAdviceCount,
} from "../advisor";
import { newRun } from "../engine";
import { DEMO_PACKS } from "../demoPacks";
import { strongestOption } from "../hints";
import type { Scenario } from "../types";

const pack = (id: string): Scenario =>
  DEMO_PACKS.find((p) => p.scenario.id === id)!.scenario;
const nh3 = pack("sc-nh3-leak");
const lean = pack("sc-lean-smed");

const wrongIn = (s: Scenario, seed: string) =>
  s.nodes
    .filter((b) => b.type === "decision")
    .map((b) => advisorPick(s, b, seed))
    .filter((p) => p && !p.right).length;

describe("AI Advisor wrong advice (round 5 task 2)", () => {
  it("counts round(rate × decisions), at least one when the rate is above 0", () => {
    expect(wrongAdviceCount(30, 8)).toBe(2);
    expect(wrongAdviceCount(25, 7)).toBe(2);
    expect(wrongAdviceCount(5, 8)).toBe(1);
    expect(wrongAdviceCount(0, 8)).toBe(0);
    expect(wrongAdviceCount(100, 8)).toBe(8);
    expect(wrongAdviceCount(30, 0)).toBe(0);
  });

  it("gives the ammonia demo (30%, 8 decisions) 2-3 wrong advice events with a fixed seed", () => {
    expect(nh3.advisor?.wrongRate).toBe(30);
    expect(eligibleDecisions(nh3.nodes)).toHaveLength(8);
    const n = wrongIn(nh3, "fixed-seed-1");
    expect(n).toBeGreaterThanOrEqual(2);
    expect(n).toBeLessThanOrEqual(3);
    expect(wrongIn(lean, "fixed-seed-1")).toBe(2);
  });

  it("is deterministic per seed and differs between seeds", () => {
    const ids = eligibleDecisions(nh3.nodes);
    const a = [...wrongAdviceBlocks(ids, 30, "seed-a")].sort();
    expect([...wrongAdviceBlocks(ids, 30, "seed-a")].sort()).toEqual(a);
    const d = nh3.nodes.find((b) => b.id === "d3")!;
    expect(advisorPick(nh3, d, "seed-a")).toEqual(
      advisorPick(nh3, d, "seed-a"),
    );
    const distinct = new Set(
      Array.from({ length: 50 }, (_, i) =>
        [...wrongAdviceBlocks(ids, 30, `seed-${i}`)].sort().join(","),
      ),
    );
    expect(distinct.size).toBeGreaterThan(10);
  });

  it("spreads wrong advice over all decisions across many seeds", () => {
    const ids = eligibleDecisions(nh3.nodes);
    const hits = Object.fromEntries(ids.map((id) => [id, 0]));
    const runs = 4000;
    for (let i = 0; i < runs; i++) {
      const set = wrongAdviceBlocks(ids, 30, `run-${i}`);
      expect(set.size).toBe(2);
      for (const id of set) hits[id]++;
    }
    // Each decision should be wrong in about 2/8 = 25% of runs.
    for (const id of ids) {
      expect(hits[id] / runs).toBeGreaterThan(0.2);
      expect(hits[id] / runs).toBeLessThan(0.3);
    }
  });

  it("recommends a plausible wrong option, never the strongest", () => {
    const seed = "seed-x";
    const wrong = wrongAdviceBlocks(eligibleDecisions(nh3.nodes), 30, seed);
    for (const b of nh3.nodes.filter((x) => wrong.has(x.id))) {
      const p = advisorPick(nh3, b, seed)!;
      expect(p.right).toBe(false);
      expect(p.optionId).toBe(plausibleWrongOption(b)!.id);
      const opt = b.data.options!.find((o) => o.id === p.optionId)!;
      // Plausible: not the safety-critical option when a safe alternative exists.
      const safeAlternative = b.data.options!.some(
        (o) => !o.safetyCritical && o.id !== strongestOption(b)!.id,
      );
      if (safeAlternative) expect(opt.safetyCritical).toBeFalsy();
    }
  });

  it("new runs of a scenario with an Advisor carry their own seed", () => {
    const a = newRun(nh3, "u1");
    const b = newRun(nh3, "u1");
    expect(a.advisorSeed).toBeTruthy();
    expect(a.advisorSeed).not.toBe(b.advisorSeed);
    expect(newRun(pack("sc-8d-brackets"), "u1").advisorSeed).toBeUndefined();
  });
});
