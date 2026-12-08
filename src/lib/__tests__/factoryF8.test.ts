// Virtual factory F8: events on the plant, factory conditions and indicators, hunt adaptation, and
// the factory data in the run log, CSV/JSON exports, codebook and xAPI (spec §3.5, §5.6, §8).
import { describe, expect, it } from "vitest";
import { evaluateCondition, describeCondition, indicatorMet, describeIndicator, validateScenario } from "../engine";
import { ruleMet } from "../adapt";
import { codebook, factoryColumns, runRecords, runLogRows, xapiStatements } from "../researchExport";
import { sampleFactory } from "../factory/sample";
import { sampleHuntScenario } from "../factory/sampleStory";
import { huntHazards, scoreHunt, type Mark } from "../factory/hunt";
import type { Block, Indicator, Run, RunEvent, Scenario } from "../types";

const at = "2026-01-01T00:00:00.000Z";
const later = "2026-01-01T00:10:00.000Z";
const hunt = sampleHuntScenario.nodes.find((n) => n.id === "f-hunt")!;
const hazards = huntHazards(sampleFactory, hunt.data, 1);
const mk = (id: string, x: number, y: number): Mark => ({ id, x, y, zoneId: "z-machine" });
// 2 found (noise, saw guard: critical) and 1 false alarm; 3 missed.
const result = scoreHunt([mk("m1", 3, 2.1), mk("m2", 2.75, 6.8), mk("m3", 7.0, 4.4)], hazards);
const resultNoSaw = scoreHunt([mk("m1", 3, 2.1)], hazards);

const scenario: Scenario = {
  ...sampleHuntScenario,
  nodes: [
    ...sampleHuntScenario.nodes,
    {
      id: "d-guard",
      type: "decision",
      position: { x: 0, y: 0 },
      data: { title: "The saw", options: [{ id: "o-fix", label: "Lower the guard", effects: {}, factorySet: [{ assetId: "a-saw", state: { guard: "closed" } }] }] },
    },
  ],
  events: [
    { id: "ev-alarm", title: "Filter alarm", trigger: { kind: "minutes", value: 0 }, factoryTarget: { assetId: "a-dust" }, factorySet: [{ assetId: "a-dust", state: { alarm: true } }] },
  ],
};
const baseRun = (events: RunEvent[]): Run =>
  ({
    id: "r1",
    scenarioId: scenario.id,
    learner: "L",
    startedAt: at,
    finishedAt: later,
    kpis: scenario.kpis,
    events,
    currentBlockId: null,
    status: "completed",
    outcome: "success",
    review: "pending",
    factoryId: sampleFactory.id,
    factoryVersion: 1,
  }) as unknown as Run;
const cond = (data: Block["data"]): Block => ({ id: "c", type: "condition", position: { x: 0, y: 0 }, data: { title: "Check", ...data } });

const walkEvents: RunEvent[] = [
  { kind: "factory_enter", blockId: "f-hunt", zoneId: "z-corridor", at },
  { kind: "factory_move", from: "z-corridor", to: "z-machine", seconds: 6, at },
  { kind: "factory_inspect", assetId: "a-dust", zoneId: "z-machine", at },
  { kind: "factory_hunt_done", blockId: "f-hunt", result, at },
  { kind: "narration", blockId: "m-after", text: "After", at },
];

