import { describe, expect, it } from "vitest";
import { blockTexts, searchBlocks } from "../blockSearch";
import { seedScenarios } from "../seed";

const s = seedScenarios.find((x) => x.id === "sc-line3")!;
const ids = (q: string, o?: Parameters<typeof searchBlocks>[2]) =>
  searchBlocks(s, q, o).map((h) => h.block.id);

describe("builder block search (round 5 task 14)", () => {
  it("finds blocks by title, phase or id, ignoring case", () => {
    expect(ids("MIKA OFFERS")).toEqual(["a2"]);
    expect(ids("d1")[0]).toBe("d1");
    expect(searchBlocks(s, "  ")).toEqual([]);
  });

  it("finds blocks by their text, options, feedback and intent", () => {
    // Scripted line only (not in any title).
    const truck = searchBlocks(s, "truck leaves at four");
    expect(truck.map((h) => h.block.id)).toEqual(["a1"]);
    expect(truck[0].where).toBe("text");
    expect(truck[0].snippet).toContain("truck leaves at four");
    // An option label, and option feedback.
    expect(ids("SOP-LOTO-03")).toContain("d1");
    expect(ids("residual air pressure")).toContain("d1");
    // An AI line's intent; whitespace in the query is folded.
    expect(ids("guard   open quickly")).toEqual([]);
    expect(ids("pull the film out quickly")).toEqual(["a2"]);
  });

  it("puts title hits before text hits and keeps the limit", () => {
    const hits = searchBlocks(s, "mika");
    expect(hits[0]).toMatchObject({ where: "title" });
    const firstText = hits.findIndex((h) => h.where === "text");
    expect(firstText).toBeGreaterThan(0);
    expect(hits.slice(firstText).every((h) => h.where === "text")).toBe(true);
    expect(searchBlocks(s, "e", { limit: 3 })).toHaveLength(3);
  });

  it("matches the speaker's name when a lookup is given", () => {
    const nameOf = (id: string) =>
      id === "ag-jari" ? "Jari Virtanen" : undefined;
    expect(ids("virtanen")).toEqual([]);
    expect(ids("virtanen", { nameOf })).toEqual(["a1"]);
    expect(
      blockTexts(
        s.nodes.find((b) => b.id === "a1")!,
        nameOf,
      ),
    ).toContain("Jari Virtanen");
  });

  it("cuts long texts to a short piece around the match", () => {
    const [hit] = searchBlocks(s, "film is wrapped");
    expect(hit.block.id).toBe("m1");
    expect(hit.snippet!.length).toBeLessThanOrEqual(62);
    expect(hit.snippet).toMatch(/^….*film is wrapped/);
    const [early] = searchBlocks(s, "shift team leader");
    expect(early.snippet).toMatch(/shift team leader.*…$/);
  });
});
