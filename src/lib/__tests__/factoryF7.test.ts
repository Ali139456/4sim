// Virtual factory F7: factory walk rules and the hazard hunt (marker matching, scoring, levels, the
// control answer and the score integration), spec §5.1, §5.2, §3.6, §8.1.
import { describe, expect, it } from "vitest";
import { currentMarks, foundSoFar, huntHazards, huntResultOf, matchMarks, maxMarks, remainingInZone, scoreHunt, walkReady, type Mark } from "../factory/hunt";
import { sampleFactory } from "../factory/sample";
import { sampleHuntScenario } from "../factory/sampleStory";
import { answerQuestion, CONTROL_QUESTION, huntScores, openAnswers, scoreRun } from "../engine";
import { huntRows } from "../../components/factory/HuntDebrief";
import type { Hotspot } from "../factory/types";
import type { Run, RunEvent } from "../types";

const f = sampleFactory;
const at = "2026-01-01T00:00:00.000Z";
const hunt = sampleHuntScenario.nodes.find((n) => n.id === "f-hunt")!;
const hazards = huntHazards(f, hunt.data, 1);
const mk = (id: string, x: number, y: number, hazardType?: Mark["hazardType"], extra: Partial<Mark> = {}): Mark => ({ id, x, y, zoneId: "z-machine", hazardType, ...extra });

describe("hazards in a hunt", () => {
  it("only hazards, in the step's zones and list, at the level, not fixed", () => {
    expect(hazards.map((h) => h.id).sort()).toEqual(["h-dust-filter", "h-pallet", "h-sample-noise", "h-sander", "h-saw-guard"]);
    expect(huntHazards(f, { ...hunt.data, hotspotIds: ["h-pallet", "d-extinguisher"] }, 1).map((h) => h.id)).toEqual(["h-pallet"]);
    expect(huntHazards(f, { ...hunt.data, zones: ["z-break"] }, 1)).toEqual([]);
    const lv: typeof f = { ...f, hotspots: f.hotspots.map((h) => (h.id === "h-pallet" ? { ...h, levels: [2, 3] } : h)) };
    expect(huntHazards(lv, hunt.data, 1).some((h) => h.id === "h-pallet")).toBe(false);
    expect(huntHazards(lv, hunt.data, 2).some((h) => h.id === "h-pallet")).toBe(true);
    const fixed: typeof f = {
      ...f,
      hotspots: f.hotspots.map((h) => (h.id === "h-saw-guard" ? { ...h, fixedWhen: { kind: "assetState", assetId: "a-saw", key: "guard", op: "==", value: "closed" } } : h)),
    };
    const ctx = (guard: string) => ({ state: (id: string) => (id === "a-saw" ? { guard } : f.assets.find((a) => a.id === id)?.state), vars: {} });
    expect(huntHazards(fixed, hunt.data, 1, ctx("raised")).some((h) => h.id === "h-saw-guard")).toBe(true);
    expect(huntHazards(fixed, hunt.data, 1, ctx("closed")).some((h) => h.id === "h-saw-guard")).toBe(false);
    expect(maxMarks(hunt.data, hazards.length)).toBe(8);
    expect(maxMarks({ ...hunt.data, maxMarks: 4 }, hazards.length)).toBe(4);
  });
});

describe("marker matching", () => {
  const two: Hotspot[] = [
    { id: "a", zoneId: "z", area: { x: 0, y: 0, r: 1 }, kind: "hazard", explanation: "" },
    { id: "b", zoneId: "z", area: { x: 1.5, y: 0, r: 1 }, kind: "hazard", explanation: "" },
  ];
  it("the nearest unmatched hazard within its radius; each hazard once", () => {
    const r = matchMarks([mk("m1", 0.9, 0), mk("m2", 0.8, 0), mk("m3", 0.7, 0)], two);
    // m1 is nearer to b (0.6) than to a (0.9); m2 then takes a; m3 has nothing left.
    expect(r.pairs.map((p) => `${p.mark.id}>${p.hazard.id}`)).toEqual(["m1>b", "m2>a"]);
    expect(r.falseAlarms.map((m) => m.id)).toEqual(["m3"]);
    expect(r.misses).toEqual([]);
  });
  it("outside every radius is a false alarm; the default radius is 1.2", () => {
    const h: Hotspot[] = [{ id: "c", zoneId: "z", area: { x: 0, y: 0, r: 0 }, kind: "hazard", explanation: "" }];
    expect(matchMarks([mk("m", 1.1, 0)], h).pairs).toHaveLength(1);
    expect(matchMarks([mk("m", 1.3, 0)], h).falseAlarms).toHaveLength(1);
  });
});

