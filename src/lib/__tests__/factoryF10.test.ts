// Virtual factory F10: the seed factories fac-joinery and fac-print, the Health scenario's factory
// steps and the new printing-company walk sc-print-walk (spec §9.1, §9.5).
import { describe, expect, it } from "vitest";
import { DEMO_PACKS, mergeDemoPacks } from "../demoPacks";
import { validateScenario } from "../engine";
import { scenarioIssues } from "../routeAnalysis";
import { assetFootprint } from "../factory/plant";
import { huntHazards, scoreHunt, type Mark } from "../factory/hunt";
import { assetStates } from "../factory/runtime";
import { factoryBytes, factoryWarnings, validateFactory } from "../factory/schema";
import { mergeSeedFactories, seedFactories, seedFactoryState } from "../factory/seed";
import { joineryFactory } from "../factory/seeds/joinery";
import { printFactory } from "../factory/seeds/print";
import type { Factory, Zone } from "../factory/types";
import type { Run, RunEvent, Scenario } from "../types";

const pack = (id: string) => DEMO_PACKS.find((p) => p.scenario.id === id)!;
const health = pack("sc-health-joinery").scenario;
const print = pack("sc-print-walk").scenario;
const CASES: [string, Factory, Scenario][] = [
  ["fac-joinery", joineryFactory, health],
  ["fac-print", printFactory, print],
];
const inside = (z: Zone, x: number, y: number) => x >= z.rect.x && x <= z.rect.x + z.rect.w && y >= z.rect.y && y <= z.rect.y + z.rect.h;

describe.each(CASES)("%s", (_, f, s) => {
  it("passes the schema, has no warnings and stays under 60 KB", () => {
    const r = validateFactory(f);
    expect(r.ok ? [] : r.errors).toEqual([]);
    expect(factoryWarnings(f)).toEqual([]);
    expect(factoryBytes(f)).toBeLessThan(60_000);
  });

  it("every asset is in its zone and inside the grid; nothing overlaps", () => {
    for (const a of f.assets) {
      const z = f.zones.find((x) => x.id === a.zoneId)!;
      const fp = assetFootprint(a);
      expect(inside(z, a.x, a.y) && inside(z, a.x + fp.w, a.y + fp.h), `${a.id} in ${z.id}`).toBe(true);
      expect(a.x + fp.w <= f.grid.w && a.y + fp.h <= f.grid.h).toBe(true);
    }
    for (const [i, a] of f.assets.entries())
      for (const b of f.assets.slice(i + 1)) {
        const fa = assetFootprint(a);
        const fb = assetFootprint(b);
        const overlap = a.x < b.x + fb.w && b.x < a.x + fa.w && a.y < b.y + fb.h && b.y < a.y + fa.h;
        expect(overlap, `${a.id} overlaps ${b.id}`).toBe(false);
      }
  });

  it("people are cast members standing in their zone", () => {
    const cast = new Set(s.cast.map((c) => c.agentId));
    for (const p of f.people) {
      expect(cast.has(p.agentId), p.agentId).toBe(true);
      expect(inside(f.zones.find((z) => z.id === p.zoneId)!, p.x, p.y), p.agentId).toBe(true);
    }
  });

  it("hotspots: explanations, inside their zones, neutral observations", () => {
    for (const h of f.hotspots) {
      expect(h.explanation.length, h.id).toBeGreaterThan(20);
      expect(inside(f.zones.find((z) => z.id === h.zoneId)!, h.area.x, h.area.y), h.id).toBe(true);
    }
    expect(f.hotspots.filter((h) => h.kind === "hazard")).toHaveLength(6);
    expect(f.hotspots.filter((h) => h.kind === "distractor")).toHaveLength(3);
    expect(f.hotspots.filter((h) => h.critical).length).toBeGreaterThanOrEqual(2);
    for (const a of f.assets) expect(a.observation, a.id).not.toMatch(/hazard|unsafe|violation|danger/i);
    for (const z of f.zones) expect(z.description, z.id).not.toMatch(/hazard|unsafe|violation|danger/i);
  });

  it("marking every hazard scores 100; the scenario pins version 1 and has no errors", () => {
    const hz = huntHazards(f, {}, 1);
    expect(hz).toHaveLength(6);
    const marks: Mark[] = hz.map((h, i) => ({ id: `m${i}`, x: h.area.x, y: h.area.y, zoneId: h.zoneId, hazardType: h.hazardType }));
    expect(scoreHunt(marks, hz).score).toBe(100);
    expect(s.factory).toEqual({ enabled: true, factoryId: f.id, factoryVersion: 1 });
    expect(validateScenario(s).filter((i) => i.level === "error")).toEqual([]);
    expect(scenarioIssues(s).filter((i) => i.level === "error")).toEqual([]);
    const steps = s.nodes.filter((n) => n.type === "factory").map((n) => n.data.step);
    expect(steps).toEqual(["walk", "hunt"]);
  });
});

