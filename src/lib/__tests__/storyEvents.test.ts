import { describe, expect, it } from "vitest";
import { migrateEvent, migrateScenario } from "../migrations";
import { eventHasMessage, eventLine, eventMessage } from "../storyEvents";
import { validateScenario } from "../engine";
import { DEMO_PACKS } from "../demoPacks";
import type { Scenario, StoryEvent } from "../types";

const base: StoryEvent = {
  id: "ev1",
  title: "Rescue dispatcher calls",
  trigger: { kind: "minutes", value: 4 },
};
const nh3 = () =>
  structuredClone(
    DEMO_PACKS.find((p) => p.scenario.id === "sc-nh3-leak")!.scenario,
  ) as Scenario;

describe("story event messages (round 5, task 1)", () => {
  it("shows the message text, else a speaker-less line as narration", () => {
    expect(eventMessage({ ...base, text: "Your phone rings" })).toBe(
      "Your phone rings",
    );
    expect(eventMessage({ ...base, text: "", line: "Your phone rings" })).toBe(
      "Your phone rings",
    );
    // With a speaker the line is the character's, not the message.
    expect(eventMessage({ ...base, agentId: "a1", line: "Hello" })).toBe("");
    expect(eventLine({ ...base, agentId: "a1", line: "Hello" })).toBe("Hello");
    expect(eventLine({ ...base, line: "Hello" })).toBe("");
  });

  it("migrates line → text when there is no text and no speaker", () => {
    const old = { ...base, text: "", line: "Your phone rings: the dispatcher" };
    expect(migrateEvent(old)).toEqual({
      ...base,
      text: "Your phone rings: the dispatcher",
    });
    const spoken = { ...base, agentId: "a1", line: "Where's my order?" };
    expect(migrateEvent(spoken)).toBe(spoken);
    const both = { ...base, text: "Msg", line: "extra" };
    expect(migrateEvent(both)).toBe(both);
  });

  it("migrates the scenario and its live copy, and is idempotent", () => {
    const s = nh3();
    const msg = s.events![0].text!;
    s.events = [{ ...s.events![0], text: "", line: msg }];
    s.live = { ...s, live: undefined } as Scenario;
    const m = migrateScenario(s);
    expect(m.events![0].text).toBe(msg);
    expect(m.events![0].line).toBeUndefined();
    expect(m.live!.events![0].text).toBe(msg);
    expect(migrateScenario(m)).toBe(m);
  });

  it("leaves the demo scenarios as they are", () => {
    for (const p of DEMO_PACKS)
      expect(migrateScenario(p.scenario as Scenario)).toBe(p.scenario);
  });

  it("validation reports an event with no message", () => {
    const s = nh3();
    expect(eventHasMessage(s.events![0])).toBe(true);
    s.events = [{ ...s.events![0], text: "", line: "" }];
    expect(
      validateScenario(s).some(
        (i) => i.level === "error" && i.text.includes("has no message"),
      ),
    ).toBe(true);
    s.events = [{ ...s.events![0], agentId: s.cast[0].agentId, line: "Hi" }];
    expect(
      validateScenario(s).some((i) => i.text.includes("has no message")),
    ).toBe(false);
  });
});
