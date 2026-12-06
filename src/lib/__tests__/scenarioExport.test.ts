import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEMO_PACKS } from "../demoPacks";
import { analyzeRoutes } from "../routeAnalysis";
import {
  BUNDLE_VERSION,
  BundleError,
  exportBundle,
  parseBundle,
  planImport,
} from "../scenarioIo";
import {
  seedAgents,
  seedCompetencies,
  seedKnowledge,
  seedScenarios,
} from "../seed";
import type { MediaItem, Scenario } from "../types";

/** A freshly reset workspace: the seed data, which includes the four demo packs. */
const workspace = () => ({
  scenarios: structuredClone(seedScenarios),
  agents: structuredClone(seedAgents),
  knowledge: structuredClone(seedKnowledge),
  competencies: structuredClone(seedCompetencies),
  media: [] as MediaItem[],
});
const nh3 = () =>
  structuredClone(seedScenarios.find((s) => s.id === "sc-nh3-leak")!);
const fileOf = (s: Scenario, w = workspace(), media: MediaItem[] = []) =>
  JSON.stringify(exportBundle(s, w.agents, w.knowledge, w.competencies, media));
/** What a learner plays: everything but identity, status and timestamps. */
const OWN = [
  "id",
  "title",
  "status",
  "sourceId",
  "demoRev",
  "createdAt",
  "updatedAt",
];
const play = (s: Scenario) =>
  Object.fromEntries(Object.entries(s).filter(([k]) => !OWN.includes(k)));

