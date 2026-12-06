import { describe, expect, it } from "vitest";
import { makeT } from "../i18n-core";
import { seedScenarios } from "../seed";
import {
  applyTranslations,
  isTranslation,
  nativeReview,
  needsNativeReview,
  reviewIssues,
} from "../translateScenario";
import type { Scenario } from "../types";

const source = seedScenarios.find((s) => s.id === "sc-nh3-leak")!;
const translated = (): Scenario => ({
  ...applyTranslations(source, { title: "Ammoniakkivuoto" }, "fi"),
  id: "sc-fi",
});

describe("translation review flag (round 5 task 13)", () => {
  it("a new translation is a draft that needs a native speaker's check", () => {
    const s = translated();
    expect(isTranslation(s)).toBe(true);
    expect(s.status).toBe("draft");
    expect(needsNativeReview(s)).toBe(true);
    // Publishing is blocked until the box is ticked.
    const issues = reviewIssues(s);
    expect(issues).toHaveLength(1);
    expect(issues[0].level).toBe("error");
    expect(issues[0].text).toContain("Reviewed by a native speaker");
    expect(reviewIssues(s, makeT("fi"))[0].text).not.toBe(issues[0].text);
  });

  it("ticking the box clears it; unticking brings it back", () => {
    const s = {
      ...translated(),
      translationReview: nativeReview(true, "Aino", "2026-12-06"),
    };
    expect(s.translationReview).toEqual({
      status: "reviewed",
      by: "Aino",
      at: "2026-12-06",
    });
    expect(needsNativeReview(s)).toBe(false);
    expect(reviewIssues(s)).toEqual([]);
    expect(
      needsNativeReview({
        ...s,
        translationReview: nativeReview(false, "Aino"),
      }),
    ).toBe(true);
  });

  it("originals and older published translations are not flagged", () => {
    expect(needsNativeReview(source)).toBe(false);
    for (const s of seedScenarios) expect(reviewIssues(s)).toEqual([]);
    const { translationReview: _r, ...old } = translated();
    void _r;
    expect(needsNativeReview({ ...old, status: "published" })).toBe(false);
    // An older translated draft (made before the flag existed) still needs the check.
    expect(needsNativeReview(old)).toBe(true);
  });
});
