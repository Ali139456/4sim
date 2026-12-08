"use client";

import { Pager, usePaged } from "@/components/Pager";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FilePen,
  Gauge,
  Hourglass,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { scoreRun, shownScore, verdictFor } from "@/lib/engine";
import { approvePatch, canBulkApprove, unmarkedAnswers } from "@/lib/review";
import { fmtDateTime } from "@/lib/format";
import { KPI_KEYS, type Run } from "@/lib/types";
import {
  Button,
  Empty,
  IconButton,
  IconTile,
  PageHeader,
  TILE,
  cn,
} from "@/components/ui";
import {
  downloadRunsCsv,
  isTestRun,
  pseudonyms,
  withResearchConsent,
} from "@/lib/roles";
import { logRuns } from "@/lib/audit";
import { surveyColumns } from "@/lib/surveys";
import { downloadRunsXlsx } from "@/lib/exportXlsx";
import { ExportMenu } from "@/components/ExportMenu";
import { confirmDialog } from "@/components/Dialogs";
import { confirmedLabel, scoreSummary } from "@/lib/learnerStats";

/** Stored outcome value → English label (translated at display). */
const OUTCOME_LABEL: Record<"success" | "partial" | "fail", string> = {
  success: "Success",
  partial: "Partial",
  fail: "Fail",
};

