// Virtual factory F1: schema, versioning, migration v9 → v10, export/import with factories.
import { describe, expect, it } from "vitest";
import type { Factory } from "../factory/types";
import { factoryBytes, factoryWarnings, validateFactory } from "../factory/schema";
import {
  hasUnpublishedChanges,
  latestVersion,
  newerVersion,
  pinnedFactory,
  pruneVersions,
  publishFactory,
  runFactory,
  scenariosUsing,
} from "../factory/versions";
import { mergeSeedFactories, seedFactoryState } from "../factory/seed";
import { BUNDLE_VERSION, exportBundle, parseBundle, planImport } from "../scenarioIo";
import { newRun } from "../engine";
import { bundle, run, scenario } from "./fixture";

const AT = "2026-12-08T10:00:00.000Z";

function factory(patch: Partial<Factory> = {}): Factory {
  const agentId = bundle.scenario.cast[0].agentId;
  return {
    id: "fac-test",
    version: 0,
    name: "Test plant",
    grid: { w: 20, h: 12 },
    zones: [
      { id: "z1", name: "Planer area", rect: { x: 0, y: 0, w: 10, h: 12 }, props: { noiseDbA: 92 }, description: "Two machines run." },
      { id: "z2", name: "Corridor", rect: { x: 10, y: 0, w: 10, h: 12 }, description: "An exit door at the end." },
    ],
    assets: [
      { id: "a-planer", type: "planer", label: "Planer P1", zoneId: "z1", x: 2, y: 3, size: { w: 3, h: 1 }, state: { running: true, knivesWeeks: 9 }, observation: "Knives last sharpened {state.knivesWeeks} weeks ago.", docIds: [bundle.knowledge[0].id] },
      { id: "a-ext", type: "extinguisher", label: "Extinguisher", zoneId: "z2", x: 12, y: 1, state: { tag: "valid" }, observation: "Inspection tag dated last month." },
      { id: "a-new", type: "laser_cutter", label: "Unknown type", zoneId: "z2", x: 15, y: 5, state: {}, observation: "A grey box." },
    ],
    people: [{ agentId, zoneId: "z1", x: 3, y: 4, ppe: ["none"], activity: "feeding the planer" }],
    hotspots: [
      { id: "h1", assetId: "a-planer", zoneId: "z1", area: { x: 3, y: 3, r: 1.2 }, kind: "hazard", hazardType: "noise", severity: 4, likelihood: 5, critical: true, explanation: "92 dB(A) without hearing protection.", fixedWhen: { kind: "assetState", assetId: "a-planer", key: "knivesWeeks", op: "<", value: 4 } },
      { id: "h2", assetId: "a-ext", zoneId: "z2", area: { x: 12, y: 1, r: 1.2 }, kind: "distractor", explanation: "In place, tag valid." },
    ],
    createdAt: AT,
    updatedAt: AT,
    ...patch,
  };
}

describe("factory schema", () => {
  it("accepts a valid factory, including asset types without a drawing yet", () => {
    const r = validateFactory(factory());
    expect(r.ok).toBe(true);
  });
  it("gives readable errors and never throws on junk", () => {
    expect(validateFactory(null).ok).toBe(false);
    expect(validateFactory("x").ok).toBe(false);
    const r = validateFactory({ ...factory(), grid: { w: 80, h: 12 } });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]).toMatch(/grid › w: can be at most 60 tiles/);
  });
  it("checks references between zones, assets, hotspots and the process", () => {
    const f = factory();
    const bad = {
      ...f,
      assets: [...f.assets, { ...f.assets[0], id: "a-planer" }, { ...f.assets[1], id: "a-x", zoneId: "nowhere" }],
      hotspots: [...f.hotspots, { ...f.hotspots[0], id: "h3", assetId: "ghost" }],
      process: { period: { shiftMin: 450, shiftsPerDay: 1, daysPerWeek: 5 }, products: [], stations: [], buffers: [], routing: ["s1"] },
    };
    const r = validateFactory(bad);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    const all = r.errors.join("\n");
    expect(all).toMatch(/Asset id "a-planer" is used twice/);
    expect(all).toMatch(/zone "nowhere", which doesn't exist/);
    expect(all).toMatch(/asset "ghost", which doesn't exist/);
    expect(all).toMatch(/routing uses station "s1"/);
  });
  it("rejects bad conditions and out-of-range ratings", () => {
    const f = factory();
    expect(validateFactory({ ...f, hotspots: [{ ...f.hotspots[0], severity: 7 }] }).ok).toBe(false);
    expect(validateFactory({ ...f, hotspots: [{ ...f.hotspots[0], fixedWhen: { kind: "maybe" } }] }).ok).toBe(false);
    expect(validateFactory({ ...f, hotspots: [{ ...f.hotspots[0], fixedWhen: { kind: "and", items: [{ kind: "flag", name: "repaired", op: "==", value: 1 }] } }] }).ok).toBe(true);
  });
  it("keeps factories small and free of pictures", () => {
    expect(factoryBytes(factory())).toBeLessThan(60_000);
    expect(factoryWarnings(factory())).toEqual([]);
    const pic = factory({ name: "x", assets: [{ ...factory().assets[0], observation: "data:image/png;base64,AAAA" }] });
    expect(factoryWarnings(pic)[0]).toMatch(/Pictures/);
  });
});

