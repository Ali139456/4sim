import { describe, expect, it } from "vitest";
import { dueEvents, applyStoryEvent, evaluateIndicators, validateScenario } from "../engine";
import { analyzeRoutes } from "../routeAnalysis";
import { redact } from "../pii";
import { capWords, checkReply, SAFE_LINE } from "../ai/safety";
import { matchIntent } from "../intent";
import { interjector, needsNudge, planTurn } from "../director";
import { hintsFor } from "../hints";
import { makeT } from "../i18n-core";
import type { Agent, Scenario } from "../types";
import { at, bundle, run, scenario } from "./fixture";

const agents = bundle.agents;

describe("story events (S11)", () => {
  const withEvents = (s: Scenario): Scenario => ({
    ...s,
    events: [
      { id: "call", title: "Customer calls", trigger: { kind: "minutes", value: 10 }, text: "The phone rings.", effects: { morale: -5 } },
      { id: "alarm", title: "Alarm", trigger: { kind: "kpi", kpi: "safety", op: "<", value: 40 }, effects: { production: -10 } },
    ],
  });
  it("fires a timed event once its time has come, and only once", () => {
    const s = withEvents(scenario());
    const r = run(s, [], { status: "in_progress" });
    const start = Date.parse(r.startedAt);
    expect(dueEvents(s, r, start + 5 * 60_000).map((e) => e.id)).toEqual([]);
    expect(dueEvents(s, r, start + 11 * 60_000).map((e) => e.id)).toEqual(["call"]);
    const fired = run(s, [{ kind: "event", eventId: "call", title: "Customer calls", at }], { status: "in_progress" });
    expect(dueEvents(s, fired, start + 20 * 60_000).map((e) => e.id)).toEqual([]);
  });
  it("fires on a KPI threshold and applies its effects", () => {
    const s = withEvents(scenario());
    const r = run(s, [], { kpis: { ...s.kpis, safety: 30 } });
    expect(dueEvents(s, r, Date.parse(r.startedAt)).map((e) => e.id)).toEqual(["alarm"]);
    const after = applyStoryEvent(s, r, s.events![1]);
    expect(after.kpis.production).toBe(s.kpis.production - 10);
  });
  it("flags an event that checks a missing variable", () => {
    const s: Scenario = { ...scenario(), events: [{ id: "x", title: "Bad", trigger: { kind: "var", varKey: "nope", op: ">=", value: 1 } }] };
    expect(validateScenario(s).some((i) => i.level === "error" && i.text.includes("Bad"))).toBe(true);
  });
});

describe("behaviour indicators (AS04)", () => {
  it("checks who was asked before a block was reached", () => {
    const s = scenario();
    const someone = s.cast[0].agentId;
    const decision = s.nodes.find((n) => n.type === "decision")!;
    s.indicators = [{ id: "i1", label: "Asked first", rule: { kind: "asked", agentId: someone, beforeBlock: decision.id } }];
    const asked = run(s, [
      { kind: "learner", text: "What happened?", to: someone, at },
      { kind: "decision", blockId: decision.id, optionId: decision.data.options![0].id, label: "x", effects: {}, at },
    ]);
    const late = run(s, [
      { kind: "decision", blockId: decision.id, optionId: decision.data.options![0].id, label: "x", effects: {}, at },
      { kind: "learner", text: "What happened?", to: someone, at },
    ]);
    expect(evaluateIndicators(s, asked)[0].met).toBe(true);
    expect(evaluateIndicators(s, late)[0].met).toBe(false);
  });
});

describe("score budget per route (B38)", () => {
  it("finds every ending and a score range for each", () => {
    const s = scenario();
    const budget = analyzeRoutes(s).endings;
    expect(budget.length).toBe(s.nodes.filter((n) => n.type === "end").length);
    for (const r of budget.filter((x) => x.routes)) expect(r.max).toBeGreaterThanOrEqual(r.min);
  });
});

describe("expert check (B13)", () => {
  it("an unchecked AI fact blocks publishing until an expert confirms it", () => {
    const s = scenario();
    s.nodes[1].data.needsCheck = "Torque limit of 45 Nm";
    expect(validateScenario(s).some((i) => i.level === "error" && i.text.includes("expert check"))).toBe(true);
    s.nodes[1].data.checkedBy = { by: "Expert", at };
    expect(validateScenario(s).some((i) => i.text.includes("expert check"))).toBe(false);
  });
});

