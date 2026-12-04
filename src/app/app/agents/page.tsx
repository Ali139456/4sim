"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, Plus, Search, ShieldAlert, Trash2, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import type { Agent } from "@/lib/types";
import { Avatar, Badge, Button, Card, Empty, Field, Input, PageHeader, Textarea, cn } from "@/components/ui";

const COLORS = ["#2563eb", "#d97706", "#059669", "#7c3aed", "#db2777", "#0891b2", "#475569", "#b45309", "#4f46e5", "#0f766e"];

export default function AgentsPage() {
  return (
    <Suspense>
      <Agents />
    </Suspense>
  );
}

function Agents() {
  const agents = useStore((s) => s.agents);
  const scenarios = useStore((s) => s.scenarios);
  const createAgent = useStore((s) => s.createAgent);
  const t = useT();
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(params.get("id") ?? agents[0]?.id ?? null);

  useEffect(() => {
    if (params.get("new") === "1") {
      const a = createAgent({ color: COLORS[agents.length % COLORS.length] });
      setSel(a.id);
      router.replace("/app/agents");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const list = agents.filter((a) => `${a.name} ${a.title}`.toLowerCase().includes(q.toLowerCase()));
  const agent = agents.find((a) => a.id === sel);

  return (
    <div className="space-y-6">
      <PageHeader
        tone="violet"
        eyebrow="Cast library"
        icon={<Users size={24} />}
        title={t("agents")}
        subtitle="Reusable AI characters. Each simulation casts them and adds a scene-specific layer."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              const a = createAgent({ color: COLORS[agents.length % COLORS.length] });
              setSel(a.id);
            }}
          >
            <Plus size={16} /> New agent
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="h-fit p-3">
          <div className="relative mb-2">
            <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${t("search")}…`} className="h-9 pl-9" />
          </div>
          <div className="space-y-0.5">
            {list.map((a) => {
              const used = scenarios.filter((s) => s.cast.some((c) => c.agentId === a.id)).length;
              return (
                <button
                  key={a.id}
                  onClick={() => setSel(a.id)}
                  className={cn("flex w-full items-center gap-3 rounded-xl p-2.5 text-left", sel === a.id ? "bg-subtle" : "hover:bg-subtle/60")}
                >
                  <Avatar agent={a} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{a.name}</span>
                    <span className="block truncate text-[12px] text-muted">{a.title}</span>
                  </span>
                  <span className="text-[11px] text-muted">{used} sims</span>
                </button>
              );
            })}
          </div>
        </Card>
        {agent ? <AgentEditor key={agent.id} agent={agent} onDeleted={() => setSel(agents.find((a) => a.id !== agent.id)?.id ?? null)} /> : <Empty icon={<Users size={28} />} title="No agent selected" />}
      </div>
    </div>
  );
}

function ListField({ label, hint, value, onChange }: { label: string; hint?: string; value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(value.join("\n"));
  return (
    <Field label={label} hint={hint}>
      <Textarea
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => onChange(text.split("\n").map((x) => x.trim()).filter(Boolean))}
      />
    </Field>
  );
}

function AgentEditor({ agent, onDeleted }: { agent: Agent; onDeleted: () => void }) {
  const updateAgent = useStore((s) => s.updateAgent);
  const deleteAgent = useStore((s) => s.deleteAgent);
  const knowledge = useStore((s) => s.knowledge);
  const scenarios = useStore((s) => s.scenarios);
  const set = (patch: Partial<Agent>) => updateAgent(agent.id, patch);
  const [traits, setTraits] = useState(agent.traits.join(", "));
  const usedIn = scenarios.filter((s) => s.cast.some((c) => c.agentId === agent.id));

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <Avatar agent={agent} size={64} />
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <Field label="Name">
              <Input value={agent.name} onChange={(e) => set({ name: e.target.value })} />
            </Field>
            <Field label="Job title">
              <Input value={agent.title} onChange={(e) => set({ title: e.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <span className="text-[13px] font-medium text-ink-2">Colour</span>
              <div className="mt-1.5 flex gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => set({ color: c })}
                    aria-label={`Colour ${c}`}
                    className={cn("h-7 w-7 rounded-full", agent.color === c && "ring-2 ring-ink ring-offset-2")}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[12px] text-muted">
          Used in:
          {usedIn.length ? usedIn.map((s) => <Badge key={s.id}>{s.title}</Badge>) : "no simulations yet"}
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="space-y-4 p-6">
          <h3 className="font-semibold">Personality</h3>
          <Field label="Background">
            <Textarea rows={4} value={agent.background} onChange={(e) => set({ background: e.target.value })} placeholder="Career, what they are measured on, what they care about." />
          </Field>
          <Field label="Traits" hint="Comma separated">
            <Input value={traits} onChange={(e) => setTraits(e.target.value)} onBlur={() => set({ traits: traits.split(",").map((x) => x.trim()).filter(Boolean) })} />
          </Field>
          <Field label="Speaking style">
            <Input value={agent.speakingStyle} onChange={(e) => set({ speakingStyle: e.target.value })} placeholder="Short sentences, uses first names…" />
          </Field>
        </Card>
        <Card className="space-y-4 p-6">
          <h3 className="font-semibold">Rules</h3>
          <ListField label="Always (one per line)" hint="Behaviour that holds in every simulation." value={agent.rules} onChange={(rules) => set({ rules })} />
          <ListField label="Never (red lines)" hint="The AI must never cross these." value={agent.redLines} onChange={(redLines) => set({ redLines })} />
          <p className="flex items-start gap-2 rounded-xl bg-warn-soft p-3 text-[12px] text-warn">
            <ShieldAlert size={15} className="mt-0.5 shrink-0" />
            Characters never reveal they are AI, never give real medical or legal advice, and always stay inside the scenario.
          </p>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="font-semibold">Knowledge</h3>
        <p className="mt-1 text-[13px] text-muted">This character answers from these documents. Only approved documents are used.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {knowledge.map((k) => {
            const on = agent.knowledgeIds.includes(k.id);
            return (
              <label key={k.id} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3", on ? "border-brand bg-brand-soft/50" : "border-line hover:border-line-strong")}>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => set({ knowledgeIds: on ? agent.knowledgeIds.filter((x) => x !== k.id) : [...agent.knowledgeIds, k.id] })}
                />
                <BookOpen size={16} className="text-muted" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium">{k.title}</span>
                  <span className="text-[11.5px] text-muted">{k.kind}</span>
                </span>
                {!k.approved && <Badge tone="warn">Not approved</Badge>}
              </label>
            );
          })}
        </div>
      </Card>

      <div className="flex justify-end">
        <Button
          variant="ghost"
          className="text-danger hover:bg-danger-soft"
          onClick={() => {
            if (confirm(`Delete ${agent.name}? They will be removed from every cast.`)) {
              deleteAgent(agent.id);
              onDeleted();
            }
          }}
        >
          <Trash2 size={15} /> Delete agent
        </Button>
      </div>
    </div>
  );
}
