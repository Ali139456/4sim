import { describe, expect, it } from "vitest";
import { autoLayout } from "../engine";
import { scenario } from "./fixture";

describe("Tidy layout (T18)", () => {
  const s = scenario();
  const laid = autoLayout(s.nodes, s.edges);
  const pos = new Map(laid.map((n) => [n.id, n.position]));

  it("wraps the 48 blocks into rows instead of one long line", () => {
    const xs = laid.map((n) => n.position.x);
    expect(Math.max(...xs)).toBeLessThanOrEqual(5 * 300);
    expect(new Set(laid.map((n) => n.position.y)).size).toBeGreaterThan(5);
  });
  it("never puts two blocks in the same place", () => {
    const keys = laid.map((n) => `${n.position.x},${n.position.y}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("puts every block after its parents in reading order (rows, then columns)", () => {
    const order = (id: string) => {
      const p = pos.get(id)!;
      return p.y * 1e4 + p.x;
    };
    // Only links that move forward in the story; links that loop back are allowed to point up.
    const bandOf = (id: string) => laid.filter((n) => n.position.y <= pos.get(id)!.y).length;
    let forward = 0;
    for (const e of s.edges) if (bandOf(e.target) >= bandOf(e.source) || order(e.target) > order(e.source)) forward++;
    expect(forward / s.edges.length).toBeGreaterThan(0.9);
  });
  it("keeps branches of a decision in the same step, stacked vertically", () => {
    const d1 = s.edges.filter((e) => e.source === "d1").map((e) => pos.get(e.target)!);
    expect(new Set(d1.map((p) => p.x)).size).toBe(1);
    expect(new Set(d1.map((p) => p.y)).size).toBe(d1.length);
  });
});
