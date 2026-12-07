import { describe, expect, it } from "vitest";
import { DEMO_PACKS } from "../demoPacks";
import {
  applyOption,
  decisionPoints,
  effectWeight,
  evaluateCondition,
  nextId,
  scoreRun,
  startBlock,
} from "../engine";
import { analyzeRoutes } from "../routeAnalysis";
import type { Block, DecisionOption, Run, Scenario } from "../types";

const pack = (id: string) =>
  structuredClone(DEMO_PACKS.find((p) => p.scenario.id === id)!.scenario);

const bestOf = (b: Block) =>
  (b.data.options ?? []).reduce((a, o) =>
    effectWeight(o.effects) > effectWeight(a.effects) ? o : a,
  );

/** Walks the scenario graph as the player does, choosing with `pick` at every decision. */
function play(s: Scenario, pick: (b: Block) => DecisionOption = bestOf): Run {
  let r: Run = {
    id: "r",
    scenarioId: s.id,
    learner: "",
    startedAt: "",
    kpis: { ...s.kpis },
    vars: {},
    moods: Object.fromEntries(s.cast.map((c) => [c.agentId, c.mood])),
    events: [],
    currentBlockId: null,
    status: "completed",
    review: "pending",
  };
  let id = startBlock(s)!.id as string | null;
  for (let guard = 0; id && guard < 500; guard++) {
    const b = s.nodes.find((n) => n.id === id)!;
    if (b.type === "end") return { ...r, outcome: b.data.outcome };
    if (b.type === "decision") {
      const o = pick(b);
      r = {
        ...r,
        ...applyOption(s, r, o),
        events: [
          ...r.events,
          {
            kind: "decision",
            blockId: b.id,
            optionId: o.id,
            label: o.label,
            effects: o.effects,
            ...(o.safetyCritical ? { safetyCritical: true } : {}),
            at: "",
          },
        ],
      };
      id = nextId(s, b.id, o.id);
    } else if (b.type === "condition")
      id = nextId(s, b.id, evaluateCondition(b, r, s));
    else id = nextId(s, b.id);
  }
  throw new Error("the walk did not reach an ending");
}

/** Best option everywhere, except the given option at the given blocks. */
const except =
  (choices: Record<string, string>) =>
  (b: Block): DecisionOption =>
    choices[b.id]
      ? b.data.options!.find((o) => o.id === choices[b.id])!
      : bestOf(b);

describe("decision points per block (round 6 task 5)", () => {
  const s = {
    nodes: [
      {
        id: "d1",
        type: "decision",
        position: { x: 0, y: 0 },
        data: {
          options: [
            { id: "a", label: "A", effects: { quality: 10 } },
            { id: "b", label: "B", effects: { safety: 2 } },
            { id: "c", label: "C", effects: { quality: -10 } },
          ],
        },
      },
      {
        id: "d2",
        type: "decision",
        position: { x: 0, y: 0 },
        data: {
          options: [
            { id: "a", label: "A", effects: { quality: 5 } },
            { id: "b", label: "B", effects: { morale: 5 } },
          ],
        },
      },
    ],
  } as unknown as Scenario;

  it("gives the best option 100, the worst 0 and scales the rest, safety counting double", () => {
    expect(decisionPoints(s, "d1", { quality: 10 })).toBe(100);
    expect(decisionPoints(s, "d1", { quality: -10 })).toBe(0);
    // Safety +2 weighs 4: 70% of the way from -10 to +10.
    expect(decisionPoints(s, "d1", { safety: 2 })).toBe(70);
  });

  it("gives full points when every option weighs the same, none for a block that is gone", () => {
    expect(decisionPoints(s, "d2", { morale: 5 })).toBe(100);
    expect(decisionPoints(s, "gone", { quality: 5 })).toBeNull();
  });

  it("does not depend on the order the options are shown in", () => {
    const flipped = structuredClone(s);
    flipped.nodes[0].data.options!.reverse();
    for (const o of s.nodes[0].data.options!)
      expect(decisionPoints(flipped, "d1", o.effects)).toBe(
        decisionPoints(s, "d1", o.effects),
      );
  });
});

describe("decision score on the demo data (round 6 task 5)", () => {
  it.each(DEMO_PACKS.map((p) => [p.scenario.id] as const))(
    "%s: the best option everywhere scores 100, and route analysis agrees",
    (id) => {
      const s = pack(id);
      const r = scoreRun(s, play(s));
      expect(r.decisionScore).toBe(100);
      expect(r.score).toBe(100);
      expect(r.safetyGate).toBe(false);
      expect(Math.max(...analyzeRoutes(s).endings.map((e) => e.max))).toBe(100);
    },
  );

  it("Lean: two clearly weak choices out of 7 score below 85", () => {
    const s = pack("sc-lean-smed");
    // The round 6 evidence: quality -8 at d6 and morale -8 at d5, best everywhere else.
    const run = play(s, except({ d6: "o2", d5: "o3" }));
    const decisions = run.events.filter((e) => e.kind === "decision");
    expect(decisions).toHaveLength(7);
    const r = scoreRun(s, run);
    // (5 × 100 + 7 + 44) / 7
    expect(r.decisionScore).toBe(79);
    expect(r.decisionScore).toBeLessThan(85);
    expect(r.verdict).not.toBe("Strong");
  });

  it("Lean: a safety-critical choice still caps the score at 45", () => {
    const s = pack("sc-lean-smed");
    const run = play(s, except({ d4: "o2" }));
    const r = scoreRun(s, run);
    expect(r.safetyGate).toBe(true);
    expect(r.decisionScore).toBeGreaterThan(45);
    expect(r.score).toBe(45);
    expect(r.verdict).toBe("Not yet competent");
  });

  it("the worst option everywhere scores 0", () => {
    const s = pack("sc-lean-smed");
    const worst = (b: Block) =>
      (b.data.options ?? []).reduce((a, o) =>
        effectWeight(o.effects) < effectWeight(a.effects) ? o : a,
      );
    expect(scoreRun(s, play(s, worst)).decisionScore).toBe(0);
  });

  it("a run without decisions falls back to the end KPIs and the ending", () => {
    const s = pack("sc-lean-smed");
    const run = { ...play(s), events: [], outcome: "fail" as const };
    const r = scoreRun(s, run);
    expect(r.decisionScore).toBeGreaterThan(0);
    expect(r.decisionScore).toBeLessThan(100);
  });

  it("route analysis scores a route without decisions the same way", () => {
    const s = pack("sc-lean-smed");
    const start = startBlock(s)!;
    const end = s.nodes.find((n) => n.type === "end")!;
    // Start leads straight to an ending: the only route takes no decision.
    s.edges = s.edges.map((e) =>
      e.source === start.id ? { ...e, target: end.id } : e,
    );
    const run = play(s);
    expect(run.events).toHaveLength(0);
    const e = analyzeRoutes(s).endings.find((x) => x.endId === end.id)!;
    expect(e.routes).toBe(1);
    expect([e.max, e.min]).toEqual([
      scoreRun(s, run).decisionScore,
      scoreRun(s, run).decisionScore,
    ]);
  });
});