describe("personal data redaction (G05)", () => {
  it("removes emails, phone numbers, ID codes and known names", () => {
    const r = redact("I'm Maria Rossi, call me on +358 40 123 4567 or maria.rossi@example.com, id 131052-308T", ["Maria Rossi"]);
    expect(r.text).not.toMatch(/Maria|Rossi|4567|example\.com|131052/);
    expect(r.kinds).toEqual(expect.arrayContaining(["email", "phone", "id", "name"]));
  });
  it("leaves process numbers alone", () => {
    expect(redact("Bleed the air to 0 bar, torque 45 Nm, 6 bar max, 2 people").count).toBe(0);
  });
});

describe("reply safety check (Q02)", () => {
  it("passes a normal line", () => {
    expect(checkReply("We need the line running by two. What's the hold-up?").verdict).toBe("pass");
  });
  it("blocks a character claiming to be human, with a safe line", () => {
    const r = checkReply("Don't worry, I'm a real human, not an AI.");
    expect(r.verdict).toBe("blocked");
    expect(r.text).toBe(SAFE_LINE);
  });
  it("blocks personal data and quoted red lines", () => {
    expect(checkReply("Mail me at jari@plant.fi").verdict).toBe("blocked");
    expect(checkReply("Honestly, it's fine, just restart.", { redLines: ['Never say "it\'s fine"'] }).verdict).toBe("blocked");
  });
  it("trims lines over 60 words at a sentence end", () => {
    const long = Array.from({ length: 12 }, (_, i) => `This is sentence number ${i} here.`).join(" ");
    const r = checkReply(long);
    expect(r.verdict).toBe("trimmed");
    expect(r.text.split(/\s+/).length).toBeLessThanOrEqual(60);
    expect(capWords("short line")).toBe("short line");
  });
});

describe("free text to actions (A25)", () => {
  const options = [
    { id: "stop", label: "Stop the line and isolate the press" },
    { id: "run", label: "Keep running and inspect at the next break" },
    { id: "call", label: "Call the quality engineer to check the parts" },
  ];
  it("maps a clear sentence to the right option with high confidence", () => {
    const m = matchIntent("I'd stop the line right away and isolate it", options);
    expect(m.optionId).toBe("stop");
    expect(m.confidence).toBeGreaterThan(0.5);
  });
  it("returns no action for unrelated text", () => {
    expect(matchIntent("what is the weather like", options).optionId).toBeNull();
  });
});

describe("Director (A22)", () => {
  const cast = agents.slice(0, 3) as Agent[];
  const first = (a: Agent) => a.name.split(" ")[0];
  it("answers with the addressed character, and named ones after", () => {
    expect(planTurn("hello", cast[0].id, cast)).toEqual([cast[0].id]);
    expect(planTurn(`What does @${first(cast[1])} think?`, cast[0].id, cast)).toEqual([cast[1].id]);
    expect(planTurn("What do you all think, everyone?", cast[0].id, cast)).toHaveLength(2);
  });
  it("lets a named character react once", () => {
    expect(interjector(`Ask ${first(cast[2])}, she was there.`, cast[0].id, cast, [cast[0].id])?.id).toBe(cast[2].id);
    expect(interjector("No idea.", cast[0].id, cast, [cast[0].id])).toBeNull();
  });
  it("nudges after four chat messages at one decision", () => {
    const ev = (text: string) => ({ kind: "learner" as const, text, to: cast[0].id, at });
    const base = [{ kind: "decision" as const, blockId: "d", optionId: "", label: "", effects: {}, at }];
    expect(needsNudge(run(scenario(), [...base, ev("a"), ev("b"), ev("c")]), "d")).toBe(false);
    expect(needsNudge(run(scenario(), [...base, ev("a"), ev("b"), ev("c"), ev("d")]), "d")).toBe(true);
  });
});

describe("Coach hints (P09)", () => {
  it("gives three hints, from general to specific, for a decision", () => {
    const s = scenario();
    const d = s.nodes.find((n) => n.type === "decision")!;
    const h = hintsFor(s, d, agents, [], makeT("en"));
    expect(h.length).toBe(3);
    expect(h[2]).toContain("Look again at");
  });
  it("uses the author's own hints when written", () => {
    const s = scenario();
    const d = { ...s.nodes.find((n) => n.type === "decision")!, data: { ...s.nodes.find((n) => n.type === "decision")!.data, hints: ["Mine"] } };
    expect(hintsFor(s, d, agents, [], makeT("en"))).toEqual(["Mine"]);
  });
});
