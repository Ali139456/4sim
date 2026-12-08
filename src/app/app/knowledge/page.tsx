"use client";

import { Pager, usePaged } from "@/components/Pager";
import { useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  ClipboardList,
  Eye,
  FileText,
  FileUp,
  FolderOpen,
  Loader2,
  PenLine,
  Plus,
  Search,
  ShieldCheck,
  StickyNote,
  Table2,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { authHeader } from "@/lib/ai/client";
import { useT } from "@/lib/i18n";
import { KNOWLEDGE_KINDS, type Agent, type KnowledgeDoc } from "@/lib/types";
import {
  Avatar,
  Button,
  Empty,
  Field,
  IconButton,
  Input,
  PageHeader,
  Textarea,
  cn,
} from "@/components/ui";
import { fmtDate, fmtNumber, plural } from "@/lib/format";
import { confirmDialog } from "@/components/Dialogs";

const KINDS = KNOWLEDGE_KINDS;
const KIND_ICON: Record<string, typeof FileText> = {
  SOP: ClipboardList,
  Standard: ShieldCheck,
  "Incident report": AlertTriangle,
  Manual: BookOpen,
  Note: StickyNote,
  "Case file": FolderOpen,
  "Data / records": Table2,
};

const KIND_COLOR: Record<string, string> = {
  SOP: "#14b8a6",
  Standard: "#3b82f6",
  "Incident report": "#f43f5e",
  Manual: "#f59e0b",
  Note: "#8b5cf6",
  "Case file": "#0ea5e9",
  "Data / records": "#64748b",
};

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
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"All" | KnowledgeDoc["kind"]>("All");
  const [mode, setMode] = useState<"read" | "edit">("read");

  const q = query.trim().toLowerCase();
  const shown = knowledge.filter(
    (d) =>
      (kind === "All" || d.kind === kind) &&
      (!q || `${d.title} ${d.content}`.toLowerCase().includes(q)),
  );
  const doc = shown.find((d) => d.id === sel) ?? shown[0];
  const paged = usePaged(shown, 8, `${kind}|${q}`);
  const linkedTo = (id: string) =>
    agents.filter((a) => a.knowledgeIds.includes(id));
  const approvedCount = knowledge.filter((d) => d.approved).length;
  const links = agents.reduce(
    (n, a) =>
      n +
      a.knowledgeIds.filter((id) => knowledge.some((d) => d.id === id)).length,
    0,
  );
  const kindsPresent = KINDS.filter((k) => knowledge.some((d) => d.kind === k));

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
        stats={[
          { label: "Documents", value: knowledge.length, icon: <FileText /> },
          {
            label: "Approved for AI",
            value: approvedCount,
            icon: <ShieldCheck />,
          },
          {
            label: "Drafts",
            value: knowledge.length - approvedCount,
            icon: <PenLine />,
          },
          { label: "Agent links", value: links, icon: <Users /> },
        ]}
      >
        {knowledge.length > 0 && (
          <div className="flex flex-col gap-2.5 rounded-2xl bg-white/80 p-3 shadow-sm ring-1 ring-line backdrop-blur lg:flex-row lg:items-center dark:bg-zinc-900/60">
            <div className="relative w-full lg:max-w-sm">
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search titles and content…"
                aria-label="Search knowledge"
                className="h-10 pl-9"
              />
            </div>
            <div
              role="tablist"
              aria-label="Filter by type"
              className="flex w-full flex-wrap gap-1 rounded-xl border border-line bg-surface p-1 lg:w-auto"
            >
              {(["All", ...kindsPresent] as const).map((k) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={kind === k}
                  onClick={() => setKind(k)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                    kind === k
                      ? "bg-brand-soft text-brand-strong shadow-sm"
                      : "text-muted hover:text-ink",
                  )}
                >
                  {k !== "All" && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: KIND_COLOR[k] }}
                    />
                  )}
                  {k}
                </button>
              ))}
            </div>
          </div>
        )}
      </PageHeader>

      {adding && (
        <AddKnowledge
          agents={agents}
          onClose={() => setAdding(false)}
          onSave={(d, agentIds) => {
            const created = addDoc(d);
            for (const id of agentIds) {
              const a = agents.find((x) => x.id === id);
              if (a && !a.knowledgeIds.includes(created.id))
                updateAgent(id, {
                  knowledgeIds: [...a.knowledgeIds, created.id],
                });
            }
            setKind("All");
            setQuery("");
            setSel(created.id);
            setAdding(false);
          }}
        />
      )}

      {knowledge.length === 0 ? (
        <Empty
          icon={
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-500/14 text-amber-600 dark:text-amber-400">
              <BookOpen size={22} />
            </span>
          }
          title="No documents yet"
          text="Add an SOP or standard to get started."
          action={
            <Button variant="primary" onClick={() => setAdding(true)}>
              <Plus size={16} /> Add knowledge
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            {/* Search, filters and document cards */}
            <div className="space-y-3 xl:order-2">
              {shown.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-line px-6 py-12 text-center text-[13.5px] text-muted">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-500/14 text-amber-600 dark:text-amber-400">
                    <Search size={22} />
                  </span>
                  No documents match. Try another search or type.
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                  {paged.items.map((d) => {
                    const linked = linkedTo(d.id);
                    const active = doc?.id === d.id;
                    const Icon = KIND_ICON[d.kind] ?? FileText;
                    const color = KIND_COLOR[d.kind] ?? "var(--brand)";
                    return (
                      <button
                        key={d.id}
                        onClick={() => {
                          setSel(d.id);
                          setMode("read");
                        }}
                        className={cn(
                          "group relative flex flex-col overflow-hidden rounded-3xl border bg-surface text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand/5",
                          active
                            ? "border-transparent shadow-lg"
                            : "border-line hover:border-brand/40",
                        )}
                        style={
                          active
                            ? {
                                boxShadow: `0 0 0 1.5px ${color}, 0 12px 32px -12px color-mix(in srgb, ${color} 45%, transparent)`,
                              }
                            : undefined
                        }
                      >
                        <div
                          className="flex items-center justify-between gap-2 px-4 pt-4 pb-3"
                          style={{
                            background: `linear-gradient(135deg, color-mix(in srgb, ${color} 14%, transparent), transparent 75%)`,
                          }}
                        >
                          <span
                            className="flex min-w-0 items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.06em]"
                            style={{ color }}
                          >
                            <span
                              className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-white shadow-sm"
                              style={{ background: color }}
                            >
                              <Icon size={15} />
                            </span>
                            <span className="truncate">{d.kind}</span>
                          </span>
                          <span
                            className={cn(
                              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ring-1",
                              d.approved
                                ? "bg-emerald-50/90 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800"
                                : "bg-amber-50/90 text-amber-800 ring-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-800",
                            )}
                          >
                            <span
                              className={cn(
                                "h-2 w-2 rounded-full",
                                d.approved ? "bg-emerald-500" : "bg-amber-500",
                              )}
                            />
                            {d.approved ? "Approved" : "Draft"}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col px-4 pb-4">
                          <div className="mt-1 line-clamp-2 text-[15px] leading-snug font-semibold tracking-tight text-ink">
                            {d.title}
                          </div>
                          <p className="mt-1.5 mb-4 line-clamp-2 text-[12.5px] leading-relaxed text-muted">
                            {d.content.replace(/\s+/g, " ").slice(0, 180)}
                          </p>
                          <div className="-mx-4 mt-auto -mb-4 flex items-center justify-between border-t border-line bg-subtle/40 px-4 py-2.5">
                            <div className="flex items-center">
                              {linked.length ? (
                                <>
                                  <div className="flex -space-x-2">
                                    {linked.slice(0, 4).map((a) => (
                                      <Avatar
                                        key={a.id}
                                        agent={a}
                                        size={24}
                                        ring
                                      />
                                    ))}
                                  </div>
                                  <span className="ml-2 text-[11.5px] text-muted">
                                    {linked.length}{" "}
                                    {linked.length === 1 ? "agent" : "agents"}
                                  </span>
                                </>
                              ) : (
                                <span className="text-[11.5px] text-muted">
                                  No agents linked
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[11px] text-muted">
                              {fmtDate(d.createdAt)}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              <Pager {...paged} onPage={paged.setPage} className="mt-4" />
            </div>

            {/* Reader */}
            {doc && (
              <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-sm xl:order-1">
                <div
                  className="relative px-6 pt-6 pb-5"
                  style={{
                    background: `linear-gradient(135deg, color-mix(in srgb, ${KIND_COLOR[doc.kind] ?? "var(--brand)"} 12%, transparent), transparent 70%)`,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg"
                      style={{
                        background: KIND_COLOR[doc.kind] ?? "var(--brand)",
                      }}
                    >
                      {(() => {
                        const Icon = KIND_ICON[doc.kind] ?? FileText;
                        return <Icon size={20} />;
                      })()}
                    </span>
                    <div className="flex gap-2">
                      {doc.approved ? (
                        <Button
                          size="sm"
                          onClick={() => updateDoc(doc.id, { approved: false })}
                        >
                          Withdraw approval
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => updateDoc(doc.id, { approved: true })}
                        >
                          <Check size={14} /> Approve for AI use
                        </Button>
                      )}
                      <IconButton
                        label="Delete"
                        className="hover:text-danger"
                        onClick={async () => {
                          if (
                            await confirmDialog({
                              title: `Delete "${doc.title}"?`,
                              message:
                                "Characters that use it lose this knowledge. This cannot be undone.",
                              tone: "danger",
                              confirmLabel: "Delete",
                            })
                          ) {
                            deleteDoc(doc.id);
                            setSel(null);
                          }
                        }}
                      >
                        <Trash2 size={16} />
                      </IconButton>
                    </div>
                  </div>
                  <textarea
                    rows={1}
                    value={doc.title}
                    onChange={(e) =>
                      updateDoc(doc.id, {
                        title: e.target.value.replace(/\n/g, " "),
                      })
                    }
                    aria-label="Document title"
                    style={{ fieldSizing: "content" } as React.CSSProperties}
                    className="mt-4 block w-full resize-none rounded-lg border border-transparent bg-transparent px-0 py-0.5 text-[22px] leading-tight font-semibold tracking-tight outline-none hover:border-line focus:border-brand/50 focus:px-2"
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
                    <span>{doc.kind}</span>
                    <span>Added {fmtDate(doc.createdAt)}</span>
                    <span>
                      {plural(
                        doc.content.trim()
                          ? doc.content.trim().split(/\s+/).length
                          : 0,
                        "word",
                      )}
                    </span>
                    <span
                      className={cn(
                        "font-medium",
                        doc.approved ? "text-ok" : "text-warn",
                      )}
                    >
                      {doc.approved
                        ? "Used by AI characters"
                        : "Not used by AI until approved"}
                    </span>
                    <label className="flex items-center gap-1.5 text-ink-2">
                      <input
                        type="checkbox"
                        checked={!!doc.learnerVisible}
                        onChange={(e) =>
                          updateDoc(doc.id, {
                            learnerVisible: e.target.checked,
                          })
                        }
                        className="accent-[var(--brand)]"
                      />
                      <Eye size={13} /> Learners can open it during play
                    </label>
                    <select
                      aria-label="Document type"
                      value={doc.kind}
                      onChange={(e) =>
                        updateDoc(doc.id, {
                          kind: e.target.value as KnowledgeDoc["kind"],
                        })
                      }
                      className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[12px] text-ink"
                    >
                      {KINDS.map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between border-y border-line px-6">
                  <div role="tablist" className="flex gap-5">
                    {(["read", "edit"] as const).map((m) => (
                      <button
                        key={m}
                        role="tab"
                        aria-selected={mode === m}
                        onClick={() => setMode(m)}
                        className={cn(
                          "relative py-3 text-[13px] font-medium capitalize",
                          mode === m ? "text-ink" : "text-muted hover:text-ink",
                        )}
                      >
                        {m}
                        {mode === m && (
                          <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-brand" />
                        )}
                      </button>
                    ))}
                  </div>
                  {mode === "edit" && (
                    <span className="text-[11.5px] text-muted">
                      Saves as you type
                    </span>
                  )}
                </div>

                <div className="px-6 py-5">
                  {mode === "read" ? (
                    <DocReader
                      text={doc.content}
                      color={KIND_COLOR[doc.kind] ?? "var(--brand)"}
                    />
                  ) : (
                    <textarea
                      rows={16}
                      value={doc.content}
                      onChange={(e) =>
                        updateDoc(doc.id, { content: e.target.value })
                      }
                      aria-label="Document content"
                      className="block w-full resize-y rounded-xl border border-line bg-subtle/40 px-4 py-3 font-mono text-[12.5px] leading-[1.75] outline-none focus:border-brand/50"
                    />
                  )}
                </div>

                <div className="border-t border-line bg-subtle/30 px-6 py-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[13.5px] font-semibold">
                        Who knows this
                      </div>
                      <div className="text-[12px] text-muted">
                        Linked characters quote and reason from it in every
                        simulation.
                      </div>
                    </div>
                    <span className="font-mono text-[12px] text-muted">
                      {linkedTo(doc.id).length}/{agents.length}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {agents.map((a) => {
                      const on = a.knowledgeIds.includes(doc.id);
                      return (
                        <button
                          key={a.id}
                          aria-pressed={on}
                          title={`${a.name} · ${a.title}`}
                          onClick={() =>
                            updateAgent(a.id, {
                              knowledgeIds: on
                                ? a.knowledgeIds.filter((x) => x !== doc.id)
                                : [...a.knowledgeIds, doc.id],
                            })
                          }
                          className={cn(
                            "flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[12.5px] transition-all",
                            on
                              ? "border-brand/50 bg-brand-soft font-medium text-brand-strong"
                              : "border-line text-muted opacity-70 hover:opacity-100",
                          )}
                        >
                          <span
                            className={cn("rounded-full", !on && "grayscale")}
                          >
                            <Avatar agent={a} size={26} />
                          </span>
                          {a.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** Shows a plain-text document as formatted reading: numbered steps, bullets, labelled lines and paragraphs. */
function DocReader({ text, color }: { text: string; color: string }) {
  const lines = text.split(/\r?\n/);
  if (!text.trim())
    return (
      <p className="text-[13px] text-muted">
        This document is empty. Switch to Edit to add its text.
      </p>
    );
  return (
    <div className="space-y-2.5 text-[13.5px] leading-relaxed">
      {lines.map((raw, i) => {
        const line = raw.trim();
        if (!line) return <div key={i} className="h-1" />;
        const step = line.match(/^(\d+)[.)]\s+(.*)$/);
        if (step)
          return (
            <div key={i} className="flex gap-3">
              <span
                className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11.5px] font-semibold"
                style={{
                  color,
                  background: `color-mix(in srgb, ${color} 15%, transparent)`,
                }}
              >
                {step[1]}
              </span>
              <span className="text-ink-2">{step[2]}</span>
            </div>
          );
        const bullet = line.match(/^[-•*]\s+(.*)$/);
        if (bullet)
          return (
            <div key={i} className="flex gap-3 pl-2">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ background: color }}
              />
              <span className="text-ink-2">{bullet[1]}</span>
            </div>
          );
        const label = line.match(/^([A-Z][\w /&()-]{1,32}):\s*(.*)$/);
        if (label)
          return (
            <div
              key={i}
              className="rounded-xl border border-line bg-subtle/50 px-4 py-3"
            >
              <div
                className="text-[11px] font-semibold uppercase tracking-[0.06em]"
                style={{ color }}
              >
                {label[1]}
              </div>
              {label[2] && <div className="mt-1 text-ink">{label[2]}</div>}
            </div>
          );
        return (
          <p key={i} className="text-ink-2">
            {line}
          </p>
        );
      })}
    </div>
  );
}

type NewDoc = Omit<KnowledgeDoc, "id" | "createdAt">;

function AddKnowledge({
  agents,
  onClose,
  onSave,
}: {
  agents: Agent[];
  onClose: () => void;
  onSave: (d: NewDoc, agentIds: string[]) => void;
}) {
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
      const res = await fetch("/api/extract", {
        method: "POST",
        body,
        headers: await authHeader(),
      });
      const out = await res.json();
      if (!res.ok)
        throw new Error(
          out.error === "rate_limited"
            ? "Too many uploads in a minute. Wait a moment and try again."
            : out.error === "staff_only"
              ? "Only educators and admins can upload files."
              : out.error === "sign_in_required" ||
                  out.error === "invalid_session"
                ? "Please sign in again, then retry."
                : out.error || "This file could not be read.",
        );
      setContent(out.text);
      if (!title.trim())
        setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
      if (/iso|standard|en\s?\d/i.test(f.name)) setKind("Standard");
      else if (/incident|near.?miss/i.test(f.name)) setKind("Incident report");
      else if (/manual/i.test(f.name)) setKind("Manual");
      setFileInfo(
        `${f.name} · ${out.pages ? `${plural(out.pages, "page")} · ` : ""}${fmtNumber(out.chars)} characters${out.truncated ? " (first 100,000 kept)" : ""}`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "This file could not be read.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="animate-rise my-8 w-full max-w-2xl rounded-2xl bg-surface p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Add knowledge"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold">Add knowledge</h2>
            <p className="text-[13px] text-muted">
              Upload a document or paste its text. Agents only use it once it is
              approved.
            </p>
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
            dragging
              ? "border-brand bg-brand-soft"
              : "border-line hover:border-line-strong hover:bg-subtle",
          )}
        >
          {busy ? (
            <Loader2 size={24} className="animate-spin text-brand" />
          ) : (
            <FileUp size={24} className="text-muted" />
          )}
          <span className="text-[14px] font-medium">
            {busy
              ? "Reading the file…"
              : "Drop a file here, or click to choose"}
          </span>
          <span className="text-[12px] text-muted">
            PDF, Word (.docx), .txt, .md or .csv · up to 4 MB
          </span>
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
        {error && (
          <p className="mt-2 rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger">
            {error}
          </p>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_190px]">
          <Field label="Title">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="SOP-LOTO-03 Lock-out / tag-out"
            />
          </Field>
          <Field label="Type">
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as KnowledgeDoc["kind"])}
              className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm"
            >
              {KINDS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field
          label="Content"
          hint={
            content
              ? `${fmtNumber(content.length)} characters. Check it and remove anything private.`
              : "Filled in from the file, or paste text here."
          }
        >
          <Textarea
            rows={7}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="font-mono text-[12.5px]"
            placeholder="Paste the text of an SOP, standard or incident report…"
          />
        </Field>

        {agents.length > 0 && (
          <div className="mt-4">
            <div className="text-[13px] font-medium text-ink-2">
              Which characters should know this?
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {agents.map((a) => {
                const on = linked.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() =>
                      setLinked(
                        on
                          ? linked.filter((x) => x !== a.id)
                          : [...linked, a.id],
                      )
                    }
                    className={cn(
                      "flex items-center gap-2.5 rounded-2xl border py-1.5 pr-3.5 pl-1.5 text-left",
                      on
                        ? "border-brand bg-brand-soft"
                        : "border-line hover:border-line-strong",
                    )}
                  >
                    <Avatar agent={a} size={36} />
                    <span>
                      <span
                        className={cn(
                          "block text-[13px] font-medium leading-tight",
                          on ? "text-brand-strong" : "text-ink",
                        )}
                      >
                        {a.name}
                      </span>
                      <span className="block text-[11.5px] text-muted">
                        {a.title}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <label className="mt-4 flex items-start gap-2 text-[13px]">
          <input
            type="checkbox"
            checked={approve}
            onChange={(e) => setApprove(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            Approve for AI use now
            <span className="block text-[12px] text-muted">
              I have checked this document is correct. Leave unticked to review
              it later.
            </span>
          </span>
        </label>

        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={busy || !title.trim() || !content.trim()}
            onClick={() =>
              onSave(
                { title: title.trim(), kind, content, approved: approve },
                linked,
              )
            }
          >
            <Check size={15} /> {approve ? "Add and approve" : "Add as draft"}
          </Button>
        </div>
      </div>
    </div>
  );
}
