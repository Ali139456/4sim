import { describe, expect, it } from "vitest";
import { cleanReplyMarkup } from "../ai/replyGuards";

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
});