describe("check blocks: hunt results and machine state", () => {
  const run = baseRun(walkEvents);
  it("hazards found, critical missed, recall", () => {
    expect(evaluateCondition(cond({ subject: "hunt", huntMetric: "found", op: ">=", value: 2 }), run, scenario)).toBe("yes");
    expect(evaluateCondition(cond({ subject: "hunt", huntMetric: "found", op: ">=", value: 3 }), run, scenario)).toBe("no");
    expect(evaluateCondition(cond({ subject: "hunt", huntMetric: "criticalMissed", op: "==", value: 0 }), run, scenario)).toBe("yes");
    expect(evaluateCondition(cond({ subject: "hunt", huntMetric: "recall", op: "<", value: 50 }), run, scenario)).toBe("yes");
    expect(evaluateCondition(cond({ subject: "hunt", huntBlock: "other", huntMetric: "found", op: ">=", value: 0 }), run, scenario)).toBe("no");
    // No hunt yet: NO.
    expect(evaluateCondition(cond({ subject: "hunt", huntMetric: "found", op: ">=", value: 0 }), baseRun([]), scenario)).toBe("no");
    const missed = baseRun([{ kind: "factory_hunt_done", blockId: "f-hunt", result: resultNoSaw, at }]);
    expect(evaluateCondition(cond({ subject: "hunt", huntMetric: "criticalMissed", op: "==", value: 0 }), missed, scenario)).toBe("no");
    expect(describeCondition(cond({ subject: "hunt", huntMetric: "criticalMissed", op: "==", value: 0 }), scenario)).toBe("Critical hazards missed = 0");
  });
  it("a machine's state now: start state, then factory.set from choices and events", () => {
    const c = cond({ subject: "asset", assetId: "a-saw", stateKey: "guard", op: "==", stateValue: "closed" });
    expect(evaluateCondition(c, baseRun([]), scenario, sampleFactory)).toBe("no");
    const chose = baseRun([{ kind: "decision", blockId: "d-guard", optionId: "o-fix", label: "Lower the guard", effects: {}, at }]);
    expect(evaluateCondition(c, chose, scenario, sampleFactory)).toBe("yes");
    // Without the factory the check is NO.
    expect(evaluateCondition(c, chose, scenario)).toBe("no");
    // Numbers compare as numbers.
    const kpa = cond({ subject: "asset", assetId: "a-dust", stateKey: "dpKpa", op: ">=", stateValue: "2" });
    expect(evaluateCondition(kpa, baseRun([]), scenario, sampleFactory)).toBe("yes");
    const fired = baseRun([{ kind: "event", eventId: "ev-alarm", title: "Filter alarm", at } as RunEvent]);
    expect(evaluateCondition(cond({ subject: "asset", assetId: "a-dust", stateKey: "alarm", op: "==", stateValue: "true" }), fired, scenario, sampleFactory)).toBe("yes");
  });
  it("the builder flags broken factory checks", () => {
    const bad: Scenario = {
      ...scenario,
      nodes: [...scenario.nodes, cond({ title: "Broken", subject: "asset" }), { ...cond({ title: "Old hunt", subject: "hunt", huntBlock: "gone" }), id: "c2" }],
    };
    const texts = validateScenario(bad).map((i) => i.text);
    expect(texts).toContain('"Broken" checks a machine, but no machine or state is chosen.');
    expect(texts).toContain('"Old hunt" checks a hazard hunt that no longer exists.');
    const off = validateScenario({ ...bad, factory: undefined }).map((i) => i.text);
    expect(off.some((t) => t.includes("has no factory turned on"))).toBe(true);
  });
});

describe("behaviour indicators", () => {
  const run = baseRun(walkEvents);
  const ind = (rule: Indicator["rule"]): Indicator => ({ id: "i", label: "", rule });
  it("visited a zone and looked at a machine, before a block", () => {
    expect(indicatorMet(ind({ kind: "visited_zone", zoneId: "z-machine" }), run)).toBe(true);
    expect(indicatorMet(ind({ kind: "visited_zone", zoneId: "z-break" }), run)).toBe(false);
    expect(indicatorMet(ind({ kind: "visited_zone", zoneId: "z-machine", beforeBlock: "m-after" }), run)).toBe(true);
    const late = baseRun([{ kind: "narration", blockId: "m-after", text: "x", at }, ...walkEvents.slice(0, 3)]);
    expect(indicatorMet(ind({ kind: "inspected_asset", assetId: "a-dust", beforeBlock: "m-after" }), late)).toBe(false);
    expect(indicatorMet(ind({ kind: "inspected_asset", assetId: "a-dust" }), late)).toBe(true);
  });
  it("found a hazard; missed no critical hazard", () => {
    expect(indicatorMet(ind({ kind: "found_hazard", hotspotId: "h-saw-guard" }), run)).toBe(true);
    expect(indicatorMet(ind({ kind: "found_hazard", hotspotId: "h-sander" }), run)).toBe(false);
    expect(indicatorMet(ind({ kind: "no_critical_missed" }), run)).toBe(true);
    expect(indicatorMet(ind({ kind: "no_critical_missed" }), baseRun([]))).toBe(false);
    // The latest result of a hunt counts.
    const redo = baseRun([...walkEvents, { kind: "factory_hunt_done", blockId: "f-hunt", result: resultNoSaw, at }]);
    expect(indicatorMet(ind({ kind: "no_critical_missed" }), redo)).toBe(false);
    const names = (id: string) => ({ "z-machine": "Machine room", "a-dust": "Dust extraction unit" })[id] ?? id;
    expect(describeIndicator(ind({ kind: "visited_zone", zoneId: "z-machine", beforeBlock: "m-after" }), scenario, undefined, undefined, names)).toBe(
      'Visited Machine room before "Report"',
    );
    expect(describeIndicator(ind({ kind: "inspected_asset", assetId: "a-dust" }), scenario, undefined, undefined, names)).toBe("Looked at Dust extraction unit");
  });
  it("adaptation: hazards found in a hunt below a share", () => {
    const rule = { id: "a", when: "hunt_recall_below" as const, value: 50, then: "more_support" as const };
    expect(ruleMet(rule, scenario, baseRun(walkEvents))).toBe(true);
    expect(ruleMet({ ...rule, value: 30 }, scenario, baseRun(walkEvents))).toBe(false);
    expect(ruleMet(rule, scenario, baseRun([]))).toBe(false);
  });
});

