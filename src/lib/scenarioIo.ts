// Scenario export and import (T15, round 5 task 12): one JSON file with the live scenario, its cast
// agents, linked knowledge documents, competencies and the media it uses. Import validates the
// file, upgrades older formats and resolves ID conflicts by making copies, without overwriting
// anything already in the workspace. Pure functions; the library page saves.

import { nanoid } from "nanoid";
import type { Agent, BlockType, Competency, KnowledgeDoc, MediaItem, Scenario } from "./types";
import { KPI_KEYS } from "./types";
import { scenarioDocIds } from "./docs";
import { migrateScenario } from "./migrations";
import type { Factory, FactoryVersions } from "./factory/types";
import { validateFactory } from "./factory/schema";
import { pinnedFactory } from "./factory/versions";

export const BUNDLE_FORMAT = "4sim-scenario";
/**
 * Current file format. 1: scenario, agents, knowledge, competencies. 2: + media, live version exported.
 * 3: + the factory version the scenario pins (virtual factory §2.5).
 */
export const BUNDLE_VERSION = 3;

export interface ScenarioBundle {
  format?: string;
  formatVersion?: number;
  exportedAt?: string;
  scenario: Scenario;
  agents: Agent[];
  knowledge: KnowledgeDoc[];
  competencies?: Competency[];
  /** Media library items the scenario uses (pictures, video, audio), by URL. */
  media?: MediaItem[];
  /** The published factory version(s) the scenario pins. */
  factories?: Factory[];
}

/**
 * A file that can't be imported. `key` and `vars` are the English message and its values, so the
 * screen can translate it with t(key, vars).
 */
export class BundleError extends Error {
  constructor(
    public key: string,
    public vars?: Record<string, string | number>,
  ) {
    super(key.replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? String(vars[k]) : m)));
    this.name = "BundleError";
  }
}

/** Everything needed to play the scenario somewhere else: the version learners play, not a pending draft. */
export function exportBundle(
  s: Scenario,
  agents: Agent[],
  knowledge: KnowledgeDoc[],
  competencies: Competency[],
  media: MediaItem[] = [],
  factoryVersions: FactoryVersions = {},
): ScenarioBundle {
  const { live, ...draft } = s;
  const scenario: Scenario = live ? { ...live, id: s.id } : draft;
  const castIds = new Set(scenario.cast.map((c) => c.agentId));
  const docIds = new Set(scenarioDocIds(scenario, agents));
  const compIds = new Set(scenario.competencies ?? []);
  const text = JSON.stringify(scenario);
  return {
    format: BUNDLE_FORMAT,
    formatVersion: BUNDLE_VERSION,
    exportedAt: new Date().toISOString(),
    scenario,
    agents: agents.filter((a) => castIds.has(a.id)),
    knowledge: knowledge.filter((d) => docIds.has(d.id)),
    competencies: competencies.filter((c) => compIds.has(c.id)),
    media: media.filter((m) => m.url && text.includes(m.url)),
    factories: [pinnedFactory(scenario.factory, factoryVersions)].filter((f): f is Factory => !!f),
  };
}

const BLOCK_TYPES: BlockType[] = ["start", "message", "agent", "decision", "question", "condition", "scene", "end", "factory"];
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === "string" && x.length > 0;

/**
 * Read an export file: checks it is a 4SiM scenario, that its format is one this app knows, and that
 * the scenario and its records are complete; older formats are upgraded. Throws a BundleError with a
 * plain-language message otherwise.
 */
