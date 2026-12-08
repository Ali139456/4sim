"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  MessageSquareQuote,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { dropSentence, kpiDrops } from "@/lib/analytics";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { runFactory } from "@/lib/factory/versions";
import { HuntDebrief } from "@/components/factory/HuntDebrief";
import {
  answerPoints,
  competencyLevels,
  decisionPoints,
  effectWeight,
  gradeTone,
  openAnswers,
  passed,
  scoreRun,
  shownScore,
  verdictFor,
} from "@/lib/engine";
import {
  MIN_REASON,
  acceptAllAi,
  approvePatch,
  unmarkedAnswers,
} from "@/lib/review";
import { Modal } from "@/components/Modal";
import { KnowledgeCheck, NextSteps } from "@/components/debrief/Learning";
import { BehaviourCard, TraceView } from "@/components/debrief/TraceView";
import {
  AdvisorCard,
  CertificateLink,
  CorrectReply,
  ErrorTypesCard,
  PlayContext,
  TransferCard,
} from "@/components/debrief/Growth";
import { summativeAllowed } from "@/lib/calibration";
import { DIRECTOR_TAG } from "@/lib/director";
import { optionLetter } from "@/lib/optionOrder";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { assessAndSave, rescored } from "@/lib/assess";
import { isTestRun, pseudonyms, withResearchConsent } from "@/lib/roles";
import { logRuns } from "@/lib/audit";
import { KPI_KEYS } from "@/lib/types";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  KPI_COLOR,
  Textarea,
  cn,
} from "@/components/ui";
import type { AiMark, Grade, Rating, Run, Scenario } from "@/lib/types";
import { confirmDialog } from "@/components/Dialogs";
import { Markdown, MdInline } from "@/components/Markdown";
import { auditText } from "@/lib/auditText";