describe("factory versioning", () => {
  it("publishing freezes a copy and raises the version; unchanged publishes do nothing", () => {
    const a = publishFactory(factory(), {}, AT);
    expect(a.factory.version).toBe(1);
    expect(latestVersion(a.versions, "fac-test")).toBe(1);
    expect(Object.isFrozen(a.versions["fac-test"][1])).toBe(true);
    expect(hasUnpublishedChanges(a.factory, a.versions)).toBe(false);
    expect(publishFactory(a.factory, a.versions)).toEqual(a);
  });
  it("editing the working copy never changes the pinned version", () => {
    const a = publishFactory(factory(), {}, AT);
    const edited = { ...a.factory, name: "Renamed" };
    expect(hasUnpublishedChanges(edited, a.versions)).toBe(true);
    const link = { enabled: true, factoryId: "fac-test", factoryVersion: 1 };
    expect(pinnedFactory(link, a.versions)?.name).toBe("Test plant");
    const b = publishFactory(edited, a.versions, AT);
    expect(b.factory.version).toBe(2);
    expect(pinnedFactory(link, b.versions)?.name).toBe("Test plant");
    expect(newerVersion(link, b.versions)).toBe(2);
    expect(newerVersion({ ...link, factoryVersion: 2 }, b.versions)).toBeNull();
  });
  it("runs record and replay the factory version they played", () => {
    const v = publishFactory(factory(), {}, AT).versions;
    const s = { ...scenario(), factory: { enabled: true, factoryId: "fac-test", factoryVersion: 1 } };
    const r = newRun(s, "Learner");
    expect([r.factoryId, r.factoryVersion]).toEqual(["fac-test", 1]);
    expect(runFactory(r, s, v)?.id).toBe("fac-test");
    expect(newRun(scenario(), "Learner").factoryId).toBeUndefined();
    expect(newRun({ ...s, factory: { ...s.factory, enabled: false } }, "L").factoryId).toBeUndefined();
  });
  it("blocks deleting a factory a published scenario uses", () => {
    const s = { ...scenario(), factory: { enabled: true, factoryId: "fac-test", factoryVersion: 1 } };
    expect(scenariosUsing("fac-test", [{ ...s, status: "published" }])).toHaveLength(1);
    expect(scenariosUsing("fac-test", [{ ...s, status: "draft" }])).toHaveLength(0);
    expect(scenariosUsing("fac-other", [{ ...s, status: "published" }])).toHaveLength(0);
  });
  it("prunes only versions nothing uses", () => {
    let st = publishFactory(factory(), {}, AT);
    st = publishFactory({ ...st.factory, name: "v2" }, st.versions, AT);
    st = publishFactory({ ...st.factory, name: "v3" }, st.versions, AT);
    const s = { ...scenario(), factory: { enabled: true, factoryId: "fac-test", factoryVersion: 1 } };
    const r = run(s, [], { factoryId: "fac-test", factoryVersion: 2 });
    expect(Object.keys(pruneVersions(st.versions, [s], [r])["fac-test"])).toEqual(["1", "2", "3"]);
    expect(Object.keys(pruneVersions(st.versions, [], [])["fac-test"])).toEqual(["3"]);
  });
});

