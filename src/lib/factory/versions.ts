// Factory versioning (spec §2.4): factories are shared, but published scenarios must not change when
// someone edits a factory. `factories` hold working copies; publishing freezes a copy in
// factoryVersions[id][version]. Scenarios pin a version and runs record it. Pure functions.

import type { Run, Scenario } from "../types";
import type { Factory, FactoryVersions, ScenarioFactoryLink } from "./types";

const content = (f: Factory) => JSON.stringify({ ...f, version: 0, createdAt: "", updatedAt: "" });

/** Newest published version number of a factory (0 = never published). */
export function latestVersion(versions: FactoryVersions, id: string): number {
  const vs = Object.keys(versions[id] ?? {}).map(Number);
  return vs.length ? Math.max(...vs) : 0;
}

/** The working copy has edits that are not in its latest published version. */
export function hasUnpublishedChanges(f: Factory, versions: FactoryVersions): boolean {
  const snap = versions[f.id]?.[latestVersion(versions, f.id)];
  return !snap || content(snap) !== content(f);
}

/**
 * Publish the working copy: raises the version and freezes a copy. Publishing an unchanged factory
 * returns the inputs as they are.
 */
export function publishFactory(
  f: Factory,
  versions: FactoryVersions,
  at = new Date().toISOString(),
): { factory: Factory; versions: FactoryVersions } {
  if (!hasUnpublishedChanges(f, versions)) return { factory: f, versions };
  const version = latestVersion(versions, f.id) + 1;
  const factory: Factory = { ...f, version, updatedAt: at };
  const snap: Factory = Object.freeze(structuredClone(factory)) as Factory;
  return { factory, versions: { ...versions, [f.id]: { ...(versions[f.id] ?? {}), [version]: snap } } };
}

/** The frozen copy a scenario pins, or undefined when it is missing. */
export function pinnedFactory(link: ScenarioFactoryLink | undefined, versions: FactoryVersions): Factory | undefined {
  if (!link) return undefined;
  return versions[link.factoryId]?.[link.factoryVersion];
}

/** The factory a run plays: the version the run recorded, else the scenario's pinned one. */
export function runFactory(run: Run, s: Scenario, versions: FactoryVersions): Factory | undefined {
  if (run.factoryId && run.factoryVersion) return versions[run.factoryId]?.[run.factoryVersion];
  return s.factory?.enabled ? pinnedFactory(s.factory, versions) : undefined;
}

/** A newer published version exists than the one the scenario pins ("update?" in the builder). */
export function newerVersion(link: ScenarioFactoryLink | undefined, versions: FactoryVersions): number | null {
  if (!link) return null;
  const v = latestVersion(versions, link.factoryId);
  return v > link.factoryVersion ? v : null;
}

/** Links of a scenario: the draft's and the published copy's (both must stay playable). */
const links = (s: Scenario) => [s.factory, s.live?.factory].filter((l): l is ScenarioFactoryLink => !!l);

/** Published scenarios that use the factory: deleting it is blocked while there are any. */
export function scenariosUsing(id: string, scenarios: Scenario[], publishedOnly = true): Scenario[] {
  return scenarios.filter((s) => (!publishedOnly || s.status === "published" || !!s.live) && links(s).some((l) => l.factoryId === id));
}

/**
 * Remove frozen versions nothing needs any more: keeps the latest of each factory, every version a
 * scenario (draft or published copy) pins and every version a stored run played.
 */
export function pruneVersions(versions: FactoryVersions, scenarios: Scenario[], runs: Run[]): FactoryVersions {
  const keep = new Set<string>();
  for (const s of scenarios) for (const l of links(s)) keep.add(`${l.factoryId}@${l.factoryVersion}`);
  for (const r of runs) if (r.factoryId && r.factoryVersion) keep.add(`${r.factoryId}@${r.factoryVersion}`);
  const out: FactoryVersions = {};
  for (const [id, byV] of Object.entries(versions)) {
    const latest = latestVersion(versions, id);
    const kept = Object.fromEntries(Object.entries(byV).filter(([v]) => Number(v) === latest || keep.has(`${id}@${v}`)));
    if (Object.keys(kept).length) out[id] = kept;
  }
  return out;
}

/** What a new run records about the factory it plays (spec §2.4). */
export function runFactoryFields(s: Scenario): Pick<Run, "factoryId" | "factoryVersion"> {
  const l = s.factory;
  return l?.enabled ? { factoryId: l.factoryId, factoryVersion: l.factoryVersion } : {};
}
