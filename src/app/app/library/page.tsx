"use client";

import Link from "next/link";
import { Suspense, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Copy,
  Download,
  LayoutGrid,
  Package,
  LibraryBig,
  Pencil,
  Play,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import { needsNativeReview, pickForLanguage } from "@/lib/translateScenario";
import {
  BundleError,
  bundleFileName,
  exportBundle,
  parseBundle,
  planImport,
  type ImportPlan,
} from "@/lib/scenarioIo";
import { useStore } from "@/lib/store";
import { downloadScorm } from "@/lib/scorm";
import { useT } from "@/lib/i18n";
import type { Category, Scenario } from "@/lib/types";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Empty,
  IconButton,
  Input,
  PageHeader,
  cn,
} from "@/components/ui";
import { Cover } from "@/components/Cover";
import { plural } from "@/lib/format";
import { alertDialog, confirmDialog } from "@/components/Dialogs";
import { Pager, usePaged } from "@/components/Pager";

const CATS: (Category | "All")[] = [
  "All",
  "Safety",
  "Health",
  "Quality",
  "Lean",
  "Human factors",
  "Ergonomics",
];

export default function LibraryPage() {
  return (
    <Suspense>
      <Library />
    </Suspense>
  );
}

function Library() {
  const session = useStore((s) => s.session)!;
  const passMark = useStore((s) => s.grading.passMark);
  const scenarios = useStore((s) => s.scenarios);
  const agents = useStore((s) => s.agents);
  const createScenario = useStore((s) => s.createScenario);
  const duplicateScenario = useStore((s) => s.duplicateScenario);
  const deleteScenario = useStore((s) => s.deleteScenario);
  const knowledge = useStore((s) => s.knowledge);
  const competencies = useStore((s) => s.competencies);
  const media = useStore((s) => s.media);
  const importScenario = useStore((s) => s.importScenario);
  const logAccess = useStore((s) => s.logAccess);
  const fileRef = useRef<HTMLInputElement>(null);
  const [plan, setPlan] = useState<ImportPlan | null>(null);

  const exportOne = (s: Scenario) => {
    const body = JSON.stringify(
      exportBundle(s, agents, knowledge, competencies, media, useStore.getState().factoryVersions),
      null,
      2,
    );
    const url = URL.createObjectURL(
      new Blob([body], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = bundleFileName(s);
    a.click();
    URL.revokeObjectURL(url);
  };
  // Validates the file and plans the import; problems are shown in a dialog (round 5 task 12).
  const readImport = async (f: File) => {
    try {
      const b = parseBundle(await f.text());
      const st = useStore.getState();
      setPlan(
        planImport(b, {
          scenarios: st.scenarios,
          agents: st.agents,
          knowledge: st.knowledge,
          competencies: st.competencies,
          media: st.media,
          factories: st.factories,
          factoryVersions: st.factoryVersions,
        }),
      );
    } catch (e) {
      await alertDialog({
        title: t("Import failed"),
        message:
          e instanceof BundleError
            ? t(e.key, e.vars)
            : t("This file could not be read."),
        tone: "danger",
      });
    }
  };
  const confirmImport = () => {
    if (!plan) return;
    const s = importScenario(plan);
    logAccess({
      learner: "",
      by: session.name,
      role: session.role,
      action: "imported",
      detail: s.title,
    });
    setPlan(null);
    router.push(`/app/builder/${s.id}`);
  };
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const staff = session.role === "educator" || session.role === "admin";
  const lang = useStore((s) => s.lang);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [cat, setCat] = useState<Category | "All">("All");
  const [status, setStatus] = useState<"all" | "published" | "draft">("all");
  const showNew = staff && params.get("new") === "1";

  const list = useMemo(
    () =>
      // Learners see each simulation once, in their language when a published translation exists (T14).
      (staff
        ? scenarios
        : pickForLanguage(
            scenarios.filter((s) => s.status === "published"),
            lang,
          )
      )
        .filter((s) => cat === "All" || s.category === cat)
        .filter((s) => status === "all" || s.status === status)
        .filter((s) =>
          `${s.title} ${s.summary}`.toLowerCase().includes(q.toLowerCase()),
        ),
    [scenarios, staff, cat, status, q, lang],
  );
  const paged = usePaged(list, 6, `${cat}|${status}|${q}`);

  function startNew(withAi: boolean) {
    const s = createScenario();
    router.push(`/app/builder/${s.id}${withAi ? "?cobuild=1" : ""}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        tone="teal"
        eyebrow="Simulations"
        icon={<LibraryBig size={24} />}
        title={t("library")}
        subtitle={
          staff
            ? "All simulations. Drafts are only visible to educators."
            : "Pick a simulation to play."
        }
        actions={
          staff && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                aria-label="Scenario file to import"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void readImport(f);
                  e.target.value = "";
                }}
              />
              <Button onClick={() => fileRef.current?.click()}>
                <Upload size={15} /> {t("Import scenario")}
              </Button>
              <Button
                variant="ai"
                onClick={() => router.push("/app/library?new=1")}
              >
                <Sparkles size={16} /> {t("newSimulation")}
              </Button>
            </div>
          )
        }
      />

      <Modal
        open={!!plan}
        title="Import simulation"
        onClose={() => setPlan(null)}
        footer={
          <>
            <Button onClick={() => setPlan(null)}>Cancel</Button>
            <Button variant="primary" onClick={confirmImport}>
              Import as draft
            </Button>
          </>
        }
      >
        {plan && (
          <div className="space-y-3 text-[13.5px]">
            <p>
              <span className="font-semibold">{plan.scenario.title}</span> ·{" "}
              {plural(plan.scenario.nodes.length, "block")} ·{" "}
              {plural(plan.scenario.cast.length, "character")}
            </p>
            <ul className="list-disc space-y-0.5 pl-5 text-ink-2">
              <li>
                New: {plural(plan.agents.length, "character")},{" "}
                {plural(plan.knowledge.length, "document")},{" "}
                {plural(plan.competencies.length, "competency", "competencies")}
              </li>
              <li>
                It is added as a draft, so you can check it before learners see
                it. Nothing in this workspace is overwritten.
              </li>
            </ul>
            {plan.notes.length > 0 && (
              <ul className="space-y-1 rounded-lg bg-warn-soft px-3 py-2 text-[12.5px] text-warn">
                {plan.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search
            size={16}
            className="absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`${t("search")}…`}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATS.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn(
                "h-8 rounded-lg border px-3 text-[13px] transition-colors",
                cat === c
                  ? "border-brand bg-brand-soft text-brand"
                  : "border-line bg-surface text-ink-2 hover:border-line-strong",
              )}
            >
              {c}
            </button>
          ))}
        </div>
        {staff && (
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            className="ml-auto h-8 rounded-lg border border-line bg-surface px-2 text-[13px]"
          >
            <option value="all">All statuses</option>
            <option value="published">{t("published")}</option>
            <option value="draft">{t("draft")}</option>
          </select>
        )}
      </div>

      {list.length === 0 ? (
        staff && scenarios.length === 0 ? (
          <Empty
            icon={<LayoutGrid size={28} />}
            title="Create your first simulation"
            text="1. Describe a situation to the Co-Builder (or attach an SOP). 2. Check the characters, blocks and scoring. 3. Test it, then publish it to learners."
            action={
              <Button
                variant="ai"
                onClick={() => router.push("/app/library?new=1")}
              >
                Start with the Co-Builder
              </Button>
            }
          />
        ) : (
          <Empty
            icon={<LayoutGrid size={28} />}
            title={staff ? "No simulations match" : "No simulations yet"}
            text={
              staff
                ? "Try another filter or create a new simulation."
                : "Your trainer hasn't published a simulation yet. Check back soon."
            }
          />
        )
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {paged.items.map((s) => (
              <Card
                key={s.id}
                className="group flex flex-col overflow-hidden transition-shadow hover:shadow-lg hover:shadow-black/5"
              >
                <div className="relative h-40">
                  <Cover
                    art={s.art}
                    image={s.image}
                    w={800}
                    className="absolute inset-0 h-full w-full"
                  />
                  <div className="absolute inset-0 bg-black/15" />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <Badge tone="overlay">{s.category}</Badge>
                    {staff && (
                      <Badge tone="overlay">
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            s.status === "published"
                              ? "bg-emerald-400"
                              : "bg-amber-400",
                          )}
                        />
                        {s.status === "published" ? t("published") : t("draft")}
                      </Badge>
                    )}
                    {staff && needsNativeReview(s) && (
                      <Badge tone="overlay">
                        <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
                        {t("Needs native review")}
                      </Badge>
                    )}
                  </div>
                  <div className="absolute right-3 bottom-3 rounded-md bg-black/50 px-2 py-0.5 text-[12px] text-white backdrop-blur">
                    {s.minutes} min · Level {s.level}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-1 line-clamp-2 flex-1 text-[13px] text-muted">
                    {s.summary || "No summary yet."}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-3 border-t border-line pt-3">
                    <div className="flex shrink-0 items-center -space-x-1.5">
                      {s.cast.slice(0, 4).map((c) => (
                        <Avatar
                          key={c.agentId}
                          agent={agents.find((a) => a.id === c.agentId)}
                          size={30}
                          ring
                        />
                      ))}
                      {s.cast.length > 4 && (
                        <span className="relative flex h-[30px] w-[30px] items-center justify-center rounded-full bg-subtle text-[11px] font-semibold text-ink-2 ring-2 ring-surface">
                          +{s.cast.length - 4}
                        </span>
                      )}
                      {s.cast.length === 0 && (
                        <span className="text-[12px] text-muted">
                          No cast yet
                        </span>
                      )}
                    </div>
                    <div className="ml-auto flex shrink-0 items-center gap-1">
                      {staff && (
                        <>
                          <IconButton
                            label={t("Export scenario")}
                            onClick={() => exportOne(s)}
                          >
                            <Download size={15} />
                          </IconButton>
                          <IconButton
                            label="SCORM 1.2 package for an LMS"
                            onClick={() => downloadScorm(s, passMark)}
                          >
                            <Package size={15} />
                          </IconButton>
                          <IconButton
                            label="Duplicate"
                            onClick={() => duplicateScenario(s.id)}
                          >
                            <Copy size={15} />
                          </IconButton>
                          <IconButton
                            label="Delete"
                            onClick={async () =>
                              (await confirmDialog({
                                title: `Delete "${s.title}"?`,
                                message:
                                  "The simulation and its drafts are removed. Results already played are kept.",
                                tone: "danger",
                                confirmLabel: "Delete",
                              })) && deleteScenario(s.id)
                            }
                            className="hover:text-danger"
                          >
                            <Trash2 size={15} />
                          </IconButton>
                          <Link href={`/app/builder/${s.id}`}>
                            <Button size="sm">
                              <Pencil size={14} /> {t("edit")}
                            </Button>
                          </Link>
                        </>
                      )}
                      <Link href={`/app/play/${s.id}`}>
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={s.nodes.length < 2}
                        >
                          <Play size={14} /> {t("play")}
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
          <Pager {...paged} onPage={paged.setPage} />
        </>
      )}

      {showNew && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          onClick={() => router.push("/app/library")}
        >
          <div
            className="animate-rise w-full max-w-xl rounded-2xl bg-surface p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold">{t("newSimulation")}</h2>
                <p className="text-sm text-muted">How do you want to start?</p>
              </div>
              <IconButton
                label="Close"
                onClick={() => router.push("/app/library")}
              >
                <X size={18} />
              </IconButton>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button
                onClick={() => startNew(true)}
                className="rounded-xl border border-ai/30 bg-ai-soft p-5 text-left transition hover:border-ai"
              >
                <Sparkles className="text-ai" size={22} />
                <div className="mt-3 font-medium">With the Co-Builder</div>
                <p className="mt-1 text-[13px] text-muted">
                  Describe the situation or upload an SOP. The AI drafts
                  characters, blocks and links. You verify.
                </p>
              </button>
              <button
                onClick={() => startNew(false)}
                className="rounded-xl border border-line p-5 text-left transition hover:border-line-strong"
              >
                <LayoutGrid className="text-ink-2" size={22} />
                <div className="mt-3 font-medium">Blank canvas</div>
                <p className="mt-1 text-[13px] text-muted">
                  Start with an empty flow and add blocks by hand.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
