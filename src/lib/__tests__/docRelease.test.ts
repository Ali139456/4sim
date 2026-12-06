import { describe, expect, it } from "vitest";
import { DEMO_PACKS } from "../demoPacks";
import { docReleased, learnerDocs } from "../docs";
import { newRun } from "../engine";
import type { Run, Scenario } from "../types";

const pack = DEMO_PACKS.find((p) => p.scenario.id === "sc-nh3-leak")!;
const RECORDS = "kb-nh3-data";

describe("documents released at a point in the story (round 5 task 10)", () => {
  const s: Scenario = { ...pack.scenario, docRelease: { [RECORDS]: "m4" } };
  const narration = (blockId: string) => ({
    kind: "narration" as const,
    blockId,
    text: "",
    at: "",
  });

  it("keeps the records hidden until the investigation phase (m4)", () => {
    const run = newRun(s, "Learner");
    expect(docReleased(s, run, RECORDS)).toBe(false);
    // Other documents are open from the start.
    expect(docReleased(s, run, "kb-nh3-erp")).toBe(true);
    // Before the investigation: the night-shift blocks have played.
    const night: Run = {
      ...run,
      events: [narration("m1"), narration("m3")],
      currentBlockId: "q1",
    };
    expect(docReleased(s, night, RECORDS)).toBe(false);
    // The run reaches m4: the records open.
    expect(docReleased(s, { ...night, currentBlockId: "m4" }, RECORDS)).toBe(
      true,
    );
    const later: Run = {
      ...night,
      events: [...night.events, narration("m4")],
      currentBlockId: "a3",
    };
    expect(docReleased(s, later, RECORDS)).toBe(true);
    // After the end everything is open (debrief).
    expect(docReleased(s, { ...night, status: "completed" }, RECORDS)).toBe(
      true,
    );
  });

  it("opens from the start when no block is set or the block is gone", () => {
    const run = newRun(pack.scenario, "Learner");
    expect(docReleased(pack.scenario, run, RECORDS)).toBe(true);
    const gone = { ...s, docRelease: { [RECORDS]: "deleted-block" } };
    expect(docReleased(gone, run, RECORDS)).toBe(true);
  });

  it("does not change which documents are case documents", () => {
    const ids = (x: Scenario) =>
      learnerDocs(x, pack.agents, pack.knowledge).map((d) => d.id);
    expect(ids(s)).toEqual(ids(pack.scenario));
    expect(ids(s)).toContain(RECORDS);
  });
});
