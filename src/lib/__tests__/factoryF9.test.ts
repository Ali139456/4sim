// Virtual factory F9: the factory editor's pure parts (spec §7.1, §7.2): templates, undo/redo,
// grid edits, collisions, Ready checks, export/import and "hunt pass mark is reachable".
import { describe, expect, it } from "vitest";
import {
  addAsset, addHotspot, addPerson, addZone, collisions, commit, factoryFile, freeZoneSpot, history, moveTo, nudge,
  redo, removeSelected, rotateAsset, snap, templateFactory, undo, unwrapFactoryFile, zoneRect, GENERIC_WORKER, TEMPLATES,
} from "../factory/editor";
import { huntPassReachable, isReady, readyChecks } from "../factory/ready";
import { validateFactory } from "../factory/schema";
import { sampleFactory } from "../factory/sample";
import type { Factory } from "../factory/types";

const at = "2026-01-01T00:00:00.000Z";
const make = (d: ReturnType<typeof templateFactory>, id = "fac-test"): Factory => ({ ...d, id, version: 0, createdAt: at, updatedAt: at });
const ctx = { agentIds: ["ag-a", "ag-b"] };
const errorsOf = (f: Factory, c = ctx) => readyChecks(f, c).filter((x) => x.level === "error" && x.problems.length).map((x) => x.key);
const warningsOf = (f: Factory, c = ctx) => readyChecks(f, c).filter((x) => x.level === "warning" && x.problems.length).map((x) => x.key);

describe("templates", () => {
  it("every template is a valid factory; the shipped ones are ready to publish", () => {
    for (const tp of TEMPLATES) {
      const f = make(templateFactory(tp.id));
      expect(validateFactory(f).ok, tp.id).toBe(true);
      expect(f.people).toEqual([]);
      expect(f.hotspots).toEqual([]);
    }
    const print = make(templateFactory("printing", "Print shop"));
    expect(print.name).toBe("Print shop");
    expect(print.zones.map((z) => z.name)).toEqual(["Press hall", "Paper-roll store", "Guillotine", "Dispatch", "Exit corridor"]);
    expect(collisions(print)).toEqual([]);
    expect(isReady(readyChecks(print, ctx))).toBe(true);
    expect(warningsOf(print)).toEqual([]);
    const wood = make(templateFactory("woodworking"));
    expect(wood.assets.length).toBe(sampleFactory.assets.length);
    expect(isReady(readyChecks(wood, ctx))).toBe(true);
    // Blank: no zones yet, so not ready.
    expect(errorsOf(make(templateFactory("blank")))).toEqual(["zones"]);
  });
});

describe("undo and redo", () => {
  it("each edit is a step; edits with the same key in a row are one step", () => {
    let h = history(1);
    h = commit(h, 2);
    h = commit(h, 3, "drag-1");
    h = commit(h, 4, "drag-1");
    h = commit(h, 5, "drag-1");
    expect(h.present).toBe(5);
    expect(h.past).toEqual([1, 2]);
    h = undo(h);
    expect(h.present).toBe(2);
    h = undo(h);
    expect(h.present).toBe(1);
    h = undo(h);
    expect(h.present).toBe(1);
    h = redo(h);
    expect(h.present).toBe(2);
    h = commit(h, 9);
    expect(h.future).toEqual([]);
    expect(redo(h)).toBe(h);
  });
  it("keeps at most 100 steps", () => {
    let h = history(0);
    for (let i = 1; i <= 150; i++) h = commit(h, i);
    expect(h.past.length).toBe(100);
    expect(h.past[0]).toBe(50);
  });
});

