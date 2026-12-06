import { describe, expect, it } from "vitest";
import {
  optionLetter,
  optionOrders,
  optionPositionBias,
  orderedOptions,
  shuffleOn,
} from "../optionOrder";
import {
  applyOption,
  newRun,
  nextId,
  scoreRun,
  validateScenario,
} from "../engine";
import { strongestOption } from "../hints";
import { DEMO_PACKS } from "../demoPacks";
import type { Block, Run, Scenario } from "../types";

const s = DEMO_PACKS.find((p) => p.scenario.id === "sc-health-joinery")!
  .scenario as Scenario;
const decisions = s.nodes.filter(
  (n) => n.type === "decision" && (n.data.options ?? []).length > 1,
);

/** Play the scenario, always choosing the option shown first in this run. Returns the run. */
function playFirstShown(order: Record<string, string[]>): {
  run: Run;
  chosen: string[];
} {
  let run: Run = { ...newRun(s, "learner"), optionOrder: order };
  const chosen: string[] = [];
  let id = nextId(s, s.nodes.find((n) => n.type === "start")!.id);
  for (let guard = 0; id && guard < 200; guard++) {
    const b = s.nodes.find((n) => n.id === id)!;
    if (b.type === "end") {
      run = { ...run, outcome: b.data.outcome, status: "completed" };
      break;
    }
    if (b.type === "decision") {
      const o = orderedOptions(b, run)[0];
      chosen.push(o.id);
      run = {
        ...run,
        ...applyOption(s, run, o),
        events: [
          ...run.events,
          {
            kind: "decision",
            blockId: b.id,
            optionId: o.id,
            label: o.label,
            effects: o.effects,
            safetyCritical: o.safetyCritical,
            at: "",
          },
        ],
      };
      id = nextId(s, b.id, o.id);
      continue;
    }
    id = b.type === "condition" ? nextId(s, b.id, "yes") : nextId(s, b.id);
  }
  return { run, chosen };
}

describe("option shuffle per run (round 5, task 19)", () => {
  it("is on by default", () => {
    expect(shuffleOn(s)).toBe(true);
    expect(shuffleOn({ shuffleOptions: false })).toBe(false);
  });

  it("is a permutation of each decision's option IDs, stable per seed", () => {
    const a = optionOrders(s, "run-a");
    for (const b of decisions)
      expect([...a[b.id]].sort()).toEqual(
        b.data.options!.map((o) => o.id).sort(),
      );
    expect(optionOrders(s, "run-a")).toEqual(a);
  });

  it("two runs of the same scenario show different option orders", () => {
    expect(JSON.stringify(optionOrders(s, "run-a"))).not.toBe(
      JSON.stringify(optionOrders(s, "run-b")),
    );
  });

  it("routes and scores are identical for the same choices", () => {
    // Choose the same option IDs under two different display orders.
    const { run: r1, chosen } = playFirstShown(optionOrders(s, "run-a"));
    expect(chosen.length).toBeGreaterThan(2);
    expect(r1.status).toBe("completed");
    // A different display order per decision, with the same option first.
    const picked = new Map(
      r1.events.flatMap((e) =>
        e.kind === "decision" ? [[e.blockId, e.optionId] as const] : [],
      ),
    );
    const fixed = Object.fromEntries(
      decisions.map((b) => {
        const ids = b.data.options!.map((o) => o.id).reverse();
        const first = picked.get(b.id);
        return [b.id, first ? [first, ...ids.filter((x) => x !== first)] : ids];
      }),
    );
    expect(fixed).not.toEqual(optionOrders(s, "run-a"));
    const { run: r2, chosen: chosen2 } = playFirstShown(fixed);
    expect(chosen2).toEqual(chosen);
    expect(r2.kpis).toEqual(r1.kpis);
    expect(r2.outcome).toBe(r1.outcome);
    expect(scoreRun(s, r2).score).toBe(scoreRun(s, r1).score);
  });

  it("shows the letter the learner saw; authored order without a stored order", () => {
    const b = decisions[0] as Block;
    const order = optionOrders(s, "run-a");
    const first = order[b.id][0];
    expect(optionLetter(b, { optionOrder: order }, first)).toBe("A");
    expect(optionLetter(b, null, b.data.options![1].id)).toBe("B");
    // Options added after the run started go last.
    const extra = {
      ...b,
      data: {
        ...b.data,
        options: [...b.data.options!, { id: "new", label: "New", effects: {} }],
      },
    };
    expect(orderedOptions(extra, { optionOrder: order }).at(-1)?.id).toBe(
      "new",
    );
  });

  it("warns when the best option sits in one position in over 70% of decisions", () => {
    const allFirst: Scenario = {
      ...s,
      nodes: s.nodes.map((n) => {
        const best = n.type === "decision" ? strongestOption(n) : undefined;
        if (!best) return n;
        return {
          ...n,
          data: {
            ...n.data,
            options: [best, ...n.data.options!.filter((o) => o.id !== best.id)],
          },
        };
      }),
    };
    expect(optionPositionBias(allFirst)?.position).toBe(0);
    expect(
      validateScenario(allFirst).some(
        (i) =>
          i.level === "warning" && i.text.includes("highest-scoring option"),
      ),
    ).toBe(true);
    // The demo data was reordered: no warning.
    expect(optionPositionBias(s)).toBeNull();
  });
});
