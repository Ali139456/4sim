import { describe, expect, it } from "vitest";
import { acceptAllAi, approvePatch, canBulkApprove, unmarkedAnswers } from "../review";
import { answerRows, decisionShareRows, runRecords } from "../researchExport";
import { at, run, scenario } from "./fixture";
import type { AiMark, Competency } from "../types";

const ai = (rating: AiMark["rating"], score: number): AiMark => ({ rating, score, evidence: "", rationale: "", confidence: "medium", at });
const s = scenario();
const comps: Competency[] = ["cp-safe", "cp-comm", "cp-prob", "cp-data"].map((id) => ({
  id,
  code: id.toUpperCase(),
  name: id,
  description: "",
  levels: [{ label: "Not yet", descriptor: "" }, { label: "Developing", descriptor: "" }, { label: "Competent", descriptor: "" }],
}));
const base = run(
  s,
  [
    { kind: "learner", blockId: "q1", text: "Quarantine every box from week 41 and sort at Varjo.", at },
    { kind: "learner", text: "Kaisa, should we tell Varjo about the trucks?", to: "ag-kaisa", at },
    { kind: "reveal", agentId: "ag-kaisa", at },
    { kind: "agent", agentId: "ag-kaisa", text: "Yes.", ai: false, fallback: true, at },
    { kind: "doc_open", docId: "kb-8d-case", title: "Case background", at },
    { kind: "learner", blockId: "q3", text: "Hydrogen embrittlement from a short bake.", at },
    { kind: "decision", blockId: "d1", optionId: "o1", label: "Contain", effects: {}, at },
  ],
  {
    lang: "fi",
    scenarioVersion: 2,
    reflection: [{ prompt: "What would you do differently?", text: "Ask the lab earlier.", at }],
    assessment: { ai: { "0": ai("partly", 60), "5": ai("met", 88) }, aiStatus: "done" },
  },
);

describe("trainer review", () => {
  it("lists answers without a trainer mark (not chat messages)", () => {
    expect(unmarkedAnswers(s, base)).toEqual(["0", "5"]);
  });
  it("accept all AI marks fills every unmarked answer", () => {
    const a = acceptAllAi(s, base, "Trainer")!;
    expect(a.answers?.["0"]).toMatchObject({ rating: "partly", acceptedAi: true, by: "Trainer" });
    expect(a.answers?.["5"]?.rating).toBe("met");
  });
  it("bulk approve needs a mark for every answer", () => {
    expect(canBulkApprove(s, base)).toBe(true);
    expect(canBulkApprove(s, { ...base, assessment: { ai: { "0": ai("met", 90) } } })).toBe(false);
  });
  it("approving writes the audit trail and fixes the score", () => {
    const p = approvePatch(s, base, "Trainer");
    expect(p.review).toBe("approved");
    expect(p.audit?.at(-1)?.action).toMatch(/^approved, score \d+$/);
  });
});

describe("research export (T19)", () => {
  const marked = { ...base, assessment: { ...base.assessment, answers: { "0": { rating: "met" as const, reason: "All boxes and the customer stock covered", by: "T", at } } } };
  const o = { who: () => "P-001", research: true, competencies: comps };

  it("has one answer row per written answer with AI and trainer marks", () => {
    const rows = answerRows([marked], [s], o);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ block: "q1", ai_mark: "partly", ai_score: 60, ai_confidence: "medium", trainer_mark: "met", trainer_reason: "All boxes and the customer stock covered", competency: "CP-SAFE" });
    expect(rows[1]).toMatchObject({ block: "q3", trainer_mark: "", ai_mark: "met" });
  });
  it("run rows carry language, version, reflection, counts and competencies", () => {
    const [r] = runRecords([marked], [s], o);
    expect(r).toMatchObject({ language: "fi", scenario_version: 2, n_answers: 2, n_messages: 1, n_doc_opens: 1, n_reveals: 1, n_fallbacks: 1 });
    expect(r.reflection).toContain("Ask the lab earlier.");
    expect(r.competencies).toMatch(/CP-SAFE=Competent \(1\)/);
    expect(r.competencies).toMatch(/CP-PROB=.* \(1\) provisional/);
    expect(r.participant).toBe("P-001");
  });
  it("decision shares export one row per option", () => {
    const rows = decisionShareRows([marked], [s]);
    expect(rows.filter((r) => r.block === "d1")).toHaveLength(3);
    expect(rows.find((r) => r.block === "d1" && r.count === 1)?.pct).toBe(100);
  });
});
