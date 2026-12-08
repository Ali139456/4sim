// Inspect (spec §3.3): what a learner sees when looking closely at an asset. Neutral facts only:
// the observation text, the visible state, linked documents and who is nearby. Nothing here reads
// hotspots, so the panel can never hint at which assets are hazards.

import type { KnowledgeDoc, Run, Scenario } from "../types";
import { docReleased } from "../docs";
import { assetRenderer } from "./assets/registry";
import type { StateLabel } from "./assets/define";
import type { Asset, Factory, PersonSlot, StateValue } from "./types";

const show = (v: StateValue | undefined) => (v === undefined ? "—" : typeof v === "boolean" ? (v ? "yes" : "no") : String(v));

/** The observation with {state.key} placeholders filled from the asset's current state. */
export function observationText(a: Pick<Asset, "observation" | "state">): string {
  return a.observation.replace(/\{state\.([\w-]+)\}/g, (_, k: string) => show(a.state[k]));
}

/** Visible state values (e.g. "Filter pressure gauge: 2.4 kPa, red zone"). */
export const visibleState = (a: Pick<Asset, "type" | "state">): StateLabel[] => assetRenderer(a.type).stateLabels(a.state);

export type DocAccess = "open" | "later" | "hidden";

export interface DocLink {
  doc: KnowledgeDoc;
  /** False while "Available from" holds it back: listed as "Available later", can't be opened. */
  open: boolean;
}

/**
 * Documents linked to an asset, in the asset's order. `access` decides per document (in play:
 * learner-visible, approved, and released by "Available from"); hidden ones are left out.
 */
export function assetDocs(a: Pick<Asset, "docIds">, knowledge: KnowledgeDoc[], access: (doc: KnowledgeDoc) => DocAccess): DocLink[] {
  const out: DocLink[] = [];
  for (const id of a.docIds ?? []) {
    const doc = knowledge.find((d) => d.id === id);
    if (!doc) continue;
    const ac = access(doc);
    if (ac !== "hidden") out.push({ doc, open: ac === "open" });
  }
  return out;
}

/** Default access outside a run: learner-visible, approved documents are open. */
export const learnerAccess = (d: KnowledgeDoc): DocAccess => (d.learnerVisible && d.approved ? "open" : "hidden");

/** People standing in a zone, for "Ask someone here". */
export const peopleHere = (f: Factory, zoneId: string, people: PersonSlot[] = f.people) => people.filter((p) => p.zoneId === zoneId);

/**
 * Access in a run: learner-visible, approved documents, held back as "Available later" until the run
 * reaches the block set in the scenario's "Available from" (same rule as Case documents).
 */
export function playDocAccess(s: Scenario, run: Pick<Run, "events" | "currentBlockId" | "status">) {
  return (d: KnowledgeDoc): DocAccess => (learnerAccess(d) === "hidden" ? "hidden" : docReleased(s, run, d.id) ? "open" : "later");
}
