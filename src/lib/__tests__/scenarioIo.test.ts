import { describe, expect, it } from "vitest";
import { applyVersioning, exportBundle, parseBundle, planImport, playable } from "../scenarioIo";
import { bundle, scenario } from "./fixture";

const comps = ["cp-prob", "cp-data", "cp-comm", "cp-safe"].map((id) => ({ id, code: id, name: id, description: "", levels: [] }));
const empty = { scenarios: [], agents: [], knowledge: [], competencies: comps };

describe("scenario export and import (T15)", () => {
  const s = scenario();
  const file = JSON.stringify(exportBundle(s, bundle.agents, bundle.knowledge, []));

  it("exports the scenario with its cast agents and linked documents", () => {
    const b = parseBundle(file);
    expect(b.agents.map((a) => a.id).sort()).toEqual(s.cast.map((c) => c.agentId).sort());
    expect(b.knowledge).toHaveLength(6);
  });
  it("imports into an empty workspace identically (as a draft)", () => {
    const p = planImport(parseBundle(file), empty);
    expect(p.scenario.id).toBe(s.id);
    expect(p.scenario.status).toBe("draft");
    expect(p.scenario.nodes).toEqual(s.nodes);
    expect(p.scenario.edges).toEqual(s.edges);
    expect(p.agents).toHaveLength(5);
    expect(p.notes).toEqual([]);
  });
  it("says which competencies are missing", () => {
    expect(planImport(parseBundle(file), { ...empty, competencies: [] }).notes[0]).toMatch(/Competencies not found.*cp-prob/);
  });
  it("imports the raw fixture file too", () => {
    const p = planImport(parseBundle(JSON.stringify(bundle)), empty);
    expect(p.scenario.cast.every((c) => !c.hidden?.includes("Reveal only when"))).toBe(true);
  });
  it("reuses identical records and remaps conflicting IDs", () => {
    const changed = { ...bundle.agents[0], name: "Someone else" };
    const p = planImport(parseBundle(file), { scenarios: [s], agents: [changed, ...bundle.agents.slice(1)], knowledge: bundle.knowledge, competencies: [] });
    expect(p.scenario.id).not.toBe(s.id);
    expect(p.knowledge).toHaveLength(0);
    expect(p.agents).toHaveLength(1);
    const newId = p.agents[0].id;
    expect(newId).not.toBe(bundle.agents[0].id);
    expect(p.scenario.cast.some((c) => c.agentId === newId)).toBe(true);
    for (const n of p.scenario.nodes) expect(n.data.agentId).not.toBe(bundle.agents[0].id);
    expect(p.notes.length).toBeGreaterThan(0);
  });
  it("rejects files that are not scenarios", () => {
    expect(() => parseBundle("not json")).toThrow(/valid JSON/);
    expect(() => parseBundle("{}")).toThrow(/no scenario/);
  });
});

describe("versioning", () => {
  const pub = { ...scenario(), status: "published" as const, version: 1 };
  it("the first edit to a published scenario keeps the published copy and raises the version", () => {
    const next = applyVersioning(pub, { ...pub, title: "New title" }, ["title"]);
    expect(next.version).toBe(2);
    expect(next.live?.title).toBe(pub.title);
    expect(playable(next)?.title).toBe(pub.title);
    expect(playable(next, true)?.title).toBe("New title");
    const again = applyVersioning(next, { ...next, summary: "x" }, ["summary"]);
    expect(again.version).toBe(2);
    expect(again.live?.title).toBe(pub.title);
  });
  it("publishing ends the draft", () => {
    const edited = applyVersioning(pub, { ...pub, title: "New" }, ["title"]);
    const published = applyVersioning(edited, { ...edited, status: "published" }, ["status"]);
    expect(published.live).toBeUndefined();
    expect(published.version).toBe(2);
  });
  it("no-op edits and drafts don't create versions", () => {
    expect(applyVersioning(pub, { ...pub }, ["title"]).version).toBe(1);
    const draft = { ...pub, status: "draft" as const };
    expect(applyVersioning(draft, { ...draft, title: "x" }, ["title"]).live).toBeUndefined();
  });
});
