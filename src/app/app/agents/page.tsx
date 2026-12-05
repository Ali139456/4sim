"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Camera, Copy, Plus, Search, ShieldAlert, Trash2, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import type { Agent } from "@/lib/types";
import { Avatar, Button, Card, Empty, IconButton, Input, PageHeader, cn } from "@/components/ui";

/** Crop to a centred square and shrink to 256px, so the photo stays small (~20 KB). */
async function toAvatarDataUrl(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("This file could not be read as an image."));
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const out = 256;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = out;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out, out);
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, out, out);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const COLORS = ["#2563eb", "#d97706", "#059669", "#7c3aed", "#db2777", "#0891b2", "#475569", "#b45309", "#4f46e5", "#0f766e"];
const KIND_COLOR: Record<string, string> = { SOP: "#14b8a6", Standard: "#3b82f6", "Incident report": "#f43f5e", Manual: "#f59e0b", Note: "#8b5cf6" };
const LABEL = "text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted";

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
  const knowledge = useStore((s) => s.knowledge);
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

  const list = agents.filter((a) => `${a.name} ${a.title} ${a.traits.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()));
  const agent = agents.find((a) => a.id === sel) ?? list[0];
  const usedBy = (id: string) => scenarios.filter((s) => s.cast.some((c) => c.agentId === id)).length;
  const castSlots = scenarios.reduce((n, s) => n + s.cast.length, 0);
  const links = agents.reduce((n, a) => n + a.knowledgeIds.filter((id) => knowledge.some((d) => d.id === id)).length, 0);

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
              setQ("");
              setSel(a.id);
            }}
          >
            <Plus size={16} /> New agent
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Characters", value: agents.length, color: "var(--brand)" },
          { label: "Cast in simulations", value: castSlots, color: "var(--ai)" },
          { label: "Knowledge links", value: links, color: "var(--ok)" },
          { label: "With a photo", value: agents.filter((a) => a.photo).length, color: "var(--warn)" },
        ].map((s) => (
          <div key={s.label} className="relative overflow-hidden rounded-2xl border border-line bg-surface px-4 py-3.5">
            <span className="absolute inset-x-0 top-0 h-[2px]" style={{ background: s.color }} />
            <div className="font-mono text-[26px] leading-none font-semibold">{s.value}</div>
            <div className="mt-1.5 text-[12px] text-muted">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Search and character cards */}
        <div className="space-y-3 xl:order-2">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search names, jobs and traits…" aria-label="Search agents" className="h-10 pl-9" />
          </div>
          {list.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-6 py-10 text-center text-[13.5px] text-muted">No characters match.</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              {list.map((a) => {
                const active = agent?.id === a.id;
                const used = usedBy(a.id);
                const docs = a.knowledgeIds.filter((id) => knowledge.some((d) => d.id === id)).length;
                return (
                  <button
                    key={a.id}
                    onClick={() => setSel(a.id)}
                    className={cn(
                      "group relative flex flex-col overflow-hidden rounded-2xl border bg-surface text-left transition-all hover:-translate-y-0.5 hover:shadow-lg",
                      active ? "border-transparent shadow-lg" : "border-line",
                    )}
                    style={active ? { boxShadow: `0 0 0 1.5px ${a.color}, 0 12px 32px -12px color-mix(in srgb, ${a.color} 50%, transparent)` } : undefined}
                  >
                    <span className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${a.color}, color-mix(in srgb, ${a.color} 15%, transparent))` }} />
                    <div className="flex items-center gap-3 p-3.5">
                      <Avatar agent={a} size={46} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold">{a.name || "Unnamed character"}</span>
                        <span className="block truncate text-[12px] text-muted">{a.title || "No job title"}</span>
                        {a.traits.length > 0 && (
                          <span className="mt-1.5 flex flex-wrap gap-1">
                            {a.traits.slice(0, 3).map((tr) => (
                              <span key={tr} className="max-w-[120px] truncate rounded-md bg-subtle px-1.5 py-px text-[10.5px] text-ink-2">
                                {tr}
                              </span>
                            ))}
                          </span>
                        )}
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-0.5 text-[11px] text-muted">
                        <span>
                          <span className="font-mono font-semibold text-ink-2">{used}</span> {used === 1 ? "sim" : "sims"}
                        </span>
                        <span>
                          <span className="font-mono font-semibold text-ink-2">{docs}</span> {docs === 1 ? "doc" : "docs"}
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Editor */}
        <div className="xl:order-1">
          {agent ? (
            <AgentEditor key={agent.id} agent={agent} onDeleted={() => setSel(agents.find((a) => a.id !== agent.id)?.id ?? null)} onDuplicated={setSel} />
          ) : (
            <Empty icon={<Users size={28} />} title="No agent selected" />
          )}
        </div>
      </div>
    </div>
  );
}