describe("grid edits", () => {
  const blank = make(templateFactory("blank"));
  it("zones are whole tiles inside the grid, drawn in any direction", () => {
    expect(zoneRect(blank, 5.7, 4.2, 1.2, 0.4)).toEqual({ x: 1, y: 0, w: 5, h: 5 });
    expect(zoneRect(blank, 28, 18, 40, 40)).toEqual({ x: 28, y: 18, w: 2, h: 2 });
    const { factory, id } = addZone(blank, { x: 0, y: 0, w: 6, h: 4 }, "Hall");
    expect(factory.zones).toEqual([{ id, name: "Hall", rect: { x: 0, y: 0, w: 6, h: 4 }, description: "" }]);
    expect(freeZoneSpot(factory, 6, 4)).toEqual({ x: 6, y: 0 });
  });
  it("assets, people and hotspots need a zone; positions snap to half a metre", () => {
    expect(addAsset(blank, "planer", 2, 2)).toEqual({ error: "Draw a zone first: every asset belongs to a zone." });
    expect(addPerson(blank, GENERIC_WORKER, 2, 2)).toHaveProperty("error");
    expect(addHotspot(blank, 2, 2)).toHaveProperty("error");
    let f = addZone(blank, { x: 0, y: 0, w: 10, h: 8 }).factory;
    f = addZone(f, { x: 10, y: 0, w: 10, h: 8 }).factory;
    const r = addAsset(f, "planer", 2.26, 1.74);
    if ("error" in r) throw new Error(r.error);
    const a = r.factory.assets[0];
    expect([a.x, a.y, a.zoneId, a.label, a.id]).toEqual([2.5, 1.5, "z-1", "Planer", r.id]);
    const r2 = addAsset(r.factory, "planer", 4, 5);
    if ("error" in r2) throw new Error(r2.error);
    expect(r2.factory.assets[1].label).toBe("Planer 2");
    expect(r2.factory.assets[1].id).not.toBe(a.id);
    // Moving across the zone line changes its zone.
    const moved = moveTo(r2.factory, { kind: "asset", id: a.id }, 13.2, 3);
    expect(moved.assets[0]).toMatchObject({ x: 13, y: 3, zoneId: "z-2" });
    expect(nudge(moved, { kind: "asset", id: a.id }, 0.5, 0).assets[0].x).toBe(13.5);
    // A hotspot placed on an asset links to it.
    const h = addHotspot(moved, 14, 3.5);
    if ("error" in h) throw new Error(h.error);
    expect(h.factory.hotspots[0]).toMatchObject({ assetId: a.id, zoneId: "z-2", kind: "hazard", area: { r: 1.2 } });
    // Removing the asset unlinks its hotspot; removing a zone removes what is in it.
    const gone = removeSelected(h.factory, { kind: "asset", id: a.id });
    expect(gone.hotspots[0].assetId).toBeUndefined();
    const z = removeSelected(h.factory, { kind: "zone", id: "z-2" });
    expect(z.assets.map((x) => x.id)).toEqual([r2.id]);
    expect(z.hotspots).toEqual([]);
    expect(snap(1.26)).toBe(1.5);
  });
  it("turning an asset swaps its footprint and keeps it inside the grid", () => {
    let f = addZone(make(templateFactory("blank")), { x: 0, y: 0, w: 30, h: 20 }).factory;
    const r = addAsset(f, "sanding_line", 0, 19);
    if ("error" in r) throw new Error(r.error);
    f = rotateAsset(r.factory, r.id);
    expect(f.assets[0].rot).toBe(90);
    expect(validateFactory(f).ok).toBe(true);
    for (let i = 0; i < 3; i++) f = rotateAsset(f, r.id);
    expect(f.assets[0].rot).toBe(0);
  });
});

describe("collisions", () => {
  const base = make(templateFactory("printing"));
  it("overlapping machines warn; wall-mounted things may share a tile; standing in front of an exit is an error", () => {
    const press1 = base.assets.find((a) => a.id === "a-press1")!;
    const over = { ...base, assets: base.assets.map((a) => (a.id === "a-press2" ? { ...a, x: press1.x + 0.5, y: press1.y } : a)) };
    expect(collisions(over)).toEqual([{ a: "a-press1", b: "a-press2", kind: "overlap" }]);
    expect(warningsOf(over)).toContain("overlap");
    expect(isReady(readyChecks(over, ctx))).toBe(true);
    const exit = base.assets.find((a) => a.type === "exit_door")!;
    const blocked = { ...base, assets: base.assets.map((a) => (a.id === "a-pallet" ? { ...a, zoneId: "z-exit", x: exit.x, y: exit.y } : a)) };
    expect(collisions(blocked)).toContainEqual({ a: "a-pallet", b: exit.id, kind: "exit" });
    expect(errorsOf(blocked)).toContain("exits");
    const ext = { ...base, assets: base.assets.map((a) => (a.id === "a-ext" ? { ...a, x: press1.x, y: press1.y } : a)) };
    expect(collisions(ext)).toEqual([]);
  });
});