describe("seed state and existing browsers", () => {
  it("both seeds ship as published version 1", () => {
    expect(seedFactories.map((f) => f.id)).toEqual(["fac-joinery", "fac-print"]);
    const st = seedFactoryState();
    for (const f of st.factories) expect(st.factoryVersions[f.id][1]).toBeTruthy();
  });

  it("a browser with no seeds gets them; a second merge changes nothing", () => {
    const once = mergeSeedFactories({ factories: [], factoryVersions: {} });
    expect(once.factories.map((f) => f.id)).toEqual(["fac-joinery", "fac-print"]);
    expect(mergeSeedFactories(once)).toEqual(once);
  });

  it("an older stored Health copy is replaced by the one with factory steps", () => {
    const old = { ...health, nodes: health.nodes.filter((n) => n.type !== "factory"), demoRev: 2 };
    const out = mergeDemoPacks({ scenarios: [old], agents: [], knowledge: [] });
    expect(out.scenarios.find((x) => x.id === health.id)?.nodes.some((n) => n.id === "fj-hunt")).toBe(true);
    expect(out.scenarios.some((x) => x.id === "sc-print-walk")).toBe(true);
  });
});

describe("Health wiring (§9.1)", () => {
  const next = (id: string) => health.edges.filter((e) => e.source === id).map((e) => e.target);
  it("a walk after m1 and a hunt before q1 with pass mark 60", () => {
    expect(next("m1")).toEqual(["fj-walk"]);
    expect(next("fj-walk")).toEqual(["a1"]);
    expect([...new Set(next("d4"))]).toEqual(["fj-hunt"]);
    expect(next("fj-hunt")).toEqual(["q1"]);
    expect(health.nodes.find((n) => n.id === "fj-hunt")?.data.passMark).toBe(60);
  });

  it("good choices fix the lifter, the filter and the knives before the hunt", () => {
    const ev = (blockId: string, optionId: string) => ({ kind: "decision", blockId, optionId, at: "" }) as unknown as RunEvent;
    const run = { events: [ev("d1", "o1"), ev("d2", "o1"), ev("d3", "o1"), ev("d4", "o1")] } as Pick<Run, "events">;
    const st = assetStates(joineryFactory, health, run);
    expect(st["aj-lifter"].working).toBe(true);
    expect(st["aj-dust"].filterMonths).toBe(0);
    const ctx = { state: (id: string) => st[id], vars: { raimo_talk: 1 } };
    const left = huntHazards(joineryFactory, {}, 1, ctx).map((h) => h.id);
    expect(left).toEqual(["hj-beam", "hj-door"]);
  });
});

describe("Print walk (§9.5)", () => {
  it("3 characters, 5 test items with explanations, 2 reflections, 3 levels", () => {
    expect(print.cast).toHaveLength(3);
    expect(print.testItems).toHaveLength(5);
    for (const t of print.testItems ?? []) expect(t.explanation).toBeTruthy();
    expect(print.reflection).toHaveLength(2);
    expect(print.levels).toHaveLength(3);
    expect(print.category).toBe("Safety");
  });

  it("the falling roll is an event that only fires when the run starts unchecked", () => {
    const ev = print.events?.find((e) => e.id === "ev-pw-roll");
    expect(ev?.trigger).toEqual({ kind: "var", varKey: "run_unchecked", op: "==", value: 1 });
    const run = print.nodes.find((n) => n.id === "d-run")!;
    expect(run.data.options?.find((o) => o.id === "o1")?.sets).toEqual([{ key: "run_unchecked", op: "set", value: 1 }]);
    expect(run.data.options?.find((o) => o.id === "o2")?.sets).toBeUndefined();
  });

  it("fixing by the hierarchy removes the hazards it addresses", () => {
    const ev = (blockId: string, optionId: string) => ({ kind: "decision", blockId, optionId, at: "" }) as unknown as RunEvent;
    const st = assetStates(printFactory, print, { events: [ev("d-guard", "o1"), ev("d-fix", "o1")] });
    const left = huntHazards(printFactory, {}, 1, { state: (id: string) => st[id], vars: {} }).map((h) => h.id);
    expect(left).toEqual(["hp-aisle"]);
  });
});