function ListField({ label, hint, value, onChange, accent }: { label: string; hint?: string; value: string[]; onChange: (v: string[]) => void; accent: string }) {
  const [text, setText] = useState(value.join("\n"));
  return (
    <div className="rounded-xl border border-line bg-subtle/40 p-4" style={{ borderLeft: `3px solid ${accent}` }}>
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em]" style={{ color: accent }}>
          {label}
        </span>
        <span className="font-mono text-[11px] text-muted">{text.split("\n").filter((x) => x.trim()).length}</span>
      </div>
      {hint && <p className="mt-0.5 text-[12px] text-muted">{hint}</p>}
      <textarea
        rows={4}
        value={text}
        aria-label={label}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => onChange(text.split("\n").map((x) => x.trim()).filter(Boolean))}
        placeholder="One per line"
        className="mt-2.5 block w-full resize-y rounded-lg border border-line bg-surface px-3 py-2.5 text-[13.5px] leading-relaxed outline-none focus:border-brand/50"
      />
    </div>
  );
}

function AgentEditor({ agent, onDeleted, onDuplicated }: { agent: Agent; onDeleted: () => void; onDuplicated: (id: string) => void }) {
  const updateAgent = useStore((s) => s.updateAgent);
  const createAgent = useStore((s) => s.createAgent);
  const deleteAgent = useStore((s) => s.deleteAgent);
  const knowledge = useStore((s) => s.knowledge);
  const scenarios = useStore((s) => s.scenarios);
  const set = (patch: Partial<Agent>) => updateAgent(agent.id, patch);
  const [traits, setTraits] = useState(agent.traits.join(", "));
  const [tab, setTab] = useState<"personality" | "rules" | "knowledge">("personality");
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function applyPhoto(file?: File | null) {
    setPhotoError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) return setPhotoError("Please choose an image file (JPG, PNG, WebP).");
    if (file.size > 15 * 1024 * 1024) return setPhotoError("That image is over 15 MB. Please pick a smaller one.");
    try {
      set({ photo: await toAvatarDataUrl(file) });
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : "Could not use this image.");
    }
  }
  const usedIn = scenarios.filter((s) => s.cast.some((c) => c.agentId === agent.id));
  const linkedDocs = agent.knowledgeIds.filter((id) => knowledge.some((d) => d.id === id)).length;
  const tabs = [
    { id: "personality" as const, label: "Personality" },
    { id: "rules" as const, label: "Rules", count: agent.rules.length + agent.redLines.length },
    { id: "knowledge" as const, label: "Knowledge", count: linkedDocs },
  ];

  return (
    <Card className="overflow-hidden p-0">
      {/* Profile header */}
      <div className="relative px-6 pt-6 pb-5" style={{ background: `linear-gradient(160deg, color-mix(in srgb, ${agent.color} 22%, transparent), transparent 70%)` }}>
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
                className={cn("group relative block rounded-full", dragging && "ring-2 ring-brand ring-offset-2 ring-offset-surface")}
                style={{ boxShadow: `0 0 0 3px var(--surface), 0 0 0 5px color-mix(in srgb, ${agent.color} 70%, transparent), 0 14px 30px -10px ${agent.color}` }}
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
                <button onClick={() => fileRef.current?.click()} className="font-medium text-brand hover:underline">
                  {agent.photo ? "Change photo" : "Upload photo"}
                </button>
                {agent.photo && (
                  <button onClick={() => set({ photo: undefined })} className="text-muted hover:text-danger">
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
                onDuplicated(createAgent({ ...rest, name: `${agent.name} (copy)` }).id);
              }}
            >
              <Copy size={16} />
            </IconButton>
            <IconButton
              label="Delete agent"
              className="hover:text-danger"
              onClick={() => {
                if (confirm(`Delete ${agent.name}? They will be removed from every cast. This cannot be undone.`)) {
                  deleteAgent(agent.id);
                  onDeleted();
                }
              }}
            >
              <Trash2 size={16} />
            </IconButton>
          </div>
        </div>

        {photoError && <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger">{photoError}</p>}

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className={LABEL}>Colour{agent.photo && <span className="normal-case tracking-normal font-normal"> · used when there is no photo</span>}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => set({ color: c })}
                  aria-label={`Colour ${c}`}
                  aria-pressed={agent.color === c}
                  className={cn("h-6 w-6 rounded-full transition-transform hover:scale-110", agent.color === c && "ring-2 ring-ink ring-offset-2 ring-offset-surface")}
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
                  <span key={s.id} className="rounded-md bg-subtle px-2 py-0.5 text-[12px] text-ink-2">
                    {s.title}
                  </span>
                ))
              ) : (
                <span className="text-[12px] text-muted">No simulations yet</span>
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
            className={cn("relative flex items-center gap-1.5 py-3 text-[13px] font-medium", tab === x.id ? "text-ink" : "text-muted hover:text-ink")}
          >
            {x.label}
            {x.count !== undefined && <span className="rounded-full bg-subtle px-1.5 font-mono text-[10.5px] text-muted">{x.count}</span>}
            {tab === x.id && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full" style={{ background: agent.color }} />}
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
                onBlur={() => set({ traits: traits.split(",").map((x) => x.trim()).filter(Boolean) })}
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
                      style={{ color: agent.color, background: `color-mix(in srgb, ${agent.color} 14%, transparent)` }}
                    >
                      {tr}
                    </span>
                  ))}
                <span className="self-center text-[11.5px] text-muted">Separate with commas</span>
              </div>
            </div>
            <div>
              <label htmlFor="style" className={LABEL}>
                Speaking style
              </label>
              <Input id="style" value={agent.speakingStyle} onChange={(e) => set({ speakingStyle: e.target.value })} placeholder="Short sentences, uses first names…" className="mt-2" />
            </div>
          </div>
        )}

        {tab === "rules" && (
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <ListField label="Always" hint="Behaviour that holds in every simulation." value={agent.rules} onChange={(rules) => set({ rules })} accent="var(--ok)" />
              <ListField label="Never" hint="Red lines the AI must not cross." value={agent.redLines} onChange={(redLines) => set({ redLines })} accent="var(--danger)" />
            </div>
            <p className="flex items-start gap-2 rounded-xl border border-warn/25 bg-warn-soft px-4 py-3 text-[12.5px] text-warn">
              <ShieldAlert size={15} className="mt-0.5 shrink-0" />
              Characters are AI and say so honestly if a learner asks. They never give real medical or legal advice and always stay inside the scenario.
            </p>
          </div>
        )}

        {tab === "knowledge" && (
          <div>
            <p className="text-[13px] text-muted">This character answers from the documents switched on below. Only approved documents are used.</p>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {knowledge.map((k) => {
                const on = agent.knowledgeIds.includes(k.id);
                const color = KIND_COLOR[k.kind] ?? "var(--brand)";
                return (
                  <button
                    key={k.id}
                    role="switch"
                    aria-checked={on}
                    onClick={() => set({ knowledgeIds: on ? agent.knowledgeIds.filter((x) => x !== k.id) : [...agent.knowledgeIds, k.id] })}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3 text-left transition-all",
                      on ? "border-brand/50 bg-brand-soft/50" : "border-line hover:border-line-strong hover:bg-subtle/50",
                    )}
                  >
                    <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: color }} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[13px] leading-snug font-medium">{k.title}</span>
                      <span className="mt-0.5 flex items-center gap-2 text-[11.5px] text-muted">
                        {k.kind}
                        {!k.approved && <span className="font-medium text-warn">Not approved</span>}
                      </span>
                    </span>
                    <span className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-line-strong/70")}>
                      <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", on ? "left-[18px]" : "left-0.5")} />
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
        <a href="https://www.dicebear.com/styles/personas/" target="_blank" rel="noreferrer" className="underline">
          &ldquo;Personas&rdquo; by Draftbit
        </a>{" "}
        via DiceBear, CC BY 4.0. Upload a photo to replace one.
      </div>
    </Card>
  );
}