export default function ResultsPage() {
  const session = useStore((s) => s.session)!;
  const runs = useStore((s) => s.runs);
  const consents = useStore((s) => s.consents);
  const scenarios = useStore((s) => s.scenarios);
  /** The same score the debrief shows (approved runs keep theirs; others follow the current rules). */
  const scoreOf = (r: Run) => {
    const sc = scenarios.find((x) => x.id === r.scenarioId);
    return sc && r.status === "completed" ? shownScore(sc, r) : r.score;
  };
  const competencies = useStore((s) => s.competencies);
  const agents = useStore((s) => s.agents);
  const t = useT();
  const updateRun = useStore((s) => s.updateRun);
  const deleteRuns = useStore((s) => s.deleteRuns);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "test">(
    "all",
  );
  const learner = session.role === "learner";
  const researcher = session.role === "researcher";
  const staff = session.role === "educator" || session.role === "admin";
  const testRuns = runs.filter((r) => r.status === "completed" && isTestRun(r));

  // Researchers only get learners who allowed research use (PRD G11).
  const researchRuns = withResearchConsent(
    runs.filter((r) => r.status === "completed" && !isTestRun(r)),
    consents,
  );
  const research = new Set(researchRuns.map((r) => r.id));
  const list = runs
    .filter((r) => r.status === "completed")
    .filter((r) => !learner || r.learner === session.name)
    .filter((r) => !researcher || (!isTestRun(r) && research.has(r.id)))
    .filter((r) =>
      filter === "all"
        ? true
        : filter === "test"
          ? isTestRun(r)
          : r.review === filter,
    );
  const paged = usePaged(list, 15, filter);

  // Researchers see pseudonymised learners, numbered the same way as on their dashboard.
  const codes = pseudonyms(
    researcher
      ? researchRuns
      : runs.filter((r) => r.status === "completed" && !isTestRun(r)),
  );
  const who = (name: string) => (researcher ? codes(name) : name);
  const lang = useStore((s) => s.lang);
  const pendingRuns = list.filter(
    (r) => r.review === "pending" && !isTestRun(r),
  );
  // Bulk approve only runs where every written answer has a mark (yours, or the AI's to accept) (T4).
  const bulkRuns = pendingRuns.filter((r) => {
    const s = scenarios.find((x) => x.id === r.scenarioId);
    return s && canBulkApprove(s, r);
  });

  async function approveAll() {
    if (
      !(await confirmDialog({
        title: t.n(
          bulkRuns.length,
          "Approve {n} result?",
          "Approve {n} results?",
        ),
        message: t(
          "The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.",
        ),
        tone: "ok",
        confirmLabel: t("Approve"),
      }))
    )
      return;
    for (const r of bulkRuns)
      updateRun(
        r.id,
        approvePatch(
          scenarios.find((x) => x.id === r.scenarioId)!,
          r,
          session.name,
          "bulk approved",
        ),
      );
    logRuns(bulkRuns, "approved", "Bulk approve, AI marks accepted");
  }

  function downloadMyData() {
    const mine = runs.filter((r) => r.learner === session.name);
    const blob = new Blob(
      [
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            learner: session.name,
            email: session.email,
            runs: mine,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `4sim-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function deleteMyData() {
    const mine = runs.filter(
      (r) =>
        r.learner === session.name || r.learner === `${session.name} (test)`,
    );
    if (!mine.length) return;
    if (
      !(await confirmDialog({
        title: t.n(
          mine.length,
          "Delete your {n} result?",
          "Delete all {n} of your results?",
        ),
        message: t(
          "Transcripts and trainer feedback are deleted too. This cannot be undone. Download your data first if you want a copy.",
        ),
        tone: "danger",
        confirmLabel: t("Delete"),
      }))
    )
      return;
    deleteRuns(mine.map((r) => r.id));
  }

  function exportCsv() {
    logRuns(list, "exported", "CSV export");
    if (researcher) return downloadRunsCsv(list, scenarios, who, competencies);
    const header = [
      "run_id",
      "learner",
      "scenario",
      "started",
      "finished",
      "outcome",
      "score",
      "safety_gate",
      "review",
      ...KPI_KEYS.map((k) => `end_${k}`),
      "decisions",
      ...Object.keys(surveyColumns({} as never)),
    ];
    const rows = list.map((r) => {
      const s = scenarios.find((x) => x.id === r.scenarioId);
      const decisions = r.events
        .filter((e) => e.kind === "decision")
        .map((e) => (e.kind === "decision" ? e.label : ""))
        .join(" | ");
      return [
        r.id,
        who(r.learner),
        s?.title ?? r.scenarioId,
        r.startedAt,
        r.finishedAt ?? "",
        r.outcome ?? "",
        scoreOf(r) ?? "",
        r.safetyGate ? 1 : 0,
        r.review,
        ...KPI_KEYS.map((k) => r.kpis[k]),
        decisions,
        ...Object.values(surveyColumns(r)),
      ];
    });
    const csv = [header, ...rows]
      .map((row) =>
        row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `4sim-results-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Learners see the average of the runs their trainer confirmed (round 5, task 5).
  const learnerStats = scoreSummary(list);
  const avg = learner
    ? learnerStats.average
    : list.length
      ? Math.round(
          list.reduce((a, r) => a + (scoreOf(r) ?? 0), 0) / list.length,
        )
      : null;
  const gated = list.filter((r) => r.safetyGate).length;
  const awaiting = learner
    ? list.filter((r) => r.review === "pending").length
    : pendingRuns.length;

  const heroStats = [
    {
      label: t("Completed runs"),
      value: list.length,
      icon: <CheckCircle2 />,
    },
    ...(researcher
      ? []
      : [
          {
            label: learner ? t("Awaiting trainer") : t("To review"),
            value: awaiting,
            icon: <Hourglass />,
          },
        ]),
    {
      label: t("Average score"),
      value: (
        <span className="flex flex-wrap items-baseline gap-x-2">
          {avg ?? "–"}
          {learner && (
            <span className="text-[11.5px] font-normal text-muted">
              {confirmedLabel(t, learnerStats)}
            </span>
          )}
        </span>
      ),
      icon: <Gauge />,
    },
    {
      label: t("Safety gate triggered"),
      value: gated,
      icon: <ShieldAlert />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        tone="blue"
        eyebrow={learner ? t("Your results") : t("Scoring")}
        icon={<BarChart3 size={24} />}
        title={learner ? t("myTraining") : t("results")}
        subtitle={
          researcher
            ? t(
                "Learners are pseudonymised. Exports use research IDs. Export for analysis.",
              )
            : learner
              ? t("Your trainer confirms every score and can add feedback.")
              : t(
                  "Scores wait for your review: check AI-marked answers, add feedback, then approve.",
                )
        }
        stats={heroStats}
        actions={
          learner ? (
            <>
              <Button
                onClick={downloadMyData}
                className="bg-white/80 backdrop-blur dark:bg-zinc-900/70"
              >
                <Download size={16} /> {t("Download my data")}
              </Button>
              <Button
                variant="ghost"
                className="text-danger hover:bg-danger-soft"
                onClick={deleteMyData}
                disabled={!runs.some((r) => r.learner === session.name)}
              >
                <Trash2 size={15} /> {t("Delete my data")}
              </Button>
            </>
          ) : (
            <>
              {staff && bulkRuns.length > 0 && (
                <Button
                  onClick={approveAll}
                  className="bg-white/80 backdrop-blur dark:bg-zinc-900/70"
                  title={t(
                    "Runs whose written answers all have a mark: yours, or the AI's to accept.",
                  )}
                >
                  <CheckCircle2 size={15} className="text-emerald-500" />{" "}
                  {t("Approve with AI marks ({n})", { n: bulkRuns.length })}
                </Button>
              )}
              {staff && testRuns.length > 0 && (
                <Button
                  variant="ghost"
                  className="text-danger hover:bg-danger-soft"
                  onClick={async () =>
                    (await confirmDialog({
                      title: t.n(
                        testRuns.length,
                        "Delete {n} play-test run?",
                        "Delete all {n} play-test runs?",
                      ),
                      message: t("Learner results are kept."),
                      tone: "danger",
                      confirmLabel: t("Delete"),
                    })) && deleteRuns(testRuns.map((r) => r.id))
                  }
                >
                  <Trash2 size={15} /> {t("Clear test runs")}
                </Button>
              )}
              <Button
                variant="ghost"
                onClick={exportCsv}
                disabled={!list.length}
              >
                <Download size={15} /> CSV
              </Button>
              <ExportMenu
                runs={list}
                scenarios={scenarios}
                opts={{ who, research: researcher }}
              />
              <Button
                variant="primary"
                className="shadow-md shadow-brand/25"
                disabled={!list.length}
                onClick={() => (
                  logRuns(list, "exported", "Excel export"),
                  downloadRunsXlsx(
                    list,
                    scenarios,
                    agents,
                    who,
                    `4sim-${researcher ? "research" : "results"}-${new Date().toISOString().slice(0, 10)}.xlsx`,
                    researcher,
                  )
                )}
              >
                <FileSpreadsheet size={16} /> {t("Download Excel")}
              </Button>
            </>
          )
        }
      >
        {!learner && (
          <div
            className="inline-flex max-w-full flex-wrap gap-1 rounded-2xl bg-white/70 p-1 shadow-sm ring-1 ring-line backdrop-blur dark:bg-zinc-900/60"
            data-results-filter
          >
            {(staff
              ? (["all", "pending", "approved", "test"] as const)
              : (["all", "pending", "approved"] as const)
            ).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium capitalize transition",
                  filter === f
                    ? "bg-brand text-white shadow-sm shadow-brand/30"
                    : "text-ink-2 hover:bg-subtle hover:text-ink",
                )}
              >
                {f !== "all" && (
                  <span
                    aria-hidden
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      filter === f
                        ? "bg-white"
                        : f === "pending"
                          ? "bg-amber-500"
                          : f === "approved"
                            ? "bg-emerald-500"
                            : "bg-slate-400",
                    )}
                  />
                )}
                {f === "pending"
                  ? staff
                    ? t("Needs my review {n}", { n: pendingRuns.length })
                    : t("Awaiting review")
                  : f === "test"
                    ? t("Test runs {n}", { n: testRuns.length })
                    : f === "all"
                      ? t("All")
                      : t("Approved")}
              </button>
            ))}
          </div>
        )}
      </PageHeader>

      {list.length === 0 ? (
        <Empty
          icon={
            <span
              className={cn(
                "inline-flex h-14 w-14 items-center justify-center rounded-2xl",
                TILE.blue,
              )}
            >
              <BarChart3 size={26} />
            </span>
          }
          title={t("No results yet")}
          text={t("Completed simulations appear here.")}
        />
      ) : (
        <section
          className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm"
          data-results-table
        >
          <div className="flex items-center gap-3 border-b border-line bg-subtle/40 px-5 py-3">
            <IconTile tone="blue" size={32}>
              <BarChart3 size={16} />
            </IconTile>
            <p className="text-[14px] font-semibold text-ink">
              {t.n(list.length, "{n} result", "{n} results")}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-[13.5px]">
              <thead className="bg-subtle/60 text-left text-[11.5px] font-semibold tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">
                    {t("Simulation")}
                  </th>
                  <th className="px-3 py-2.5 font-semibold">
                    {researcher ? t("Participant") : t("Learner")}
                  </th>
                  <th className="px-3 py-2.5 font-semibold">{t("Date")}</th>
                  <th className="px-3 py-2.5 font-semibold">{t("Outcome")}</th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    {t("Score")}
                  </th>
                  <th className="px-5 py-2.5 font-semibold">{t("Review")}</th>
                  {staff && (
                    <th className="px-5 py-2.5 text-right font-semibold">
                      {t("Actions")}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {paged.items.map((r) => {
                  const s = scenarios.find((x) => x.id === r.scenarioId);
                  const v = s
                    ? verdictFor(
                        scoreOf(r) ?? 0,
                        scoreRun(s, r).safetyGate && !r.scoreChange,
                      )
                    : null;
                  const score = scoreOf(r);
                  const name = who(r.learner);
                  return (
                    <tr
                      key={r.id}
                      data-run-row={r.id}
                      className="border-t border-line transition-colors hover:bg-brand/[0.035]"
                    >
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-2.5">
                          <span
                            aria-hidden
                            className={cn(
                              "hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:inline-flex",
                              TILE.blue,
                            )}
                          >
                            <BarChart3 size={15} />
                          </span>
                          {researcher ? (
                            <span className="font-medium text-ink">
                              {s?.title ?? t("Deleted simulation")}
                            </span>
                          ) : (
                            <Link
                              href={`/app/results/${r.id}`}
                              className="font-medium text-ink hover:text-brand"
                            >
                              {s?.title ?? t("Deleted simulation")}
                            </Link>
                          )}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-ink-2">
                        <span className="flex items-center gap-2">
                          <span
                            aria-hidden
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500/15 to-sky-500/15 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300"
                          >
                            {initials(name)}
                          </span>
                          <span className="truncate">{name}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-muted">
                        {fmtDateTime(r.startedAt, lang)}
                      </td>
                      <td className="px-3 py-3">
                        {r.outcome && (
                          <Pill tone={OUTCOME_TONE[r.outcome]}>
                            {t(OUTCOME_LABEL[r.outcome])}
                          </Pill>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <span className="inline-flex flex-col items-end gap-1">
                          <span
                            className={cn(
                              "inline-flex min-w-[2.75rem] justify-center rounded-lg px-2 py-0.5 font-mono text-[13.5px] font-semibold ring-1",
                              scoreTone(score),
                            )}
                          >
                            {score}
                          </span>
                          <span className="block text-[11px] text-muted">
                            {t(r.assessment?.grade ?? v ?? "")}
                            {r.scoreChange ? ` · ${t("adjusted")}` : ""}
                          </span>
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="flex flex-wrap items-center gap-1">
                          {r.review === "approved" ? (
                            <Pill tone="emerald">{t("Approved")}</Pill>
                          ) : (
                            <Pill tone="amber">
                              {learner ? t("Awaiting trainer") : t("To review")}
                            </Pill>
                          )}
                          {isTestRun(r) && (
                            <Pill tone="slate">{t("test")}</Pill>
                          )}
                        </span>
                      </td>
                      {staff && (
                        <td className="px-5 py-3">
                          <span className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/app/results/${r.id}`}
                              className={cn(
                                "inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-[12.5px] font-medium transition",
                                r.review === "pending"
                                  ? "bg-brand text-white shadow-sm shadow-brand/30 hover:opacity-90"
                                  : "border border-line text-ink-2 hover:border-brand/40 hover:text-brand",
                              )}
                            >
                              <FilePen size={13} />{" "}
                              {r.review === "pending" ? t("Assess") : t("Open")}
                            </Link>
                            {r.review === "pending" &&
                              s &&
                              (() => {
                                const left = unmarkedAnswers(s, r).filter(
                                  (k) => !r.assessment?.ai?.[k],
                                ).length;
                                return canBulkApprove(s, r) ? (
                                  <Button
                                    size="sm"
                                    className="rounded-xl"
                                    title={
                                      unmarkedAnswers(s, r).length
                                        ? t(
                                            "Accepts the AI's marks for answers you haven't marked",
                                          )
                                        : undefined
                                    }
                                    onClick={() => {
                                      const p = approvePatch(
                                        s,
                                        r,
                                        session.name,
                                      );
                                      updateRun(r.id, p);
                                      logRuns(
                                        [r],
                                        "approved",
                                        `Score ${p.score}`,
                                      );
                                    }}
                                  >
                                    <CheckCircle2
                                      size={13}
                                      className="text-emerald-500"
                                    />{" "}
                                    {t("Approve")}
                                  </Button>
                                ) : (
                                  <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[11.5px] text-warn">
                                    {left
                                      ? t.n(
                                          left,
                                          "Mark {n} answer first",
                                          "Mark {n} answers first",
                                        )
                                      : t("AI checking…")}
                                  </span>
                                );
                              })()}
                            <IconButton
                              label={t("Delete result")}
                              className="h-8 w-8 rounded-xl text-muted hover:bg-danger-soft hover:text-danger"
                              onClick={async () =>
                                (await confirmDialog({
                                  title: t("Delete this result?"),
                                  message: t(
                                    '"{title}" for {learner}. This cannot be undone.',
                                    {
                                      title: s?.title ?? t("simulation"),
                                      learner: r.learner,
                                    },
                                  ),
                                  tone: "danger",
                                  confirmLabel: t("Delete"),
                                })) &&
                                (logRuns([r], "deleted"), deleteRuns([r.id]))
                              }
                            >
                              <Trash2 size={15} />
                            </IconButton>
                          </span>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <Pager {...paged} onPage={paged.setPage} />
    </div>
  );
}

type PillTone = "emerald" | "amber" | "rose" | "slate";

const PILL: Record<PillTone, { box: string; dot: string }> = {
  emerald: {
    box: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800",
    dot: "bg-emerald-500",
  },
  amber: {
    box: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800",
    dot: "bg-amber-500",
  },
  rose: {
    box: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800",
    dot: "bg-rose-500",
  },
  slate: {
    box: "bg-subtle text-ink-2 ring-line",
    dot: "bg-slate-400",
  },
};

const OUTCOME_TONE: Record<"success" | "partial" | "fail", PillTone> = {
  success: "emerald",
  partial: "amber",
  fail: "rose",
};

/** Status pill with a coloured dot. */
function Pill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium ring-1",
        PILL[tone].box,
      )}
    >
      <span
        aria-hidden
        className={cn("h-1.5 w-1.5 rounded-full", PILL[tone].dot)}
      />
      {children}
    </span>
  );
}

function scoreTone(score: number | null | undefined) {
  if (score == null) return "bg-subtle text-muted ring-line";
  if (score >= 75)
    return "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800";
  if (score >= 50)
    return "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800";
  return "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800";
}

function initials(name: string) {
  return name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .map((p) => p[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
