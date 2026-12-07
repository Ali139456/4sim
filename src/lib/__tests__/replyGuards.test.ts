import { describe, expect, it, vi } from "vitest";
import {
  cleanReplyMarkup,
  guardSecretOverlap,
  longestCopiedRun,
  COPIED_RUN_LIMIT,
  OVERLAP_LIMIT,
  secretFacts,
  secretOverlap,
} from "../ai/replyGuards";
import { DEMO_PACKS } from "../demoPacks";

const hiddenOf = (agentId: string) =>
  DEMO_PACKS.flatMap((p) => p.scenario.cast).find((c) => c.agentId === agentId)!
    .hidden!;
const TAPIO = hiddenOf("ag-tapio");
const PETTERI = hiddenOf("ag-petteri");

describe("secrets go to the model as facts (round 6 task 3)", () => {
  it("splits the hidden text into short facts without quote marks", () => {
    expect(secretFacts(TAPIO)).toEqual([
      "There are two quick-change zero-point clamping plates in the tool store, bought in 2019 for cell 2 and never installed",
      "They would cut fixture mounting and alignment from 15 minutes to about 3",
    ]);
    const raimo = secretFacts(hiddenOf("ag-raimo"));
    expect(raimo.join(" ")).toContain("because he listens to the machine to");
    expect(raimo.join(" ")).not.toMatch(/'/);
    expect(secretFacts(hiddenOf("ag-tiina"))[2]).toMatch(
      /^She strongly recommends acting on the planer first/,
    );
    expect(secretFacts("He hasn't told anyone; it hurts.")).toEqual([
      "He hasn't told anyone",
      "It hurts",
    ]);
  });
});

describe("overlap guard on revealed secrets (round 6 task 3)", () => {
  const verbatim =
    "I timed my own changeovers last spring and wrote down that almost a third of the time is searching for tools and waiting for the forklift.";
  const paraphrase =
    "Honestly, I clocked myself last spring: about a third of every changeover goes on hunting for tools and standing around for the forklift.";

  it("measures copied 3-word runs, not shared single words", () => {
    expect(secretOverlap(verbatim, PETTERI)).toBeGreaterThan(OVERLAP_LIMIT);
    expect(secretOverlap(paraphrase, PETTERI)).toBeLessThanOrEqual(
      OVERLAP_LIMIT,
    );
    expect(secretOverlap("Ok.", PETTERI)).toBe(0);
  });

  it("regenerates exactly once when the first try is near word for word", async () => {
    // Mocked model: copies the secret first, paraphrases when told to.
    const generate = vi.fn(async (retry: boolean) =>
      retry ? paraphrase : verbatim,
    );
    const r = await guardSecretOverlap(PETTERI, generate);
    expect(generate).toHaveBeenCalledTimes(2);
    expect(generate.mock.calls.map((c) => c[0])).toEqual([false, true]);
    // The retry is shown the copied first try.
    expect((generate.mock.calls[1] as unknown[])[1]).toBe(verbatim);
    expect(r).toMatchObject({ text: paraphrase, retried: true });
  });

  it("never retries more than once, even when the retry copies too", async () => {
    const generate = vi.fn(async () => verbatim);
    const r = await guardSecretOverlap(PETTERI, generate);
    expect(generate).toHaveBeenCalledTimes(2);
    expect(r.retried).toBe(true);
  });

  it("keeps the first try when the retry copies even more", async () => {
    const partly =
      "I timed my own changeovers last spring and almost a third of the time is searching for tools, honestly.";
    expect(secretOverlap(partly, PETTERI)).toBeGreaterThan(OVERLAP_LIMIT);
    expect(secretOverlap(partly, PETTERI)).toBeLessThan(
      secretOverlap(verbatim, PETTERI),
    );
    const generate = vi.fn(async (retry: boolean) => (retry ? verbatim : partly));
    const r = await guardSecretOverlap(PETTERI, generate);
    expect(r).toMatchObject({ text: partly, retried: true });
  });

  it("keeps a good paraphrase and lines without a secret as they are", async () => {
    const good = vi.fn(async () => paraphrase);
    expect(await guardSecretOverlap(PETTERI, good)).toMatchObject({
      text: paraphrase,
      retried: false,
    });
    expect(good).toHaveBeenCalledTimes(1);
    const noSecret = vi.fn(async () => verbatim);
    expect((await guardSecretOverlap(undefined, noSecret)).retried).toBe(false);
    expect(noSecret).toHaveBeenCalledTimes(1);
  });
});

describe("stray markup in AI replies (round 6 task 2)", () => {
  it("repairs the stored Tapio reply", () => {
    const r = cleanReplyMarkup(
      "There are two zero-point plates, bought back in 2>**0**19 for cell 2.",
    );
    expect(r.text).toBe(
      "There are two zero-point plates, bought back in 2019 for cell 2.",
    );
    expect(r.fixed).toBe(true);
    expect(r.text).not.toMatch(/\d>\*\*/);
  });

  it("removes a bare > or ** inside a word", () => {
    expect(cleanReplyMarkup("The fix>ture takes 1**5** minutes.").text).toBe(
      "The fixture takes 15 minutes.",
    );
    expect(cleanReplyMarkup("> We bought them in 2019.").text).toBe(
      "We bought them in 2019.",
    );
  });

  it("keeps normal bold, comparisons and clean replies as they are", () => {
    for (const s of [
      "The **air gauge** must be checked daily.",
      "Pressure > 5 bar means we stop.",
      "Plain line, nothing to fix.",
    ]) {
      expect(cleanReplyMarkup(s)).toEqual({ text: s, fixed: false });
    }
  });

  it("drops an unpaired ** left behind", () => {
    expect(cleanReplyMarkup("Bought in 2**019** for cell 2.").text).toBe(
      "Bought in 2019 for cell 2.",
    );
  });

  it("retries a reply that reads out a whole sentence and pads it (Outi, 7 Dec)", async () => {
    const OUTI =
      "For housings, the first-article check of the critical bore could be done with a calibrated air gauge at the machine in 3 minutes, with the full CMM report following within the shift. She has proposed it but nobody asked.";
    const padded =
      "For pump housings, the first-article check of the critical bore could be done with a calibrated air gauge at the machine in three minutes, with the full CMM report following within the shift. LP-01 allows quality checks to be changed with our agreement and a documented risk check, but first-article inspection can never be skipped.";
    const spoken =
      "Honestly? On housings I'd gauge the critical bore right at the machine with a calibrated air gauge: 3 minutes, and the CMM report still comes before the shift ends. I suggested it once; nobody picked it up.";
    expect(secretOverlap(padded, OUTI)).toBeLessThanOrEqual(OVERLAP_LIMIT);
    expect(longestCopiedRun(padded, OUTI)).toBeGreaterThanOrEqual(COPIED_RUN_LIMIT);
    expect(longestCopiedRun(spoken, OUTI)).toBeLessThan(COPIED_RUN_LIMIT);
    const generate = vi.fn(async (retry: boolean) => (retry ? spoken : padded));
    const r = await guardSecretOverlap(OUTI, generate);
    expect(generate).toHaveBeenCalledTimes(2);
    expect(r).toMatchObject({ text: spoken, retried: true });
  });

  it("lets technical names through (Tapio's 10-word item name, 7 Dec)", () => {
    const TAPIO =
      "There are two quick-change zero-point clamping plates in the tool store, bought in 2019 for cell 2 and never installed. They would cut fixture mounting and alignment from 15 minutes to about 3.";
    const ok =
      "I actually found two quick-change zero-point clamping plates in the tool store back from 2019 that were never set up. If we put them in, mounting and alignment could drop from 15 minutes to about 3 minutes.";
    expect(longestCopiedRun(ok, TAPIO)).toBeLessThan(COPIED_RUN_LIMIT);
    expect(secretOverlap(ok, TAPIO)).toBeLessThanOrEqual(OVERLAP_LIMIT);
  });
});
