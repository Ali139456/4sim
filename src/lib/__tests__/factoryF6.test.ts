// Virtual factory F6: the factory step block, its run-log events and summary, the sample walk import
// file, and the player's phrases (spec §3.1, §5.1, §8).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { currentZone, stepSummary } from "../factory/runtime";
import { clampLabel } from "../factory/plant";
import { sampleFactory } from "../factory/sample";
import { sampleWalkBundle, sampleWalkScenario } from "../factory/sampleStory";
import { parseBundle, planImport } from "../scenarioIo";
import { validateScenario } from "../engine";
import { lastStoryEvent } from "../../components/factory/PlayFactory";
import { factory as phrases } from "../i18n-phrases/factory";
import type { RunEvent } from "../types";

const f = sampleFactory;
const at = "2026-01-01T00:00:00.000Z";

describe("current zone", () => {
  it("uses the run's zone while the factory has it, else the first zone", () => {
    expect(currentZone(f, { factoryZone: "z-break" })).toBe("z-break");
    expect(currentZone(f, { factoryZone: "gone" })).toBe(f.zones[0].id);
    expect(currentZone(f, {})).toBe(f.zones[0].id);
  });
});

describe("step summary", () => {
  const events: RunEvent[] = [
    // Before the step: not counted.
    { kind: "factory_enter", zoneId: "z-break", at },
    { kind: "factory_inspect", assetId: "a-table", zoneId: "z-break", at },
    { kind: "factory_enter", zoneId: "z-corridor", blockId: "f-walk", at },
    { kind: "factory_move", from: "z-corridor", to: "z-machine", seconds: 3.6, at },
    { kind: "factory_inspect", assetId: "a-planer", zoneId: "z-machine", at },
    { kind: "factory_inspect", assetId: "a-planer", zoneId: "z-machine", at },
    { kind: "factory_inspect", assetId: "a-saw", zoneId: "z-machine", at },
    { kind: "factory_move", from: "z-machine", to: "z-corridor", seconds: 3.6, at },
  ];
  it("counts zones and things once, in order, from the step's entry", () => {
    const s = stepSummary(f, events, "f-walk");
    const name = (id: string) => f.zones.find((z) => z.id === id)!.name;
    const label = (id: string) => f.assets.find((a) => a.id === id)!.label;
    expect(s.zones).toEqual([name("z-corridor"), name("z-machine")]);
    expect(s.inspected).toEqual([label("a-planer"), label("a-saw")]);
    expect(s.seconds).toBe(7.2);
  });
  it("is empty for a step that never started", () => {
    expect(stepSummary(f, events, "other")).toEqual({ zones: [], inspected: [], seconds: 0 });
  });
});

describe("story rail", () => {
  it("shows the latest story message, not factory events", () => {
    const ev: RunEvent[] = [
      { kind: "narration", blockId: "m", text: "Hello", at },
      { kind: "agent", agentId: "a", text: "Hi there", at, ai: false },
      { kind: "factory_enter", zoneId: "z", at },
      { kind: "factory_move", from: "z", to: "y", seconds: 1, at },
    ];
    expect(lastStoryEvent(ev)).toMatchObject({ kind: "agent", text: "Hi there" });
    expect(lastStoryEvent([])).toBeUndefined();
  });
});

describe("factory block", () => {
  it("the sample walk is valid and imports with its factory", () => {
    expect(validateScenario(sampleWalkScenario).filter((i) => i.level === "error")).toEqual([]);
    const p = planImport(parseBundle(JSON.stringify(sampleWalkBundle())), { scenarios: [], agents: [], knowledge: [], competencies: [] });
    expect(p.scenario.nodes.find((n) => n.type === "factory")?.data.step).toBe("walk");
    expect(p.factories.map((x) => `${x.id}@${x.version}`)).toEqual(["fac-sample@1"]);
    expect(p.agents.map((a) => a.id).sort()).toEqual(["sample-anna", "sample-mikko"]);
  });
  it("a factory step without a factory is an error", () => {
    const off = { ...sampleWalkScenario, factory: { ...sampleWalkScenario.factory!, enabled: false } };
    expect(validateScenario(off).some((i) => i.level === "error" && i.blockId === "f-walk")).toBe(true);
  });
});

describe("phrases", () => {
  const src = (p: string) => readFileSync(join(__dirname, "..", "..", p), "utf-8");
  const used = [src("components/factory/PlayFactory.tsx")].flatMap((s) => [...s.matchAll(/\bt(?:\.n)?\(\s*(?:\w+,\s*)?"([^"]+)"(?:,\s*"([^"]+)")?/g)].flatMap((m) => [m[1], m[2]].filter(Boolean)));
  it("every player phrase is translated in every language", () => {
    expect(used.length).toBeGreaterThan(10);
    for (const lang of ["fi", "el", "it", "sr", "pt"] as const) {
      const missing = used.filter((k) => !(k in phrases[lang]) && k !== "Factory" && k !== "Zones" && k !== "You");
      expect(missing, lang).toEqual([]);
    }
  });
});

describe("zone label", () => {
  it("the current zone's label stays inside the plan", () => {
    const l = clampLabel({ x: 300, y: -5, w: 200, h: 26 }, 600, 285);
    expect(l.y).toBe(19);
    expect(clampLabel({ x: 590, y: 100, w: 200, h: 26 }, 600, 285).x).toBe(494);
    expect(clampLabel({ x: 20, y: 400, w: 200, h: 26 }, 600, 285)).toMatchObject({ x: 106, y: 266 });
    // Already inside: unchanged.
    expect(clampLabel({ x: 300, y: 100, w: 200, h: 26 }, 600, 285)).toMatchObject({ x: 300, y: 100 });
  });
});
