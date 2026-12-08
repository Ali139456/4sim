// Shipped seed factories (spec §9). F10 adds fac-joinery and fac-print, F18 the rest. Each seed ships
// published as version 1, so scenarios can pin it.

import type { Factory, FactoryVersions } from "./types";
import { joineryFactory } from "./seeds/joinery";
import { printFactory } from "./seeds/print";
import { hasUnpublishedChanges, publishFactory } from "./versions";

export const seedFactories: Factory[] = [joineryFactory, printFactory];

/** Working copies and frozen version 1 of the seeds. */
export function seedFactoryState(list: Factory[] = seedFactories): { factories: Factory[]; factoryVersions: FactoryVersions } {
  let versions: FactoryVersions = {};
  const factories = list.map((f) => {
    const r = publishFactory({ ...structuredClone(f), version: 0 }, versions, f.updatedAt);
    versions = r.versions;
    return r.factory;
  });
  return { factories, factoryVersions: versions };
}

/**
 * Add seed factories this browser has never seen, and replace older copies of a seed (lower demoRev)
 * that nobody edited after shipping. Factories the user made are never touched; frozen versions are
 * only ever added.
 */
export function mergeSeedFactories(
  have: { factories?: Factory[]; factoryVersions?: FactoryVersions },
  list: Factory[] = seedFactories,
): { factories: Factory[]; factoryVersions: FactoryVersions } {
  const seeds = seedFactoryState(list);
  const factories = [...(have.factories ?? [])];
  const versions: FactoryVersions = { ...(have.factoryVersions ?? {}) };
  for (const seed of seeds.factories) {
    const i = factories.findIndex((f) => f.id === seed.id);
    const snap = seeds.factoryVersions[seed.id][1];
    if (i < 0) {
      factories.push(seed);
      versions[seed.id] = { ...(versions[seed.id] ?? {}), 1: snap };
      continue;
    }
    const old = factories[i];
    if ((old.demoRev ?? 0) >= (seed.demoRev ?? 0)) continue;
    // Someone is editing the shipped copy: their draft wins.
    if (hasUnpublishedChanges(old, versions)) continue;
    // A newer seed: publish it as the next version so scenarios pinned to the old one keep working.
    const byV = versions[seed.id] ?? {};
    const next = Math.max(0, ...Object.keys(byV).map(Number)) + 1;
    const fresh = { ...seed, version: next };
    factories[i] = fresh;
    versions[seed.id] = { ...byV, [next]: Object.freeze(structuredClone(fresh)) as Factory };
  }
  return { factories, factoryVersions: versions };
}
