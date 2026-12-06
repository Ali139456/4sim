// Outline view of a scenario (PRD B35): blocks in story order, reordered by rewiring a linear chain.

import type { Block, Scenario } from "./types";

/** Blocks in the order a learner meets them (breadth-first from Start); blocks nobody reaches come last. */
export function storyOrder(
  s: Pick<Scenario, "nodes" | "edges">,
): { block: Block; depth: number; reachable: boolean }[] {
  const start = s.nodes.find((n) => n.type === "start");
  const seen = new Set<string>();
  const out: { block: Block; depth: number; reachable: boolean }[] = [];
  const queue: { id: string; depth: number }[] = start
    ? [{ id: start.id, depth: 0 }]
    : [];
  while (queue.length) {
    const { id, depth } = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const block = s.nodes.find((n) => n.id === id);
    if (!block) continue;
    out.push({ block, depth, reachable: true });
    const handles = (block.data.options ?? []).map((o) => o.id);
    const next = s.edges
      .filter((e) => e.source === id)
      .sort(
        (a, b) =>
          handles.indexOf(a.sourceHandle ?? "") -
            handles.indexOf(b.sourceHandle ?? "") ||
          (a.sourceHandle ?? "").localeCompare(b.sourceHandle ?? ""),
      );
    for (const e of next)
      if (!seen.has(e.target)) queue.push({ id: e.target, depth: depth + 1 });
  }
  for (const b of s.nodes)
    if (!seen.has(b.id)) out.push({ block: b, depth: 0, reachable: false });
  return out;
}

const BRANCHING: Block["type"][] = ["decision", "condition", "start", "end"];

/** The block before `id` if the two sit in a straight line and can swap places. */
function swappablePredecessor(
  s: Pick<Scenario, "nodes" | "edges">,
  id: string,
): Block | null {
  const b = s.nodes.find((n) => n.id === id);
  if (!b || BRANCHING.includes(b.type)) return null;
  const into = s.edges.filter((e) => e.target === id);
  if (into.length !== 1) return null;
  const p = s.nodes.find((n) => n.id === into[0].source);
  if (!p || BRANCHING.includes(p.type)) return null;
  if (s.edges.filter((e) => e.source === p.id).length !== 1) return null;
  if (s.edges.filter((e) => e.source === id).length > 1) return null;
  return p;
}

export function canMove(
  s: Pick<Scenario, "nodes" | "edges">,
  id: string,
  dir: "up" | "down",
): boolean {
  if (dir === "up") return Boolean(swappablePredecessor(s, id));
  const next = s.edges.filter((e) => e.source === id);
  return (
    next.length === 1 &&
    Boolean(swappablePredecessor(s, next[0].target)) &&
    swappablePredecessor(s, next[0].target)!.id === id
  );
}

/**
 * Move a block one step earlier or later in a straight run of blocks: X → P → B → Y becomes
 * X → B → P → Y. Links are rewired and the two blocks swap places on the canvas.
 */
export function moveBlock<S extends Pick<Scenario, "nodes" | "edges">>(
  s: S,
  id: string,
  dir: "up" | "down",
): S {
  if (dir === "down") {
    const next = s.edges.find((e) => e.source === id);
    return next && canMove(s, id, "down") ? moveBlock(s, next.target, "up") : s;
  }
  const p = swappablePredecessor(s, id);
  if (!p) return s;
  const edges = s.edges.map((e) => {
    if (e.source === p.id && e.target === id)
      return { ...e, source: id, target: p.id, sourceHandle: null };
    if (e.target === p.id) return { ...e, target: id };
    if (e.source === id) return { ...e, source: p.id, sourceHandle: null };
    return e;
  });
  const b = s.nodes.find((n) => n.id === id)!;
  const nodes = s.nodes.map((n) =>
    n.id === id
      ? { ...n, position: p.position }
      : n.id === p.id
        ? { ...n, position: b.position }
        : n,
  );
  return { ...s, nodes, edges };
}

/** Rename a phase on every block that has it. */
export function renamePhase<S extends Pick<Scenario, "nodes">>(
  s: S,
  from: string,
  to: string,
): S {
  return {
    ...s,
    nodes: s.nodes.map((n) =>
      n.data.phase === from
        ? { ...n, data: { ...n.data, phase: to.trim() || undefined } }
        : n,
    ),
  };
}