describe("hunt score", () => {
  // Test 2 of the spec: 4 hits, 1 false alarm.
  const marks = [
    mk("m1", 3, 2.1, "noise"),
    mk("m2", 2.75, 6.8, "machine_guarding"),
    mk("m3", 8.5, 1.5, "other"),
    mk("m4", 7.1, 6.9),
    mk("m5", 7.0, 4.4, "slip_trip"),
  ];
  const r = scoreHunt(marks, hazards);
  it("4 hits and 1 false alarm: 100 × (0.7 · 0.8 + 0.3 · 0.8) + 2 right kinds × 5 = 90", () => {
    expect(r.hits.map((h) => h.hotspotId)).toEqual(["h-sample-noise", "h-saw-guard", "h-dust-filter", "h-pallet"]);
    expect(r.falseAlarms).toEqual(["m5"]);
    expect(r.misses).toEqual(["h-sander"]);
    expect([r.recall, r.precision]).toEqual([0.8, 0.8]);
    expect(r.score).toBe(90);
    expect(r.passed).toBe(true);
    expect(r.criticalMissed).toEqual([]);
  });
  it("misses a critical hazard; a risk rating within ±1 adds 5 per hit; capped at 100", () => {
    const s = scoreHunt([mk("m1", 3, 2.1, "noise", { likelihood: 5, severity: 2 })], hazards, { askRisk: true });
    expect(s.criticalMissed).toEqual(["h-saw-guard"]);
    // recall 0.2, precision 1 → 44, + type 5 + risk 5 (author 4 × 3, learner 5 × 2).
    expect(s.score).toBe(54);
    expect(s.passed).toBe(false);
    const all = hazards.map((h, i) => mk(`x${i}`, h.area.x, h.area.y, h.hazardType, { likelihood: h.likelihood, severity: h.severity }));
    expect(scoreHunt(all, hazards, { askRisk: true }).score).toBe(100);
    expect(scoreHunt([], hazards).score).toBe(0);
    expect(scoreHunt([], []).score).toBe(100);
  });
  it("level helpers give counts only", () => {
    expect(remainingInZone(marks, hazards, "z-machine")).toBe(1);
    expect(remainingInZone([], hazards, "z-break")).toBe(0);
    expect(foundSoFar(marks, hazards)).toBe(4);
  });
  it("debrief rows: hazards found, missed, then false alarms, numbered", () => {
    expect(huntRows(r).map((x) => `${x.n}${x.kind}`)).toEqual(["1hit", "2hit", "3hit", "4hit", "5miss", "6false"]);
  });
});

describe("marks in the run log", () => {
  it("replays mark, move/edit and unmark per hunt", () => {
    const ev: RunEvent[] = [
      { kind: "factory_mark", blockId: "f-hunt", markId: "a", x: 1, y: 1, zoneId: "z-machine", at },
      { kind: "factory_mark", blockId: "f-hunt", markId: "b", x: 2, y: 2, zoneId: "z-machine", at },
      { kind: "factory_mark", blockId: "other", markId: "c", x: 2, y: 2, zoneId: "z-machine", at },
      { kind: "factory_mark", blockId: "f-hunt", markId: "a", x: 5, y: 5, zoneId: "z-machine", hazardType: "dust", at },
      { kind: "factory_unmark", blockId: "f-hunt", markId: "b", at },
    ];
    expect(currentMarks(ev, "f-hunt")).toEqual([{ id: "a", x: 5, y: 5, zoneId: "z-machine", hazardType: "dust", likelihood: undefined, severity: undefined }]);
  });
});

describe("walk rules", () => {
  it("any time, after N things, after chosen zones", () => {
    const v = { zoneIds: ["z-corridor", "z-machine"], assetIds: ["a-planer"] };
    expect(walkReady({}, v)).toEqual({ ok: true });
    expect(walkReady({ walkRule: "inspections", minInspections: 3 }, v)).toEqual({ ok: false, inspections: 2 });
    expect(walkReady({ minInspections: 1 }, v)).toEqual({ ok: true });
    expect(walkReady({ walkRule: "zones", requiredZones: ["z-machine", "z-break"] }, v)).toEqual({ ok: false, zones: ["z-break"] });
    expect(walkReady({ walkRule: "zones", requiredZones: ["z-machine"] }, v)).toEqual({ ok: true });
  });
});

describe("score integration", () => {
  const base: Run = {
    id: "r1",
    scenarioId: sampleHuntScenario.id,
    learner: "L",
    startedAt: at,
    kpis: sampleHuntScenario.kpis,
    events: [],
    currentBlockId: null,
    status: "completed",
    outcome: "success",
  } as unknown as Run;
  const result = scoreHunt([mk("m1", 3, 2.1, "noise")], hazards);
  const done: RunEvent = { kind: "factory_hunt_done", blockId: "f-hunt", result, at };
  it("a hunt counts as an assessed item in the 40% part; the trainer can override it", () => {
    const plain = scoreRun(sampleHuntScenario, base);
    const r = { ...base, events: [done] };
    const s = scoreRun(sampleHuntScenario, r);
    expect(s.answerScore).toBe(result.score);
    expect(s.score).toBe(Math.round(plain.decisionScore * 0.6 + result.score * 0.4));
    expect(s.ungraded).toBe(0);
    expect(huntResultOf(r.events, "f-hunt")?.score).toBe(result.score);
    const o = { ...r, assessment: { hunts: { "f-hunt": { score: 80, reason: "Marked next to the hazard" } } } };
    expect(scoreRun(sampleHuntScenario, o).answerScore).toBe(80);
    expect(huntScores(o)[0]).toMatchObject({ points: 80, by: "trainer" });
  });
  it("missing a hazard that caps the score caps it at 45", () => {
    const capped = { ...result, capsMissed: ["h-saw-guard"] };
    const r = { ...base, events: [{ ...done, result: capped } as RunEvent] };
    expect(scoreRun(sampleHuntScenario, r).score).toBeLessThanOrEqual(45);
  });
  it("the control answer is an open answer with the hunt's question", () => {
    const r = { ...base, events: [{ kind: "learner", blockId: "f-hunt", text: "Fit a guard interlock.", at } as RunEvent, done] };
    const a = openAnswers(sampleHuntScenario, r);
    expect(a).toHaveLength(1);
    expect(answerQuestion(a[0].block)).toBe(CONTROL_QUESTION);
    expect(scoreRun(sampleHuntScenario, r).ungraded).toBe(1);
  });
});