describe("exports", () => {
  const events: RunEvent[] = [
    ...walkEvents,
    { kind: "factory_step_done", blockId: "f-hunt", step: "hunt", zones: ["z-corridor", "z-machine"], inspected: ["a-dust"], seconds: 95, at },
    { kind: "decision", blockId: "d-guard", optionId: "o-fix", label: "Lower the guard", effects: {}, at },
    { kind: "factory_set", source: "option", ref: "o-fix", sets: [{ assetId: "a-saw", state: { guard: "closed" } }], at },
  ];
  const run = baseRun(events);
  const opts = { research: true, who: () => "P-001" };
  it("run columns: factory, time, moves, hunt recall/precision and critical missed", () => {
    expect(factoryColumns(run)).toEqual({
      factory_id: sampleFactory.id,
      factory_version: 1,
      factory_time_s: 95,
      n_zone_moves: 1,
      n_inspections: 1,
      n_hunts: 1,
      hunt_score: result.score,
      hunt_recall: 0.4,
      hunt_precision: 0.67,
      hunt_hazards_found: 2,
      hunt_false_alarms: 1,
      hunt_critical_missed: "",
    });
    expect(factoryColumns(baseRun([])).hunt_recall).toBe("");
    const rec = runRecords([run], [scenario], opts)[0] as Record<string, unknown>;
    expect(rec.hunt_recall).toBe(0.4);
  });
  it("every run and event column is in the codebook", () => {
    const cb = codebook();
    const rec = runRecords([run], [scenario], opts)[0];
    const runNames = new Set(cb.runs.map((v) => v.name));
    for (const k of Object.keys(factoryColumns(run))) expect(runNames.has(k), k).toBe(true);
    for (const k of Object.keys(rec).filter((k) => k.startsWith("hunt_") || k.startsWith("factory_"))) expect(runNames.has(k), k).toBe(true);
    const log = runLogRows([run], [scenario], opts);
    const evNames = new Set(cb.events.map((v) => v.name));
    for (const k of ["zone_id", "asset_id", "hazard_ids"]) {
      expect(evNames.has(k), k).toBe(true);
      expect(k in log[0]).toBe(true);
    }
    const move = log.find((r) => r.kind === "factory_move")!;
    expect(move.zone_id).toBe("z-machine");
    const set = log.find((r) => r.kind === "factory_set")!;
    expect(set.asset_id).toBe("a-saw");
    expect(set.text).toBe('a-saw {"guard":"closed"}');
    expect(log.find((r) => r.kind === "factory_hunt_done")!.hazard_ids).toBe("h-sample-noise h-saw-guard");
    expect(cb.events.find((v) => v.name === "kind")!.values).toContain("factory_set");
  });
  it("xAPI: experienced zones, interacted with assets, answered hunts with score and match result", () => {
    const st = xapiStatements([run], [scenario], opts, "https://x.test") as Array<{
      verb: { display: { en: string } };
      object: { id: string };
      context: { extensions: Record<string, unknown> };
      result?: { score?: { raw: number }; success?: boolean; extensions?: Record<string, unknown> };
    }>;
    const verbs = st.map((s) => s.verb.display.en);
    expect(verbs.filter((v) => v === "experienced")).toHaveLength(2);
    const inspect = st.find((s) => s.object.id.endsWith("/factory/asset/a-dust"))!;
    expect(inspect.verb.display.en).toBe("interacted");
    expect(inspect.result?.extensions?.["https://x.test/xapi/zone-id"]).toBe("z-machine");
    const ans = st.find((s) => s.verb.display.en === "answered")!;
    expect(ans.result?.score?.raw).toBe(result.score);
    expect(ans.result?.extensions?.["https://x.test/xapi/recall"]).toBe(0.4);
    expect(ans.result?.extensions?.["https://x.test/xapi/hazard-missed"]).toEqual(result.misses);
    expect(st[0].context.extensions["https://x.test/xapi/factory-id"]).toBe(sampleFactory.id);
    expect(st[0].context.extensions["https://x.test/xapi/factory-version"]).toBe(1);
  });
});
