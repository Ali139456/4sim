"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Lightbulb, Pencil } from "lucide-react";
import { useStore } from "@/lib/store";
import { canMove, moveBlock, renamePhase, storyOrder } from "@/lib/outline";
import { factorsInDraft, suggestImprovements } from "@/lib/coverage";
import type { Scenario } from "@/lib/types";
import { Badge, Card, IconButton, cn } from "../ui";
import { BLOCK_META } from "./nodes";

/**
 * Outline (PRD B35): every scene and block in story order, grouped by phase. Rename in place;
 * move a block up or down a straight run of blocks (links are rewired for you).
 * With the Co-Builder's review on top: what the simulation trains and what to improve (PRD B10).
 */
export function OutlineTab({
  scenario,
  onOpen,
}: {
  scenario: Scenario;
  onOpen: (blockId: string) => void;
}) {
  const updateScenario = useStore((s) => s.updateScenario);
  const factors = useStore((s) => s.factors);
  const order = useMemo(() => storyOrder(scenario), [scenario]);
  const trains = useMemo(
    () => factorsInDraft(scenario, factors),
    [scenario, factors],
  );
  const ideas = useMemo(() => suggestImprovements(scenario), [scenario]);
  const [editingPhase, setEditingPhase] = useState<string | null>(null);

  const rename = (id: string, title: string) =>
    updateScenario(scenario.id, (s) => ({
      ...s,
      nodes: s.nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, title } } : n,
      ),
    }));
  const move = (id: string, dir: "up" | "down") =>
    updateScenario(scenario.id, (s) => moveBlock(s, id, dir));
  const tagFactor = (entry: string) =>
    updateScenario(scenario.id, (s) => ({
      ...s,
      factors: [...new Set([...s.factors, entry])],
    }));

  // Group consecutive blocks by phase, keeping story order.
  const groups: { phase: string; items: typeof order }[] = [];
  for (const row of order) {
    const phase = row.block.data.phase?.trim() || "";
    const last = groups.at(-1);
    if (last && last.phase === phase) last.items.push(row);
    else groups.push({ phase, items: [row] });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-8">
      <div>
        <h2 className="text-xl font-semibold">Outline</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          The whole story as a list, in the order learners meet it. Rename
          blocks and phases here; move a block up or down where the story runs
          in a straight line. Click a block to open it on the canvas.
        </p>
      </div>

      <Card className="p-5">
        <h3 className="flex items-center gap-1.5 font-medium">
          <Lightbulb size={15} className="text-ai" /> Co-Builder review
        </h3>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div>
            <div className="text-[12px] font-medium tracking-wide text-muted uppercase">
              Factors this simulation trains
            </div>
            {trains.length ? (
              <ul className="mt-2 space-y-1.5 text-[13px]">
                {trains.map((x) => (
                  <li key={x.factor.id} className="flex items-start gap-2">
                    <Badge tone={x.tagged ? "ok" : "warn"}>
                      {x.factor.code}
                    </Badge>
                    <span className="flex-1">
                      {x.factor.name}
                      {!x.tagged && (
                        <>
                          <span className="text-muted">
                            {" "}
                            · found in the text ({x.evidence}) ·{" "}
                          </span>
                          <button
                            className="text-brand hover:underline"
                            onClick={() =>
                              tagFactor(`${x.factor.code} ${x.factor.name}`)
                            }
                          >
                            Tag it
                          </button>
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[13px] text-muted">
                No factors yet. Tag them in Details, or write the scenario and
                they are found in the text.
              </p>
            )}
          </div>
          <div>
            <div className="text-[12px] font-medium tracking-wide text-muted uppercase">
              Suggested improvements
            </div>
            {ideas.length ? (
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[13px]">
                {ideas.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-[13px] text-muted">
                Nothing obvious to add: decisions, a safety trap, a written
                answer, events and levels are all there.
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card className="divide-y divide-line">
        {groups.map((g, gi) => (
          <div key={gi} className="p-4">
            <div className="mb-2 flex items-center gap-2">
              {editingPhase === `${gi}` && g.phase ? (
                <input
                  autoFocus
                  defaultValue={g.phase}
                  aria-label="Phase name"
                  onBlur={(e) => {
                    if (e.target.value !== g.phase)
                      updateScenario(scenario.id, (s) =>
                        renamePhase(s, g.phase, e.target.value),
                      );
                    setEditingPhase(null);
                  }}
                  onKeyDown={(e) =>
                    e.key === "Enter" && (e.target as HTMLInputElement).blur()
                  }
                  className="rounded-lg border border-line px-2 py-1 text-[13px] font-semibold"
                />
              ) : (
                <span className="text-[12px] font-semibold tracking-wide text-ink-2 uppercase">
                  {g.phase || "No phase"}
                </span>
              )}
              {g.phase && editingPhase !== `${gi}` && (
                <IconButton
                  label="Rename phase"
                  onClick={() => setEditingPhase(`${gi}`)}
                >
                  <Pencil size={13} />
                </IconButton>
              )}
            </div>
            <ol className="space-y-1">
              {g.items.map(({ block, depth, reachable }) => {
                const meta = BLOCK_META[block.type];
                const Icon = meta.icon;
                const up = canMove(scenario, block.id, "up");
                const down = canMove(scenario, block.id, "down");
                return (
                  <li
                    key={block.id}
                    className="group flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-subtle"
                    style={{ paddingLeft: 8 + Math.min(depth, 8) * 10 }}
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                      style={{ background: meta.color }}
                      title={meta.label}
                    >
                      <Icon size={14} />
                    </span>
                    <input
                      value={block.data.title ?? ""}
                      placeholder={meta.label}
                      aria-label={`Name of ${meta.label.toLowerCase()} block`}
                      onChange={(e) => rename(block.id, e.target.value)}
                      className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-[13.5px] hover:bg-surface focus:bg-surface focus:outline-none"
                    />
                    <span className="hidden max-w-[40%] truncate text-[12px] text-muted md:inline">
                      {block.data.text?.slice(0, 80)}
                    </span>
                    {!reachable && <Badge tone="warn">not reached</Badge>}
                    <div
                      className={cn(
                        "flex shrink-0 items-center opacity-60 group-hover:opacity-100",
                      )}
                    >
                      <IconButton
                        label="Move up"
                        onClick={() => move(block.id, "up")}
                        disabled={!up}
                      >
                        <ArrowUp size={14} />
                      </IconButton>
                      <IconButton
                        label="Move down"
                        onClick={() => move(block.id, "down")}
                        disabled={!down}
                      >
                        <ArrowDown size={14} />
                      </IconButton>
                      <button
                        onClick={() => onOpen(block.id)}
                        className="rounded-lg px-2 py-1 text-[12px] text-brand hover:bg-surface"
                      >
                        Open
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </Card>
    </div>
  );
}
