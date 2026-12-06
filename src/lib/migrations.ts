// Data upgrades that keep old stored scenarios working (round 4). Pure functions, unit-tested.

import type { CastMember, Scenario } from "./types";

const MARK = /\s*\(\s*Reveal only when:\s*/i;

/**
 * Old hidden knowledge was one string: "<secret> (Reveal only when: <condition>)".
 * Split it into the secret and its reveal condition. Strings without the marker are kept as they are.
 */
export function splitHidden(hidden: string | undefined, revealWhen?: string): { hidden: string; revealWhen?: string } {
  const h = hidden ?? "";
  if (revealWhen) return { hidden: h, revealWhen };
  const m = MARK.exec(h);
  if (!m) return { hidden: h };
  const text = h.slice(0, m.index).trim();
  const cond = h
    .slice(m.index + m[0].length)
    .replace(/\)\s*$/, "")
    .trim();
  return { hidden: text, revealWhen: cond || undefined };
}

export function migrateCast(c: CastMember): CastMember {
  if (c.revealWhen || !MARK.test(c.hidden ?? "")) return c;
  const { hidden, revealWhen } = splitHidden(c.hidden);
  return { ...c, hidden, revealWhen };
}

/** Upgrade one stored scenario to the current shape without losing anything. */
export function migrateScenario(s: Scenario): Scenario {
  const needs = s.cast?.some((c) => !c.revealWhen && MARK.test(c.hidden ?? ""));
  return needs ? { ...s, cast: s.cast.map(migrateCast) } : s;
}

/** The hidden fact as one line for places that show it as text. */
export const hiddenLine = (c: Pick<CastMember, "hidden" | "revealWhen">) =>
  c.hidden ? (c.revealWhen ? `${c.hidden} (Reveal only when: ${c.revealWhen})` : c.hidden) : "";