describe("migration v9 → v10 (seed factories)", () => {
  const seed = factory({ id: "fac-seed", demoRev: 1 });
  it("adds empty collections plus the seeds, published as version 1", () => {
    expect(mergeSeedFactories({}, [])).toEqual({ factories: [], factoryVersions: {} });
    const m = mergeSeedFactories({}, [seed]);
    expect(m.factories.map((f) => [f.id, f.version])).toEqual([["fac-seed", 1]]);
    expect(m.factoryVersions["fac-seed"][1].name).toBe("Test plant");
  });
  it("is idempotent and never touches factories the user made", () => {
    const mine = factory({ id: "fac-mine" });
    const once = mergeSeedFactories({ factories: [mine] }, [seed]);
    const twice = mergeSeedFactories(once, [seed]);
    expect(twice).toEqual(once);
    expect(twice.factories.find((f) => f.id === "fac-mine")).toEqual(mine);
  });
  it("a newer seed becomes the next version; the old version stays for pinned scenarios", () => {
    const once = mergeSeedFactories({}, [seed]);
    const next = mergeSeedFactories(once, [{ ...seed, demoRev: 2, name: "Better plant" }]);
    expect(next.factories[0].version).toBe(2);
    expect(next.factoryVersions["fac-seed"][1].name).toBe("Test plant");
    expect(next.factoryVersions["fac-seed"][2].name).toBe("Better plant");
  });
  it("an educator's unpublished edit of a seed is kept", () => {
    const once = mergeSeedFactories({}, [seed]);
    const edited = { ...once, factories: [{ ...once.factories[0], name: "My edit" }] };
    expect(mergeSeedFactories(edited, [{ ...seed, demoRev: 2 }]).factories[0].name).toBe("My edit");
  });
  it("seed state is consistent", () => {
    const st = seedFactoryState();
    for (const f of st.factories) {
      expect(validateFactory(f).ok).toBe(true);
      expect(st.factoryVersions[f.id][f.version]).toBeTruthy();
      expect(factoryBytes(f)).toBeLessThan(60_000);
    }
  });
});

describe("export and import with factories", () => {
  const pub = publishFactory(factory(), {}, AT);
  const s = { ...scenario(), factory: { enabled: true, factoryId: "fac-test", factoryVersion: 1 } };
  const file = JSON.stringify(exportBundle(s, bundle.agents, bundle.knowledge, [], [], pub.versions));
  const empty = { scenarios: [], agents: [], knowledge: [], competencies: [] };

  it("exports the pinned factory version in format 3", () => {
    const b = parseBundle(file);
    expect(BUNDLE_VERSION).toBe(3);
    expect(b.factories?.map((f) => [f.id, f.version])).toEqual([["fac-test", 1]]);
  });
  it("round-trips: a clean browser gets the same factory and the same pin", () => {
    const p = planImport(parseBundle(file), empty);
    expect(p.factories).toHaveLength(1);
    expect(p.factories[0]).toEqual(pub.versions["fac-test"][1]);
    expect(p.scenario.factory).toEqual(s.factory);
    expect(p.notes.filter((n) => /actory/.test(n))).toEqual([]);
  });
  it("reuses an identical version that is already here", () => {
    const p = planImport(parseBundle(file), { ...empty, factories: [pub.factory], factoryVersions: pub.versions });
    expect(p.factories).toHaveLength(0);
    expect(p.scenario.factory?.factoryId).toBe("fac-test");
  });
  it("imports a clashing factory as a copy and re-pins the scenario", () => {
    const other = publishFactory(factory({ name: "Another plant" }), {}, AT);
    const p = planImport(parseBundle(file), { ...empty, factories: [other.factory], factoryVersions: other.versions });
    expect(p.factories).toHaveLength(1);
    const copy = p.factories[0];
    expect(copy.id).not.toBe("fac-test");
    expect(copy.version).toBe(1);
    expect(copy.name).toMatch(/\(imported\)/);
    expect(p.scenario.factory).toMatchObject({ factoryId: copy.id, factoryVersion: 1 });
    expect(p.notes.join(" ")).toMatch(/Factory "Test plant" already existed/);
  });
  it("remaps characters standing in the factory when their IDs change", () => {
    const first = bundle.agents.find((a) => a.id === bundle.scenario.cast[0].agentId)!;
    const p = planImport(parseBundle(file), { ...empty, agents: [{ ...first, name: "Someone else" }] });
    const newId = p.agents.find((a) => a.name === first.name)!.id;
    expect(newId).not.toBe(first.id);
    expect(p.factories[0].people[0].agentId).toBe(newId);
  });
  it("old format 2 files without factories still import", () => {
    const old = JSON.parse(JSON.stringify(exportBundle(scenario(), bundle.agents, bundle.knowledge, [])));
    old.formatVersion = 2;
    delete old.factories;
    const p = planImport(parseBundle(JSON.stringify(old)), empty);
    expect(p.factories).toEqual([]);
    expect(p.scenario.factory).toBeUndefined();
  });
  it("rejects a damaged factory with a readable message", () => {
    const bad = JSON.parse(file);
    bad.factories[0].zones = "nope";
    expect(() => parseBundle(JSON.stringify(bad))).toThrow(/The factory in this file is damaged: zones/);
  });
  it("says when the pinned factory is missing from the file", () => {
    const b = JSON.parse(file);
    delete b.factories;
    expect(planImport(parseBundle(JSON.stringify(b)), empty).notes.join(" ")).toMatch(/not in the file/);
  });
});
