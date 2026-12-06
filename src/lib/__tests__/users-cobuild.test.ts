import { describe, expect, it } from "vitest";
import { newUser, signInOverride, validateUser } from "../users";
import { checkDraft, parseLevelMinutes } from "../cobuild";
import { bundle, scenario } from "./fixture";

describe("user management (T17)", () => {
  const u = newUser("Aino Virtanen", "Aino@Example.org", "educator");
  it("validates name, email and duplicates", () => {
    expect(validateUser({ name: "A", email: "bad" }, [])).toHaveLength(2);
    expect(validateUser({ name: "Other", email: "aino@example.org" }, [u])).toEqual(["Someone with this email is already in the list."]);
  });
  it("applies role changes and blocks deactivated accounts at sign-in", () => {
    expect(signInOverride([u], "aino@example.org")).toMatchObject({ blocked: false, role: "educator" });
    expect(signInOverride([{ ...u, active: false }], "AINO@example.org").blocked).toBe(true);
    expect(signInOverride([u], "nobody@example.org")).toEqual({ blocked: false });
  });
});

describe("co-builder checks (T6)", () => {
  it("reads level and length from the prompt", () => {
    expect(parseLevelMinutes("Level 2 scenario, 45 minutes")).toEqual({ level: 2, minutes: 45 });
  });
  it("the 8D fixture passes the draft checks, except Timo (chat only, no scripted line)", () => {
    expect(checkDraft(scenario(), bundle.agents)).toEqual(["Timo Rautio is in the cast but never speaks."]);
  });
});
