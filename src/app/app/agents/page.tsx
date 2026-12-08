"use client";

import { Pager, useGridPageSize, usePaged } from "@/components/Pager";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  Camera,
  Clapperboard,
  Copy,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  UserX,
  Users,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { AgentTestBench } from "@/components/AgentTestBench";
import { RuleImport } from "@/components/agents/RuleImport";
import {
  AccuracyBadge,
  AgentVersions,
} from "@/components/agents/AgentVersions";
import { agentAt } from "@/lib/agentVersions";
import { useT } from "@/lib/i18n";
import type { Agent } from "@/lib/types";
import {
  Avatar,
  Button,
  Card,
  IconButton,
  Input,
  PageHeader,
  cn,
} from "@/components/ui";
import { confirmDialog } from "@/components/Dialogs";

/** Crop to a centred square and shrink to 256px, so the photo stays small (~20 KB). */
async function toAvatarDataUrl(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () =>
        reject(new Error("This file could not be read as an image."));
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const out = 256;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = out;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out, out);
    ctx.drawImage(
      img,
      (img.naturalWidth - side) / 2,
      (img.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      out,
      out,
    );
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const COLORS = [
  "#2563eb",
  "#d97706",
  "#059669",
  "#7c3aed",
  "#db2777",
  "#0891b2",
  "#475569",
  "#b45309",
  "#4f46e5",
  "#0f766e",
];
const KIND_COLOR: Record<string, string> = {
  SOP: "#14b8a6",
  Standard: "#3b82f6",
  "Incident report": "#f43f5e",
  Manual: "#f59e0b",
  Note: "#8b5cf6",
};
const LABEL =
  "text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted";

export default function AgentsPage() {
  return (
    <Suspense>
      <Agents />
    </Suspense>
  );
}

type Filter = "all" | "cast" | "uncast" | "knows" | "noknow";
type Sort = "name" | "used" | "recent";

function Agents() {
  const agents = useStore((s) => s.agents);
  const scenarios = useStore((s) => s.scenarios);
  const knowledge = useStore((s) => s.knowledge);
  const createAgent = useStore((s) => s.createAgent);
  const deleteAgent = useStore((s) => s.deleteAgent);
  const t = useT();
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("name");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [open, setOpen] = useState<string | null>(params.get("id"));

  useEffect(() => {
    if (params.get("new") === "1") {
      const a = createAgent({ color: COLORS[agents.length % COLORS.length] });
      setOpen(a.id);
      router.replace("/app/agents");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const usedBy = (id: string) =>
    scenarios.filter((s) => s.cast.some((c) => c.agentId === id)).length;
  const docsOf = (a: Agent) =>
    a.knowledgeIds.filter((id) => knowledge.some((d) => d.id === id)).length;
  const castSlots = scenarios.reduce((n, s) => n + s.cast.length, 0);
  const links = agents.reduce((n, a) => n + docsOf(a), 0);

  const needle = q.trim().toLowerCase();
  const counts: Record<Filter, number> = {
    all: agents.length,
    cast: agents.filter((a) => usedBy(a.id) > 0).length,
    uncast: agents.filter((a) => usedBy(a.id) === 0).length,
    knows: agents.filter((a) => docsOf(a) > 0).length,
    noknow: agents.filter((a) => docsOf(a) === 0).length,
  };
  const list = agents
    .filter(
      (a) =>
        !needle ||
        `${a.name} ${a.title} ${a.traits.join(" ")}`
          .toLowerCase()
          .includes(needle),
    )
    .filter((a) =>
      filter === "cast"
        ? usedBy(a.id) > 0
        : filter === "uncast"
          ? usedBy(a.id) === 0
          : filter === "knows"
            ? docsOf(a) > 0
            : filter === "noknow"
              ? docsOf(a) === 0
              : true,
    )
    .sort((a, b) =>
      sort === "used"
        ? usedBy(b.id) - usedBy(a.id) || a.name.localeCompare(b.name)
        : sort === "recent"
          ? (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "")
          : a.name.localeCompare(b.name),
    );
  const grid = useGridPageSize(3);
  const paged = usePaged(list, grid.perPage, `${filter}|${needle}|${sort}`);
  const agent = agents.find((a) => a.id === open);

  function duplicate(a: Agent) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, createdAt, updatedAt, ...rest } = a;
    setOpen(createAgent({ ...rest, name: `${a.name} (copy)` }).id);
  }
  async function remove(a: Agent) {
    if (
      !(await confirmDialog({
        title: `Delete ${a.name}?`,
        message: "They will be removed from every cast. This cannot be undone.",
        tone: "danger",
        confirmLabel: "Delete",
      }))
    )
      return;
    deleteAgent(a.id);
    if (open === a.id) setOpen(null);
  }

  const FILTERS: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "cast", label: "In simulations" },
    { id: "uncast", label: "Not cast yet" },
    { id: "knows", label: "Has knowledge" },
    { id: "noknow", label: "No knowledge" },
  ];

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
              const a = createAgent({
                color: COLORS[agents.length % COLORS.length],
              });
              setOpen(a.id);
            }}
          >
            <Plus size={16} /> New agent
          </Button>
        }
        stats={[
          { label: "Characters", value: agents.length, icon: <Users /> },
          {
            label: "Cast in simulations",
            value: castSlots,
            icon: <Clapperboard />,
          },
          { label: "Knowledge links", value: links, icon: <BookOpen /> },
          { label: "Not cast yet", value: counts.uncast, icon: <UserX /> },
        ]}
      />

      {/* Toolbar */}
      <div className="sticky top-3 z-20 space-y-3 rounded-2xl border border-line bg-surface/90 p-3 shadow-sm backdrop-blur">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search names, jobs and traits…"
              aria-label="Search agents"
              className="h-10 pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="sort">
              Sort
            </label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px] text-ink-2"
            >
              <option value="name">Name A–Z</option>
              <option value="used">Most used</option>
              <option value="recent">Recently edited</option>
            </select>
            <div
              role="radiogroup"
              aria-label="View"
              className="flex rounded-xl border border-line bg-surface p-1"
            >
              {(
                [
                  ["grid", LayoutGrid],
                  ["list", List],
                ] as const
              ).map(([v, Icon]) => (
                <button
                  key={v}
                  role="radio"
                  aria-checked={view === v}
                  aria-label={v === "grid" ? "Grid view" : "List view"}
                  onClick={() => setView(v)}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg",
                    view === v
                      ? "bg-subtle text-ink"
                      : "text-muted hover:text-ink",
                  )}
                >
                  <Icon size={15} />
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-medium transition-colors",
                filter === f.id
                  ? "border-brand/50 bg-brand-soft text-brand-strong"
                  : "border-line text-muted hover:text-ink",
              )}
            >
              {f.label}
              <span className="font-mono text-[11px] opacity-70">
                {counts[f.id]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-line px-6 py-14 text-center text-[13.5px] text-muted">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-500/12 text-violet-600 dark:text-violet-400">
            <Users size={22} />
          </span>
          No characters match. Try another search or filter.
        </div>
      ) : view === "grid" ? (
        <div
          ref={grid.ref}
          className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-4"
        >
          {paged.items.map((a) => {
            const used = usedBy(a.id);
            const docs = docsOf(a);
            return (
              <div
                key={a.id}
                className={cn(
                  "group relative flex flex-col overflow-hidden rounded-3xl border bg-surface shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand/5",
                  open === a.id
                    ? "border-transparent"
                    : "border-line hover:border-brand/40",
                )}
                style={
                  open === a.id
                    ? { boxShadow: `0 0 0 1.5px ${a.color}` }
                    : undefined
                }
              >
                {/* Soft header tinted with the character's colour */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-[72px]"
                  style={{
                    background: `linear-gradient(135deg, color-mix(in srgb, ${a.color} 22%, transparent), color-mix(in srgb, ${a.color} 6%, transparent))`,
                  }}
                >
                  <div className="absolute inset-0 opacity-60 [background-image:radial-gradient(circle_at_1px_1px,rgb(139_92_246/0.18)_1px,transparent_0)] [background-size:16px_16px]" />
                </div>
                {/* Quick actions */}
                <div className="absolute top-2 right-2 z-10 flex gap-0.5 rounded-lg border border-line bg-surface/90 p-0.5 opacity-0 shadow-sm backdrop-blur transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                  <QuickAction
                    label={`Edit ${a.name}`}
                    onClick={() => setOpen(a.id)}
                  >
                    <Pencil size={13} />
                  </QuickAction>
                  <QuickAction
                    label={`Duplicate ${a.name}`}
                    onClick={() => duplicate(a)}
                  >
                    <Copy size={13} />
                  </QuickAction>
                  <QuickAction
                    label={`Delete ${a.name}`}
                    danger
                    onClick={() => remove(a)}
                  >
                    <Trash2 size={13} />
                  </QuickAction>
                </div>

                <button
                  onClick={() => setOpen(a.id)}
                  className="relative flex flex-col items-center px-4 pt-7 text-center"
                  aria-label={`Open ${a.name}`}
                >
                  <span
                    className="rounded-full"
                    style={{
                      boxShadow: `0 0 0 3px var(--surface), 0 0 0 4.5px color-mix(in srgb, ${a.color} 60%, transparent)`,
                    }}
                  >
                    <Avatar agent={a} size={64} />
                  </span>
                  <span className="mt-3 w-full truncate text-[15px] font-semibold tracking-tight text-ink">
                    {a.name || "Unnamed character"}
                  </span>
                  <span className="w-full truncate text-[12px] text-muted">
                    {a.title || "No job title"}
                  </span>
                  <span className="mt-3.5 grid w-full grid-cols-2 gap-2 text-[11.5px] text-muted">
                    <span className="rounded-2xl bg-subtle px-2 py-2">
                      <span className="flex items-center justify-center gap-1">
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            used ? "bg-violet-500" : "bg-slate-400",
                          )}
                        />
                        <span className="text-[16px] font-semibold tabular-nums text-ink">
                          {used}
                        </span>
                      </span>{" "}
                      {used === 1 ? "sim" : "sims"}
                    </span>
                    <span className="rounded-2xl bg-subtle px-2 py-2">
                      <span className="flex items-center justify-center gap-1">
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            docs ? "bg-emerald-500" : "bg-slate-400",
                          )}
                        />
                        <span className="text-[16px] font-semibold tabular-nums text-ink">
                          {docs}
                        </span>
                      </span>{" "}
                      {docs === 1 ? "doc" : "docs"}
                    </span>
                  </span>
                </button>

                <div className="relative mt-4 border-t border-line bg-subtle/40 p-3">
                  <button
                    onClick={() => setOpen(a.id)}
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-surface text-[12.5px] font-medium text-ink-2 transition-colors group-hover:text-white"
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = a.color)
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "")
                    }
                    onFocus={(e) =>
                      (e.currentTarget.style.background = a.color)
                    }
                    onBlur={(e) => (e.currentTarget.style.background = "")}
                  >
                    <Pencil size={13} /> View &amp; edit
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-hidden p-0 shadow-sm">
          <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,2fr)_60px_60px_112px] gap-4 border-b border-line px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted md:grid">
            <span>Character</span>
            <span>Traits</span>
            <span className="text-right">Sims</span>
            <span className="text-right">Docs</span>
            <span className="text-right">Actions</span>
          </div>
          <div className="divide-y divide-line">
            {paged.items.map((a) => (
              <div
                key={a.id}
                className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-2.5 transition-colors hover:bg-subtle/60 md:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_60px_60px_112px]"
              >
                <button
                  onClick={() => setOpen(a.id)}
                  className="flex min-w-0 items-center gap-3 text-left"
                >
                  <span
                    className="h-8 w-1 shrink-0 rounded-full"
                    style={{ background: a.color }}
                  />
                  <Avatar agent={a} size={34} />
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-medium group-hover:underline">
                      {a.name || "Unnamed character"}
                    </span>
                    <span className="block truncate text-[12px] text-muted">
                      {a.title}
                    </span>
                  </span>
                </button>
                <span className="hidden min-w-0 truncate text-[12.5px] text-muted md:block">
                  {a.traits.join(" · ") || "–"}
                </span>
                <span className="hidden text-right font-mono text-[13px] md:block">
                  {usedBy(a.id)}
                </span>
                <span className="hidden text-right font-mono text-[13px] md:block">
                  {docsOf(a)}
                </span>
                <span className="flex justify-end gap-0.5">
                  <QuickAction
                    label={`Edit ${a.name}`}
                    onClick={() => setOpen(a.id)}
                  >
                    <Pencil size={14} />
                  </QuickAction>
                  <QuickAction
                    label={`Duplicate ${a.name}`}
                    onClick={() => duplicate(a)}
                  >
                    <Copy size={14} />
                  </QuickAction>
                  <QuickAction
                    label={`Delete ${a.name}`}
                    danger
                    onClick={() => remove(a)}
                  >
                    <Trash2 size={14} />
                  </QuickAction>
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
      <Pager {...paged} onPage={paged.setPage} />

      {agent && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="animate-fade absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setOpen(null)}
          />
          <div
            role="dialog"
            aria-label={`Edit ${agent.name}`}
            className="animate-drawer relative h-full w-full max-w-[680px] overflow-y-auto border-l border-line bg-bg shadow-2xl"
          >
            <AgentEditor
              key={agent.id}
              agent={agent}
              onClose={() => setOpen(null)}
              onDeleted={() => setOpen(null)}
              onDuplicated={setOpen}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function QuickAction({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors",
        danger
          ? "hover:bg-danger-soft hover:text-danger"
          : "hover:bg-subtle hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

function ListField({
  label,
  hint,
  value,
  onChange,
  accent,
}: {
  label: string;
  hint?: string;
  value: string[];
  onChange: (v: string[]) => void;
  accent: string;
}) {
  const [text, setText] = useState(value.join("\n"));
  return (
    <div
      className="rounded-xl border border-line bg-subtle/40 p-4"
      style={{ borderLeft: `3px solid ${accent}` }}
    >
      <div className="flex items-center justify-between">
        <span
          className="text-[11.5px] font-semibold uppercase tracking-[0.06em]"
          style={{ color: accent }}
        >
          {label}
        </span>
        <span className="font-mono text-[11px] text-muted">
          {text.split("\n").filter((x) => x.trim()).length}
        </span>
      </div>
      {hint && <p className="mt-0.5 text-[12px] text-muted">{hint}</p>}
      <textarea
        rows={4}
        value={text}
        aria-label={label}
        onChange={(e) => setText(e.target.value)}
        onBlur={() =>
          onChange(
            text
              .split("\n")
              .map((x) => x.trim())
              .filter(Boolean),
          )
        }
        placeholder="One per line"
        className="mt-2.5 block w-full resize-y rounded-lg border border-line bg-surface px-3 py-2.5 text-[13.5px] leading-relaxed outline-none focus:border-brand/50"
      />
    </div>
  );
}

function AgentEditor({
  agent,
  onClose,
  onDeleted,
  onDuplicated,
}: {
  agent: Agent;
  onClose: () => void;
  onDeleted: () => void;
  onDuplicated: (id: string) => void;
}) {
  const updateAgent = useStore((s) => s.updateAgent);
  const createAgent = useStore((s) => s.createAgent);
  const deleteAgent = useStore((s) => s.deleteAgent);
  const knowledge = useStore((s) => s.knowledge);
  const scenarios = useStore((s) => s.scenarios);
  const set = (patch: Partial<Agent>) => updateAgent(agent.id, patch);
  const [traits, setTraits] = useState(agent.traits.join(", "));
  const [tab, setTab] = useState<
    "personality" | "rules" | "knowledge" | "test" | "versions"
  >("personality");
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function applyPhoto(file?: File | null) {
    setPhotoError("");
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return setPhotoError("Please choose an image file (JPG, PNG, WebP).");
    if (file.size > 15 * 1024 * 1024)
      return setPhotoError(
        "That image is over 15 MB. Please pick a smaller one.",
      );
    try {
      set({ photo: await toAvatarDataUrl(file) });
    } catch (e) {
      setPhotoError(
        e instanceof Error ? e.message : "Could not use this image.",
      );
    }
  }
  const usedIn = scenarios.filter((s) =>
    s.cast.some((c) => c.agentId === agent.id),
  );
  const linkedDocs = agent.knowledgeIds.filter((id) =>
    knowledge.some((d) => d.id === id),
  ).length;
  const tabs = [
    { id: "personality" as const, label: "Personality" },
    {
      id: "rules" as const,
      label: "Rules",
      count: agent.rules.length + agent.redLines.length,
    },
    { id: "knowledge" as const, label: "Knowledge", count: linkedDocs },
    {
      id: "test" as const,
      label: "Test bench",
      count: agent.tests?.length || undefined,
    },
    { id: "versions" as const, label: `Versions · v${agent.version ?? 1}` },
  ];

  return (
    <Card className="min-h-full overflow-hidden rounded-none border-0 p-0">
      {/* Profile header */}
      <div className="relative px-6 pt-6 pb-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-5">
            <div className="shrink-0">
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
                  applyPhoto(e.dataTransfer.files?.[0]);
                }}
                aria-label={agent.photo ? "Change photo" : "Upload photo"}
                title="Click or drop an image"
                className={cn(
                  "group relative block rounded-full",
                  dragging &&
                    "ring-2 ring-brand ring-offset-2 ring-offset-surface",
                )}
                style={{
                  boxShadow: `0 0 0 3px var(--surface), 0 0 0 5px color-mix(in srgb, ${agent.color} 70%, transparent), 0 14px 30px -10px ${agent.color}`,
                }}
              >
                <Avatar agent={agent} size={92} />
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Camera size={22} />
                </span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  applyPhoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <input
                value={agent.name}
                onChange={(e) => set({ name: e.target.value })}
                aria-label="Name"
                placeholder="Character name"
                className="block w-full rounded-lg border border-transparent bg-transparent px-0 py-0.5 text-[24px] leading-tight font-semibold tracking-tight outline-none hover:border-line focus:border-brand/50 focus:px-2"
              />
              <input
                value={agent.title}
                onChange={(e) => set({ title: e.target.value })}
                aria-label="Job title"
                placeholder="Job title"
                className="mt-0.5 block w-full rounded-lg border border-transparent bg-transparent px-0 py-0.5 text-[14.5px] text-ink-2 outline-none hover:border-line focus:border-brand/50 focus:px-2"
              />
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
                <button
                  onClick={() => fileRef.current?.click()}
                  className="font-medium text-brand hover:underline"
                >
                  {agent.photo ? "Change photo" : "Upload photo"}
                </button>
                {agent.photo && (
                  <button
                    onClick={() => set({ photo: undefined })}
                    className="text-muted hover:text-danger"
                  >
                    Remove photo
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="flex gap-1">
            <IconButton
              label="Duplicate agent"
              onClick={() => {
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { id, createdAt, updatedAt, ...rest } = agent;
                onDuplicated(
                  createAgent({ ...rest, name: `${agent.name} (copy)` }).id,
                );
              }}
            >
              <Copy size={16} />
            </IconButton>
            <IconButton
              label="Delete agent"
              className="hover:text-danger"
              onClick={async () => {
                if (
                  await confirmDialog({
                    title: `Delete ${agent.name}?`,
                    message:
                      "They will be removed from every cast. This cannot be undone.",
                    tone: "danger",
                    confirmLabel: "Delete",
                  })
                ) {
                  deleteAgent(agent.id);
                  onDeleted();
                }
              }}
            >
              <Trash2 size={16} />
            </IconButton>
            <IconButton label="Close" onClick={onClose}>
              <X size={18} />
            </IconButton>
          </div>
        </div>

        {photoError && (
          <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger">
            {photoError}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className={LABEL}>
              Colour
              {agent.photo && (
                <span className="normal-case tracking-normal font-normal">
                  {" "}
                  · used when there is no photo
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => set({ color: c })}
                  aria-label={`Colour ${c}`}
                  aria-pressed={agent.color === c}
                  className={cn(
                    "h-6 w-6 rounded-full transition-transform hover:scale-110",
                    agent.color === c &&
                      "ring-2 ring-ink ring-offset-2 ring-offset-surface",
                  )}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
          <div className="min-w-0">
            <div className={LABEL}>Used in</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {usedIn.length ? (
                usedIn.map((s) => (
                  <span
                    key={s.id}
                    className="rounded-md bg-subtle px-2 py-0.5 text-[12px] text-ink-2"
                  >
                    {s.title}
                  </span>
                ))
              ) : (
                <span className="text-[12px] text-muted">
                  No simulations yet
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div role="tablist" className="flex gap-5 border-y border-line px-6">
        {tabs.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={tab === x.id}
            onClick={() => setTab(x.id)}
            className={cn(
              "relative flex items-center gap-1.5 py-3 text-[13px] font-medium",
              tab === x.id ? "text-ink" : "text-muted hover:text-ink",
            )}
          >
            {x.label}
            {x.count !== undefined && (
              <span className="rounded-full bg-subtle px-1.5 font-mono text-[10.5px] text-muted">
                {x.count}
              </span>
            )}
            {tab === x.id && (
              <span
                className="absolute inset-x-0 -bottom-px h-0.5 rounded-full"
                style={{ background: agent.color }}
              />
            )}
          </button>
        ))}
      </div>

      <div className="px-6 py-6">
        {tab === "personality" && (
          <div className="space-y-5">
            <div>
              <label htmlFor="bg" className={LABEL}>
                Background
              </label>
              <textarea
                id="bg"
                rows={4}
                value={agent.background}
                onChange={(e) => set({ background: e.target.value })}
                placeholder="Career, what they are measured on, what they care about."
                className="mt-2 block w-full resize-y rounded-xl border border-line bg-subtle/40 px-4 py-3 text-[14px] leading-relaxed outline-none focus:border-brand/50"
              />
            </div>
            <div>
              <label htmlFor="traits" className={LABEL}>
                Traits
              </label>
              <Input
                id="traits"
                value={traits}
                onChange={(e) => setTraits(e.target.value)}
                onBlur={() =>
                  set({
                    traits: traits
                      .split(",")
                      .map((x) => x.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="direct, calm, protective of the team"
                className="mt-2"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {traits
                  .split(",")
                  .map((x) => x.trim())
                  .filter(Boolean)
                  .map((tr) => (
                    <span
                      key={tr}
                      className="rounded-full px-2.5 py-0.5 text-[12px] font-medium"
                      style={{
                        color: agent.color,
                        background: `color-mix(in srgb, ${agent.color} 14%, transparent)`,
                      }}
                    >
                      {tr}
                    </span>
                  ))}
                <span className="self-center text-[11.5px] text-muted">
                  Separate with commas
                </span>
              </div>
            </div>
            <div>
              <label htmlFor="style" className={LABEL}>
                Speaking style
              </label>
              <Input
                id="style"
                value={agent.speakingStyle}
                onChange={(e) => set({ speakingStyle: e.target.value })}
                placeholder="Short sentences, uses first names…"
                className="mt-2"
              />
            </div>
          </div>
        )}

        {tab === "rules" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12.5px] text-muted">
                Standing rules hold in every simulation. Rules from a rule table
                keep their source.
              </p>
              <RuleImport
                agent={agent}
                onImport={(rules, ruleSources) => set({ rules, ruleSources })}
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <ListField
                label="Always"
                hint="Behaviour that holds in every simulation."
                value={agent.rules}
                onChange={(rules) => set({ rules })}
                accent="var(--ok)"
              />
              <ListField
                label="Never"
                hint="Red lines the AI must not cross."
                value={agent.redLines}
                onChange={(redLines) => set({ redLines })}
                accent="var(--danger)"
              />
            </div>
            {agent.rules.some((r) => agent.ruleSources?.[r]) && (
              <div className="rounded-xl border border-line px-4 py-3 text-[12.5px]">
                <div className="font-semibold text-ink-2">
                  Sources of imported rules
                </div>
                <ul className="mt-1.5 space-y-1">
                  {agent.rules
                    .filter((r) => agent.ruleSources?.[r])
                    .map((r) => (
                      <li key={r} className="text-muted">
                        <span className="text-ink-2">{r}</span> ·{" "}
                        {agent.ruleSources![r]}
                      </li>
                    ))}
                </ul>
              </div>
            )}
            <p className="flex items-start gap-2 rounded-xl border border-warn/25 bg-warn-soft px-4 py-3 text-[12.5px] text-warn">
              <ShieldAlert size={15} className="mt-0.5 shrink-0" />
              Characters are AI and say so honestly if a learner asks. They
              never give real medical or legal advice and always stay inside the
              scenario.
            </p>
          </div>
        )}

        {tab === "test" && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[12.5px] text-muted">
              Version {agent.version ?? 1}:{" "}
              <AccuracyBadge agent={agent} version={agent.version ?? 1} />
            </div>
            <AgentTestBench agent={agent} />
          </div>
        )}

        {tab === "versions" && (
          <AgentVersions
            agent={agent}
            scenarios={scenarios}
            onRestore={(v) => {
              // eslint-disable-next-line @typescript-eslint/no-unused-vars
              const {
                id,
                createdAt,
                updatedAt,
                version,
                history,
                tests,
                ...card
              } = agentAt(agent, v);
              set(card);
            }}
          />
        )}

        {tab === "knowledge" && (
          <div>
            <p className="text-[13px] text-muted">
              This character answers from the documents switched on below. Only
              approved documents are used.
            </p>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {knowledge.map((k) => {
                const on = agent.knowledgeIds.includes(k.id);
                const color = KIND_COLOR[k.kind] ?? "var(--brand)";
                return (
                  <button
                    key={k.id}
                    role="switch"
                    aria-checked={on}
                    onClick={() =>
                      set({
                        knowledgeIds: on
                          ? agent.knowledgeIds.filter((x) => x !== k.id)
                          : [...agent.knowledgeIds, k.id],
                      })
                    }
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3 text-left transition-all",
                      on
                        ? "border-brand/50 bg-brand-soft/50"
                        : "border-line hover:border-line-strong hover:bg-subtle/50",
                    )}
                  >
                    <span
                      className="h-9 w-1 shrink-0 rounded-full"
                      style={{ background: color }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[13px] leading-snug font-medium">
                        {k.title}
                      </span>
                      <span className="mt-0.5 flex items-center gap-2 text-[11.5px] text-muted">
                        {k.kind}
                        {!k.approved && (
                          <span className="font-medium text-warn">
                            Not approved
                          </span>
                        )}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "relative h-5 w-9 shrink-0 rounded-full transition-colors",
                        on ? "bg-brand" : "bg-line-strong/70",
                      )}
                    >
                      <span
                        className={cn(
                          "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all",
                          on ? "left-[18px]" : "left-0.5",
                        )}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-line px-6 py-3 text-[11px] text-muted">
        Default avatars:{" "}
        <a
          href="https://www.dicebear.com/styles/personas/"
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          &ldquo;Personas&rdquo; by Draftbit
        </a>{" "}
        via DiceBear, CC BY 4.0. Upload a photo to replace one.
      </div>
    </Card>
  );
}