export function parseBundle(text: string): ScenarioBundle {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BundleError("This file isn't valid JSON.");
  }
  if (!isObj(data) || !isObj(data.scenario)) throw new BundleError("This file has no scenario in it.");
  if (data.format !== undefined && data.format !== BUNDLE_FORMAT) throw new BundleError("This file is not a 4SiM scenario export.");
  const version = data.formatVersion ?? 1;
  if (typeof version !== "number" || version < 1) throw new BundleError("This file has an unknown format version.");
  if (version > BUNDLE_VERSION)
    throw new BundleError("This file was made by a newer version of 4SiM (format {version}). Update the app, then import it again.", { version });
  const s = data.scenario;
  if (!isStr(s.id) || !isStr(s.title) || !Array.isArray(s.nodes) || !Array.isArray(s.edges) || !Array.isArray(s.cast))
    throw new BundleError("The scenario in this file is incomplete (id, title, nodes, edges or cast missing).");
  const bad = s.nodes.find((n) => !isObj(n) || !isStr(n.id) || !BLOCK_TYPES.includes(n.type as BlockType) || !isObj(n.data));
  if (bad !== undefined) throw new BundleError("A block in this file is damaged ({id}).", { id: isObj(bad) && isStr(bad.id) ? bad.id : "?" });
  const ids = new Set(s.nodes.map((n) => (n as { id: string }).id));
  if (s.edges.some((e) => !isObj(e) || !ids.has(e.source as string) || !ids.has(e.target as string)))
    throw new BundleError("A link in this file points to a block that isn't in it.");
  if (s.cast.some((c) => !isObj(c) || !isStr(c.agentId))) throw new BundleError("A cast member in this file has no character.");
  if (!isObj(s.kpis) || KPI_KEYS.some((k) => typeof (s.kpis as Record<string, unknown>)[k] !== "number"))
    throw new BundleError("The scenario in this file has no starting KPIs.");
  const list = <T>(x: unknown, ok: (y: Record<string, unknown>) => boolean, damaged: string): T[] => {
    if (x === undefined) return [];
    if (!Array.isArray(x) || x.some((y) => !isObj(y) || !ok(y))) throw new BundleError(damaged);
    return x as T[];
  };
  return {
    format: BUNDLE_FORMAT,
    // Older files are read as the current format: version 1 had no media.
    formatVersion: BUNDLE_VERSION,
    exportedAt: typeof data.exportedAt === "string" ? data.exportedAt : undefined,
    scenario: s as unknown as Scenario,
    agents: list<Agent>(data.agents, (a) => isStr(a.id) && isStr(a.name), "The characters in this file are damaged."),
    knowledge: list<KnowledgeDoc>(data.knowledge, (d) => isStr(d.id) && isStr(d.title) && typeof d.content === "string", "The documents in this file are damaged."),
    competencies: list<Competency>(data.competencies, (c) => isStr(c.id) && Array.isArray(c.levels), "The competencies in this file are damaged."),
    media: list<MediaItem>(data.media, (m) => isStr(m.id) && isStr(m.url), "The media items in this file are damaged."),
    factories: factoriesOf(data.factories),
  };
}

