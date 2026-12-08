// How one asset type is described: its drawing, the state labels a learner can see and example states
// for the gallery. Labels are neutral observable facts, never a verdict (spec §3.3).

import type { Kit } from "./kit";
import type { StateValue } from "../types";

export type State = Record<string, StateValue>;
/** An English text used with t(); {name} placeholders are filled from vars. */
export type StateLabel = { text: string; vars?: Record<string, string | number> };
export type Status = "running" | "stopped" | "alarm";
export type AssetCategory = "Machines" | "Storage and handling" | "Safety equipment" | "Building" | "Furniture" | "Utilities";

/** A state field the editor shows (F9). */
export interface StateField {
  key: string;
  kind: "bool" | "number" | "enum" | "text";
  options?: string[];
}

export interface AssetSpec {
  type: string;
  name: string;
  category: AssetCategory;
  /** Default footprint in metres, before turning: w along the asset's length, h across. */
  size: { w: number; h: number };
  /** Height in metres (fit and status light position). */
  height: number;
  draw(k: Kit, s: State, label: string): void;
  labels?(s: State): StateLabel[];
  status?(s: State): Status | undefined;
  fields?: StateField[];
  /** States the gallery shows; the first is the default. */
  examples: State[];
}

export const defineAsset = (a: AssetSpec) => a;

// Shared label helpers.
export const runLabel = (s: State): StateLabel[] =>
  s.running === undefined ? [] : [{ text: s.running ? "Running" : "Stopped" }];

export const runStatus = (s: State): Status | undefined =>
  s.alarm === true ? "alarm" : s.running === true ? "running" : s.running === false ? "stopped" : undefined;

export const num = (v: StateValue | undefined, d = 0) => (typeof v === "number" ? v : d);
