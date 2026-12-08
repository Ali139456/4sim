"use client";

import { Handle, Position, type NodeProps, type Node } from "@xyflow/react";
import { CircleDot, Clapperboard, Flag, GitBranch, HelpCircle, MessageSquare, Split, UserRound, AlertTriangle, Factory } from "lucide-react";
import type { Block, BlockType, Scenario } from "@/lib/types";
import { useStore } from "@/lib/store";
import { describeCondition } from "@/lib/engine";
import { Avatar, cn } from "../ui";

export const BLOCK_META: Record<BlockType, { label: string; color: string; icon: typeof MessageSquare; hint: string }> = {
  start: { label: "Start", color: "#71717a", icon: CircleDot, hint: "Where the simulation begins" },
  message: { label: "Narration", color: "#64748b", icon: MessageSquare, hint: "Sets the scene" },
  agent: { label: "Character line", color: "#0f766e", icon: UserRound, hint: "A cast member speaks (AI-voiced)" },
  decision: { label: "Decision", color: "#2563eb", icon: GitBranch, hint: "Learner picks an option; KPIs change" },
  question: { label: "Open question", color: "#6e56cf", icon: HelpCircle, hint: "Learner answers in their own words" },
  condition: { label: "Check", color: "#d97706", icon: Split, hint: "Branches on a KPI, a story variable, a character's stress or an earlier choice" },
  scene: { label: "Scene", color: "#0891b2", icon: Clapperboard, hint: "A new place or moment: title, short description and an optional picture" },
  end: { label: "End", color: "#dc2626", icon: Flag, hint: "Outcome and debrief" },
  factory: { label: "Factory step", color: "#b45309", icon: Factory, hint: "The learner walks the virtual factory, then returns to the story" },
};

export type BlockNode = Node<{ block: Block; issue?: boolean; scenario?: Scenario }, "block">;

const PHASE_COLORS = ["#0d9488", "#7c3aed", "#d97706", "#2563eb", "#db2777", "#65a30d", "#0891b2", "#9333ea"];
/** Phases in the order they first appear, each with a stable colour (T18). */
export function phasesOf(s: Scenario): { name: string; color: string; ids: string[] }[] {
  const out: { name: string; color: string; ids: string[] }[] = [];
  for (const n of s.nodes) {
    const p = n.data.phase?.trim();
    if (!p) continue;
    let g = out.find((x) => x.name === p);
    if (!g) out.push((g = { name: p, color: PHASE_COLORS[out.length % PHASE_COLORS.length], ids: [] }));
    g.ids.push(n.id);
  }
  return out;
}

const handleCls = "!h-3 !w-3 !border-2 !border-surface";

