import { describe, expect, it } from "vitest";
import {
  DEMO_PACKS,
  DEMO_REV,
  DEMO_SCENARIO_IDS,
  mergeDemoPacks,
} from "../demoPacks";
import { seedAgents, seedKnowledge, seedScenarios } from "../seed";
import { validateScenario } from "../engine";
import type { Scenario } from "../types";

const IDS = [
  "sc-health-joinery",
  "sc-nh3-leak",
  "sc-8d-brackets",
  "sc-lean-smed",
  "sc-print-walk",
];

describe("permanent demo simulations", () => {
  it("ships the five packs in the seed data with unique IDs", () => {
    expect(DEMO_SCENARIO_IDS).toEqual(IDS);
    for (const id of IDS)
      expect(seedScenarios.some((s) => s.id === id)).toBe(true);
    for (const list of [seedScenarios, seedAgents, seedKnowledge]) {
      const ids = list.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
    expect(DEMO_PACKS.flatMap((p) => p.agents)).toHaveLength(23);
    expect(DEMO_PACKS.flatMap((p) => p.knowledge)).toHaveLength(21);
  });

  it.each(DEMO_PACKS.map((p) => [p.scenario.id, p] as const))(
    "%s is a ready, published v1",
    (_, p) => {
      const s = p.scenario;
      expect(s.status).toBe("published");
      expect(s.version).toBe(1);
      expect(validateScenario(s).filter((i) => i.level === "error")).toEqual(
        [],
      );
      expect(s.cast).toHaveLength(s.id === "sc-print-walk" ? 3 : 5);
      for (const c of s.cast)
        expect(p.agents.some((a) => a.id === c.agentId)).toBe(true);
      const docs = new Set(seedKnowledge.map((k) => k.id));
      for (const a of p.agents)
        for (const k of a.knowledgeIds ?? []) expect(docs.has(k)).toBe(true);
      for (const c of s.cast)
        for (const k of c.knowledgeIds ?? []) expect(docs.has(k)).toBe(true);
      for (const f of s.factors) expect(f).toMatch(/^[A-Z]-\d{2}$/);
      for (const e of s.events ?? []) expect(e.text).toBeTruthy();
      for (const t of s.testItems ?? []) expect(t.explanation).toBeTruthy();
      expect(s.levels?.length).toBeGreaterThan(0);
      expect(s.reflection).toBeTruthy();
      expect(s.indicators?.length).toBeGreaterThan(0);
    },
  );

  it("keeps the Health category and the hidden control plan", () => {
    expect(
      seedScenarios.find((s) => s.id === "sc-health-joinery")?.category,
    ).toBe("Health");
    expect(seedKnowledge.find((k) => k.id === "kb-8d-cp")?.learnerVisible).toBe(
      false,
    );
    expect(
      DEMO_PACKS.find((p) => p.scenario.id === "sc-lean-smed")?.scenario
        .advisor,
    ).toBeTruthy();
  });

  it("replaces older stored copies, keeps the team's edits and everything else", () => {
    const pack = DEMO_PACKS.find((p) => p.scenario.id === "sc-nh3-leak")!;
    const old = {
      ...pack.scenario,
      title: "old test copy",
      demoRev: undefined,
    } as Scenario;
    const edited = { ...DEMO_PACKS[2].scenario, title: "edited by the team" };
    const mine = { ...seedScenarios[0], id: "sc-mine", title: "Mine" };
    const oldAgent = { ...pack.agents[0], name: "Old name" };
    const out = mergeDemoPacks({
      scenarios: [old, edited, mine],
      agents: [oldAgent],
      knowledge: [],
    });
    expect(out.scenarios.find((s) => s.id === "sc-nh3-leak")?.title).toBe(
      pack.scenario.title,
    );
    expect(out.scenarios.find((s) => s.id === "sc-nh3-leak")?.demoRev).toBe(
      DEMO_REV,
    );
    expect(out.scenarios.find((s) => s.id === "sc-8d-brackets")?.title).toBe(
      "edited by the team",
    );
    expect(out.scenarios.find((s) => s.id === "sc-mine")).toBe(mine);
    expect(out.scenarios.map((s) => s.id)).toEqual(expect.arrayContaining(IDS));
    expect(out.agents.find((a) => a.id === pack.agents[0].id)?.name).toBe(
      pack.agents[0].name,
    );
    expect(out.knowledge).toHaveLength(21);
    // Nothing to do: same object back.
    expect(mergeDemoPacks(out)).toBe(out);
  });
});

describe("round 6 demo data", () => {
  it("success endings of Ammonia and 8D need safety of at least 50", async () => {
    const { analyzeRoutes } = await import("../routeAnalysis");
    for (const id of ["sc-nh3-leak", "sc-8d-brackets"]) {
      const s = DEMO_PACKS.find((p) => p.scenario.id === id)!.scenario;
      const ends = new Map(
        s.nodes.filter((n) => n.type === "end").map((n) => [n.id, n]),
      );
      for (const e of analyzeRoutes(s).endings)
        if (
          (ends.get(e.endId)?.data as { outcome?: string }).outcome ===
          "success"
        )
          expect(e.low.safety).toBeGreaterThanOrEqual(50);
    }
  });

  it("Health success is reached by about 700 routes", async () => {
    const { analyzeRoutes } = await import("../routeAnalysis");
    const s = DEMO_PACKS.find(
      (p) => p.scenario.id === "sc-health-joinery",
    )!.scenario;
    const win = analyzeRoutes(s).endings[0];
    expect(win.routes).toBeGreaterThan(600);
    expect(win.routes).toBeLessThan(800);
  });

  it("a stored round 5 copy is replaced by the round 6 version", () => {
    const pack = DEMO_PACKS.find((p) => p.scenario.id === "sc-nh3-leak")!;
    const old = { ...pack.scenario, demoRev: 1, title: "round 5 copy" };
    const out = mergeDemoPacks({ scenarios: [old], agents: [], knowledge: [] });
    expect(out.scenarios[0].title).toBe(pack.scenario.title);
    expect(out.scenarios[0].demoRev).toBe(DEMO_REV);
    expect(DEMO_REV).toBe(3);
  });
});
