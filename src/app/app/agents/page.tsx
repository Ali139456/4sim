"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, Camera, Copy, ImageUp, Plus, Search, ShieldAlert, Trash2, Users, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import type { Agent } from "@/lib/types";
import { Avatar, Badge, Button, Card, Empty, Field, Input, PageHeader, Textarea, cn } from "@/components/ui";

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
                  <Avatar agent={a} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{a.name}</span>
                    <span className="block truncate text-[12px] text-muted">{a.title}</span>
                  </span>
                  <span className="text-[11px] text-muted">{used} {used === 1 ? "sim" : "sims"}</span>
                </button>
              );
            })}
          </div>
        </Card>
        {agent ? <AgentEditor key={agent.id} agent={agent} onDeleted={() => setSel(agents.find((a) => a.id !== agent.id)?.id ?? null)} onDuplicated={setSel} /> : <Empty icon={<Users size={28} />} title="No agent selected" />}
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

function AgentEditor({ agent, onDeleted, onDuplicated }: { agent: Agent; onDeleted: () => void; onDuplicated: (id: string) => void }) {
  const updateAgent = useStore((s) => s.updateAgent);
  const createAgent = useStore((s) => s.createAgent);
  const deleteAgent = useStore((s) => s.deleteAgent);
  const knowledge = useStore((s) => s.knowledge);
  const scenarios = useStore((s) => s.scenarios);
  const set = (patch: Partial<Agent>) => updateAgent(agent.id, patch);
  const [traits, setTraits] = useState(agent.traits.join(", "));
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

  return (
    <div className="space-y-5">
      <Card className="p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex shrink-0 flex-row items-center gap-3 sm:flex-col">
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
              className={cn("group relative rounded-full", dragging && "ring-2 ring-brand ring-offset-2 ring-offset-surface")}
            >
              <Avatar agent={agent} size={88} />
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
            <div className="flex flex-col gap-1 sm:items-center">
              <Button size="sm" onClick={() => fileRef.current?.click()}>
                <ImageUp size={13} /> {agent.photo ? "Change photo" : "Upload photo"}
              </Button>
              {agent.photo && (
                <button onClick={() => set({ photo: undefined })} className="flex items-center gap-1 text-[12px] text-muted hover:text-danger">
                  <X size={12} /> Remove
                </button>
              )}
            </div>
          </div>
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <Field label="Name">
              <Input value={agent.name} onChange={(e) => set({ name: e.target.value })} />
            </Field>
            <Field label="Job title">
              <Input value={agent.title} onChange={(e) => set({ title: e.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <span className="text-[13px] font-medium text-ink-2">Colour {agent.photo && <span className="font-normal text-muted">(used when there is no photo)</span>}</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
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
        {photoError && <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[12.5px] text-danger">{photoError}</p>}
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
            Characters are AI and say so honestly if a learner asks. They never give real medical or legal advice and always stay inside the scenario.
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

      <p className="text-[11.5px] text-muted">
        Default avatars:{" "}
        <a href="https://www.dicebear.com/styles/personas/" target="_blank" rel="noreferrer" className="underline">
          &ldquo;Personas&rdquo; by Draftbit
        </a>{" "}
        via DiceBear, CC BY 4.0. Upload a photo to replace one.
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          onClick={() => {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { id, createdAt, updatedAt, ...rest } = agent;
            onDuplicated(createAgent({ ...rest, name: `${agent.name} (copy)` }).id);
          }}
        >
          <Copy size={15} /> Duplicate agent
        </Button>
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
