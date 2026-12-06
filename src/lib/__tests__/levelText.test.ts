import { describe, expect, it } from "vitest";
import {
  levelSupportLines,
  levelTexts,
  SUPPORT_REMOVED_TEXT,
} from "../levelText";
import { DEMO_PACKS } from "../demoPacks";
import { makeT } from "../i18n-core";
import type { Scenario } from "../types";

describe("level card text (round 5, task 3)", () => {
  it("says 'Support removed' only on the level that removes support", () => {
    for (const p of DEMO_PACKS) {
      const texts = levelTexts(p.scenario as Scenario);
      expect(texts[1].join(" ")).not.toContain("Support removed");
      expect(texts[2].join(" ")).not.toContain("Support removed");
      expect(texts[3]).toEqual([SUPPORT_REMOVED_TEXT]);
    }
  });

  it("describes the real support of the other levels", () => {
    const s = { advisor: { name: "FLOW", wrongRate: 25 } } as Scenario;
    expect(levelSupportLines({ hints: "full" }, s)).toEqual([
      "Coach: up to 3 hints per step.",
      "The AI Advisor recommends an option.",
    ]);
    expect(levelSupportLines({ hints: "partial" }, {} as Scenario)).toEqual([
      "Coach: the first hint only.",
    ]);
    expect(
      levelSupportLines({ hints: "full" }, { hintsAllowed: false } as Scenario),
    ).toEqual(["No Coach hints."]);
  });

  it("has a translation for every line", () => {
    const t = makeT("fi");
    const all = DEMO_PACKS.flatMap((p) =>
      Object.values(levelTexts(p.scenario as Scenario)).flat(),
    );
    for (const x of all) expect(t(x)).not.toBe(x);
  });
});
