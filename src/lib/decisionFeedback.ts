// Decision feedback during play, by level (round 5, task 18). Pure, unit-tested.
// The debrief always shows every option's feedback; during play the level decides.

import { levelSetting } from "./adapt";
import type { DecisionOption, HintMode, Run, Scenario } from "./types";

/** A weak choice: it breaks a safety-critical rule, or its KPI effects add up to less than 0. */
export const weakChoice = (
  o: Pick<DecisionOption, "effects" | "safetyCritical">,
) =>
  !!o.safetyCritical ||
  Object.values(o.effects ?? {}).reduce<number>((a, b) => a + (b ?? 0), 0) < 0;

/** The level's hint setting; "support removed" levels and retention runs count as none. */
export function feedbackMode(
  s: Pick<Scenario, "levels">,
  run: Pick<Run, "level" | "mode">,
): HintMode {
  const l = levelSetting(s, run.level);
  return l.supportRemoved || run.mode === "retention" ? "none" : l.hints;
}

/**
 * The feedback to show under "You decided…", or null:
 * full → always; partial → only for weak choices; none → never (still in the debrief).
 */
export function playFeedback(
  s: Pick<Scenario, "levels">,
  run: Pick<Run, "level" | "mode">,
  o: Pick<DecisionOption, "effects" | "safetyCritical" | "feedback">,
): string | null {
  const text = o.feedback?.trim();
  if (!text) return null;
  const mode = feedbackMode(s, run);
  if (mode === "full") return text;
  if (mode === "partial" && weakChoice(o)) return text;
  return null;
}
