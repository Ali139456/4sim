// The factory during a run (spec §3.4, §3.5): asset state after start overrides and every
// `factory.set` from chosen decision options and fired story events, people with their visibility
// and PPE/activity layers, and the short location context a character gets in chat.

import type { Run, Scenario } from "../types";
import { assetRenderer } from "./assets/registry";
import { PPE_NAMES } from "./assets/person";
import { evalCondition, type ConditionCtx } from "./conditions";
import type { Factory, FactorySet, Level, PersonSlot, StateValue } from "./types";

export type AssetStates = Record<string, Record<string, StateValue>>;

const apply = (states: AssetStates, sets: FactorySet[] | undefined) => {
  for (const s of sets ?? []) if (states[s.assetId]) states[s.assetId] = { ...states[s.assetId], ...s.state };
};

/** Every `factory.set` the run has triggered so far, in order. */
export function runFactorySets(s: Pick<Scenario, "nodes" | "events">, run: Pick<Run, "events">): FactorySet[] {
  const out: FactorySet[] = [];
  for (const e of run.events) {
    if (e.kind === "decision") {
      const opt = s.nodes.find((n) => n.id === e.blockId)?.data.options?.find((o) => o.id === e.optionId);
      out.push(...(opt?.factorySet ?? []));
    } else if (e.kind === "event") {
      out.push(...(s.events?.find((x) => x.id === e.eventId)?.factorySet ?? []));
    }
  }
  return out;
}

/** Asset state now: the factory's own state, then the scenario's start overrides, then the run's changes. */
export function assetStates(f: Factory, s?: Pick<Scenario, "nodes" | "events" | "factory">, run?: Pick<Run, "events">): AssetStates {
  const states: AssetStates = Object.fromEntries(f.assets.map((a) => [a.id, { ...a.state }]));
  apply(states, s?.factory?.startOverrides as FactorySet[] | undefined);
  if (s && run) apply(states, runFactorySets(s, run));
  return states;
}

export const withStates = (f: Factory, states: AssetStates): Factory => ({
  ...f,
  assets: f.assets.map((a) => (states[a.id] ? { ...a, state: states[a.id] } : a)),
});

/**
 * People as they are now: hidden ones removed; every matching layer is applied in order, each
 * changing only what it sets (a later layer wins on the same field).
 */
export function currentPeople(f: Factory, ctx: ConditionCtx, level: Level = 1): PersonSlot[] {
  return f.people
    .filter((p) => evalCondition(p.visibleWhen, ctx))
    .map((p) =>
      (p.layers ?? [])
        .filter((l) => (!l.levels || l.levels.includes(level)) && evalCondition(l.when, ctx))
        .reduce((q, l) => ({ ...q, ppe: l.ppe ?? q.ppe, activity: l.activity ?? q.activity }), p),
    );
}

/** The factory as a run sees it now: asset states and people. */
export function runFactoryView(f: Factory, s: Pick<Scenario, "nodes" | "events" | "factory">, run: Pick<Run, "events" | "vars" | "level">) {
  const states = assetStates(f, s, run);
  const ctx: ConditionCtx = { state: (id) => states[id], vars: run.vars ?? {} };
  return { factory: withStates(f, states), people: currentPeople(f, ctx, run.level ?? 1), ctx };
}

/** Longest location context sent to a character (spec §3.4). */
export const LOCATION_MAX = 600;

/**
 * What a character knows about where the learner is (spec §3.4), as neutral facts, at most 600
 * characters: "Location: Planer area (92 dB(A)), the learner is standing next to you. Visible now:
 * Planer P1 running. You are wearing: safety glasses."
 */
export function locationContext(f: Factory, zoneId: string, agentId: string, people: PersonSlot[]): string {
  const zone = f.zones.find((z) => z.id === zoneId);
  if (!zone) return "";
  const me = people.find((p) => p.agentId === agentId);
  const props = [zone.props?.noiseDbA !== undefined ? `${zone.props.noiseDbA} dB(A)` : "", zone.props?.tempC !== undefined ? `${zone.props.tempC} °C` : ""].filter(Boolean);
  const where = `${zone.name}${props.length ? ` (${props.join(", ")})` : ""}`;
  const near = me?.zoneId === zoneId ? "the learner is standing next to you" : me ? `the learner is in ${zone.name}; you are in ${f.zones.find((z) => z.id === me.zoneId)?.name ?? "another area"}` : "the learner is here";
  const seen = f.assets
    .filter((a) => a.zoneId === zoneId)
    .map((a) => {
      const st = assetRenderer(a.type).status(a.state);
      return st ? `${a.label} ${st}` : a.label;
    });
  const you = me
    ? [
        me.activity ? `You are ${me.activity}.` : "",
        me.ppe.filter((p) => p !== "none").length
          ? `You are wearing: ${me.ppe.filter((p) => p !== "none").map((p) => PPE_NAMES[p].toLowerCase()).join(", ")}.`
          : "You are not wearing any protective equipment.",
      ]
        .filter(Boolean)
        .join(" ")
    : "";
  const head = `Location: ${where}, ${near}.`;
  const tail = you ? ` ${you}` : "";
  // Fit the visible list into what is left, dropping items rather than cutting words.
  let list = "";
  for (const item of seen) {
    const next = list ? `${list}; ${item}` : item;
    if (head.length + tail.length + ` Visible now: ${next}.`.length > LOCATION_MAX) break;
    list = next;
  }
  const text = `${head}${list ? ` Visible now: ${list}.` : ""}${tail}`;
  return text.length > LOCATION_MAX ? `${text.slice(0, LOCATION_MAX - 1)}…` : text;
}
