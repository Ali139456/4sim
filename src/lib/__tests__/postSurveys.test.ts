import { describe, expect, it } from "vitest";
import {
  TLX_SCALES,
  pageComplete,
  postPagePatch,
  postPages,
  postSurveysDue,
  type PostAnswers,
} from "../surveys";
import { newRun } from "../engine";
import { DEMO_PACKS } from "../demoPacks";
import type { Run, RunSurveys, Scenario } from "../types";

const s = DEMO_PACKS.find((p) => p.scenario.id === "sc-health-joinery")!
  .scenario as Scenario;
const items = s.testItems!;
const at = "2026-12-06T10:00:00.000Z";

describe("questionnaire partial save (round 5, task 16)", () => {
  it("post-test answered, sliders skipped: the post-test is kept", () => {
    const a: PostAnswers = {
      post: items.map((it) => it.correct),
      tlx: { mental: 40 },
      motivation: [],
      sus: [],
    };
    expect(pageComplete("post", a, items)).toBe(true);
    expect(pageComplete("tlx", a, items)).toBe(false);
    // "Next" on page 1 saves the post-test …
    let surveys: RunSurveys = {
      pre: { answers: [], score: 60, at },
      ...postPagePatch("post", a, items, [[0]], at),
    };
    // … "Skip the rest" on page 2 saves nothing half-done and marks the rest skipped.
    surveys = {
      ...surveys,
      ...postPagePatch("tlx", a, items, undefined, at),
      skipped: true,
    };
    expect(surveys.post?.score).toBe(100);
    expect(surveys.post?.order).toEqual([[0]]);
    expect(surveys.tlx).toBeUndefined();
    expect(surveys.skipped).toBe(true);
    // Before → after change is now available for the debrief.
    expect(surveys.post!.score - surveys.pre!.score).toBe(40);
  });

  it("saving a page removes it from what is still due", () => {
    const run: Run = { ...newRun(s, "learner"), status: "completed" };
    const due = postSurveysDue(s, run, []);
    expect(postPages(due)[0]).toBe("post");
    const a: PostAnswers = {
      post: items.map(() => 0),
      tlx: Object.fromEntries(TLX_SCALES.map((x) => [x.key, 50])),
      motivation: [],
      sus: [],
    };
    const after = {
      ...run,
      surveys: {
        ...postPagePatch("post", a, items, undefined, at),
        ...postPagePatch("tlx", a, items, undefined, at),
      },
    };
    const left = postSurveysDue(s, after, []);
    expect(left.post).toBe(false);
    expect(left.tlx).toBe(false);
    expect(after.surveys.tlx?.raw).toBe(50);
  });
});