export function BlockNodeView({ data, selected }: NodeProps<BlockNode>) {
  const b = data.block;
  const meta = BLOCK_META[b.type];
  const Icon = meta.icon;
  const agent = useStore((s) => s.agents.find((a) => a.id === b.data.agentId));
  const agents = useStore((s) => s.agents);

  return (
    <div
      className={cn(
        "w-[250px] rounded-2xl border bg-surface shadow-sm transition-shadow",
        selected ? "border-brand shadow-lg ring-2 ring-brand/20" : "border-line hover:shadow-md",
        b.type === "start" && "w-[150px]",
      )}
    >
      {b.type !== "start" && <Handle type="target" position={Position.Left} className={handleCls} style={{ background: meta.color }} />}

      <div className="flex items-center gap-2 px-3.5 pt-3">
        <span className="flex h-6 w-6 items-center justify-center rounded-md text-white" style={{ background: meta.color }}>
          <Icon size={13} strokeWidth={2.2} />
        </span>
        <span className="text-[13px] font-semibold uppercase tracking-wide" style={{ color: meta.color }}>
          {meta.label}
        </span>
        {b.data.needsCheck && !b.data.checkedBy && (
          <span className="ml-auto rounded-full bg-warn-soft px-1.5 py-px text-[10.5px] font-semibold text-warn" title={b.data.needsCheck}>
            Needs expert check
          </span>
        )}
        {data.issue && <AlertTriangle size={13} className={cn("text-warn", !(b.data.needsCheck && !b.data.checkedBy) && "ml-auto")} />}
      </div>

      <div className="px-3.5 pt-1.5 pb-3">
        {b.data.phase?.trim() && data.scenario && (
          <span
            className="mb-1 inline-block rounded-full px-2 py-px text-[11px] font-medium text-white"
            style={{ background: phasesOf(data.scenario).find((p) => p.name === b.data.phase!.trim())?.color }}
          >
            {b.data.phase}
          </span>
        )}
        <div className="text-[14px] font-medium leading-snug text-ink">{b.data.title || meta.label}</div>

        {(b.type === "scene" || b.type === "decision") && b.data.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={b.data.image} alt="" className="mt-2 h-20 w-full rounded-lg object-cover" />
        )}

        {(b.type === "agent" || b.type === "question") && (
          <div className="mt-2 flex items-center gap-2">
            <Avatar agent={agent} size={28} />
            <span className="min-w-0 truncate text-[13px] text-ink-2">
              {agent ? agent.name : "No speaker"}
              {agent?.title && <span className="text-muted"> · {agent.title}</span>}
            </span>
          </div>
        )}

        {b.data.text && b.type !== "start" && (
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">{b.data.text}</p>
        )}

        {b.type === "condition" && (
          <div className="mt-2 rounded-lg bg-subtle px-2.5 py-1.5 font-mono text-[13px] text-ink-2">
            {data.scenario ? describeCondition(b, data.scenario, (id) => agents.find((a) => a.id === id)?.name ?? "?") : `${b.data.kpi ?? "production"} ${b.data.op ?? "<"} ${b.data.value ?? 50}`}
          </div>
        )}

        {b.type === "end" && (
          <span
            className={cn(
              "mt-2 inline-block rounded-full px-2 py-0.5 text-[13px] font-medium",
              b.data.outcome === "success" ? "bg-ok-soft text-ok" : b.data.outcome === "fail" ? "bg-danger-soft text-danger" : "bg-warn-soft text-warn",
            )}
          >
            {b.data.outcome ?? "partial"}
          </span>
        )}
      </div>

      {b.type === "decision" && (
        <div className="border-t border-line">
          {(b.data.options ?? []).map((o) => (
            <div key={o.id} className="relative flex items-center gap-2 border-b border-line px-3.5 py-2 last:border-b-0 last:rounded-b-2xl">
              {o.safetyCritical && <AlertTriangle size={12} className="shrink-0 text-danger" />}
              <span className="line-clamp-2 text-[13px] text-ink-2">{o.label || "Option"}</span>
              <Handle type="source" id={o.id} position={Position.Right} className={handleCls} style={{ background: meta.color, top: "50%" }} />
            </div>
          ))}
          {(b.data.options ?? []).length === 0 && <div className="px-3.5 py-2 text-[13px] text-muted">Add options in the inspector</div>}
        </div>
      )}

      {b.type === "condition" && (
        <>
          <Handle type="source" id="yes" position={Position.Right} className={handleCls} style={{ background: "#059669", top: "38%" }} />
          <Handle type="source" id="no" position={Position.Right} className={handleCls} style={{ background: "#dc2626", top: "72%" }} />
          <span className="absolute top-[38%] -right-8 -translate-y-1/2 text-[13px] font-semibold text-ok">YES</span>
          <span className="absolute top-[72%] -right-7 -translate-y-1/2 text-[13px] font-semibold text-danger">NO</span>
        </>
      )}

      {b.type !== "decision" && b.type !== "condition" && b.type !== "end" && (
        <Handle type="source" position={Position.Right} className={handleCls} style={{ background: meta.color }} />
      )}
    </div>
  );
}

export const nodeTypes = { block: BlockNodeView };
