// Scenario export and import (T15): one JSON file with the scenario, its cast agents,
// linked knowledge documents and competencies. Import resolves ID conflicts without
// overwriting anything already in the workspace. Pure functions; the library page saves.

import { nanoid } from "nanoid";
import type { Agent, Competency, KnowledgeDoc, Scenario } from "./types";
import { scenarioDocIds } from "./docs";
import { migrateScenario } from "./migrations";

export const BUNDLE_FORMAT = "4sim-scenario";

export interface ScenarioBundle {
  format?: string;
  formatVersion?: number;
  exportedAt?: string;
  scenario: Scenario;
  agents: Agent[];
  knowledge: KnowledgeDoc[];
  competencies?: Competency[];
}

/** Everything needed to play the scenario somewhere else. */
export function exportBundle(s: Scenario, agents: Agent[], knowledge: KnowledgeDoc[], competencies: Competency[]): ScenarioBundle {
  const { live: _live, ...scenario } = s;
  void _live;
  const castIds = new Set(s.cast.map((c) => c.agentId));
  const docIds = new Set(scenarioDocIds(s, agents));
  const compIds = new Set(s.competencies ?? []);
  return {
    format: BUNDLE_FORMAT,
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    scenario,
    agents: agents.filter((a) => castIds.has(a.id)),
    knowledge: knowledge.filter((d) => docIds.has(d.id)),
    competencies: competencies.filter((c) => compIds.has(c.id)),
  };
}

/** Throws a plain-language error when the file isn't a scenario export. */
export function parseBundle(text: string): ScenarioBundle {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("This file isn't valid JSON.");
  }
  const b = data as Partial<ScenarioBundle>;
  if (!b || typeof b !== "object" || !b.scenario || typeof b.scenario !== "object") throw new Error("This file has no scenario in it.");
  const s = b.scenario as Partial<Scenario>;
  if (!s.id || !s.title || !Array.isArray(s.nodes) || !Array.isArray(s.edges) || !Array.isArray(s.cast)) throw new Error("The scenario in this file is incomplete (id, title, nodes, edges or cast missing).");
  return { ...b, scenario: b.scenario, agents: Array.isArray(b.agents) ? b.agents : [], knowledge: Array.isArray(b.knowledge) ? b.knowledge : [], competencies: Array.isArray(b.competencies) ? b.competencies : [] } as ScenarioBundle;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const strip = <T extends { createdAt?: string; updatedAt?: string }>(x: T) => ({ ...x, createdAt: undefined, updatedAt: undefined });

export interface ImportPlan {
  scenario: Scenario;
  /** New records to add (existing identical ones are reused, never overwritten). */
  agents: Agent[];
  knowledge: KnowledgeDoc[];
  competencies: Competency[];
  notes: string[];
}

/**
 * Work out what to add. An ID already in use by identical content is reused;
 * an ID in use by different content gets a new ID and every reference is remapped.
 */
export function planImport(b: ScenarioBundle, have: { scenarios: Scenario[]; agents: Agent[]; knowledge: KnowledgeDoc[]; competencies: Competency[] }): ImportPlan {
  const notes: string[] = [];
  const docMap = new Map<string, string>();
  const knowledge: KnowledgeDoc[] = [];
  for (const d of b.knowledge) {
    const old = have.knowledge.find((x) => x.id === d.id);
    if (old && same(strip(old), strip(d))) {
      docMap.set(d.id, d.id);
      continue;
    }
    const id = old ? `kb-${nanoid(8)}` : d.id;
    docMap.set(d.id, id);
    knowledge.push({ ...d, id });
    if (old) notes.push(`Document "${d.title}" already existed with different content, so it was added as a new copy.`);
  }
  const doc = (id: string) => docMap.get(id) ?? id;

  const agentMap = new Map<string, string>();
  const agents: Agent[] = [];
  for (const a of b.agents) {
    const mapped = { ...a, knowledgeIds: (a.knowledgeIds ?? []).map(doc) };
    const old = have.agents.find((x) => x.id === a.id);
    if (old && same(strip(old), strip(mapped))) {
      agentMap.set(a.id, a.id);
      continue;
    }
    const id = old ? `ag-${nanoid(8)}` : a.id;
    agentMap.set(a.id, id);
    agents.push({ ...mapped, id });
    if (old) notes.push(`Character "${a.name}" already existed with different settings, so the imported one was added as a new character.`);
  }
  const agent = (id?: string) => (id ? agentMap.get(id) ?? id : id);

  const competencies: Competency[] = [];
  for (const c of b.competencies ?? []) if (!have.competencies.some((x) => x.id === c.id)) competencies.push(c);
  const missingComp = (b.scenario.competencies ?? []).filter((id) => !have.competencies.some((c) => c.id === id) && !competencies.some((c) => c.id === id));
  if (missingComp.length) notes.push(`Competencies not found in this workspace: ${missingComp.join(", ")}.`);
  const missingAgents = b.scenario.cast.filter((c) => !b.agents.some((a) => a.id === c.agentId) && !have.agents.some((a) => a.id === c.agentId));
  if (missingAgents.length) notes.push(`Characters missing from the file: ${missingAgents.map((c) => c.agentId).join(", ")}.`);

  const src = b.scenario;
  const taken = have.scenarios.some((s) => s.id === src.id);
  const at = new Date().toISOString();
  const scenario = migrateScenario({
    ...structuredClone(src),
    id: taken ? `sc-${nanoid(8)}` : src.id,
    title: taken ? `${src.title} (imported)` : src.title,
    sourceId: src.sourceId ?? src.id,
    // Imports start as drafts so an educator checks them before learners see them.
    status: "draft",
    live: undefined,
    cast: src.cast.map((c) => ({ ...c, agentId: agent(c.agentId)!, knowledgeIds: (c.knowledgeIds ?? []).map(doc) })),
    nodes: src.nodes.map((n) => (n.data.agentId ? { ...n, data: { ...n.data, agentId: agent(n.data.agentId) } } : n)),
    documents: src.documents?.map(doc),
    createdAt: at,
    updatedAt: at,
  });
  if (taken) notes.push(`A simulation with ID ${src.id} already exists, so this one got a new ID.`);
  return { scenario, agents, knowledge, competencies, notes };
}

/** File name for an export: a slug of the title and the version. */
export const bundleFileName = (s: Scenario) =>
  `${s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || s.id}-v${s.version ?? 1}.json`;

/**
 * Versioning (T15): the first content edit to a published scenario keeps the published copy
 * in `live` (learners keep playing it) and raises the version; publishing again or
 * unpublishing ends the pending draft. `keys` = the patch's keys, or null for a function patch.
 */
export function applyVersioning(prev: Scenario, next: Scenario, keys: string[] | null): Scenario {
  if (next.status !== prev.status || keys?.includes("status")) return { ...next, live: undefined };
  if (prev.status !== "published") return next;
  const content = (x: Scenario) => ({ ...x, updatedAt: undefined, live: undefined });
  if (same(content(prev), content(next))) return { ...next, live: prev.live };
  if (prev.live) return { ...next, live: prev.live, version: prev.version };
  const { live: _e, ...snap } = prev;
  void _e;
  return { ...next, live: snap, version: (prev.version ?? 1) + 1 };
}

/** The copy a learner plays: the published one while a new version is being edited. */
export const playable = (s: Scenario | undefined, test = false): Scenario | undefined => (s && !test && s.live ? { ...s.live, id: s.id } : s);
