"use client";

import { useRef, useState } from "react";
import { AlertTriangle, BookOpen, Check, ClipboardList, FileText, FileUp, Loader2, Plus, ShieldCheck, StickyNote, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { authHeader } from "@/lib/ai/client";
import { useT } from "@/lib/i18n";
import type { Agent, KnowledgeDoc } from "@/lib/types";
import { Avatar, Button, Card, Empty, Field, IconButton, IconTile, Input, PageHeader, Textarea, cn } from "@/components/ui";

const KINDS: KnowledgeDoc["kind"][] = ["SOP", "Standard", "Incident report", "Manual", "Note"];
const KIND_TONE: Record<string, string> = { SOP: "teal", Standard: "blue", "Incident report": "rose", Manual: "amber", Note: "violet" };
const KIND_ICON: Record<string, typeof FileText> = { SOP: ClipboardList, Standard: ShieldCheck, "Incident report": AlertTriangle, Manual: BookOpen, Note: StickyNote };

export default function KnowledgePage() {
  const knowledge = useStore((s) => s.knowledge);
  const agents = useStore((s) => s.agents);
  const addDoc = useStore((s) => s.addDoc);
  const updateDoc = useStore((s) => s.updateDoc);
  const deleteDoc = useStore((s) => s.deleteDoc);
  const updateAgent = useStore((s) => s.updateAgent);
  const t = useT();
  const [sel, setSel] = useState<string | null>(knowledge[0]?.id ?? null);
  const [adding, setAdding] = useState(false);
  const doc = knowledge.find((d) => d.id === sel);

  return (
    <div className="space-y-6">
      <PageHeader
        tone="amber"
        eyebrow="Sources of truth"
        icon={<BookOpen size={24} />}
        title={t("knowledge")}
        subtitle="SOPs, ISO standards and incident reports. Link them to agents so they answer from real sources."
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add knowledge
          </Button>
        }
      />

      {adding && (
        <AddKnowledge
          agents={agents}
          onClose={() => setAdding(false)}
          onSave={(d, agentIds) => {
            const doc = addDoc(d);
            for (const id of agentIds) {
              const a = agents.find((x) => x.id === id);
              if (a && !a.knowledgeIds.includes(doc.id)) updateAgent(id, { knowledgeIds: [...a.knowledgeIds, doc.id] });
            }
            setSel(doc.id);
            setAdding(false);
          }}
        />
      )}

      {knowledge.length === 0 ? (
        <Empty icon={<BookOpen size={28} />} title="No documents yet" text="Add an SOP or standard to get started." action={<Button variant="primary" onClick={() => setAdding(true)}><Plus size={16} /> Add knowledge</Button>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <Card className="h-fit overflow-hidden p-0">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">Documents</span>
              <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[11px] text-ink-2">{knowledge.length}</span>
            </div>
            <div className="space-y-1 p-2">
              {knowledge.map((d) => {
                const linked = agents.filter((a) => a.knowledgeIds.includes(d.id)).length;
                const Icon = KIND_ICON[d.kind] ?? FileText;
                const active = sel === d.id;
                return (
                  <button
                    key={d.id}
                    onClick={() => setSel(d.id)}
                    className={cn(
                      "group relative flex w-full items-start gap-3 rounded-xl p-3 text-left transition-colors",
                      active ? "bg-subtle ring-1 ring-line-strong/60" : "hover:bg-subtle/60",
                    )}
                  >
                    {active && <span className="absolute top-3 bottom-3 left-0 w-[3px] rounded-r-full bg-brand" />}
                    <IconTile tone={KIND_TONE[d.kind] ?? "teal"} size={38}>
                      <Icon size={17} />
                    </IconTile>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[13.5px] leading-snug font-medium">{d.title}</span>
                      <span className="mt-1.5 flex items-center gap-2 text-[11.5px] text-muted">
                        <span>{d.kind}</span>
                        <span className="h-1 w-1 rounded-full bg-line-strong" />
                        <span>
                          {linked} {linked === 1 ? "agent" : "agents"}
                        </span>
                        <span className="h-1 w-1 rounded-full bg-line-strong" />
                        <span className={cn("flex items-center gap-1", d.approved ? "text-ok" : "text-warn")}>
                          <span className={cn("h-1.5 w-1.5 rounded-full", d.approved ? "bg-ok" : "bg-warn")} />
                          {d.approved ? "Approved" : "Draft"}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          {doc && (
            <div className="space-y-5">
              <Card className="relative overflow-hidden p-6">
                <div aria-hidden className="pointer-events-none absolute -top-28 -right-20 h-60 w-60 rounded-full bg-brand opacity-[0.08] blur-3xl" />
                <div className="relative flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 flex-1 items-start gap-4">
                    <IconTile tone={KIND_TONE[doc.kind] ?? "teal"} size={48}>
                      {(() => {
                        const Icon = KIND_ICON[doc.kind] ?? FileText;
                        return <Icon size={22} />;
                      })()}
                    </IconTile>
                    <div className="min-w-0 flex-1">
                      <textarea
                        rows={1}
                        value={doc.title}
                        onChange={(e) => updateDoc(doc.id, { title: e.target.value.replace(/\n/g, " ") })}
                        aria-label="Document title"
                        style={{ fieldSizing: "content" } as React.CSSProperties}
                        className="block w-full resize-none rounded-lg border border-transparent bg-transparent px-0 py-0.5 text-[20px] leading-snug font-semibold tracking-tight outline-none hover:border-line focus:border-brand/50 focus:px-2"
                      />
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11.5px]">
                        <span className="rounded-md bg-subtle px-2 py-0.5 text-ink-2">{doc.kind}</span>
                        <span className="rounded-md bg-subtle px-2 py-0.5 text-ink-2">Added {new Date(doc.createdAt).toLocaleDateString()}</span>
                        <span className="rounded-md bg-subtle px-2 py-0.5 text-ink-2">{doc.content.length.toLocaleString()} characters</span>
                        <span className={cn("rounded-md px-2 py-0.5 font-medium", doc.approved ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn")}>
                          {doc.approved ? "Approved for AI use" : "Draft · not used by AI"}
                        </span>
                      </div>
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

                <div className="relative mt-5 overflow-hidden rounded-xl border border-line bg-subtle/40">
                  <div className="flex items-center justify-between border-b border-line bg-subtle/60 px-4 py-2">
                    <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">Content</span>
                    <span className="text-[11.5px] text-muted">
                      {doc.content.trim() ? doc.content.trim().split(/\s+/).length.toLocaleString() : 0} words · edits save automatically
                    </span>
                  </div>
                  <textarea
                    rows={14}
                    value={doc.content}
                    onChange={(e) => updateDoc(doc.id, { content: e.target.value })}
                    aria-label="Document content"
                    className="block w-full resize-y bg-transparent px-5 py-4 font-mono text-[12.5px] leading-[1.75] text-ink-2 outline-none focus:text-ink"
                  />
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h3 className="text-[15px] font-semibold">Linked agents</h3>
                    <p className="mt-1 text-[13px] text-muted">These characters can quote and reason from this document in every simulation.</p>
                  </div>
                  <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-medium text-brand-strong">
                    {agents.filter((a) => a.knowledgeIds.includes(doc.id)).length} of {agents.length} linked
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-2.5">
                  {agents.map((a) => {
                    const on = a.knowledgeIds.includes(doc.id);
                    return (
                      <button
                        key={a.id}
                        role="switch"
                        aria-checked={on}
                        onClick={() => updateAgent(a.id, { knowledgeIds: on ? a.knowledgeIds.filter((x) => x !== doc.id) : [...a.knowledgeIds, doc.id] })}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all",
                          on ? "border-brand/50 bg-brand-soft/60 shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand)_12%,transparent)]" : "border-line hover:border-line-strong hover:bg-subtle/50",
                        )}
                      >
                        <Avatar agent={a} size={40} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium leading-tight">{a.name}</span>
                          <span className="block truncate text-[12px] text-muted">{a.title}</span>
                        </span>
                        <span className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-line-strong/70")}>
                          <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", on ? "left-[18px]" : "left-0.5")} />
                        </span>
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

type NewDoc = Omit<KnowledgeDoc, "id" | "createdAt">;

function AddKnowledge({ agents, onClose, onSave }: { agents: Agent[]; onClose: () => void; onSave: (d: NewDoc, agentIds: string[]) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<KnowledgeDoc["kind"]>("SOP");
  const [content, setContent] = useState("");
  const [fileInfo, setFileInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [linked, setLinked] = useState<string[]>([]);
  const [approve, setApprove] = useState(false);

  async function readFile(f?: File | null) {
    if (!f) return;
    setError("");
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", f);
      const res = await fetch("/api/extract", { method: "POST", body, headers: await authHeader() });
      const out = await res.json();
      if (!res.ok)
        throw new Error(
          out.error === "rate_limited" ? "Too many uploads in a minute. Wait a moment and try again." : out.error === "staff_only" ? "Only educators and admins can upload files." : out.error === "sign_in_required" || out.error === "invalid_session" ? "Please sign in again, then retry." : out.error || "This file could not be read.",
        );
      setContent(out.text);
      if (!title.trim()) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
      if (/iso|standard|en\s?\d/i.test(f.name)) setKind("Standard");
      else if (/incident|near.?miss/i.test(f.name)) setKind("Incident report");
      else if (/manual/i.test(f.name)) setKind("Manual");
      setFileInfo(`${f.name} · ${out.pages ? `${out.pages} pages · ` : ""}${out.chars.toLocaleString()} characters${out.truncated ? " (first 100,000 kept)" : ""}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "This file could not be read.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="animate-rise my-8 w-full max-w-2xl rounded-2xl bg-surface p-5 shadow-2xl sm:p-6" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Add knowledge">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold">Add knowledge</h2>
            <p className="text-[13px] text-muted">Upload a document or paste its text. Agents only use it once it is approved.</p>
          </div>
          <IconButton label="Close" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            readFile(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "mt-5 flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors",
            dragging ? "border-brand bg-brand-soft" : "border-line hover:border-line-strong hover:bg-subtle",
          )}
        >
          {busy ? <Loader2 size={24} className="animate-spin text-brand" /> : <FileUp size={24} className="text-muted" />}
          <span className="text-[14px] font-medium">{busy ? "Reading the file…" : "Drop a file here, or click to choose"}</span>
          <span className="text-[12px] text-muted">PDF, Word (.docx), .txt, .md or .csv · up to 4 MB</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          hidden
          accept=".pdf,.docx,.txt,.md,.csv,.json,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/*"
          onChange={(e) => {
            readFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {fileInfo && (
          <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-ok">
            <FileText size={13} /> {fileInfo}
          </p>
        )}
        {error && <p className="mt-2 rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger">{error}</p>}

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_190px]">
          <Field label="Title">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="SOP-LOTO-03 Lock-out / tag-out" />
          </Field>
          <Field label="Type">
            <select value={kind} onChange={(e) => setKind(e.target.value as KnowledgeDoc["kind"])} className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm">
              {KINDS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Content" hint={content ? `${content.length.toLocaleString()} characters. Check it and remove anything private.` : "Filled in from the file, or paste text here."}>
          <Textarea rows={7} value={content} onChange={(e) => setContent(e.target.value)} className="font-mono text-[12.5px]" placeholder="Paste the text of an SOP, standard or incident report…" />
        </Field>

        {agents.length > 0 && (
          <div className="mt-4">
            <div className="text-[13px] font-medium text-ink-2">Which characters should know this?</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {agents.map((a) => {
                const on = linked.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setLinked(on ? linked.filter((x) => x !== a.id) : [...linked, a.id])}
                    className={cn("flex items-center gap-2.5 rounded-2xl border py-1.5 pr-3.5 pl-1.5 text-left", on ? "border-brand bg-brand-soft" : "border-line hover:border-line-strong")}
                  >
                    <Avatar agent={a} size={36} />
                    <span>
                      <span className={cn("block text-[13px] font-medium leading-tight", on ? "text-brand-strong" : "text-ink")}>{a.name}</span>
                      <span className="block text-[11.5px] text-muted">{a.title}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <label className="mt-4 flex items-start gap-2 text-[13px]">
          <input type="checkbox" checked={approve} onChange={(e) => setApprove(e.target.checked)} className="mt-0.5" />
          <span>
            Approve for AI use now
            <span className="block text-[12px] text-muted">I have checked this document is correct. Leave unticked to review it later.</span>
          </span>
        </label>

        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={busy || !title.trim() || !content.trim()} onClick={() => onSave({ title: title.trim(), kind, content, approved: approve }, linked)}>
            <Check size={15} /> {approve ? "Add and approve" : "Add as draft"}
          </Button>
        </div>
      </div>
    </div>
  );
}
