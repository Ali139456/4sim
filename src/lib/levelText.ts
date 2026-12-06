// What support a level really gives, in words (round 5, task 3). Pure, unit-tested.
// The lines are English phrase keys: the player translates them with t(), the builder shows them as they are.

import { levelsOf } from "./adapt";
import type { LevelSetting, Scenario } from "./types";

export const SUPPORT_REMOVED_TEXT =
  "Support removed: no Coach, no Advisor, no adaptation.";

/** The support a level gives. "Support removed" only when the level really removes it. */
export function levelSupportLines(
  l: Pick<LevelSetting, "hints" | "supportRemoved">,
  s: Pick<Scenario, "advisor" | "adaptRules" | "hintsAllowed">,
): string[] {
  if (l.supportRemoved) return [SUPPORT_REMOVED_TEXT];
  const coach =
    s.hintsAllowed === false || l.hints === "none"
      ? "No Coach hints."
      : l.hints === "full"
        ? "Coach: up to 3 hints per step."
        : "Coach: the first hint only.";
  return [
    coach,
    ...(s.advisor ? ["The AI Advisor recommends an option."] : []),
    ...((s.adaptRules ?? []).some((r) => r.then !== "fire_event")
      ? ["Support adapts to how you are doing."]
      : []),
  ];
}

/** The support lines of every level of a scenario, by level number. */
export const levelTexts = (
  s: Pick<Scenario, "levels" | "advisor" | "adaptRules" | "hintsAllowed">,
) =>
  Object.fromEntries(
    levelsOf(s).map((l) => [l.level, levelSupportLines(l, s)]),
  ) as Record<number, string[]>;
