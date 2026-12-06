// Shuffled decision options per run (round 5, task 19). Pure, unit-tested.
// Only the display order and the letters change: option IDs, links and scoring stay as authored.

import { strongestOption } from "./hints";
import { rng } from "./surveys";
import type { Block, DecisionOption, Run, Scenario } from "./types";

/** "Shuffle answer options" is on unless the author turned it off. */
export const shuffleOn = (s: Pick<Scenario, "shuffleOptions">) =>
  s.shuffleOptions !== false;

/** A seeded order of option IDs for every decision with two or more options. Same seed, same order. */
export function optionOrders(
  s: Pick<Scenario, "nodes">,
  seed: string,
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const b of s.nodes) {
    const ids = (b.data.options ?? []).map((o) => o.id);
    if (b.type !== "decision" || ids.length < 2) continue;
    // Seeded per block, so adding a decision doesn't change the order of the others.
    const r = rng(`${seed}:${b.id}`);
    for (let k = ids.length - 1; k > 0; k--) {
      const j = Math.floor(r() * (k + 1));
      [ids[k], ids[j]] = [ids[j], ids[k]];
    }
    out[b.id] = ids;
  }
  return out;
}

/** The options of a decision in the order this run shows them. Options added later go last. */
export function orderedOptions(
  b: Pick<Block, "id" | "data">,
  run?: Pick<Run, "optionOrder"> | null,
): DecisionOption[] {
  const opts = b.data.options ?? [];
  const order = run?.optionOrder?.[b.id];
  if (!order) return opts;
  const rank = new Map(order.map((id, i) => [id, i]));
  return [...opts].sort(
    (a, c) => (rank.get(a.id) ?? 1e9) - (rank.get(c.id) ?? 1e9),
  );
}

/** The letter the learner saw for an option in this run ("A", "B", …), or "" when unknown. */
export function optionLetter(
  b: Pick<Block, "id" | "data"> | undefined,
  run: Pick<Run, "optionOrder"> | null | undefined,
  optionId: string,
): string {
  if (!b) return "";
  const i = orderedOptions(b, run).findIndex((o) => o.id === optionId);
  return i < 0 ? "" : String.fromCharCode(65 + i);
}

/**
 * Builder warning: the highest-scoring option sits in the same authored position in more than 70%
 * of decisions (at least 3 decisions with two or more options).
 */
export function optionPositionBias(
  s: Pick<Scenario, "nodes">,
): { position: number; share: number; decisions: number } | null {
  const pos: number[] = [];
  for (const b of s.nodes) {
    const opts = b.data.options ?? [];
    if (b.type !== "decision" || opts.length < 2) continue;
    const best = strongestOption(b as Block);
    if (best) pos.push(opts.findIndex((o) => o.id === best.id));
  }
  if (pos.length < 3) return null;
  const counts = new Map<number, number>();
  for (const p of pos) counts.set(p, (counts.get(p) ?? 0) + 1);
  const [position, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  const share = n / pos.length;
  return share > 0.7 ? { position, share, decisions: pos.length } : null;
}
