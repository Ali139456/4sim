import { describe, expect, it } from "vitest";
import {
  inlineLines,
  parseMarkdown,
  stripMarkdown,
  tokenizeInline,
} from "../markdown";

// Text as it appears in the trainer review and debrief transcript (round 5, task 4).
const CASE = [
  "## Case file 1/2 · Ammonia leak",
  "Name the **immediate, underlying and root causes**. Ask the *production supervisor*.",
  "",
  "| Gauge | Reading |",
  "|---|---|",
  "| NH3 | 35 ppm |",
  "",
  "- isolate the valve",
  "- call the `ERT`",
  "1. first",
  "2. second",
].join("\n");

const flat = (src: string) =>
  inlineLines(src)
    .flatMap((l) => tokenizeInline(l).map((x) => x.s))
    .join("\n");

describe("Markdown parsing (round 5, task 4)", () => {
  it("parses headings, paragraphs, tables and lists", () => {
    const blocks = parseMarkdown(CASE);
    expect(blocks.map((b) => b.t)).toEqual(["h", "p", "table", "ul", "ol"]);
    expect(blocks[0]).toEqual({
      t: "h",
      level: 2,
      text: "Case file 1/2 · Ammonia leak",
    });
    expect(blocks[2]).toEqual({
      t: "table",
      head: ["Gauge", "Reading"],
      rows: [["NH3", "35 ppm"]],
    });
  });

  it("tokenises bold, italics and code", () => {
    expect(tokenizeInline("a **b** *c* _d_ `e` __f__")).toEqual([
      { t: "text", s: "a " },
      { t: "b", s: "b" },
      { t: "text", s: " " },
      { t: "i", s: "c" },
      { t: "text", s: " " },
      { t: "i", s: "d" },
      { t: "text", s: " " },
      { t: "code", s: "e" },
      { t: "text", s: " " },
      { t: "b", s: "f" },
    ]);
    expect(tokenizeInline("plain 3 * 4 = 12")).toEqual([
      { t: "text", s: "plain 3 * 4 = 12" },
    ]);
  });

  it("leaves no raw **, ## or |---| in what the views show", () => {
    for (const out of [flat(CASE), stripMarkdown(CASE)]) {
      expect(out).not.toContain("**");
      expect(out).not.toContain("##");
      expect(out).not.toContain("|---|");
      expect(out).not.toMatch(/\|/);
    }
    expect(inlineLines(CASE)).toContain("NH3 · 35 ppm");
    expect(inlineLines(CASE)).toContain("• isolate the valve");
    expect(inlineLines(CASE)).toContain("2. second");
  });

  it("drops a stray divider row and keeps plain text unchanged", () => {
    expect(parseMarkdown("text\n|---|---|\nmore")).toEqual([
      { t: "p", lines: ["text", "more"] },
    ]);
    expect(stripMarkdown("Just a line.")).toBe("Just a line.");
    expect(stripMarkdown(undefined)).toBe("");
    expect(stripMarkdown("Ask **Mia**:\n### Why?")).toBe("Ask Mia: Why?");
  });

  it("never returns HTML: tags stay as text", () => {
    const toks = tokenizeInline("<script>alert(1)</script> **x**");
    expect(toks[0]).toEqual({ t: "text", s: "<script>alert(1)</script> " });
  });
});
