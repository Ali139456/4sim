import { describe, expect, it } from "vitest";
import { commonMistakes, decisionShares, runAverages } from "../analytics";
import { at, run, scenario } from "./fixture";

const pick = (blockId: string, optionId: string, safetyCritical = false) => ({ kind: "decision" as const, blockId, optionId, label: optionId, effects: {}, safetyCritical, at });

describe("decision shares", () => {
  const s = scenario();
  const runs = [
    run(s, [pick("d1", "o1"), pick("d3", "o1")]),
    run(s, [pick("d1", "o2", true), pick("d3", "o1")]),
    run(s, [pick("d1", "o1")]),
    // passed d1 twice: only the last choice counts
    run(s, [pick("d1", "o2", true), pick("d1", "o3")]),
  ];
  const shares = decisionShares(runs, [s]);
  const d1 = shares.find((b) => b.blockId === "d1")!;

  it("counts each run once per block", () => {
    expect(d1.n).toBe(4);
    expect(d1.options.map((o) => o.count)).toEqual([2, 1, 1]);
    expect(d1.options.map((o) => o.pct)).toEqual([50, 25, 25]);
  });
  it("counts runs that chose a safety-critical option", () => {
    expect(d1.unsafe).toBe(1);
    expect(d1.options[1].safetyCritical).toBe(true);
  });
  it("skips blocks nobody reached", () => {
    expect(shares.find((b) => b.blockId === "d8")).toBeUndefined();
    expect(shares.find((b) => b.blockId === "d3")!.n).toBe(2);
  });
  it("common mistakes lists only blocks with unsafe choices", () => {
    expect(commonMistakes(shares).map((b) => b.blockId)).toEqual(["d1"]);
  });
});

describe("run averages", () => {
  it("averages gain, SUS and TLX over the runs that have them", () => {
    const s = scenario();
    const a = run(s, [], { surveys: { pre: { answers: [], score: 40, at }, post: { answers: [], score: 80, at }, sus: { answers: [], score: 70, at } } as never });
    const b = run(s, [], { surveys: { pre: { answers: [], score: 50, at }, post: { answers: [], score: 70, at } } as never });
    const avg = runAverages([a, b, run(s, [])]);
    expect(avg.gain).toBe(30);
    expect(avg.gainN).toBe(2);
    expect(avg.sus).toBe(70);
    expect(avg.tlx).toBeNull();
  });
});