describe("scenario export and import (round 5 task 12)", () => {
  it("export sc-nh3-leak, reset demo data, import it: it plays identically", () => {
    const s = { ...nh3(), docRelease: { "kb-nh3-data": "m4" } };
    const file = fileOf(s);
    const p = planImport(parseBundle(file), workspace());
    // The ID is taken after the reset, so the import is a copy with its own ID.
    expect(p.scenario.id).not.toBe(s.id);
    expect(p.scenario.id).toMatch(/^sc-/);
    expect(p.scenario.status).toBe("draft");
    expect(p.scenario.demoRev).toBeUndefined();
    // Characters and documents are identical, so the workspace's own are reused.
    expect(p.agents).toEqual([]);
    expect(p.knowledge).toEqual([]);
    expect(play(p.scenario)).toEqual(play(s));
    expect(analyzeRoutes(p.scenario).endings).toEqual(analyzeRoutes(s).endings);
  });

  it("imports into an empty workspace with its characters, documents and competencies", () => {
    const empty = {
      scenarios: [],
      agents: [],
      knowledge: [],
      competencies: [],
    };
    const p = planImport(parseBundle(fileOf(nh3())), empty);
    expect(p.scenario.id).toBe("sc-nh3-leak");
    expect(p.agents).toHaveLength(5);
    expect(p.knowledge).toHaveLength(
      DEMO_PACKS.find((x) => x.scenario.id === "sc-nh3-leak")!.knowledge.length,
    );
    expect(p.competencies.length).toBe(nh3().competencies?.length ?? 0);
  });

  it("exports the live version, not a pending draft", () => {
    const pub = nh3();
    const draft: Scenario = {
      ...pub,
      title: "Draft edits",
      version: 2,
      live: { ...pub },
    };
    const b = exportBundle(draft, seedAgents, seedKnowledge, seedCompetencies);
    expect(b.formatVersion).toBe(BUNDLE_VERSION);
    expect(b.scenario.title).toBe(pub.title);
    expect(b.scenario.id).toBe(pub.id);
    expect("live" in b.scenario).toBe(false);
  });

  it("carries the media the scenario uses", () => {
    const pic: MediaItem = {
      id: "md-1",
      title: "Engine room",
      kind: "image",
      url: "https://example.org/engine-room.jpg",
      tags: [],
      rights: "own",
      consent: "not-needed",
      by: "x",
      createdAt: "",
      updatedAt: "",
    };
    const other = { ...pic, id: "md-2", url: "https://example.org/other.jpg" };
    const s = nh3();
    s.nodes[1] = {
      ...s.nodes[1],
      data: { ...s.nodes[1].data, image: pic.url },
    };
    const b = parseBundle(fileOf(s, workspace(), [pic, other]));
    expect(b.media).toEqual([pic]);
    const p = planImport(b, { ...workspace(), media: [] });
    expect(p.media).toEqual([pic]);
    // Already in the library (same link): not added again.
    expect(planImport(b, { ...workspace(), media: [pic] }).media).toEqual([]);
  });

  it("remaps every reference when a character's ID is taken by someone else", () => {
    const s = nh3();
    const who = s.cast[0].agentId;
    const decision = s.nodes.find((n) => n.type === "decision")!;
    decision.data.options![0].moods = { [who]: 10 };
    s.events = [
      {
        id: "ev-x",
        title: "Call",
        trigger: { kind: "mood", agentId: who, op: ">=", value: 70 },
        text: "Ring",
        agentId: who,
        line: "Hello",
        moods: { [who]: -5 },
      },
    ];
    s.indicators = [
      { id: "in-x", label: "Asked", rule: { kind: "asked", agentId: who } },
    ];
    s.agentVersions = { [who]: 3 };
    const w = workspace();
    const file = fileOf(s, w);
    w.agents = w.agents.map((a) =>
      a.id === who ? { ...a, name: "Someone else" } : a,
    );
    const p = planImport(parseBundle(file), w);
    const fresh = p.agents.find((a) => a.name !== "Someone else")!.id;
    expect(fresh).not.toBe(who);
    const out = p.scenario;
    expect(out.cast[0].agentId).toBe(fresh);
    expect(
      out.nodes.find((n) => n.id === decision.id)!.data.options![0].moods,
    ).toEqual({ [fresh]: 10 });
    expect(out.events![0]).toMatchObject({
      agentId: fresh,
      moods: { [fresh]: -5 },
      trigger: { agentId: fresh },
    });
    expect(out.indicators![0].rule).toEqual({ kind: "asked", agentId: fresh });
    expect(out.agentVersions).toEqual({ [fresh]: 3 });
    expect(JSON.stringify(out)).not.toContain(`"${who}"`);
  });

  it("still reads the older 8D fixture file (format 1)", () => {
    const text = readFileSync(
      join(__dirname, "../../../4SiM_scenario_8D_cracked_brackets.json"),
      "utf8",
    );
    const b = parseBundle(text);
    expect(b.formatVersion).toBe(BUNDLE_VERSION);
    expect(b.media).toEqual([]);
    expect(b.scenario.nodes).toHaveLength(48);
  });

  it("rejects damaged or unknown files with a clear message", () => {
    const good = JSON.parse(fileOf(nh3()));
    const err = (x: unknown) => {
      try {
        parseBundle(typeof x === "string" ? x : JSON.stringify(x));
      } catch (e) {
        expect(e).toBeInstanceOf(BundleError);
        return (e as BundleError).message;
      }
      throw new Error("accepted");
    };
    expect(err("not json")).toMatch(/valid JSON/);
    expect(err({})).toMatch(/no scenario/);
    expect(err({ ...good, format: "something-else" })).toMatch(
      /not a 4SiM scenario/,
    );
    expect(err({ ...good, formatVersion: 99 })).toMatch(
      /newer version of 4SiM \(format 99\)/,
    );
    const s = good.scenario;
    expect(
      err({
        ...good,
        scenario: {
          ...s,
          nodes: [...s.nodes, { id: "x", type: "teleport", data: {} }],
        },
      }),
    ).toMatch(/block in this file is damaged \(x\)/);
    expect(
      err({
        ...good,
        scenario: {
          ...s,
          edges: [...s.edges, { id: "e", source: "s", target: "nowhere" }],
        },
      }),
    ).toMatch(/points to a block/);
    expect(err({ ...good, scenario: { ...s, kpis: undefined } })).toMatch(
      /starting KPIs/,
    );
    expect(err({ ...good, agents: [{ id: "a" }] })).toMatch(
      /characters in this file are damaged/,
    );
    // The message is a translatable key with its values.
    try {
      parseBundle(JSON.stringify({ ...good, formatVersion: 7 }));
    } catch (e) {
      expect((e as BundleError).vars).toEqual({ version: 7 });
    }
  });
});
