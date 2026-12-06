import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { auditText } from "../auditText";
import { makeT, missingPhrases } from "../i18n-core";

// Round 5, task 15: with Finnish (or any other language) selected, the debrief, review, class and
// research views show no English. Every t()/t.n() phrase in those files must be translated.
const VIEWS = [
  "app/app/results/[runId]/page.tsx",
  "app/app/results/page.tsx",
  "app/app/classes/page.tsx",
  "components/debrief/Growth.tsx",
  "components/debrief/Learning.tsx",
  "components/debrief/TraceView.tsx",
  "components/dash/ResearcherHome.tsx",
  "components/dash/LearnerHome.tsx",
  "components/dash/LearnerGrowth.tsx",
  "components/DecisionShares.tsx",
];

const LIT = String.raw`"((?:[^"\\]|\\.)*)"`;
const unescape = (s: string) => s.replace(/\\(.)/g, "$1");

function phrases(file: string): string[] {
  const src = readFileSync(join(__dirname, "..", "..", file), "utf-8");
  const out = new Set<string>();
  for (const m of src.matchAll(
    new RegExp(String.raw`(?<![.\w])t\(\s*${LIT}`, "g"),
  ))
    out.add(unescape(m[1]));
  for (const m of src.matchAll(
    new RegExp(String.raw`\bt\.n\(\s*[^,]+,\s*${LIT}\s*,\s*${LIT}`, "g"),
  )) {
    out.add(unescape(m[1]));
    out.add(unescape(m[2]));
  }
  return [...out];
}

describe("results views are fully translated (round 5, task 15)", () => {
  it("finds the phrases (sanity check)", () => {
    expect(phrases(VIEWS[0])).toContain("Full transcript");
    expect(phrases("components/debrief/Growth.tsx")).toContain(
      "Correct this answer",
    );
  });

  for (const lang of ["fi", "el", "it", "sr", "pt"] as const)
    it(`has every phrase in ${lang}`, () => {
      const missing = VIEWS.flatMap((f) =>
        missingPhrases(lang, phrases(f)).map((p) => `${f}: ${p}`),
      );
      expect(missing).toEqual([]);
    });

  it("translates the review history notes", () => {
    const fi = makeT("fi");
    const en = makeT("en");
    expect(auditText(en, "approved, score 85")).toBe("Approved, score 85");
    expect(auditText(fi, "approved, score 85")).toBe("Hyväksytty, pisteet 85");
    expect(auditText(fi, "bulk approved, score 70")).toBe(
      "Hyväksytty joukolla, pisteet 70",
    );
    expect(auditText(en, "accepted 1 AI mark")).toBe("Accepted 1 AI mark");
    expect(auditText(en, "accepted 3 AI marks")).toBe("Accepted 3 AI marks");
    expect(auditText(fi, "score 60 → 72: {n} missed the hazard")).toBe(
      "Pisteet 60 → 72: {n} missed the hazard",
    );
    expect(auditText(fi, "reopened: wrong rubric")).toBe(
      "Avattu uudelleen: wrong rubric",
    );
    expect(auditText(fi, "something else")).toBe("something else");
  });

  it("pluralises the retention day count", () => {
    const en = makeT("en");
    const r = (n: number) =>
      en.n(n, "retention test after {n} day", "retention test after {n} days");
    expect(r(1)).toBe("retention test after 1 day");
    expect(r(21)).toBe("retention test after 21 days");
  });
});
