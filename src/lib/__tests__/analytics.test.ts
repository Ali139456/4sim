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

describe("KPI drop explanations (T9)", () => {
  it("names the decision that cost most production on the 8D best path", async () => {
    const { kpiDrops, dropSentence } = await import("../analytics");
    const s = scenario();
    const r = run(
      s,
      [
        { kind: "decision", blockId: "d1", optionId: "o1", label: "Stop all 4471-B shipments, put every suspect part on hold.", effects: { production: -10, quality: 15 }, at },
        { kind: "decision", blockId: "d7", optionId: "o1", label: "Scrap all P2 parts from weeks 41–43.", effects: { production: -10 }, at },
        { kind: "decision", blockId: "d6", optionId: "o1", label: "Correct the program", effects: { production: -5 }, at },
      ],
      { kpis: { ...s.kpis, production: 38, quality: 99 } },
    );
    const drops = kpiDrops(s, r);
    expect(drops.map((d) => d.kpi)).toEqual(["production"]);
    expect(drops[0].causes).toHaveLength(2);
    // English pass-through translator: fills {placeholders} like makeT("en").
    const en = (key: string, vars?: Record<string, string | number>) => key.replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? String(vars[k]) : m));
    const line = dropSentence(drops[0], "Production", en);
    expect(line).toMatch(/^Production fell by 32, mostly because you chose “Stop all 4471-B shipments”/);
    expect(line).toContain("First response (D0 / D3)");
    expect(line).toContain(" and “Scrap all P2 parts from weeks 41–43”");
    // A translator is applied to the whole sentence.
    const fi = (key: string, vars?: Record<string, string | number>) => (key.startsWith("{kpi}") ? `FI ${vars?.kpi} ${vars?.n}` : en(key, vars));
    expect(dropSentence(drops[0], "Tuotanto", fi)).toBe("FI Tuotanto 32");
  });
});
