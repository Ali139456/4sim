// Agent versions (PRD A16): every saved change to a persona card raises its version and keeps the
// old card, so a published simulation keeps playing the version it was tested with.

import type { Agent, AgentSnapshot } from "./types";

export const MAX_HISTORY = 30;

/** Fields that define how the character behaves; changing any of them makes a new version. */
const PERSONA: (keyof Agent)[] = ["name", "title", "background", "traits", "speakingStyle", "rules", "redLines", "knowledgeIds", "photo", "color"];

export function personaChanged(a: Agent, patch: Partial<Agent>): boolean {
  return PERSONA.some((k) => k in patch && JSON.stringify(patch[k]) !== JSON.stringify(a[k]));
}

/** Apply an edit: keeps the previous card in history and raises the version when the persona changed. */
export function versioned(a: Agent, patch: Partial<Agent>, by?: string, at = new Date().toISOString()): Agent {
  if (!personaChanged(a, patch)) return { ...a, ...patch, updatedAt: at };
  const v = a.version ?? 1;
  // Group quick successive edits (typing) into one version: replace the snapshot made in the last 10 minutes by the same person.
  const recent = a.history?.[0];
  const merge = recent && recent.version === v - 1 && recent.by === by && Date.parse(at) - Date.parse(recent.at) < 600_000 && a.updatedAt && Date.parse(at) - Date.parse(a.updatedAt) < 600_000;
  if (merge) return { ...a, ...patch, updatedAt: at };
  const { history, tests, ...card } = a;
  void tests;
  const snap: AgentSnapshot = { version: v, at, by, agent: card };
  return { ...a, ...patch, version: v + 1, history: [snap, ...(history ?? [])].slice(0, MAX_HISTORY), updatedAt: at };
}

/** The agent as it was at `version` (the current card when that version is not kept). */
export function agentAt(a: Agent, version?: number): Agent {
  if (!version || version === (a.version ?? 1)) return a;
  const snap = a.history?.find((h) => h.version === version);
  return snap ? { ...a, ...snap.agent, version } : a;
}

/** Share of Test Bench probes rated acceptable (PRD A32). null = not tested yet. */
export const ACCURACY_TARGET = 0.85;
export function testAccuracy(a: Agent, version?: number): { rate: number | null; rated: number; ok: number } {
  const rated = (a.tests ?? []).filter((t) => t.verdict && (version == null || (t.version ?? 1) === version));
  const ok = rated.filter((t) => t.verdict === "ok").length;
  return { rate: rated.length ? ok / rated.length : null, rated: rated.length, ok };
}