/** Factories in a file, checked against the schema (versions 1 and 2 had none). */
function factoriesOf(x: unknown): Factory[] {
  if (x === undefined) return [];
  if (!Array.isArray(x)) throw new BundleError("The factories in this file are damaged.");
  return x.map((f) => {
    const r = validateFactory(f);
    if (!r.ok) throw new BundleError("The factory in this file is damaged: {error}.", { error: r.errors[0] });
    return r.factory;
  });
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const strip = <T extends { createdAt?: string; updatedAt?: string }>(x: T) => ({ ...x, createdAt: undefined, updatedAt: undefined });

export interface ImportPlan {
  scenario: Scenario;
  /** New records to add (existing identical ones are reused, never overwritten). */
  agents: Agent[];
  knowledge: KnowledgeDoc[];
  competencies: Competency[];
  media: MediaItem[];
  /** Published factory versions to add (frozen copies); the scenario's link points at them. */
  factories: Factory[];
  notes: string[];
}

/** Rename the keys of a record (agent IDs in stress changes, document IDs in releases). */
const rekey = <V>(r: Record<string, V> | undefined, f: (k: string) => string): Record<string, V> | undefined =>
  r && Object.fromEntries(Object.entries(r).map(([k, v]) => [f(k), v]));

/**
 * Work out what to add. An ID already in use by identical content is reused;
 * an ID in use by different content gets a new ID and every reference is remapped.
 */
export function planImport(
  b: ScenarioBundle,
  have: {
    scenarios: Scenario[];
    agents: Agent[];
    knowledge: KnowledgeDoc[];
    competencies: Competency[];
    media?: MediaItem[];
    factories?: Factory[];
    factoryVersions?: FactoryVersions;
  },
): ImportPlan {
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
  const agentKey = (id: string) => agentMap.get(id) ?? id;

  const competencies: Competency[] = [];
  for (const c of b.competencies ?? []) if (!have.competencies.some((x) => x.id === c.id)) competencies.push(c);
  const missingComp = (b.scenario.competencies ?? []).filter((id) => !have.competencies.some((c) => c.id === id) && !competencies.some((c) => c.id === id));
  if (missingComp.length) notes.push(`Competencies not found in this workspace: ${missingComp.join(", ")}.`);
  const missingAgents = b.scenario.cast.filter((c) => !b.agents.some((a) => a.id === c.agentId) && !have.agents.some((a) => a.id === c.agentId));
  if (missingAgents.length) notes.push(`Characters missing from the file: ${missingAgents.map((c) => c.agentId).join(", ")}.`);

  // Media: add items whose link isn't in the library yet; a clashing ID gets a new one.
  const media: MediaItem[] = [];
  for (const m of b.media ?? []) {
    if ((have.media ?? []).some((x) => x.url === m.url)) continue;
    const id = (have.media ?? []).some((x) => x.id === m.id) ? `md-${nanoid(8)}` : m.id;
    media.push({ ...m, id });
  }

  // Factories: the pinned version, with characters and documents remapped. The same version with the
  // same content is reused; a clashing ID becomes a copy (version 1) and the scenario is re-pinned.
  const factories: Factory[] = [];
  const facMap = new Map<string, { id: string; version: number }>();
  for (const f0 of b.factories ?? []) {
    const f: Factory = {
      ...structuredClone(f0),
      people: f0.people.map((p) => ({ ...p, agentId: agentKey(p.agentId) })),
      assets: f0.assets.map((a) => (a.docIds ? { ...a, docIds: a.docIds.map(doc) } : a)),
    };
    const key = `${f0.id}@${f0.version}`;
    const old = have.factoryVersions?.[f.id]?.[f.version];
    if (old && same(strip(old), strip(f))) {
      facMap.set(key, { id: f.id, version: f.version });
      continue;
    }
    const clash = !!old || (have.factories ?? []).some((x) => x.id === f.id) || !!have.factoryVersions?.[f.id];
    const copy: Factory = clash
      ? { ...f, id: `fac-${nanoid(8)}`, name: `${f.name} (imported)`, version: 1, demoRev: undefined }
      : f;
    facMap.set(key, { id: copy.id, version: copy.version });
    factories.push(copy);
    if (clash) notes.push(`Factory "${f.name}" already existed with different content, so it was added as a new copy.`);
  }

  const src = b.scenario;
  const taken = have.scenarios.some((s) => s.id === src.id);
  const at = new Date().toISOString();
  const scenario = migrateScenario({
    ...structuredClone(src),
    id: taken ? `sc-${nanoid(8)}` : src.id,
    title: taken ? `${src.title} (imported)` : src.title,
    sourceId: src.sourceId ?? src.id,
    // A copy is not the shipped demo, whatever the file says.
    demoRev: taken ? undefined : src.demoRev,
    // Imports start as drafts so an educator checks them before learners see them.
    status: "draft",
    live: undefined,
    cast: src.cast.map((c) => ({ ...c, agentId: agent(c.agentId)!, knowledgeIds: (c.knowledgeIds ?? []).map(doc) })),
    nodes: src.nodes.map((n) => ({
      ...n,
      data: {
        ...n.data,
        ...(n.data.agentId ? { agentId: agent(n.data.agentId) } : {}),
        ...(n.data.options
          ? { options: n.data.options.map((o) => (o.moods ? { ...o, moods: rekey(o.moods, agentKey) } : o)) }
          : {}),
      },
    })),
    documents: src.documents?.map(doc),
    ...(src.docRelease ? { docRelease: rekey(src.docRelease, doc) } : {}),
    ...(src.agentVersions ? { agentVersions: rekey(src.agentVersions, agentKey) } : {}),
    ...(src.factory
      ? (() => {
          const to = facMap.get(`${src.factory.factoryId}@${src.factory.factoryVersion}`);
          return { factory: to ? { ...src.factory, factoryId: to.id, factoryVersion: to.version } : src.factory };
        })()
      : {}),
    events: src.events?.map((e) => ({
      ...e,
      ...(e.agentId ? { agentId: agent(e.agentId) } : {}),
      ...(e.moods ? { moods: rekey(e.moods, agentKey) } : {}),
      trigger: e.trigger.agentId ? { ...e.trigger, agentId: agentKey(e.trigger.agentId) } : e.trigger,
    })),
    indicators: src.indicators?.map((i) =>
      i.rule.kind === "asked"
        ? { ...i, rule: { ...i.rule, agentId: agentKey(i.rule.agentId) } }
        : i.rule.kind === "opened"
          ? { ...i, rule: { ...i.rule, docId: doc(i.rule.docId) } }
          : i,
    ),
    createdAt: at,
    updatedAt: at,
  });
  if (taken) notes.push(`A simulation with ID ${src.id} already exists, so this one got a new ID.`);
  if (src.factory && !facMap.has(`${src.factory.factoryId}@${src.factory.factoryVersion}`) && !have.factoryVersions?.[src.factory.factoryId]?.[src.factory.factoryVersion])
    notes.push(`The factory this simulation uses (${src.factory.factoryId}, version ${src.factory.factoryVersion}) is not in the file.`);
  return { scenario, agents, knowledge, competencies, media, factories, notes };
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
