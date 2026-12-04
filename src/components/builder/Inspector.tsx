"use client";

import { nanoid } from "nanoid";
import { AlertTriangle, Copy, Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { KPI_KEYS, type Block, type BlockData, type DecisionOption, type Scenario } from "@/lib/types";
import { Button, Field, IconButton, Input, Textarea, cn } from "../ui";
import { BLOCK_META } from "./nodes";

export function Inspector({ scenario, block, onClose }: { scenario: Scenario; block: Block; onClose: () => void }) {
  const agents = useStore((s) => s.agents);
  const updateScenario = useStore((s) => s.updateScenario);
  const meta = BLOCK_META[block.type];
  const d = block.data;

  const setData = (patch: Partial<BlockData>) =>
    updateScenario(scenario.id, (s) => ({
      ...s,
      nodes: s.nodes.map((n) => (n.id === block.id ? { ...n, data: { ...n.data, ...patch } } : n)),
    }));

  const setOption = (id: string, patch: Partial<DecisionOption>) =>
    setData({ options: (d.options ?? []).map((o) => (o.id === id ? { ...o, ...patch } : o)) });

  const removeOption = (id: string) =>
    updateScenario(scenario.id, (s) => ({
      ...s,
      nodes: s.nodes.map((n) =>
        n.id === block.id ? { ...n, data: { ...n.data, options: (n.data.options ?? []).filter((o) => o.id !== id) } } : n,
      ),
      edges: s.edges.filter((e) => !(e.source === block.id && e.sourceHandle === id)),
    }));

  const removeBlock = () => {
    updateScenario(scenario.id, (s) => ({
      ...s,
      nodes: s.nodes.filter((n) => n.id !== block.id),
      edges: s.edges.filter((e) => e.source !== block.id && e.target !== block.id),
    }));
    onClose();
  };

  const duplicateBlock = () => {
    const id = nanoid(8);
    updateScenario(scenario.id, (s) => ({
      ...s,
      nodes: [
        ...s.nodes,
        {
          ...block,
          id,
          position: { x: block.position.x + 40, y: block.position.y + 120 },
          data: { ...block.data, title: `${block.data.title ?? meta.label} (copy)`, options: block.data.options?.map((o) => ({ ...o, id: nanoid(6) })) },
        },
      ],
    }));
  };

  const castAgents = scenario.cast.map((c) => agents.find((a) => a.id === c.agentId)).filter(Boolean);
  const otherAgents = agents.filter((a) => !scenario.cast.some((c) => c.agentId === a.id));

  return (
    <aside className="absolute inset-y-0 right-0 z-30 flex min-h-0 w-full flex-col border-l border-line bg-surface shadow-xl sm:w-[340px] md:static md:z-auto md:shrink-0 md:shadow-none">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4">
        <div className="flex items-center gap-2 text-[13px] font-semibold" style={{ color: meta.color }}>
          <meta.icon size={15} /> {meta.label}
        </div>
        <div className="flex items-center gap-0.5">
          {block.type !== "start" && (
            <IconButton label="Duplicate block" onClick={duplicateBlock} className="text-muted hover:text-ink">
              <Copy size={15} />
            </IconButton>
          )}
          {block.type !== "start" && (
            <IconButton label="Delete block" onClick={removeBlock} className="text-muted hover:bg-danger-soft hover:text-danger">
              <Trash2 size={16} />
            </IconButton>
          )}
          <IconButton label="Close inspector" onClick={onClose}>
            <X size={17} />
          </IconButton>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <p className="text-[12px] text-muted">{meta.hint}</p>
        <Field label="Title">
          <Input value={d.title ?? ""} onChange={(e) => setData({ title: e.target.value })} />
        </Field>

        {(block.type === "agent" || block.type === "question") && (
          <Field label="Speaker" hint={castAgents.length === 0 ? "Add characters in the Cast tab first." : undefined}>
            <select
              value={d.agentId ?? ""}
              onChange={(e) => setData({ agentId: e.target.value || undefined })}
              className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm"
            >
              <option value="">Choose a character…</option>
              <optgroup label="In this simulation">
                {castAgents.map((a) => (
                  <option key={a!.id} value={a!.id}>
                    {a!.name} · {a!.title}
                  </option>
                ))}
              </optgroup>
              {otherAgents.length > 0 && (
                <optgroup label="Not cast yet">
                  {otherAgents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} · {a.title}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </Field>
        )}

        {block.type !== "start" && block.type !== "condition" && (
          <Field
            label={
              block.type === "agent"
                ? "Scripted line"
                : block.type === "question"
                  ? "Question to the learner"
                  : block.type === "decision"
                    ? "Prompt"
                    : block.type === "end"
                      ? "Ending text"
                      : "Narration"
            }
            hint={block.type === "agent" ? "Used as-is when AI is off, and as a guide when AI voices the character." : undefined}
          >
            <Textarea rows={4} value={d.text ?? ""} onChange={(e) => setData({ text: e.target.value })} />
          </Field>
        )}

        {block.type === "agent" && (
          <Field label="Direction for the AI" hint="What this character is trying to say or do at this moment.">
            <Textarea rows={2} value={d.intent ?? ""} onChange={(e) => setData({ intent: e.target.value })} />
          </Field>
        )}

        {block.type === "question" && (
          <>
            <Field label="What a good answer contains" hint="Used for the debrief and for trainer review.">
              <Textarea rows={3} value={d.rubric ?? ""} onChange={(e) => setData({ rubric: e.target.value })} />
            </Field>
            <Field label="Must mention (comma separated)">
              <Input
                value={(d.mustMention ?? []).join(", ")}
                onChange={(e) => setData({ mustMention: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })}
              />
            </Field>
          </>
        )}

        {block.type === "condition" && (
          <div className="grid grid-cols-[1fr_70px_80px] gap-2">
            <Field label="KPI">
              <select
                value={d.kpi ?? "production"}
                onChange={(e) => setData({ kpi: e.target.value as BlockData["kpi"] })}
                className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-2 text-sm capitalize"
              >
                {KPI_KEYS.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </Field>
            <Field label="Is">
              <select
                value={d.op ?? "<"}
                onChange={(e) => setData({ op: e.target.value as "<" | ">=" })}
                className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-2 text-sm"
              >
                <option value="<">&lt;</option>
                <option value=">=">≥</option>
              </select>
            </Field>
            <Field label="Value">
              <Input type="number" min={0} max={100} value={d.value ?? 50} onChange={(e) => setData({ value: Number(e.target.value) })} />
            </Field>
          </div>
        )}

        {block.type === "end" && (
          <Field label="Outcome">
            <div className="grid grid-cols-3 gap-1.5">
              {(["success", "partial", "fail"] as const).map((o) => (
                <button
                  key={o}
                  onClick={() => setData({ outcome: o })}
                  className={cn(
                    "h-9 rounded-lg border text-[13px] capitalize",
                    (d.outcome ?? "partial") === o ? "border-brand bg-brand text-white" : "border-line hover:border-line-strong",
                  )}
                >
                  {o}
                </button>
              ))}
            </div>
          </Field>
        )}

        {block.type === "decision" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-ink-2">Options</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setData({ options: [...(d.options ?? []), { id: `o-${nanoid(5)}`, label: "New option", effects: {} }] })}
              >
                <Plus size={14} /> Add
              </Button>
            </div>
            {(d.options ?? []).map((o, i) => (
              <div key={o.id} className={cn("space-y-2.5 rounded-xl border p-3", o.safetyCritical ? "border-danger/40 bg-danger-soft/40" : "border-line")}>
                <div className="flex items-start gap-2">
                  <span className="mt-2 text-[12px] font-semibold text-muted">{String.fromCharCode(65 + i)}</span>
                  <Textarea rows={2} value={o.label} onChange={(e) => setOption(o.id, { label: e.target.value })} className="text-[13px]" />
                  <IconButton label="Remove option" onClick={() => removeOption(o.id)} className="mt-1 h-8 w-8 hover:text-danger">
                    <Trash2 size={14} />
                  </IconButton>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {KPI_KEYS.map((k) => (
                    <label key={k} className="text-center">
                      <span className="block text-[10.5px] capitalize text-muted">{k}</span>
                      <input
                        type="number"
                        value={o.effects[k] ?? 0}
                        onChange={(e) => setOption(o.id, { effects: { ...o.effects, [k]: Number(e.target.value) } })}
                        className={cn(
                          "h-8 w-full rounded-lg border border-line bg-surface text-center font-mono text-[13px]",
                          (o.effects[k] ?? 0) > 0 && "text-ok",
                          (o.effects[k] ?? 0) < 0 && "text-danger",
                        )}
                      />
                    </label>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-[12.5px]">
                  <input type="checkbox" checked={Boolean(o.safetyCritical)} onChange={(e) => setOption(o.id, { safetyCritical: e.target.checked })} />
                  <AlertTriangle size={13} className="text-danger" /> Breaks a safety-critical rule
                </label>
                <Input
                  placeholder="Debrief feedback for this choice"
                  value={o.feedback ?? ""}
                  onChange={(e) => setOption(o.id, { feedback: e.target.value })}
                  className="h-9 text-[13px]"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {block.type !== "start" && (
        <div className="shrink-0 border-t border-line p-3">
          <Button variant="ghost" className="w-full text-danger hover:bg-danger-soft" onClick={removeBlock}>
            <Trash2 size={15} /> Delete block
          </Button>
          <p className="mt-1 text-center text-[11px] text-muted">Tip: select a block or line and press Delete</p>
        </div>
      )}
    </aside>
  );
}
