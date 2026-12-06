// Data upgrades that keep old stored scenarios working (round 4). Pure functions, unit-tested.

import type { CastMember, Factor, Scenario, StoryEvent } from "./types";
import { seedFactors } from "./seed";

const MARK = /\s*\(\s*Reveal only when:\s*/i;

/**
 * Old hidden knowledge was one string: "<secret> (Reveal only when: <condition>)".
 * Split it into the secret and its reveal condition. Strings without the marker are kept as they are.
 */
export function splitHidden(
  hidden: string | undefined,
  revealWhen?: string,
): { hidden: string; revealWhen?: string } {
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

/**
 * Round 5, task 1: the event message used to be typed into the character line with no speaker, so
 * nothing was shown. Move such a line into the message text.
 */
export function migrateEvent(ev: StoryEvent): StoryEvent {
  if (ev.text?.trim() || ev.agentId || !ev.line?.trim()) return ev;
  const { line, ...rest } = ev;
  return { ...rest, text: line };
}

/** Upgrade one stored scenario to the current shape without losing anything. */
export function migrateScenario(s: Scenario): Scenario {
  let out = s;
  const needs = s.cast?.some((c) => !c.revealWhen && MARK.test(c.hidden ?? ""));
  if (needs) out = { ...out, cast: s.cast.map(migrateCast) };
  if (s.events?.some((e) => migrateEvent(e) !== e))
    out = { ...out, events: s.events.map(migrateEvent) };
  // The published copy learners play is migrated the same way.
  if (s.live) {
    const live = migrateScenario(s.live as Scenario);
    if (live !== s.live) out = { ...out, live };
  }
  return migrateFactors(out);
}

/** The hidden fact as one line for places that show it as text. */
export const hiddenLine = (c: Pick<CastMember, "hidden" | "revealWhen">) =>
  c.hidden ? (c.revealWhen ? `${c.hidden} (Reveal only when: ${c.revealWhen})` : c.hidden) : "";

// ------------------------------------------------------------ factor codes (round 5 task 11)
/** A stored factor value: the code only, e.g. "I-07". Names come from the factor library. */
export const FACTOR_CODE = /^[IST]-\d{2}$/;

/**
 * The factor code for a stored entry: "I-01 Situational awareness" → "I-01", "i-1" → "I-01",
 * "Situational awareness" → its code in the library. An entry that matches nothing is returned as
 * it is (shown as "not in the library" in the builder), so nothing is lost.
 */
export function factorCode(entry: string, library: Pick<Factor, "code" | "name">[] = seedFactors): string {
  const e = entry.trim();
  const m = /^([IST])\s*-\s*(\d{1,2})(?!\d)/i.exec(e);
  if (m) return `${m[1].toUpperCase()}-${m[2].padStart(2, "0")}`;
  const name = e.toLowerCase();
  return library.find((f) => f.name.trim().toLowerCase() === name)?.code ?? e;
}

/** Factor codes for a list of entries, without duplicates; the same array when nothing changes. */
export function factorCodes(list: string[], library?: Pick<Factor, "code" | "name">[]): string[] {
  const out = [...new Set(list.map((x) => factorCode(x, library)))];
  return out.length === list.length && out.every((x, i) => x === list[i]) ? list : out;
}

/** Store factor codes only, on the scenario and its published copy. */
export function migrateFactors(s: Scenario): Scenario {
  const factors = factorCodes(s.factors ?? []);
  const liveFactors = s.live ? factorCodes(s.live.factors ?? []) : undefined;
  if (factors === s.factors && liveFactors === s.live?.factors) return s;
  return { ...s, factors, ...(s.live ? { live: { ...s.live, factors: liveFactors! } } : {}) };
}
