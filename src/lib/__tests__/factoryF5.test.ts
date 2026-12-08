// Virtual factory F5: people in place, story-driven factory state and PPE layers, and the chat's
// location context plus the "don't point out hazards" rule for every provider (spec §3.4).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { evalCondition } from "../factory/conditions";
import { assetStates, currentPeople, locationContext, LOCATION_MAX, runFactorySets, runFactoryView } from "../factory/runtime";
import { sampleFactory } from "../factory/sample";
import { validateFactory } from "../factory/schema";
import { agentSystemPrompt, FACTORY_RULE, factoryLocation, type AgentReplyInput } from "../ai/agentPrompt";
import { agentPayload } from "../ai/client";
import type { Factory } from "../factory/types";
import type { Agent, Run, Scenario } from "../types";

const f = sampleFactory;
const states = assetStates(f);
const ctx = (vars: Record<string, number> = {}, st = states) => ({ state: (id: string) => st[id], vars });

describe("conditions", () => {
  it("asset state, flags, and/or", () => {
    expect(evalCondition({ kind: "assetState", assetId: "a-planer", key: "running", op: "==", value: true }, ctx())).toBe(true);
    expect(evalCondition({ kind: "assetState", assetId: "a-dust", key: "dpKpa", op: ">", value: 2 }, ctx())).toBe(true);
    expect(evalCondition({ kind: "assetState", assetId: "a-dust", key: "dpKpa", op: "<", value: 2 }, ctx())).toBe(false);
    expect(evalCondition({ kind: "assetState", assetId: "a-saw", key: "guard", op: "==", value: "raised" }, ctx())).toBe(true);
    expect(evalCondition({ kind: "assetState", assetId: "missing", key: "x", op: "==", value: 1 }, ctx())).toBe(false);
    // A story variable that was never set is 0; true/false compare as 1/0.
    expect(evalCondition({ kind: "flag", name: "talk", op: "==", value: 0 }, ctx())).toBe(true);
    expect(evalCondition({ kind: "flag", name: "talk", op: "==", value: true }, ctx({ talk: 1 }))).toBe(true);
    expect(evalCondition({ kind: "flag", name: "talk", op: "!=", value: 1 }, ctx({ talk: 1 }))).toBe(false);
    const a = { kind: "flag" as const, name: "a", op: "==" as const, value: 1 };
    const b = { kind: "flag" as const, name: "b", op: "==" as const, value: 1 };
    expect(evalCondition({ kind: "and", items: [a, b] }, ctx({ a: 1 }))).toBe(false);
    expect(evalCondition({ kind: "or", items: [a, b] }, ctx({ a: 1 }))).toBe(true);
    expect(evalCondition(undefined, ctx())).toBe(true);
  });
});

// A scenario where option d1/o1 stops the planer and event ev1 starts it again.
const scenario = {
  nodes: [{ id: "d1", type: "decision", position: { x: 0, y: 0 }, data: { options: [{ id: "o1", label: "Stop it", effects: {}, factorySet: [{ assetId: "a-planer", state: { running: false } }] }] } }],
  events: [{ id: "ev1", title: "Restart", trigger: { kind: "afterDecisions", count: 1 }, factorySet: [{ assetId: "a-planer", state: { running: true, knivesWeeks: 0 } }, { assetId: "nope", state: { x: 1 } }] }],
  factory: { enabled: true, factoryId: f.id, factoryVersion: 1, startOverrides: [{ assetId: "a-saw", state: { guard: "closed" } }] },
} as unknown as Scenario;
const decided = { events: [{ kind: "decision", blockId: "d1", optionId: "o1", label: "Stop it", effects: {}, at: "" }] } as unknown as Run;
const restarted = { events: [...decided.events, { kind: "event", eventId: "ev1", title: "Restart", at: "" }] } as unknown as Run;

describe("factory state during a run (factory.set)", () => {
  it("applies start overrides, then decisions and events in order", () => {
    expect(assetStates(f, scenario, { events: [] })["a-saw"].guard).toBe("closed");
    expect(assetStates(f, scenario, decided)["a-planer"].running).toBe(false);
    const after = assetStates(f, scenario, restarted);
    expect(after["a-planer"]).toMatchObject({ running: true, knivesWeeks: 0, guard: "closed" });
    expect(after.nope).toBeUndefined();
    expect(runFactorySets(scenario, restarted)).toHaveLength(3);
  });
  it("never changes the factory itself", () => {
    assetStates(f, scenario, restarted);
    expect(f.assets.find((a) => a.id === "a-planer")!.state.running).toBe(true);
  });
});

