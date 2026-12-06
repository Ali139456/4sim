import { describe, expect, it } from "vitest";
import { makeT } from "../i18n-core";

const LANGS = ["fi", "el", "it", "sr", "pt"] as const;

describe("player small fixes (round 5, task 15)", () => {
  it("names the free-text send button in every language", () => {
    for (const l of LANGS)
      expect(makeT(l)("Send my decision")).not.toBe("Send my decision");
  });

  it("ends the advisor quote without an extra full stop", () => {
    expect(
      makeT("en")("My recommendation: “{label}”", { label: "Stop the line" }),
    ).toBe("My recommendation: “Stop the line”");
    for (const l of LANGS) {
      const q = makeT(l)("My recommendation: “{label}”", { label: "Stop." });
      expect(q).toContain("Stop.");
      expect(q).not.toMatch(/[”»"]\.$/);
    }
  });

  it("pluralises the counts on the briefing card", () => {
    const t = makeT("en");
    expect(t.n(1, "Minute", "Minutes")).toBe("Minute");
    expect(t.n(30, "Minute", "Minutes")).toBe("Minutes");
    expect(t.n(1, "Decision", "Decisions")).toBe("Decision");
    expect(t.n(2, "Written answer", "Written answers")).toBe("Written answers");
    for (const l of LANGS) expect(makeT(l)("Minute")).not.toBe("Minute");
  });
});
