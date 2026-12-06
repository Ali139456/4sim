import { describe, expect, it } from "vitest";
import { MIN_GROUP, analyticsAccess } from "../analytics";
import { makeT } from "../i18n-core";
import { canAccess } from "../roles";

describe("analytics preview below 5 learners (round 5, task 9)", () => {
  it("keeps k >= 5 for researchers", () => {
    expect(MIN_GROUP).toBe(5);
    expect(analyticsAccess("researcher", 1)).toBe("hidden");
    expect(analyticsAccess("researcher", 4)).toBe("hidden");
    expect(analyticsAccess("researcher", 5)).toBe("full");
    expect(analyticsAccess(undefined, 2)).toBe("hidden");
    expect(analyticsAccess("learner", 2)).toBe("hidden");
  });

  it("gives educators and admins a preview of small groups", () => {
    expect(analyticsAccess("educator", 1)).toBe("preview");
    expect(analyticsAccess("admin", 0)).toBe("preview");
    expect(analyticsAccess("educator", 5)).toBe("full");
  });

  it("opens the analytics page to staff and researchers only", () => {
    expect(canAccess("educator", "/app/analytics")).toBe(true);
    expect(canAccess("admin", "/app/analytics")).toBe(true);
    expect(canAccess("researcher", "/app/analytics")).toBe(true);
    expect(canAccess("learner", "/app/analytics")).toBe(false);
  });

  it("says 'There is 1 learner so far' with the right grammar", () => {
    const so = (l: "en" | "fi" | "it", n: number) =>
      makeT(l).n(
        n,
        "There is {n} learner so far.",
        "There are {n} learners so far.",
      );
    expect(so("en", 1)).toBe("There is 1 learner so far.");
    expect(so("en", 3)).toBe("There are 3 learners so far.");
    expect(so("fi", 1)).toBe("Toistaiseksi on 1 oppija.");
    expect(so("it", 2)).toBe("Finora ci sono 2 discenti.");
    expect(
      makeT("en")(
        "Fewer than {n} learners: preview only, not for research use",
        {
          n: MIN_GROUP,
        },
      ),
    ).toBe("Fewer than 5 learners: preview only, not for research use");
  });
});
