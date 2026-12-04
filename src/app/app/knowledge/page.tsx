"use client";

import { useRef, useState } from "react";
import { BookOpen, Check, FileUp, Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import type { KnowledgeDoc } from "@/lib/types";
import { Avatar, Badge, Button, Card, Empty, Field, IconButton, IconTile, Input, PageHeader, Textarea, cn } from "@/components/ui";

const KINDS: KnowledgeDoc["kind"][] = ["SOP", "Standard", "Incident report", "Manual", "Note"];
const KIND_TONE: Record<string, string> = { SOP: "teal", Standard: "blue", "Incident report": "rose", Manual: "amber", Note: "violet" };

export default function KnowledgePage() {
  const knowledge = useStore((s) => s.knowledge);
  const agents = useStore((s) => s.agents);
  const addDoc = useStore((s) => s.addDoc);
  const updateDoc = useStore((s) => s.updateDoc);
  const deleteDoc = useStore((s) => s.deleteDoc);
  const updateAgent = useStore((s) => s.updateAgent);
  const t = useT();
  const [sel, setSel] = useState<string | null>(knowledge[0]?.id ?? null);
  const [draft, setDraft] = useState<{ title: string; kind: KnowledgeDoc["kind"]; content: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const doc = knowledge.find((d) => d.id === sel);

  async function onFile(f: File) {
    if (!/\.(txt|md|csv|json)$/i.test(f.name) && !f.type.startsWith("text/")) {
      alert("Text files only for now (.txt, .md). For a PDF, copy its text and paste it.");
      return;
    }
    const content = (await f.text()).slice(0, 100_000);
    setDraft({ title: f.name.replace(/\.[^.]+$/, ""), kind: /iso|standard/i.test(f.name) ? "Standard" : "SOP", content });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        tone="amber"
        eyebrow="Sources of truth"
        icon={<BookOpen size={24} />}
        title={t("knowledge")}
        subtitle="SOPs, ISO standards and incident reports. Link them to agents so they answer from real sources."
        actions={
          <>
            <input ref={fileRef} type="file" hidden accept=".txt,.md,.csv,.json,text/*" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
            <Button onClick={() => fileRef.current?.click()}>
              <FileUp size={16} /> Upload
            </Button>
            <Button variant="primary" onClick={() => setDraft({ title: "", kind: "SOP", content: "" })}>
              <Plus size={16} /> Paste text
            </Button>
          </>
        }
      />

      {draft && (
        <Card className="animate-rise space-y-4 border-brand/40 p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">New document</h3>
            <IconButton label="Cancel" onClick={() => setDraft(null)}>
              <X size={17} />
            </IconButton>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
            <Field label="Title">
              <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="SOP-LOTO-03 Lock-out / tag-out" />
            </Field>
            <Field label="Type">
              <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as KnowledgeDoc["kind"] })} className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm">
                {KINDS.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Content">
            <Textarea rows={8} value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} className="font-mono text-[12.5px]" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button onClick={() => setDraft(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!draft.title.trim() || !draft.content.trim()}
              onClick={() => {
                const d = addDoc({ ...draft, approved: false });
                setSel(d.id);
                setDraft(null);
              }}
            >
              Save as draft
            </Button>
          </div>
        </Card>
      )}

      {knowledge.length === 0 ? (
        <Empty icon={<BookOpen size={28} />} title="No documents yet" text="Upload an SOP or standard to get started." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <Card className="h-fit p-2">
            {knowledge.map((d) => {
              const linked = agents.filter((a) => a.knowledgeIds.includes(d.id)).length;
              return (
                <button key={d.id} onClick={() => setSel(d.id)} className={cn("flex w-full items-start gap-3 rounded-xl p-3 text-left", sel === d.id ? "bg-gradient-to-r from-amber-50 to-pink-50 ring-1 ring-orange-200" : "hover:bg-subtle/60")}>
                  <IconTile tone={KIND_TONE[d.kind] ?? "teal"} size={36}>
                    <BookOpen size={16} />
                  </IconTile>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{d.title}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted">
                      {d.kind} · {linked} agents
                    </span>
                  </span>
                  {d.approved ? <Badge tone="ok">Approved</Badge> : <Badge tone="warn">Draft</Badge>}
                </button>
              );
            })}
          </Card>

          {doc && (
            <div className="space-y-5">
              <Card className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <Input value={doc.title} onChange={(e) => updateDoc(doc.id, { title: e.target.value })} className="border-transparent px-0 text-lg font-semibold hover:border-line focus:px-3" />
                    <div className="mt-1 text-[12px] text-muted">
                      {doc.kind} · added {new Date(doc.createdAt).toLocaleDateString()} · {doc.content.length.toLocaleString()} characters
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {doc.approved ? (
                      <Button onClick={() => updateDoc(doc.id, { approved: false })}>Withdraw approval</Button>
                    ) : (
                      <Button variant="primary" onClick={() => updateDoc(doc.id, { approved: true })}>
                        <Check size={15} /> Approve for AI use
                      </Button>
                    )}
                    <IconButton
                      label="Delete"
                      className="hover:text-danger"
                      onClick={() => {
                        if (confirm(`Delete "${doc.title}"?`)) {
                          deleteDoc(doc.id);
                          setSel(knowledge.find((k) => k.id !== doc.id)?.id ?? null);
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </IconButton>
                  </div>
                </div>
                <Textarea rows={12} value={doc.content} onChange={(e) => updateDoc(doc.id, { content: e.target.value })} className="mt-4 font-mono text-[12.5px]" />
              </Card>
              <Card className="p-6">
                <h3 className="font-semibold">Linked agents</h3>
                <p className="mt-1 text-[13px] text-muted">These characters can quote and reason from this document in every simulation.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {agents.map((a) => {
                    const on = a.knowledgeIds.includes(doc.id);
                    return (
                      <button
                        key={a.id}
                        onClick={() => updateAgent(a.id, { knowledgeIds: on ? a.knowledgeIds.filter((x) => x !== doc.id) : [...a.knowledgeIds, doc.id] })}
                        className={cn("flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[13px]", on ? "border-brand bg-brand-soft text-brand-strong" : "border-line text-ink-2 hover:border-line-strong")}
                      >
                        <Avatar agent={a} size={24} />
                        {a.name}
                        {on && <Check size={13} />}
                      </button>
                    );
                  })}
                </div>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
