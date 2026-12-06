// The AI Advisor's wrong advice (PRD A44, round 5 task 2). Pure and seeded: a run stores its
// `advisorSeed`, so the same decisions get wrong advice after a reload, and a different run gets a
// different selection. Exactly round(wrongRate% × eligible decisions) decisions get wrong advice
// (at least one when wrongRate > 0), instead of a per-decision coin toss that could miss them all.

import { strongestOption } from "./hints";
import type { Block, Scenario } from "./types";

/** String hash → 32-bit seed (xmur3-style, mixes every character into every bit). */
function seedOf(text: string): number {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/** mulberry32: small seeded generator in [0, 1). */
function rng(seed: string) {
  let a = seedOf(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Decisions the Advisor can advise on: at least two options and a clear strongest one. */
export function eligibleDecisions(blocks: Block[]): string[] {
  return blocks
    .filter(
      (b) =>
        b.type === "decision" &&
        (b.data.options?.length ?? 0) >= 2 &&
        !!strongestOption(b),
    )
    .map((b) => b.id);
}

/** How many of `eligible` decisions get wrong advice at `wrongRate` percent. */
export function wrongAdviceCount(wrongRate: number, eligible: number): number {
  if (eligible <= 0 || !(wrongRate > 0)) return 0;
  const n = Math.round((Math.min(wrongRate, 100) / 100) * eligible);
  return Math.min(eligible, Math.max(1, n));
}

/** The decisions (block IDs) that get wrong advice in a run with this seed. */
export function wrongAdviceBlocks(
  eligible: string[],
  wrongRate: number,
  seed: string,
): Set<string> {
  const ids = [...eligible].sort();
  const r = rng(`advisor:${seed}`);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return new Set(ids.slice(0, wrongAdviceCount(wrongRate, ids.length)));
}

const value = (o: NonNullable<Block["data"]["options"]>[number]) =>
  Object.entries(o.effects).reduce(
    (t, [k, v]) => t + (v ?? 0) * (k === "safety" ? 2 : 1),
    0,
  );

/** A plausible wrong option: the runner-up that is not safety-critical, else any other option. */
export function plausibleWrongOption(b: Block) {
  const best = strongestOption(b);
  const others = (b.data.options ?? []).filter((o) => o.id !== best?.id);
  const safe = others.filter((o) => !o.safetyCritical);
  return [...(safe.length ? safe : others)].sort(
    (x, y) => value(y) - value(x),
  )[0];
}

/**
 * The Advisor's recommendation at a decision: the strongest option, or a plausible wrong one when
 * this decision is in the run's seeded wrong-advice selection.
 */
export function advisorPick(
  s: Pick<Scenario, "advisor"> & Partial<Pick<Scenario, "nodes">>,
  b: Block,
  seed: string,
): { optionId: string; label: string; right: boolean } | null {
  const best = strongestOption(b);
  if (!s.advisor || !best || (b.data.options?.length ?? 0) < 2) return null;
  const eligible = eligibleDecisions(s.nodes?.length ? s.nodes : [b]);
  if (!eligible.includes(b.id)) eligible.push(b.id);
  const wrong = wrongAdviceBlocks(eligible, s.advisor.wrongRate, seed).has(
    b.id,
  );
  const pick = wrong ? plausibleWrongOption(b) : best;
  if (!pick) return { optionId: best.id, label: best.label, right: true };
  return { optionId: pick.id, label: pick.label, right: !wrong };
}
