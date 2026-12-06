// The Coach's hints (PRD P09): up to three per block, from general to specific. Authors can write
// their own; otherwise they are made from the block. Every hint used is a "hint" event on the run.

import type { Agent, Block, KnowledgeDoc, Run, Scenario } from "./types";
import type { T } from "./i18n";

export const MAX_HINTS = 3;

/** The option a careful learner would pick: no safety breach, best weighted effect (safety ×2). */
export function strongestOption(b: Block) {
  const opts = (b.data.options ?? []).filter((o) => !o.safetyCritical);
  const value = (o: (typeof opts)[number]) => Object.entries(o.effects).reduce((t, [k, v]) => t + (v ?? 0) * (k === "safety" ? 2 : 1), 0);
  return [...opts].sort((a, b) => value(b) - value(a))[0];
}

export function hintsFor(s: Scenario, b: Block, agents: Agent[], docs: KnowledgeDoc[], t: T): string[] {
  const own = (b.data.hints ?? []).map((h) => h.trim()).filter(Boolean);
  if (own.length) return own.slice(0, MAX_HINTS);
  const out: string[] = [];
  out.push(
    b.type === "decision"
      ? t("Before you choose, think about what each option does to safety first, then to production, quality and the team.")
      : t("Re-read what you were asked. A strong answer says what you would do, why, and what risk it controls."),
  );
  // Who to ask: a cast member with hidden knowledge, or the one with the most documents.
  const cast = s.cast
    .map((c) => ({ c, a: agents.find((a) => a.id === c.agentId) }))
    .filter((x): x is { c: (typeof s.cast)[number]; a: Agent } => Boolean(x.a));
  const knower = cast.find((x) => x.c.hidden?.trim()) ?? [...cast].sort((x, y) => y.a.knowledgeIds.length - x.a.knowledgeIds.length)[0];
  if (knower) out.push(t("Ask {name} ({title}): they know more about this than they have said.", { name: knower.a.name, title: knower.a.title }));
  else if (docs[0]) out.push(t("Open the case document “{title}” and look for the rule that applies here.", { title: docs[0].title }));
  if (b.type === "decision") {
    const best = strongestOption(b);
    if (best) out.push(t("The strongest choice protects safety without giving up on the goal. Look again at: “{label}”.", { label: best.label }));
  } else if (b.data.mustMention?.length) {
    out.push(t("A strong answer mentions: {points}.", { points: b.data.mustMention.join(", ") }));
  } else if (b.data.rubric?.trim()) {
    out.push(t("A strong answer covers this: {rubric}", { rubric: b.data.rubric.split(/(?<=[.!?])\s/)[0] }));
  }
  return out.slice(0, MAX_HINTS);
}

/** Hints already used at this block in this run. */
export const hintsUsed = (run: Pick<Run, "events">, blockId: string) => run.events.filter((e) => e.kind === "hint" && e.blockId === blockId).length;
export const hintCount = (run: Pick<Run, "events">) => run.events.filter((e) => e.kind === "hint").length;
