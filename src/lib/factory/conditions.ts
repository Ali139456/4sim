// Factory conditions (spec §2.2): asset state, story variables ("flags", design note §5.3), and/or.

import type { Condition, StateValue } from "./types";

export interface ConditionCtx {
  /** Current state of an asset. */
  state: (assetId: string) => Record<string, StateValue> | undefined;
  /** The run's story variables. */
  vars: Record<string, number>;
}

/** Story variables are numbers: true/false compare as 1/0, numeric strings as numbers. */
const asNum = (v: StateValue | undefined): number | undefined =>
  typeof v === "number" ? v : typeof v === "boolean" ? (v ? 1 : 0) : v !== undefined && v.trim() !== "" && !isNaN(Number(v)) ? Number(v) : undefined;

function compare(a: StateValue | undefined, op: "==" | "!=" | "<" | ">", b: StateValue): boolean {
  if (op === "<" || op === ">") {
    const x = asNum(a);
    const y = asNum(b);
    if (x === undefined || y === undefined) return false;
    return op === "<" ? x < y : x > y;
  }
  const x = asNum(a);
  const y = asNum(b);
  const eq = x !== undefined && y !== undefined && typeof a !== "string" && typeof b !== "string" ? x === y : String(a) === String(b);
  return op === "==" ? eq : !eq;
}

export function evalCondition(c: Condition | undefined, ctx: ConditionCtx): boolean {
  if (!c) return true;
  switch (c.kind) {
    case "assetState":
      return compare(ctx.state(c.assetId)?.[c.key], c.op, c.value);
    case "flag": {
      const v = ctx.vars[c.name];
      // A missing variable is 0, as story variables start at their initial value.
      return compare(v ?? 0, c.op, typeof c.value === "boolean" ? (c.value ? 1 : 0) : c.value);
    }
    case "and":
      return c.items.every((i) => evalCondition(i, ctx));
    case "or":
      return c.items.some((i) => evalCondition(i, ctx));
  }
}