export default function DebriefPage({
  params,
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = use(params);
  const run = useStore((s) => s.runs.find((r) => r.id === runId));
  const allRuns = useStore((s) => s.runs);
  const consents = useStore((s) => s.consents);
  const knowledge = useStore((s) => s.knowledge);
  const scenario = useStore((s) =>
    s.scenarios.find((x) => x.id === run?.scenarioId),
  );
  const agents = useStore((s) => s.agents);
  const factoryVersions = useStore((s) => s.factoryVersions);
  const session = useStore((s) => s.session)!;
  const updateRun = useStore((s) => s.updateRun);
  const deleteRuns = useStore((s) => s.deleteRuns);
  const lang = useStore((s) => s.lang);
  const router = useRouter();
  const t = useT();
  const ops = useStore((s) => s.ops);
  const [reopening, setReopening] = useState(false);
  const [reopenReason, setReopenReason] = useState("");

  const staff = session.role === "educator" || session.role === "admin";
  const researcher = session.role === "researcher";
  // A learner may only open their own results (GDPR). Researchers see a pseudonymised view.
  const mine =
    run &&
    (run.learner === session.name || run.learner === `${session.name} (test)`);
  // Researchers only see learners who allowed research use (PRD G11).
  const researchRuns = researcher
    ? withResearchConsent(
        allRuns.filter((r) => r.status === "completed" && !isTestRun(r)),
        consents,
      )
    : [];
  const allowed =
    run &&
    (staff ||
      mine ||
      (researcher && researchRuns.some((r) => r.id === run.id)));

  // Log every time someone else opens a learner's result (PRD G09).
  useEffect(() => {
    if (run && allowed && !mine) logRuns([run], "viewed");
  }, [run?.id, allowed, mine]); // eslint-disable-line react-hooks/exhaustive-deps

  // Grade open answers with the AI assessor if that hasn't happened yet (older runs, or a closed tab).
  useEffect(() => {
    if (
      run &&
      allowed &&
      !researcher &&
      run.status === "completed" &&
      !run.assessment?.aiStatus
    )
      assessAndSave(run.id);
  }, [run, allowed, researcher]);

  if (run && !allowed)
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <Lock size={22} className="mx-auto text-muted" />
        <p className="mt-3 font-medium">
          {researcher
            ? t("Not available for research")
            : t("This result belongs to someone else.")}
        </p>
        <p className="mt-1 text-[13px] text-muted">
          {researcher
            ? t("This learner has not allowed research use of their results.")
            : t("You can only open your own results.")}
        </p>
        <Link href="/app/results" className="mt-3 inline-block text-brand">
          {t("Back to my results")}
        </Link>
      </div>
    );

  if (!run || !scenario)
    return (
      <div>
        <p className="text-muted">{t("This result was not found.")}</p>
        <Link href="/app/results" className="text-brand">
          {t("Back to results")}
        </Link>
      </div>
    );

  const { score, safetyGate, ungraded } = scoreRun(scenario, run);
  const drops = kpiDrops(scenario, run);
  const finalScore = shownScore(scenario, run);
  const verdict =
    run.assessment?.grade ??
    verdictFor(finalScore, safetyGate && !run.scoreChange);
  const released = run.review === "approved";
  const who = researcher ? pseudonyms(researchRuns)(run.learner) : run.learner;
  const decisions = run.events.filter((e) => e.kind === "decision");
  const answers = openAnswers(scenario, run);
  // Hazard hunts in this run (latest result per block) and the factory version the run played.
  const hunts = [
    ...new Map(
      run.events.flatMap((e) =>
        e.kind === "factory_hunt_done" ? [[e.blockId, { blockId: e.blockId, result: e.result }] as const] : [],
      ),
    ).values(),
  ];
  const huntFactory = hunts.length ? runFactory(run, scenario, factoryVersions) : undefined;
  /** Save trainer marks and keep the stored score in step with them. */
  const saveMarks = (patch: Partial<Run>) => {
    const next = rescored(scenario, { ...run, ...patch });
    updateRun(run.id, { ...patch, score: next.score });
    logRuns([run], "assessed");
  };
  const log = (action: string) => [
    ...(run.audit ?? []),
    { at: new Date().toISOString(), by: session.name, action },
  ];
  const conversations = run.events.filter(
    (e) => e.kind === "learner" && !e.blockId,
  ).length;
  const unmarked = unmarkedAnswers(scenario, run);
  // AI marks count only once the assessor is calibrated, where the site requires it (PRD AS06); two marks far apart need the trainer (E05).
  const aiSummative = summativeAllowed(ops);
  const acceptable = aiSummative
    ? unmarked.filter(
        (k) => run.assessment?.ai?.[k] && !run.assessment.ai[k].disagree,
      ).length
    : 0;
  const aiRunning = run.assessment?.aiStatus === "running";

  return (
    <div className="space-y-6">
      <Link
        href="/app/results"
        className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink"
      >
        <ArrowLeft size={15} /> {t("results")}
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="relative overflow-hidden p-7">
          <div className="relative">
            <span className="inline-flex items-center rounded-full border border-line bg-subtle px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              {t("debrief")}
            </span>
            <h1 className="mt-3 text-[28px] font-semibold leading-tight tracking-tight">
              {scenario.title}
            </h1>
            <div className="mt-2 flex flex-wrap gap-2 text-[12.5px] text-ink-2">
              <span className="rounded-md bg-subtle px-2 py-0.5">{who}</span>
              <span className="rounded-md bg-subtle px-2 py-0.5">
                {fmtDateTime(run.startedAt, lang)}
              </span>
              {scenario.category && (
                <span className="rounded-md bg-subtle px-2 py-0.5">
                  {scenario.category}
                </span>
              )}
            </div>

            <div className="mt-7">
              <div className="flex items-center gap-6">
                <ScoreRing value={finalScore} color={verdictColor(verdict)} />
                <div className="min-w-0">
                  <div className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">
                    {t("Overall result")}
                  </div>
                  <span
                    className="mt-1.5 inline-block rounded-full px-3 py-1 text-[14px] font-semibold"
                    style={{
                      color: verdictColor(verdict),
                      background: `color-mix(in srgb, ${verdictColor(verdict)} 14%, transparent)`,
                    }}
                  >
                    {t(verdict)}
                  </span>
                  {run.scoreChange && (
                    <div className="mt-2 text-[12px] text-muted">
                      {t("Calculated {n}, changed by trainer", {
                        n: run.scoreChange.from,
                      })}
                    </div>
                  )}
                  {ungraded > 0 && (
                    <div className="mt-2 text-[12px] text-warn">
                      {t.n(
                        ungraded,
                        "{n} written answer not scored yet",
                        "{n} written answers not scored yet",
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-3">
                {KPI_KEYS.map((k) => {
                  const d = run.kpis[k] - scenario.kpis[k];
                  return (
                    <div
                      key={k}
                      className="rounded-xl border border-line bg-subtle/60 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-[12px] text-muted">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ background: KPI_COLOR[k] }}
                          />
                          {t(k)}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-px font-mono text-[11px] font-semibold",
                            d > 0
                              ? "bg-ok-soft text-ok"
                              : d < 0
                                ? "bg-danger-soft text-danger"
                                : "bg-subtle text-muted",
                          )}
                        >
                          {d > 0 ? `+${d}` : d}
                        </span>
                      </div>
                      <div className="mt-1.5 font-mono text-[24px] leading-none font-semibold">
                        {run.kpis[k]}
                      </div>
                      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-line">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${run.kpis[k]}%`,
                            background: KPI_COLOR[k],
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              {drops.length > 0 && (
                <ul className="mt-4 space-y-1.5 text-[13px] text-ink-2">
                  {drops.map((d) => (
                    <li key={d.kpi} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                        style={{ background: KPI_COLOR[d.kpi] }}
                        aria-hidden
                      />
                      {dropSentence(d, t(d.kpi), t)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          {safetyGate && (
            <div className="mt-6 flex items-start gap-3 rounded-xl bg-danger-soft p-4 text-[13.5px] text-danger">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              {t(
                "A safety-critical rule was broken during this run. The score is capped at 45 regardless of the other KPIs.",
              )}
            </div>
          )}
        </Card>

        <Card className="h-fit p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck
              size={18}
              className={run.review === "approved" ? "text-ok" : "text-warn"}
            />
            <span className="font-semibold">
              {released
                ? t("Approved by trainer")
                : staff
                  ? t("Waiting for your review")
                  : researcher
                    ? t("Waiting for trainer review")
                    : t("Waiting for your trainer")}
            </span>
          </div>
          <p className="mt-2 text-[13px] text-muted">
            {scenario.nodes.length > 1
              ? t(
                  "AI voiced the characters and may have helped draft this scenario. Decisions are scored by fixed rules; written answers are checked by AI. A trainer confirms every result before it counts.",
                )
              : t(
                  "AI voiced the characters. Decisions are scored by fixed rules; written answers are checked by AI. A trainer confirms every result before it counts.",
                )}
          </p>
          {staff && run.assessment?.aiStatus === "running" && (
            <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-ai">
              <Sparkles size={13} /> {t("AI is checking the written answers…")}
            </p>
          )}
          {staff &&
            (run.assessment?.aiStatus === "failed" ||
              run.assessment?.aiStatus === "off") &&
            ungraded > 0 && (
              <button
                className="mt-2 text-[12.5px] text-brand hover:underline"
                onClick={() => {
                  updateRun(run.id, {
                    assessment: { ...run.assessment, aiStatus: undefined },
                  });
                  assessAndSave(run.id);
                }}
              >
                {run.assessment.aiStatus === "off"
                  ? t("AI check of written answers is off. Try again")
                  : t("AI check of written answers failed. Try again")}
              </button>
            )}
          {run.review === "approved" && run.approvedBy && (
            <p className="mt-2 text-[12.5px] text-ok">
              {run.approvedAt
                ? t("Approved by {name} on {date}", {
                    name: run.approvedBy,
                    date: fmtDate(run.approvedAt, lang),
                  })
                : t("Approved by {name}", { name: run.approvedBy })}
            </p>
          )}
          {run.scoreChange && (
            <div className="mt-3 rounded-lg bg-subtle p-3 text-[12.5px]">
              <div className="font-medium">
                {t("Score changed {from} → {to}", {
                  from: run.scoreChange.from,
                  to: run.scoreChange.to,
                })}
              </div>
              <div className="text-muted">
                “{run.scoreChange.reason}” · {run.scoreChange.by},{" "}
                {fmtDate(run.scoreChange.at, lang)}
              </div>
            </div>
          )}
          {run.trainerNote && !staff && released && (
            <div className="mt-3 rounded-lg border border-brand/30 bg-brand-soft p-3 text-[13px]">
              <div className="text-[11.5px] font-semibold text-brand">
                {t("Feedback from your trainer")}
              </div>
              <p className="mt-1 whitespace-pre-wrap">{run.trainerNote}</p>
            </div>
          )}
          {staff && (
            <AssessPanel
              key={run.id}
              run={run}
              ruleScore={score}
              safetyGate={safetyGate}
              by={session.name}
              locked={released}
              onSave={(patch) => {
                if (patch.scoreChange) {
                  updateRun(run.id, {
                    ...patch,
                    audit: log(
                      `score ${patch.scoreChange.from} → ${patch.scoreChange.to}: ${patch.scoreChange.reason}`,
                    ),
                  });
                  logRuns(
                    [run],
                    "override",
                    `Score ${patch.scoreChange.from} → ${patch.scoreChange.to}. Reason: ${patch.scoreChange.reason}`,
                  );
                } else {
                  updateRun(
                    run.id,
                    patch.score !== undefined
                      ? { ...patch, audit: log(`score ${patch.score}`) }
                      : patch,
                  );
                  logRuns([run], "assessed");
                }
              }}
            />
          )}
          {staff && !released && (
            <div className="mt-4 space-y-2">
              {unmarked.length > 0 && (
                <div
                  className="rounded-lg bg-warn-soft px-3 py-2 text-[12.5px] text-warn"
                  role="status"
                >
                  {aiRunning
                    ? `${t("AI is still checking the written answers.")} `
                    : ""}
                  {acceptable
                    ? t.n(
                        unmarked.length,
                        "Mark {n} written answer first, or accept the AI's marks.",
                        "Mark {n} written answers first, or accept the AI's marks.",
                      )
                    : t.n(
                        unmarked.length,
                        "Mark {n} written answer first.",
                        "Mark {n} written answers first.",
                      )}
                </div>
              )}
              {!aiSummative &&
                unmarked.some((k) => run.assessment?.ai?.[k]) && (
                  <div className="rounded-lg bg-subtle px-3 py-2 text-[12.5px] text-ink-2">
                    {t(
                      "The AI assessor is not calibrated yet (Quality → Calibration), so its marks are suggestions only. Mark the answers yourself.",
                    )}
                  </div>
                )}
              {acceptable > 0 && (
                <Button
                  className="w-full"
                  onClick={() => {
                    saveMarks({
                      assessment: acceptAllAi(scenario, run, session.name),
                    });
                    updateRun(run.id, {
                      audit: log(
                        `accepted ${acceptable} AI mark${acceptable === 1 ? "" : "s"}`,
                      ),
                    });
                  }}
                >
                  <Sparkles size={15} />{" "}
                  {t("Accept all AI marks ({n})", { n: acceptable })}
                </Button>
              )}
              <Button
                className="w-full"
                variant="primary"
                disabled={unmarked.length > 0}
                onClick={() => {
                  const patch = approvePatch(scenario, run, session.name);
                  updateRun(run.id, patch);
                  logRuns([run], "approved", `Score ${patch.score}`);
                }}
              >
                <CheckCircle2 size={16} /> {t("Approve and release to learner")}
              </Button>
            </div>
          )}
          <CertificateLink
            run={run}
            passed={passed(finalScore) && !(safetyGate && !run.scoreChange)}
          />
          {staff && released && (
            <Button className="mt-4 w-full" onClick={() => setReopening(true)}>
              {t("Reopen review")}
            </Button>
          )}
          <Modal
            open={reopening}
            title={t("Reopen this review?")}
            onClose={() => setReopening(false)}
            footer={
              <>
                <Button onClick={() => setReopening(false)}>
                  {t("Cancel")}
                </Button>
                <Button
                  variant="primary"
                  disabled={reopenReason.trim().length < MIN_REASON}
                  onClick={() => {
                    const reason = reopenReason.trim();
                    updateRun(run.id, {
                      review: "pending",
                      approvedBy: undefined,
                      approvedAt: undefined,
                      audit: log(`reopened: ${reason}`),
                    });
                    logRuns([run], "reopened", `Reason: ${reason}`);
                    setReopening(false);
                    setReopenReason("");
                  }}
                >
                  {t("Reopen")}
                </Button>
              </>
            }
          >
            <p className="text-[13.5px] text-ink-2">
              {t(
                "The learner stops seeing this result as approved until you approve it again. The reason is kept in the access log.",
              )}
            </p>
            <label
              htmlFor="reopen-reason"
              className="mt-3 block text-[13px] font-medium"
            >
              {t("Reason (at least {n} characters)", { n: MIN_REASON })}
            </label>
            <Textarea
              id="reopen-reason"
              rows={2}
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              className="mt-1"
            />
          </Modal>
          {!researcher && (
            <Link href={`/app/play/${scenario.id}`}>
              <Button className="mt-2 w-full">
                <RotateCcw size={15} /> {t("Play again")}
              </Button>
            </Link>
          )}
          {staff && (
            <Button
              variant="ghost"
              className="mt-2 w-full text-danger hover:bg-danger-soft"
              onClick={async () => {
                if (
                  await confirmDialog({
                    title: t("Delete this result?"),
                    message: t(
                      '"{title}" for {learner}. This cannot be undone.',
                      { title: scenario.title, learner: run.learner },
                    ),
                    tone: "danger",
                    confirmLabel: t("Delete"),
                  })
                ) {
                  router.replace("/app/results");
                  logRuns([run], "deleted");
                  deleteRuns([run.id]);
                }
              }}
            >
              <Trash2 size={15} /> {t("Delete result")}
            </Button>
          )}
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4">
            {[
              {
                label: t("Outcome"),
                value: run.outcome ? t(OUTCOME_LABEL[run.outcome]) : "–",
                tone:
                  run.outcome === "success"
                    ? "text-ok"
                    : run.outcome === "fail"
                      ? "text-danger"
                      : "text-warn",
              },
              { label: t("Decisions"), value: decisions.length, tone: "" },
              { label: t("Questions asked"), value: conversations, tone: "" },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-line bg-subtle/60 px-2 py-2.5 text-center"
              >
                <div
                  className={cn("text-[15px] font-semibold capitalize", s.tone)}
                >
                  {s.value}
                </div>
                <div className="mt-0.5 text-[11px] leading-tight text-muted">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
          {staff && (run.audit?.length ?? 0) > 0 && (
            <details className="mt-4 border-t border-line pt-3 text-[12px] text-muted">
              <summary className="cursor-pointer">
                {t("History ({n})", { n: run.audit!.length })}
              </summary>
              <ul className="mt-2 space-y-1">
                {run.audit!.map((a, k) => (
                  <li key={k}>
                    {fmtDateTime(a.at, lang)} · {a.by}: {auditText(t, a.action)}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Card>
      </div>

      <KnowledgeCheck run={run} scenario={scenario} />
      <CompetencyProfile run={run} scenario={scenario} />
      <NextSteps run={run} scenario={scenario} />

      <Card className="p-7">
        <h2 className="font-semibold">
          {staff || researcher ? t("Decisions") : t("Your decisions")}
        </h2>
        <div className="mt-2">
          <PlayContext run={run} />
        </div>
        <div className="mt-4 space-y-4">
          {decisions.map((e, i) => {
            if (e.kind !== "decision") return null;
            const block = scenario.nodes.find((n) => n.id === e.blockId);
            const opt = block?.data.options?.find((o) => o.id === e.optionId);
            // Scored like scoreRun: against the best option on the block (round 6 task 5).
            const points = decisionPoints(scenario, e.blockId, e.effects);
            const best = block?.data.options
              ?.slice()
              .sort(
                (a, b) => effectWeight(b.effects) - effectWeight(a.effects),
              )[0];
            return (
              <div
                key={i}
                className={cn(
                  "rounded-xl border p-4",
                  e.safetyCritical
                    ? "border-danger/40 bg-danger-soft/40"
                    : "border-line",
                )}
              >
                <div className="flex items-start justify-between gap-3 text-[12px] font-medium text-muted">
                  <MdInline text={block?.data.title} />
                  {points != null && (
                    <span
                      className={cn(
                        "shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[11px]",
                        points >= 85
                          ? "bg-ok-soft text-ok"
                          : points >= 50
                            ? "bg-warn-soft text-warn"
                            : "bg-danger-soft text-danger",
                      )}
                      title={t(
                        "Points for this decision: the best option on this step gets 100, the weakest 0.",
                      )}
                    >
                      {t("{points} / 100 points", { points })}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-start gap-2 font-medium">
                  {e.safetyCritical ? (
                    <AlertTriangle
                      size={16}
                      className="mt-0.5 shrink-0 text-danger"
                    />
                  ) : (
                    <CheckCircle2
                      size={16}
                      className="mt-0.5 shrink-0 text-ok"
                    />
                  )}
                  <span>
                    {optionLetter(block, run, e.optionId) && (
                      <span className="mr-1 font-mono text-muted">
                        {optionLetter(block, run, e.optionId)}.
                      </span>
                    )}
                    <MdInline text={e.label} />
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {KPI_KEYS.filter((k) => e.effects[k]).map((k) => (
                    <span
                      key={k}
                      className={cn(
                        "rounded-md px-1.5 py-0.5 font-mono text-[11px]",
                        (e.effects[k] ?? 0) > 0
                          ? "bg-ok-soft text-ok"
                          : "bg-danger-soft text-danger",
                      )}
                    >
                      {t(k)} {(e.effects[k] ?? 0) > 0 ? "+" : ""}
                      {e.effects[k]}
                    </span>
                  ))}
                </div>
                {opt?.feedback && (
                  <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">
                    <MdInline text={opt.feedback} />
                  </p>
                )}
                {best && best.id !== e.optionId && points !== 100 && (
                  <p className="mt-2 text-[12.5px] text-muted">
                    {t("Stronger option:")}{" "}
                    <MdInline className="text-ink-2" text={best.label} />
                  </p>
                )}
                <ItemComment
                  staff={staff}
                  locked={released}
                  released={released}
                  value={
                    run.assessment?.decisions?.[String(run.events.indexOf(e))]
                  }
                  onSave={(v) =>
                    updateRun(run.id, {
                      assessment: {
                        ...run.assessment,
                        decisions: {
                          ...run.assessment?.decisions,
                          [String(run.events.indexOf(e))]: v,
                        },
                      },
                    })
                  }
                />
              </div>
            );
          })}
          {decisions.length === 0 && (
            <p className="text-[13px] text-muted">
              {t("No decisions were made.")}
            </p>
          )}
        </div>
      </Card>

      {hunts.map((h) =>
        huntFactory ? (
          <HuntDebrief
            key={h.blockId}
            factory={huntFactory}
            title={scenario.nodes.find((n) => n.id === h.blockId)?.data.title}
            result={h.result}
            cast={scenario.cast.map((c) => {
              const a = agents.find((x) => x.id === c.agentId);
              return { id: c.agentId, name: a?.name ?? c.agentId, title: a?.title, color: a?.color ?? "#64748b" };
            })}
            staff={staff}
            locked={released}
            override={run.assessment?.hunts?.[h.blockId]}
            onOverride={(o) => {
              const rest = Object.fromEntries(
                Object.entries(run.assessment?.hunts ?? {}).filter(([k]) => k !== h.blockId),
              );
              saveMarks({
                assessment: {
                  ...run.assessment,
                  hunts: o ? { ...rest, [h.blockId]: { ...o, by: session.name, at: new Date().toISOString() } } : rest,
                },
                audit: log(o ? `hunt score set to ${o.score}: ${o.reason}` : "hunt score back to the rules"),
              });
            }}
          />
        ) : null,
      )}
      {answers.length > 0 && (
        <Card className="p-7">
          <h2 className="font-semibold">
            {staff
              ? t("Open answers to mark")
              : researcher
                ? t("Open answers")
                : t("Your answers")}
          </h2>
          <div className="mt-4 space-y-4">
            {answers.map(({ key, event: e, block }) => {
              const must = block?.data.mustMention ?? [];
              const hit = must.filter((m) =>
                e.text.toLowerCase().includes(m.toLowerCase()),
              );
              const ai = run.assessment?.ai?.[key];
              const points = answerPoints(run, key);
              const sp = agents.find((a) => a.id === block?.data.agentId);
              return (
                <div key={key} className="rounded-xl border border-line p-4">
                  <div className="flex items-center gap-2 text-[13px] text-muted">
                    <Avatar agent={sp} size={30} />
                    {sp && (
                      <span className="shrink-0 font-medium text-ink-2">
                        {sp.name}{" "}
                        <span className="font-normal text-muted">
                          · {sp.title}
                        </span>
                      </span>
                    )}
                    <MdInline className="min-w-0" text={block?.data.text} />
                  </div>
                  <p className="mt-2 flex gap-2 text-[14px]">
                    <MessageSquareQuote
                      size={16}
                      className="mt-0.5 shrink-0 text-muted"
                    />
                    {e.text}
                  </p>
                  {block?.data.rubric && (
                    <p className="mt-2 text-[12.5px] text-muted">
                      {t("A strong answer:")}{" "}
                      <MdInline text={block.data.rubric} />
                    </p>
                  )}
                  {must.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {must.map((m) => (
                        <Badge
                          key={m}
                          tone={hit.includes(m) ? "ok" : "neutral"}
                        >
                          {m}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {(staff || researcher) && ai && <AiMarkView mark={ai} />}
                  {!points && (
                    <p className="mt-2 text-[12.5px] font-medium text-warn">
                      {t("Not scored yet · trainer to grade")}
                    </p>
                  )}
                  {!staff &&
                    !researcher &&
                    points?.by === "ai" &&
                    !released && (
                      <p className="mt-2 text-[12.5px] text-muted">
                        {t(
                          "Checked by AI: {rating}. Your trainer will confirm it.",
                          {
                            rating: t(
                              RATINGS.find((r) => r.value === ai?.rating)
                                ?.label ?? "",
                            ),
                          },
                        )}
                      </p>
                    )}
                  {!researcher && (
                    <AnswerMark
                      staff={staff}
                      locked={released}
                      released={released}
                      value={run.assessment?.answers?.[key]}
                      ai={ai?.rating}
                      suggested={
                        ai?.rating ??
                        (must.length
                          ? hit.length === must.length
                            ? "met"
                            : hit.length
                              ? "partly"
                              : "not"
                          : undefined)
                      }
                      suggestedBy={ai ? t("AI") : t("keywords")}
                      onSave={(v) => {
                        const stamped = v.rating
                          ? {
                              ...v,
                              by: session.name,
                              at: new Date().toISOString(),
                            }
                          : v;
                        saveMarks({
                          assessment: {
                            ...run.assessment,
                            answers: {
                              ...run.assessment?.answers,
                              [key]: stamped,
                            },
                          },
                        });
                        if (
                          v.rating &&
                          ai &&
                          v.rating !== ai.rating &&
                          v.reason
                        )
                          logRuns(
                            [run],
                            "override",
                            `Answer "${block?.data.title ?? key}": AI ${ai.rating} → trainer ${v.rating}. Reason: ${v.reason}`,
                          );
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <AdvisorCard run={run} scenario={scenario} />
      <ErrorTypesCard run={run} scenario={scenario} />
      <TransferCard run={run} staff={staff} mine={!!mine} />

      <BehaviourCard
        run={run}
        scenario={scenario}
        agentName={(id) => agents.find((a) => a.id === id)?.name ?? "?"}
        docTitle={(id) => knowledge.find((d) => d.id === id)?.title ?? id}
      />

      {run.reflection?.length ? (
        <Card className="p-7">
          <h2 className="font-semibold">
            {staff || researcher ? t("Reflection") : t("Your reflection")}
          </h2>
          <div className="mt-3 space-y-3">
            {run.reflection.map((r, i) => (
              <div key={i}>
                <div className="text-[12.5px] font-medium text-muted">
                  <MdInline text={r.prompt} />
                </div>
                <p className="mt-0.5 whitespace-pre-wrap text-[14px]">
                  {r.text}
                </p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <Card className="p-7">
        <h2 className="font-semibold">{t("Full transcript")}</h2>
        <div className="mt-4 space-y-2.5 text-[13.5px]">
          {run.events.map((e, i) => {
            if (e.kind === "narration" && e.scene)
              return (
                <p key={i} className="border-l-2 border-brand pl-3 text-ink-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-brand">
                    {t("Scene")} ·{" "}
                  </span>
                  <span className="font-medium">{e.scene}</span>
                  {e.text && (
                    <span className="text-muted">
                      {" "}
                      — <MdInline text={e.text} />
                    </span>
                  )}
                </p>
              );
            if (e.kind === "narration")
              return (
                <Markdown key={i} text={e.text} className="text-muted italic" />
              );
            if (e.kind === "agent") {
              const a = agents.find((x) => x.id === e.agentId);
              return (
                <div key={i}>
                  <p>
                    <span className="font-semibold" style={{ color: a?.color }}>
                      {a?.name}:
                    </span>{" "}
                    <MdInline text={e.text} />{" "}
                    {e.ai && (
                      <span className="text-[11px] text-ai">({t("AI")})</span>
                    )}
                  </p>
                  {staff && e.trace && (
                    <TraceView
                      name={a?.name ?? t("the character")}
                      trace={e.trace}
                    />
                  )}
                  {staff && e.ai && (
                    <CorrectReply
                      run={run}
                      index={i}
                      agentId={e.agentId}
                      text={e.text}
                    />
                  )}
                </div>
              );
            }
            if (e.kind === "learner")
              return (
                <p key={i}>
                  <span className="font-semibold">
                    {staff || researcher ? t("Learner") : t("You")}
                    {e.blockId
                      ? ` (${t("answer")})`
                      : e.to
                        ? ` → ${agents.find((a) => a.id === e.to)?.name ?? ""}`
                        : ""}
                    :
                  </span>{" "}
                  {e.text}
                </p>
              );
            if (e.kind === "doc_open")
              return (
                <p key={i} className="text-[12px] text-muted">
                  {t("Opened “{title}”", { title: e.title ?? e.docId })}
                </p>
              );
            if (e.kind === "decision")
              return (
                <p key={i} className="font-medium text-brand">
                  → {e.by ? `${e.by}: ` : ""}
                  <MdInline text={e.label} />
                </p>
              );
            if (e.kind === "advice")
              return (
                <p key={i} className="text-[12.5px] text-ai">
                  🤖 {scenario.advisor?.name ?? t("AI Advisor")}: “
                  <MdInline text={e.label} />” (
                  {e.right
                    ? t("the advice was right")
                    : t("the advice was wrong")}
                  )
                </p>
              );
            if (e.kind === "adapt")
              return (
                <p key={i} className="text-[12px] text-muted">
                  {t("Coach support changed to: {mode}", {
                    mode: t(e.support),
                  })}
                </p>
              );
            if (e.kind === "hint")
              return (
                <p key={i} className="text-[12.5px] text-warn">
                  💡 {t("Coach · hint {n}", { n: e.level })}:{" "}
                  <MdInline text={e.text} />
                </p>
              );
            if (e.kind === "event")
              return (
                <p key={i} className="text-[12.5px] font-medium text-ink-2">
                  ⚡ {e.title}
                  {e.text ? (
                    <>
                      {" "}
                      — <MdInline text={e.text} />
                    </>
                  ) : null}
                </p>
              );
            if (e.kind === "intent")
              return (
                <p key={i} className="text-[12.5px] text-muted">
                  “{e.text}” → {e.confirmed ? t("matched") : t("not used")} (
                  {Math.round(e.confidence * 100)}%)
                </p>
              );
            if (e.kind === "system" && e.text.startsWith(DIRECTOR_TAG))
              return (
                <p key={i} className="text-[12px] text-muted">
                  {e.text.slice(DIRECTOR_TAG.length)}
                </p>
              );
            return null;
          })}
        </div>
      </Card>
    </div>
  );
}

const RATINGS: {
  value: Rating;
  label: string;
  tone: "ok" | "warn" | "danger";
}[] = [
  { value: "met", label: "Met", tone: "ok" },
  { value: "partly", label: "Partly met", tone: "warn" },
  { value: "not", label: "Not met", tone: "danger" },
];
const GRADES: Grade[] = [
  "Not yet competent",
  "Developing",
  "Competent",
  "Strong",
];
/** Stored outcome value → English label (translated at display). */
const OUTCOME_LABEL: Record<NonNullable<Run["outcome"]>, string> = {
  success: "Success",
  partial: "Partial",
  fail: "Fail",
};

function verdictColor(v: string) {
  return `var(--${gradeTone(v as Grade)})`;
}

/** Circular score gauge, 0–100. */
function ScoreRing({
  value,
  color,
  size = 132,
}: {
  value: number;
  color: string;
  size?: number;
}) {
  const t = useT();
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          style={{
            transition: "stroke-dashoffset 700ms ease",
            filter: `drop-shadow(0 0 6px color-mix(in srgb, ${color} 45%, transparent))`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-[40px] leading-none font-semibold">
          {value}
        </span>
        <span className="mt-1 text-[11px] text-muted">{t("of 100")}</span>
      </div>
    </div>
  );
}

/** Trainer comment under a decision; learners see it once the result is released. */
function ItemComment({
  staff,
  locked,
  released,
  value,
  onSave,
}: {
  staff: boolean;
  locked: boolean;
  released: boolean;
  value?: string;
  onSave: (v: string) => void;
}) {
  const t = useT();
  if (!staff) {
    if (!released || !value) return null;
    return (
      <p className="mt-3 rounded-lg border-l-2 border-brand bg-brand-soft/60 px-3 py-2 text-[13px]">
        <span className="font-semibold text-brand">{t("Trainer:")} </span>
        {value}
      </p>
    );
  }
  return (
    <Input
      defaultValue={value ?? ""}
      disabled={locked}
      onChange={(e) => onSave(e.target.value)}
      onBlur={(e) =>
        e.target.value.trim() !== (value ?? "") && onSave(e.target.value.trim())
      }
      placeholder={
        locked
          ? t("Reopen the review to change comments")
          : t("Add a comment for the learner…")
      }
      className="mt-3 h-9 text-[13px]"
    />
  );
}

/** Mark an open answer Met / Partly met / Not met, with a comment. Disagreeing with the AI needs a reason (T4). */
function AnswerMark({
  staff,
  locked,
  released,
  value,
  ai,
  suggested,
  suggestedBy,
  onSave,
}: {
  staff: boolean;
  locked: boolean;
  released: boolean;
  value?: {
    rating?: Rating;
    comment?: string;
    reason?: string;
    acceptedAi?: boolean;
  };
  ai?: Rating;
  suggested?: Rating;
  suggestedBy: string;
  onSave: (v: {
    rating?: Rating;
    comment?: string;
    reason?: string;
    acceptedAi?: boolean;
  }) => void;
}) {
  const t = useT();
  const [pending, setPending] = useState<Rating | null>(null);
  const [reason, setReason] = useState("");
  if (!staff) {
    if (!released || (!value?.rating && !value?.comment)) return null;
    const r = RATINGS.find((x) => x.value === value.rating);
    return (
      <div className="mt-3 rounded-lg border-l-2 border-brand bg-brand-soft/60 px-3 py-2 text-[13px]">
        <span className="font-semibold text-brand">{t("Trainer:")} </span>
        {r && <Badge tone={r.tone}>{t(r.label)}</Badge>} {value.comment}
      </div>
    );
  }
  function pick(r: Rating) {
    if (value?.rating === r)
      return onSave({
        ...value,
        rating: undefined,
        reason: undefined,
        acceptedAi: undefined,
      });
    if (ai && r !== ai) {
      // Overriding the AI: ask for a reason before the mark is saved.
      setPending(r);
      setReason(value?.reason ?? "");
      return;
    }
    setPending(null);
    onSave({
      ...value,
      rating: r,
      reason: undefined,
      acceptedAi: !!ai && r === ai,
    });
  }
  const shown = pending ?? value?.rating;
  return (
    <div className="mt-3 space-y-2 rounded-lg bg-subtle p-3">
      <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
        <span className="mr-1 font-medium text-ink-2">{t("Your mark:")}</span>
        {RATINGS.map((r) => (
          <button
            key={r.value}
            disabled={locked}
            aria-pressed={shown === r.value}
            onClick={() => pick(r.value)}
            className={cn(
              "h-7 rounded-md border px-2.5 font-medium",
              shown === r.value
                ? r.tone === "ok"
                  ? "border-ok bg-ok-soft text-ok"
                  : r.tone === "warn"
                    ? "border-warn bg-warn-soft text-warn"
                    : "border-danger bg-danger-soft text-danger"
                : "border-line bg-surface text-ink-2 hover:border-line-strong",
            )}
          >
            {t(r.label)}
          </button>
        ))}
        {!value?.rating && !pending && suggested && (
          <span className="text-muted">
            {t("suggested by {source}: {rating}", {
              source: suggestedBy,
              rating: t(
                RATINGS.find((r) => r.value === suggested)?.label ?? "",
              ),
            })}
          </span>
        )}
        {value?.acceptedAi && (
          <span className="text-muted">{t("AI mark accepted")}</span>
        )}
      </div>
      {pending && !locked && (
        <div className="space-y-1.5 rounded-lg border border-warn/40 bg-surface p-2.5">
          <label
            htmlFor="override-reason"
            className="block text-[12.5px] font-medium text-ink-2"
          >
            {t("You disagree with the AI ({rating}). Why?", {
              rating: t(RATINGS.find((r) => r.value === ai)?.label ?? ""),
            })}{" "}
            <span className="font-normal text-muted">
              {t("(at least {n} characters, kept in the access log)", {
                n: MIN_REASON,
              })}
            </span>
          </label>
          <Input
            id="override-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="h-9 text-[13px]"
            autoFocus
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="primary"
              disabled={reason.trim().length < MIN_REASON}
              onClick={() => {
                onSave({
                  ...value,
                  rating: pending,
                  reason: reason.trim(),
                  acceptedAi: false,
                });
                setPending(null);
              }}
            >
              {t("Save mark")}
            </Button>
            <Button size="sm" onClick={() => setPending(null)}>
              {t("Cancel")}
            </Button>
          </div>
        </div>
      )}
      {value?.reason && !pending && (
        <p className="text-[12px] text-muted">
          {t("Reason for differing from the AI: “{reason}”", {
            reason: value.reason,
          })}
        </p>
      )}
      <Input
        defaultValue={value?.comment ?? ""}
        disabled={locked}
        onChange={(e) => onSave({ ...value, comment: e.target.value })}
        placeholder={
          locked
            ? t("Reopen the review to change marks")
            : t("Comment on this answer…")
        }
        className="h-9 bg-surface text-[13px]"
        aria-label={t("Comment on this answer")}
      />
    </div>
  );
}

/** The AI assessor's suggestion for one answer, shown to staff. */
function AiMarkView({ mark }: { mark: AiMark }) {
  const t = useT();
  const r = RATINGS.find((x) => x.value === mark.rating);
  return (
    <div className="mt-3 rounded-lg border border-ai/25 bg-ai-soft/40 p-3 text-[12.5px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 font-semibold text-ai">
          <Sparkles size={12} /> {t("AI assessor")}
        </span>
        {r && <Badge tone={r.tone}>{t(r.label)}</Badge>}
        <span className="font-mono">{mark.score}/100</span>
        <span className="text-muted">
          {t("confidence {level}", { level: t(String(mark.confidence)) })}
        </span>
      </div>
      {mark.second != null && (
        <p
          className={cn(
            "mt-1.5 text-[12px]",
            mark.disagree ? "font-medium text-warn" : "text-muted",
          )}
        >
          {mark.disagree
            ? t(
                "Marked twice: {a} and {b}. The two marks differ by more than 20 points, so please mark this answer yourself.",
                { a: mark.score, b: mark.second },
              )
            : t("Marked twice: {a} and {b}.", {
                a: mark.score,
                b: mark.second,
              })}
        </p>
      )}
      {mark.evidence && (
        <p className="mt-1.5 italic text-ink-2">“{mark.evidence}”</p>
      )}
      <p className="mt-1 text-ink-2">{mark.rationale}</p>
      <p className="mt-1 text-[11.5px] text-muted">
        {t("A suggestion only. Your mark below replaces it.")}
      </p>
    </div>
  );
}

/** The trainer's overall grade: final score, grade, reason for any change, and feedback. */
function AssessPanel({
  run,
  ruleScore,
  safetyGate,
  by,
  locked,
  onSave,
}: {
  run: Run;
  ruleScore: number;
  safetyGate: boolean;
  by: string;
  locked: boolean;
  onSave: (patch: Partial<Run>) => void;
}) {
  const t = useT();
  const current = run.scoreChange?.to ?? ruleScore;
  const [score, setScore] = useState(String(current));
  const [reason, setReason] = useState(run.scoreChange?.reason ?? "");
  const [note, setNote] = useState(run.trainerNote ?? "");
  const [saved, setSaved] = useState<string | null>(null);
  // Follow the calculated score when marks change, unless the trainer is editing it.
  useEffect(() => {
    if (!run.scoreChange) setScore(String(ruleScore));
  }, [ruleScore, run.scoreChange]);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(null), 2000);
    return () => clearTimeout(timer);
  }, [saved]);

  const n = Math.round(Number(score));
  const valid = score.trim() !== "" && n >= 0 && n <= 100;
  const changed = valid && n !== ruleScore;
  const dirty =
    valid &&
    (n !== current ||
      (changed && reason.trim() !== (run.scoreChange?.reason ?? "")));

  function saveScore() {
    if (!valid) return;
    onSave(
      n === ruleScore
        ? { score: ruleScore, scoreChange: undefined }
        : {
            score: n,
            scoreChange: {
              from: ruleScore,
              to: n,
              reason: reason.trim(),
              by,
              at: new Date().toISOString(),
            },
          },
    );
    setSaved(t("Score saved"));
  }

  return (
    <div className="mt-5 space-y-4 border-t border-line pt-5">
      <div className="flex items-center justify-between">
        <span className="text-[14px] font-semibold">
          {t("Your assessment")}
        </span>
        {saved && (
          <span className="rounded-full bg-ok-soft px-2 py-0.5 text-[11.5px] font-medium text-ok">
            {saved}
          </span>
        )}
      </div>
      {locked && (
        <p className="flex items-center gap-1.5 rounded-lg bg-subtle px-2.5 py-2 text-[12px] text-muted">
          <Lock size={13} />{" "}
          {t("Released to the learner. Reopen the review to make changes.")}
        </p>
      )}
      <div className="rounded-xl border border-line bg-subtle/60 p-3.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="final-score"
            className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted"
          >
            {t("Final score")}
          </label>
          <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] text-muted">
            {t("calculated")}{" "}
            <span className="font-mono font-semibold text-ink-2">
              {ruleScore}
            </span>
          </span>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <Input
            id="final-score"
            type="number"
            min={0}
            max={100}
            value={score}
            disabled={locked}
            onChange={(e) => setScore(e.target.value)}
            className="h-11 w-[76px] text-center font-mono text-[20px] font-semibold"
          />
          <input
            type="range"
            min={0}
            max={100}
            value={valid ? n : ruleScore}
            disabled={locked}
            onChange={(e) => setScore(e.target.value)}
            aria-label={t("Final score slider")}
            className="h-1.5 flex-1 cursor-pointer accent-[var(--brand)] disabled:cursor-not-allowed"
          />
        </div>
      </div>
      {safetyGate && changed && n > 45 && (
        <p className="text-[12px] text-warn">
          {t(
            "A safety-critical rule was broken; raising the score above 45 overrides the safety cap.",
          )}
        </p>
      )}
      {changed && !locked && (
        <Input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t("Reason for changing the score (required)")}
          aria-label={t("Reason for changing the score")}
          className="h-9 text-[13px]"
        />
      )}
      {changed && !locked && reason.trim().length < MIN_REASON && (
        <p className="text-[12px] text-muted">
          {t(
            "A reason of at least {n} characters is needed; it goes into the access log.",
            { n: MIN_REASON },
          )}
        </p>
      )}
      {dirty && !locked && (
        <Button
          size="sm"
          variant="primary"
          disabled={changed && reason.trim().length < MIN_REASON}
          onClick={saveScore}
        >
          {t("Save score")}
        </Button>
      )}
      <div>
        <div
          id="grade-label"
          className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted"
        >
          {t("Grade")}
        </div>
        <div
          role="radiogroup"
          aria-labelledby="grade-label"
          className="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-4 rounded-xl border border-line bg-subtle/60 p-1"
        >
          {GRADES.map((g) => {
            const active =
              (run.assessment?.grade ??
                verdictFor(current, safetyGate && !run.scoreChange)) === g;
            return (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={locked}
                onClick={() => {
                  onSave({ assessment: { ...run.assessment, grade: g } });
                  setSaved(t("Grade saved"));
                }}
                className={cn(
                  "rounded-lg px-1.5 py-2 text-[11.5px] leading-tight font-medium transition-colors disabled:cursor-not-allowed",
                  active ? "bg-surface shadow-sm" : "text-muted hover:text-ink",
                )}
                style={active ? { color: verdictColor(g) } : undefined}
              >
                {t(g)}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <label
          htmlFor="trainer-note"
          className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted"
        >
          {t("Feedback for the learner")}
        </label>
        <Textarea
          id="trainer-note"
          rows={3}
          value={note}
          disabled={locked}
          onChange={(e) => {
            setNote(e.target.value);
            onSave({
              trainerNote: e.target.value.trim() ? e.target.value : undefined,
            });
          }}
          placeholder={t("What went well, what to practise next…")}
          className="mt-2 rounded-xl text-[13px]"
        />
      </div>
      <p className="flex items-start gap-1.5 text-[11.5px] leading-snug text-muted">
        <CheckCircle2 size={13} className="mt-px shrink-0 text-ok" />
        {t("Saves as you type. The learner sees it once you approve.")}
      </p>
    </div>
  );
}

/** Level reached per competency, from the marks on the open answers linked to it (PRD F08). */
function CompetencyProfile({
  run,
  scenario,
}: {
  run: Run;
  scenario: Scenario;
}) {
  const t = useT();
  const competencies = useStore((s) => s.competencies);
  const rows = competencyLevels(scenario, run, competencies);
  if (!rows.length) return null;
  return (
    <Card className="p-7">
      <h2 className="font-semibold">{t("Competencies")}</h2>
      <p className="mt-0.5 text-[12.5px] text-muted">
        {t("From the marks on the open answers linked to each competency.")}
      </p>
      <div className="mt-4 space-y-4">
        {rows.map(({ c, level, provisional, n, early }) => (
          <div key={c.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-[14px] font-medium">
                {c.name}{" "}
                <span className="text-[12px] font-normal text-muted">
                  · {t.n(n, "based on {n} answer", "based on {n} answers")}
                </span>
              </span>
              <span className="text-[12.5px]">
                {early ? (
                  <span className="font-semibold text-warn">
                    {t("Early indication")}
                  </span>
                ) : (
                  <span
                    className={cn(
                      "font-semibold",
                      level === c.levels.length - 1
                        ? "text-ok"
                        : level === 0
                          ? "text-danger"
                          : "text-ink",
                    )}
                  >
                    {c.levels[level].label}
                  </span>
                )}
                {provisional && (
                  <span className="text-muted">
                    {" "}
                    · {t("trainer to confirm")}
                  </span>
                )}
              </span>
            </div>
            <div className="mt-2 flex gap-1">
              {c.levels.map((l, i) => (
                <div
                  key={i}
                  className={cn(
                    "h-1.5 flex-1 rounded-full",
                    i <= level
                      ? level === 0
                        ? "bg-danger"
                        : "bg-brand"
                      : "bg-subtle",
                  )}
                  title={l.label}
                />
              ))}
            </div>
            <p className="mt-1.5 text-[12.5px] text-muted">
              {early
                ? t(
                    "Only one answer shows this so far; your trainer confirms the level.",
                  )
                : c.levels[level].descriptor}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
