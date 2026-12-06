import { describe, expect, it } from "vitest";
import {
  FACTOR_CODE,
  factorCode,
  factorCodes,
  migrateScenario,
} from "../migrations";
import { seedFactors, seedScenarios } from "../seed";
import type { Scenario } from "../types";

describe("factor codes only (round 5 task 11)", () => {
  it("extracts the code from stored labels and finds codes for names", () => {
    expect(factorCode("I-01 Situational awareness")).toBe("I-01");
    expect(factorCode("I-07")).toBe("I-07");
    expect(factorCode(" s-6  Time pressure")).toBe("S-06");
    expect(factorCode("Safety culture")).toBe("S-16");
    expect(factorCode("time PRESSURE")).toBe("S-06");
    // Unknown entries are kept, not lost.
    expect(factorCode("Lighting")).toBe("Lighting");
    // A custom library is used for names.
    expect(factorCode("Noise", [{ code: "T-09", name: "Noise" }])).toBe("T-09");
  });

  it("dedupes and keeps the same array when nothing changes", () => {
    const list = ["I-07", "S-06"];
    expect(factorCodes(list)).toBe(list);
    expect(factorCodes(["I-01 Situational awareness", "I-01"])).toEqual([
      "I-01",
    ]);
  });

  it("migrates stored scenarios and their published copy", () => {
    const old = {
      ...seedScenarios[0],
      factors: ["I-01 Situational awareness", "S-16 Safety culture"],
      live: {
        ...seedScenarios[0],
        factors: ["T-03 Process variation"],
      },
    } as Scenario;
    const s = migrateScenario(old);
    expect(s.factors).toEqual(["I-01", "S-16"]);
    expect(s.live?.factors).toEqual(["T-03"]);
    // Already migrated: untouched.
    expect(migrateScenario(s)).toBe(s);
  });

  it("all seed and demo scenarios store codes only", () => {
    for (const s of seedScenarios.map(migrateScenario))
      for (const f of s.factors) expect(f).toMatch(FACTOR_CODE);
    for (const f of seedFactors) expect(f.code).toMatch(FACTOR_CODE);
  });
});
