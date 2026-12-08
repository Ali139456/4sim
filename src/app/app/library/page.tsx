"use client";

import Link from "next/link";
import { Suspense, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  LayoutGrid,
  Package,
  LibraryBig,
  Pencil,
  Play,
  Search,
  Sparkles,
  Tags,
  Trash2,
  Upload,
  Users,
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
      exportBundle(
        s,
        agents,
        knowledge,
        competencies,
        media,
        useStore.getState().factoryVersions,
      ),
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

  // Learners see each simulation once, in their language when a published translation exists (T14).
  const pool = useMemo(
    () =>
      staff
        ? scenarios
        : pickForLanguage(
            scenarios.filter((s) => s.status === "published"),
            lang,
          ),
    [scenarios, staff, lang],
  );
  const list = useMemo(
    () =>
      pool
        .filter((s) => cat === "All" || s.category === cat)
        .filter((s) => status === "all" || s.status === status)
        .filter((s) =>
          `${s.title} ${s.summary}`.toLowerCase().includes(q.toLowerCase()),
        ),
    [pool, cat, status, q],
  );
  const publishedCount = pool.filter((s) => s.status === "published").length;
  const stats = staff
    ? [
        {
          label: t("Simulations"),
          value: pool.length,
          icon: <LayoutGrid />,
        },
        {
          label: t("published"),
          value: publishedCount,
          icon: <CheckCircle2 />,
        },
        {
          label: t("Drafts"),
          value: pool.length - publishedCount,
          icon: <Pencil />,
        },
      ]
    : [
        {
          label: t("Simulations"),
          value: pool.length,
          icon: <LayoutGrid />,
        },
        {
          label: t("Categories"),
          value: new Set(pool.map((s) => s.category)).size,
          icon: <Tags />,
        },
      ];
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
        stats={stats}
      >
        <div className="flex flex-col gap-3 rounded-2xl bg-white/80 p-3 shadow-sm ring-1 ring-line backdrop-blur lg:flex-row lg:items-center dark:bg-zinc-900/60">
          <div className="relative w-full lg:max-w-xs">
            <Search
              size={16}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`${t("search")}…`}
              className="pl-9"
            />
          </div>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 lg:flex-wrap lg:overflow-visible">
            {CATS.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors",
                  cat === c
                    ? "border-brand/50 bg-brand-soft text-brand-strong"
                    : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink",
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
              className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px] text-ink-2 lg:ml-auto"
            >
              <option value="all">All statuses</option>
              <option value="published">{t("published")}</option>
              <option value="draft">{t("draft")}</option>
            </select>
          )}
        </div>
      </PageHeader>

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

      {list.length === 0 ? (
        staff && scenarios.length === 0 ? (
          <Empty
            icon={
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-500/12 text-teal-600 dark:text-teal-400">
                <LayoutGrid size={22} />
              </span>
            }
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
            icon={
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-500/12 text-teal-600 dark:text-teal-400">
                <LayoutGrid size={22} />
              </span>
            }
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
          <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {paged.items.map((s) => (
              <li
                key={s.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5"
              >
                <div className="relative h-44 overflow-hidden bg-gradient-to-br from-teal-50 via-white to-emerald-50 dark:from-teal-950/40 dark:via-zinc-900 dark:to-emerald-950/20">
                  <Cover
                    art={s.art}
                    image={s.image}
                    w={800}
                    className="absolute inset-0 h-full w-full transition duration-300 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/5 to-black/10" />
                  <div className="absolute inset-x-3 top-3 flex flex-wrap gap-1.5">
                    <Badge tone="overlay">{s.category}</Badge>
                    {staff && (
                      <Badge tone="overlay">
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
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
                        <span className="h-2 w-2 rounded-full bg-orange-400" />
                        {t("Needs native review")}
                      </Badge>
                    )}
                  </div>
                  <div className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[12px] font-medium text-white backdrop-blur">
                    <Clock size={12} aria-hidden /> {s.minutes} min · Level{" "}
                    {s.level}
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex-1">
                    <h3 className="text-[16.5px] leading-snug font-semibold tracking-tight text-ink">
                      {s.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">
                      {s.summary || "No summary yet."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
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
                    </div>
                    {s.cast.length === 0 ? (
                      <span className="text-[12px] text-muted">
                        No cast yet
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[12px] text-muted">
                        <Users size={13} aria-hidden /> {s.cast.length}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-1 gap-y-2 border-t border-line bg-subtle/40 px-4 py-3">
                  {staff && (
                    <span className="inline-flex items-center gap-0.5">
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
                    </span>
                  )}
                  <span className="ml-auto inline-flex items-center gap-1.5">
                    {staff && (
                      <Link href={`/app/builder/${s.id}`}>
                        <Button size="sm">
                          <Pencil size={14} /> {t("edit")}
                        </Button>
                      </Link>
                    )}
                    <Link href={`/app/play/${s.id}`}>
                      <Button
                        size="sm"
                        variant="primary"
                        className="shadow-sm shadow-brand/30"
                        disabled={s.nodes.length < 2}
                      >
                        <Play size={14} /> {t("play")}
                      </Button>
                    </Link>
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <Pager {...paged} onPage={paged.setPage} />
        </>
      )}

      {showNew && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          onClick={() => router.push("/app/library")}
        >
          <div
            className="animate-rise w-full max-w-xl rounded-3xl border border-line bg-surface p-6 shadow-2xl"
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
                className="rounded-2xl border border-ai/30 bg-ai-soft p-5 text-left transition hover:-translate-y-0.5 hover:border-ai hover:shadow-lg"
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
                className="rounded-2xl border border-line bg-subtle/40 p-5 text-left transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg"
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
