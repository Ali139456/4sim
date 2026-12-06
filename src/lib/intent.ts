// Free text to one of the allowed actions (PRD A25). The AI does this when it is on; this word
// match is the offline version and the sanity check on the AI's answer.

import type { DecisionOption } from "./types";

/** Below this the learner is asked to confirm; below LOW it counts as "no action". */
export const CONFIRM_BELOW = 0.75;
export const NO_ACTION_BELOW = 0.35;

const STOP = new Set(
  "a an the and or but to of in on at for with by from it its is are be was were i we you he she they this that these those my our your their me us them do does did will would should could can just then so if not no yes now first".split(
    " ",
  ),
);

export function words(t: string): string[] {
  return (t.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length > 2 && !STOP.has(w));
}

/** Rough stem so "stopping", "stopped" and "stop" match. */
const stem = (w: string) => w.replace(/(ing|ed|es|s|ly)$/, "").slice(0, 7);

export interface IntentMatch {
  optionId: string | null;
  confidence: number;
}

/** Best option for the learner's text, by shared word stems (weighted by how rare the word is among the options). */
export function matchIntent(text: string, options: Pick<DecisionOption, "id" | "label">[]): IntentMatch {
  const said = new Set(words(text).map(stem));
  if (!said.size || !options.length) return { optionId: null, confidence: 0 };
  const optWords = options.map((o) => new Set(words(o.label).map(stem)));
  const df = new Map<string, number>();
  for (const ws of optWords) for (const w of ws) df.set(w, (df.get(w) ?? 0) + 1);
  const scores = optWords.map((ws) => {
    let hit = 0;
    let total = 0;
    for (const w of ws) {
      const weight = 1 / (df.get(w) ?? 1);
      total += weight;
      if (said.has(w)) hit += weight;
    }
    return total ? hit / total : 0;
  });
  const best = scores.indexOf(Math.max(...scores));
  const sorted = [...scores].sort((a, b) => b - a);
  // Close runner-up = less sure.
  const margin = sorted.length > 1 ? sorted[0] - sorted[1] : sorted[0];
  const confidence = Math.max(0, Math.min(1, sorted[0] * 0.7 + margin * 0.6));
  return confidence < NO_ACTION_BELOW ? { optionId: null, confidence } : { optionId: options[best].id, confidence: Math.round(confidence * 100) / 100 };
}