describe("Ready checks", () => {
  const base = make(templateFactory("printing"));
  it("hazards need explanations; people must be characters (in the cast when a scenario uses the factory)", () => {
    const h = addHotspot(base, 2.5, 2);
    if ("error" in h) throw new Error(h.error);
    expect(errorsOf(h.factory)).toEqual(["explanations"]);
    expect(warningsOf(h.factory)).toEqual(["hazard-kind"]);
    const ok = { ...h.factory, hotspots: h.factory.hotspots.map((x) => ({ ...x, explanation: "The guard is held open with a cable tie.", hazardType: "machine_guarding" as const })) };
    expect(isReady(readyChecks(ok, ctx))).toBe(true);
    const people = { ...ok, people: [{ agentId: "ag-a", zoneId: "z-press", x: 4, y: 4, ppe: ["none" as const] }, { agentId: "ag-x", zoneId: "z-press", x: 5, y: 4, ppe: ["none" as const] }, { agentId: GENERIC_WORKER, zoneId: "z-press", x: 6, y: 4, ppe: ["none" as const] }] };
    const c = readyChecks(people, ctx).find((x) => x.key === "people")!;
    expect(c.problems).toEqual([{ text: "{id} is not a character.", vars: { id: "ag-x" }, target: { kind: "person", index: 1 } }]);
    const cast = readyChecks(people, { ...ctx, castIds: ["ag-b"] }).find((x) => x.key === "people")!;
    expect(cast.problems.map((p) => p.vars?.id)).toEqual(["ag-a", "ag-x"]);
  });
  it("words that give hazards away in observations are a warning", () => {
    const f = { ...base, assets: base.assets.map((a) => (a.id === "a-press1" ? { ...a, observation: "An unsafe press." } : a)) };
    const c = readyChecks(f, ctx).find((x) => x.key === "neutral")!;
    expect(c.level).toBe("warning");
    expect(c.problems[0].target).toEqual({ kind: "asset", id: "a-press1" });
    expect(isReady(readyChecks(f, ctx))).toBe(true);
  });
  it("schema problems block publishing", () => {
    const f = { ...base, assets: [...base.assets, { ...base.assets[0], id: "a-press1" }] };
    expect(errorsOf(f)).toContain("schema");
  });
});

describe("hunt pass mark", () => {
  it("is reachable when every hazard fits in the marks allowed, at every level", () => {
    const f = sampleFactory;
    expect(huntPassReachable(f, { zones: ["z-machine"] })).toMatchObject({ ok: true, best: 100, hazards: 5 });
    // Two marks for five hazards: 100 × (0.7 × 0.4 + 0.3) + 10 = 68.
    expect(huntPassReachable(f, { zones: ["z-machine"], maxMarks: 2, passMark: 70 })).toMatchObject({ ok: false, best: 68, passMark: 70 });
    expect(huntPassReachable(f, { zones: ["z-machine"], maxMarks: 2, passMark: 60 }).ok).toBe(true);
  });
});

describe("export and import", () => {
  it("wraps the factory and reads it back, also from a bare factory file", () => {
    const f = make(templateFactory("printing"));
    const file = JSON.parse(JSON.stringify(factoryFile(f)));
    expect(file.format).toBe("4sim-factory");
    expect(validateFactory(unwrapFactoryFile(file))).toEqual({ ok: true, factory: f });
    expect(unwrapFactoryFile(f)).toBe(f);
  });
});
