// Virtual factory F4: inspect panel (observations, visible state, linked documents with "Available
// from", people nearby) and the anti-spoiler rules (spec §3.3).
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { sampleFactory, SAMPLE_CAST } from "../factory/sample";
import { assetDocs, learnerAccess, observationText, peopleHere, playDocAccess, visibleState } from "../factory/inspect";
import { InspectPanel } from "../../components/factory/InspectPanel";
import { LIGHT } from "../factory/assets/palette";
import { HAZARD_TYPES, type Asset } from "../factory/types";
import type { KnowledgeDoc, Run, Scenario } from "../types";

const f = sampleFactory;
const doc = (id: string, o: Partial<KnowledgeDoc> = {}): KnowledgeDoc => ({ id, title: `Doc ${id}`, kind: "Note", content: "…", approved: true, learnerVisible: true, createdAt: "", ...o });
const knowledge = [doc("k-open"), doc("k-hidden", { learnerVisible: false }), doc("k-draft", { approved: false }), doc("k-later")];

describe("observation text", () => {
  it("fills {state.key} from the current state", () => {
    expect(observationText({ observation: "Gauge: {state.dpKpa} kPa, alarm {state.alarm}.", state: { dpKpa: 2.4, alarm: false } })).toBe("Gauge: 2.4 kPa, alarm no.");
    expect(observationText({ observation: "Last entry {state.weeks} weeks ago.", state: {} })).toBe("Last entry — weeks ago.");
    expect(observationText({ observation: "No placeholders.", state: { a: 1 } })).toBe("No placeholders.");
  });
  it("follows state changes", () => {
    const a = f.assets.find((x) => x.id === "a-planer")!;
    expect(observationText(a)).toContain("9 weeks");
    expect(observationText({ ...a, state: { ...a.state, knivesWeeks: 1 } })).toContain("1 weeks");
  });
  it("visible state comes from the drawing's neutral labels", () => {
    const d = f.assets.find((x) => x.id === "a-dust")!;
    expect(visibleState(d).length).toBeGreaterThan(0);
  });
});

describe("linked documents", () => {
  const a = { docIds: ["k-later", "k-open", "k-hidden", "k-draft", "k-missing"] };
  it("shows learner-visible, approved documents in the asset's order", () => {
    expect(assetDocs(a, knowledge, learnerAccess).map((l) => [l.doc.id, l.open])).toEqual([["k-later", true], ["k-open", true]]);
  });
  it("respects \"Available from\" during a run", () => {
    const s = { nodes: [{ id: "b1" }, { id: "b2" }], docRelease: { "k-later": "b2" } } as unknown as Scenario;
    const early = { events: [], currentBlockId: "b1", status: "in_progress" } as unknown as Run;
    const reached = { events: [{ kind: "block_enter", blockId: "b2", at: "" }], currentBlockId: "b2", status: "in_progress" } as unknown as Run;
    expect(assetDocs(a, knowledge, playDocAccess(s, early)).map((l) => [l.doc.id, l.open])).toEqual([["k-later", false], ["k-open", true]]);
    expect(assetDocs(a, knowledge, playDocAccess(s, reached)).every((l) => l.open)).toBe(true);
    expect(assetDocs(a, knowledge, playDocAccess(s, { ...early, status: "completed" })).every((l) => l.open)).toBe(true);
  });
});

describe("people nearby", () => {
  it("lists the people in the asset's zone", () => {
    expect(peopleHere(f, "z-machine").map((p) => p.agentId)).toEqual(["sample-anna"]);
    expect(peopleHere(f, "z-break")).toEqual([]);
  });
});

describe("anti-spoiler (spec §3.3)", () => {
  const panel = (a: Asset) =>
    renderToStaticMarkup(
      createElement(InspectPanel, {
        asset: a,
        zone: f.zones.find((z) => z.id === a.zoneId),
        pal: LIGHT,
        docs: assetDocs(a, knowledge, learnerAccess),
        people: peopleHere(f, a.zoneId),
        cast: SAMPLE_CAST,
        onOpenDoc: () => {},
        onAsk: () => {},
        onClose: () => {},
      }),
    );
  const forbidden = new RegExp(
    ["hazard", "distractor", "hotspot", "severity", "likelihood", "critical", "explanation", "SAMPLE-EXPLANATION-TEXT", "h-sample-noise", ...HAZARD_TYPES.filter((h) => h.includes("_"))].join("|"),
    "i",
  );
  it("no panel contains hotspot kind, hazard type or explanation text", () => {
    for (const a of f.assets) expect(panel(a), a.id).not.toMatch(forbidden);
  });
  it("the panel of a hazard asset is built exactly like any other", () => {
    // Strip the texts and drawings: the remaining structure must be identical.
    const shape = (html: string) =>
      html
        .replace(/<svg[\s\S]*?<\/svg>/g, "<svg/>")
        .replace(/>[^<]*</g, "><")
        .replace(/(data-inspect|aria-label|title|style)="[^"]*"/g, "$1")
        .replace(/<li><button[^]*?<\/li>/g, "<li/>");
    const hazard = f.assets.find((a) => a.id === "a-planer")!;
    const plain = { ...f.assets.find((a) => a.id === "a-bench")!, docIds: hazard.docIds };
    const plainWithFacts = { ...plain, type: hazard.type, state: hazard.state };
    expect(shape(panel(plainWithFacts))).toBe(shape(panel(hazard)));
  });
});
