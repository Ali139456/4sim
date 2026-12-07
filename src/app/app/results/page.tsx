"use client";

import { Pager, usePaged } from "@/components/Pager";
import Link from "next/link";
import { useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FilePen,
  Gauge,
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
  Badge,
  Button,
  Card,
  Empty,
  IconButton,
  IconTile,
  PageHeader,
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
      ? Math.round(list.reduce((a, r) => a + (scoreOf(r) ?? 0), 0) / list.length)
      : null;
  const gated = list.filter((r) => r.safetyGate).length;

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
        actions={
          learner ? (
            <>
              <Button onClick={downloadMyData}>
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
                  title={t(
                    "Runs whose written answers all have a mark: yours, or the AI's to accept.",
                  )}
                >
                  <CheckCircle2 size={15} />{" "}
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
      />

      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {[
          {
            label: t("Completed runs"),
            value: list.length,
            tone: "blue",
            icon: CheckCircle2,
          },
          {
            label: t("Average score"),
            value: avg ?? "–",
            sub: learner ? confirmedLabel(t, learnerStats) : "",
            tone: "teal",
            icon: Gauge,
          },
          {
            label: t("Safety gate triggered"),
            value: gated,
            tone: "rose",
            icon: ShieldAlert,
          },
        ].map((s) => (
          <Card key={s.label} className="flex items-center gap-4 p-5">
            <IconTile tone={s.tone} size={46}>
              <s.icon size={22} />
            </IconTile>
            <div>
              <div className="text-[13px] text-muted">{s.label}</div>
              <div className="font-mono text-[28px] font-semibold leading-tight">
                {s.value}
              </div>
              {s.sub && <div className="text-[11.5px] text-muted">{s.sub}</div>}
            </div>
          </Card>
        ))}
      </div>

      {!learner && (
        <div className="flex flex-wrap gap-1.5">
          {(staff
            ? (["all", "pending", "approved", "test"] as const)
            : (["all", "pending", "approved"] as const)
          ).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "h-8 rounded-full border px-3 text-[13px] capitalize",
                filter === f
                  ? "border-brand bg-brand-soft text-brand"
                  : "border-line bg-surface text-ink-2",
              )}
            >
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

      {list.length === 0 ? (
        <Empty
          icon={<BarChart3 size={28} />}
          title={t("No results yet")}
          text={t("Completed simulations appear here.")}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13.5px]">
            <thead className="bg-subtle text-left text-[12px] text-muted">
              <tr>
                <th className="px-5 py-2.5 font-medium">{t("Simulation")}</th>
                <th className="px-3 py-2.5 font-medium">
                  {researcher ? t("Participant") : t("Learner")}
                </th>
                <th className="px-3 py-2.5 font-medium">{t("Date")}</th>
                <th className="px-3 py-2.5 font-medium">{t("Outcome")}</th>
                <th className="px-3 py-2.5 text-right font-medium">
                  {t("Score")}
                </th>
                <th className="px-5 py-2.5 font-medium">{t("Review")}</th>
                {staff && (
                  <th className="px-5 py-2.5 text-right font-medium">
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
                return (
                  <tr
                    key={r.id}
                    className="border-t border-line hover:bg-subtle/50"
                  >
                    <td className="px-5 py-3">
                      {researcher ? (
                        <span className="font-medium">
                          {s?.title ?? t("Deleted simulation")}
                        </span>
                      ) : (
                        <Link
                          href={`/app/results/${r.id}`}
                          className="font-medium hover:text-brand"
                        >
                          {s?.title ?? t("Deleted simulation")}
                        </Link>
                      )}
                    </td>
                    <td className="px-3 py-3 text-ink-2">{who(r.learner)}</td>
                    <td className="px-3 py-3 text-muted">
                      {fmtDateTime(r.startedAt, lang)}
                    </td>
                    <td className="px-3 py-3">
                      <Badge
                        tone={
                          r.outcome === "success"
                            ? "ok"
                            : r.outcome === "fail"
                              ? "danger"
                              : "warn"
                        }
                      >
                        {r.outcome ? t(OUTCOME_LABEL[r.outcome]) : ""}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span className="font-mono font-semibold">{scoreOf(r)}</span>
                      <span className="block text-[11px] text-muted">
                        {t(r.assessment?.grade ?? v ?? "")}
                        {r.scoreChange ? ` · ${t("adjusted")}` : ""}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="flex flex-wrap items-center gap-1">
                        {r.review === "approved" ? (
                          <Badge tone="ok">{t("Approved")}</Badge>
                        ) : (
                          <Badge tone="warn">
                            {learner ? t("Awaiting trainer") : t("To review")}
                          </Badge>
                        )}
                        {isTestRun(r) && <Badge>{t("test")}</Badge>}
                      </span>
                    </td>
                    {staff && (
                      <td className="px-5 py-3">
                        <span className="flex items-center justify-end gap-1">
                          <Link
                            href={`/app/results/${r.id}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-[12.5px] font-medium text-ink-2 hover:border-line-strong hover:text-ink"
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
                                  title={
                                    unmarkedAnswers(s, r).length
                                      ? t(
                                          "Accepts the AI's marks for answers you haven't marked",
                                        )
                                      : undefined
                                  }
                                  onClick={() => {
                                    const p = approvePatch(s, r, session.name);
                                    updateRun(r.id, p);
                                    logRuns(
                                      [r],
                                      "approved",
                                      `Score ${p.score}`,
                                    );
                                  }}
                                >
                                  <CheckCircle2 size={13} /> {t("Approve")}
                                </Button>
                              ) : (
                                <span className="text-[11.5px] text-warn">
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
                            className="h-8 w-8 text-muted hover:bg-danger-soft hover:text-danger"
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
        </Card>
      )}
      <Pager {...paged} onPage={paged.setPage} />
    </div>
  );
}
