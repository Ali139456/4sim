import { describe, expect, it } from "vitest";
import { hiddenLine, migrateScenario, splitHidden } from "../migrations";
import { bundle } from "./fixture";

describe("hidden-knowledge migration", () => {
  it("splits the old one-string form into hidden + revealWhen", () => {
    expect(splitHidden("The gauge is broken. (Reveal only when: the learner asks about calibration.)")).toEqual({
      hidden: "The gauge is broken.",
      revealWhen: "the learner asks about calibration.",
    });
  });
  it("leaves plain secrets alone", () => {
    expect(splitHidden("Just a fact.")).toEqual({ hidden: "Just a fact." });
  });
  it("migrates every cast member of the 8D fixture without losing text", () => {
    const raw = structuredClone(bundle.scenario);
    const m = migrateScenario(raw);
    for (const [i, c] of m.cast.entries()) {
      if (!raw.cast[i].hidden) continue;
      expect(c.hidden).not.toContain("Reveal only when");
      expect(c.revealWhen).toBeTruthy();
      // Round trip: the one-line form is the original text.
      expect(hiddenLine(c)).toBe(raw.cast[i].hidden);
    }
  });
  it("is idempotent", () => {
    const once = migrateScenario(structuredClone(bundle.scenario));
    expect(migrateScenario(once)).toBe(once);
  });
});