describe("people in place: visibility and PPE/activity layers (spec §3.4)", () => {
  it("layers change PPE and activity when the story says so", () => {
    const anna = (vars = {}, st = states) => currentPeople(f, ctx(vars, st)).find((p) => p.agentId === "sample-anna")!;
    expect(anna().ppe).toEqual(["glasses"]);
    expect(anna({ hearing_talk: 1 }).ppe).toEqual(["glasses", "ear_muffs"]);
    const stopped = { ...states, "a-planer": { ...states["a-planer"], running: false } };
    expect(anna({}, stopped).activity).toBe("sharpening the planer knives");
    expect(anna({}, stopped).ppe).toEqual(["glasses"]);
  });
  it("hides people whose visibleWhen fails, and honours layer levels", () => {
    const g: Factory = {
      ...f,
      people: [
        { agentId: "x", zoneId: "z-machine", x: 2, y: 2, ppe: ["none"], visibleWhen: { kind: "flag", name: "arrived", op: "==", value: 1 } },
        { agentId: "y", zoneId: "z-machine", x: 3, y: 2, ppe: ["none"], layers: [{ when: { kind: "flag", name: "talk", op: "==", value: 1 }, ppe: ["ear_plugs"], levels: [1] }, { when: { kind: "flag", name: "talk", op: "==", value: 1 }, ppe: ["ear_muffs"], levels: [2, 3] }] },
      ],
    };
    expect(currentPeople(g, ctx()).map((p) => p.agentId)).toEqual(["y"]);
    expect(currentPeople(g, ctx({ arrived: 1 })).map((p) => p.agentId)).toEqual(["x", "y"]);
    expect(currentPeople(g, ctx({ talk: 1 }), 1).find((p) => p.agentId === "y")!.ppe).toEqual(["ear_plugs"]);
    expect(currentPeople(g, ctx({ talk: 1 }), 3).find((p) => p.agentId === "y")!.ppe).toEqual(["ear_muffs"]);
  });
  it("runFactoryView puts it together from the run", () => {
    const v = runFactoryView(f, scenario, { ...decided, vars: { hearing_talk: 1 }, level: 2 } as Run);
    expect(v.factory.assets.find((a) => a.id === "a-planer")!.state.running).toBe(false);
    expect(v.people.find((p) => p.agentId === "sample-anna")).toMatchObject({ ppe: ["glasses", "ear_muffs"], activity: "sharpening the planer knives" });
  });
  it("layers are validated like other conditions", () => {
    const bad = { ...f, people: [{ ...f.people[0], layers: [{ when: { kind: "assetState", assetId: "ghost", key: "x", op: "==", value: 1 }, ppe: ["gloves"] }] }] };
    const r = validateFactory(bad);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(" ")).toMatch(/ghost/);
  });
});

describe("location context (spec §3.4)", () => {
  it("states where the learner is and what is visible, as neutral facts", () => {
    const text = locationContext(f, "z-machine", "sample-anna", f.people);
    expect(text).toMatch(/^Location: Machine room \(88 dB\(A\)\), the learner is standing next to you\. Visible now: /);
    expect(text).toContain("Planer P1 running");
    expect(text).toContain("You are feeding the planer.");
    expect(text).toContain("You are wearing: safety glasses.");
    expect(text).not.toMatch(/hazard|unsafe|danger|risk/i);
  });
  it("says when the character is somewhere else, and never goes over 600 characters", () => {
    expect(locationContext(f, "z-break", "sample-mikko", f.people)).toContain("you are in Compressor room");
    const crowded: Factory = { ...f, assets: Array.from({ length: 80 }, (_, i) => ({ ...f.assets[0], id: `a${i}`, label: `Machine number ${i} with a long name` })) };
    const text = locationContext(crowded, "z-machine", "sample-anna", f.people);
    expect(text.length).toBeLessThanOrEqual(LOCATION_MAX);
    expect(text).toContain("You are wearing");
    expect(factoryLocation("x ".repeat(500)).length).toBeLessThanOrEqual(600);
  });
});

describe("chat prompt (spec §3.4)", () => {
  const input: AgentReplyInput = {
    lang: "en",
    agent: { name: "Anna", title: "Operator", background: "", traits: [], speakingStyle: "", rules: [], redLines: [] },
    scenario: { title: "T", briefing: "B" },
    others: [],
    knowledge: [],
    transcript: [],
    kpis: {},
  };
  it("adds the location and the no-spoiler rule when the scenario has a factory", () => {
    const loc = locationContext(f, "z-machine", "sample-anna", f.people);
    const p = agentSystemPrompt({ ...input, factory: { location: loc } }, { passages: [] });
    expect(p).toContain("# Where you are");
    expect(p).toContain(loc);
    expect(p).toContain(FACTORY_RULE);
  });
  it("leaves scenarios without a factory unchanged", () => {
    const p = agentSystemPrompt(input, { passages: [] });
    expect(p).not.toContain(FACTORY_RULE);
    expect(p).not.toContain("# Where you are");
  });
  it("every provider builds its prompt with agentSystemPrompt, so the rule reaches all of them", () => {
    const src = readFileSync(join(__dirname, "../ai/server.ts"), "utf8");
    expect(src.match(/agentSystemPrompt\(/g)!.length).toBeGreaterThanOrEqual(2);
    expect(src).not.toMatch(/You are voicing/);
  });
  it("the agent request carries the location when the scenario has a factory", () => {
    const agent = { id: "sample-anna", name: "Anna", title: "Operator", background: "", traits: [], speakingStyle: "", rules: [], redLines: [], knowledgeIds: [], color: "#000" } as unknown as Agent;
    const run = { events: [], moods: {} } as unknown as Run;
    const base = { lang: "en" as const, agent, agents: [agent], run, kpis: { production: 70, quality: 70, safety: 70, morale: 70 } };
    const loc = "Location: Machine room (88 dB(A)), the learner is standing next to you.";
    const withF = agentPayload({ ...base, scenario: { ...scenario, cast: [], title: "T", briefing: "B", summary: "" } as unknown as Scenario, factoryLocation: loc }, null, []);
    expect(withF.factory).toEqual({ location: loc });
    const without = agentPayload({ ...base, scenario: { nodes: [], cast: [], title: "T", briefing: "B", summary: "" } as unknown as Scenario, factoryLocation: loc }, null, []);
    expect(without.factory).toBeUndefined();
  });
});
