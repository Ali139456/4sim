"use client";

import Link from "next/link";
import {
  Download,
  FlaskConical,
  Gauge,
  ShieldAlert,
  Target,
  Users,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { KPI_KEYS } from "@/lib/types";
import { gradingConfig } from "@/lib/engine";
import {
  downloadRunsCsv,
  isTestRun,
  pseudonyms,
  withResearchConsent,
} from "@/lib/roles";
import { logRuns } from "@/lib/audit";
import { ExportMenu } from "@/components/ExportMenu";
import { DecisionShares } from "@/components/DecisionShares";
import {
  MIN_GROUP,
  analyticsAccess,
  decisionShares,
  learnerCount,
} from "@/lib/analytics";
import { Badge, Button, Card, KPI_COLOR, Progress } from "@/components/ui";
import { CATEGORY_DOT } from "@/components/AppShell";
import { BarChart, StatCard, mean, pct, slot, today } from "./charts";

export function ResearcherHome() {
  const scenarios = useStore((s) => s.scenarios);
  const runs = useStore((s) => s.runs);
  const competencies = useStore((s) => s.competencies);
  const consents = useStore((s) => s.consents);
  const role = useStore((s) => s.session)?.role;
  const t = useT();

  // Only learners who allowed research use (PRD G11).
  const data = withResearchConsent(
    runs.filter((r) => r.status === "completed" && !isTestRun(r)),
    consents,
  ).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const who = pseudonyms(data);
  const participants = new Set(data.map((r) => r.learner)).size;
  const scores = data.map((r) => r.score ?? 0);
  const avg = mean(scores);
  const sd =
    scores.length > 1
      ? Math.sqrt(
          scores.reduce((a, v) => a + (v - avg) ** 2, 0) / (scores.length - 1),
        )
      : 0;
  const passed = scores.filter((v) => v >= gradingConfig().passMark).length;
  const gated = data.filter((r) => r.safetyGate).length;

  const bins = [
    { label: "0–39", lo: 0, hi: 40, color: "var(--danger)" },
    { label: "40–59", lo: 40, hi: 60, color: "var(--warn)" },
    { label: "60–69", lo: 60, hi: 70, color: "var(--kpi-morale)" },
    { label: "70–84", lo: 70, hi: 85, color: "var(--brand)" },
    { label: "85–100", lo: 85, hi: 101, color: "var(--ok)" },
  ].map((b) => ({
    label: b.label,
    color: b.color,
    value: scores.filter((v) => v >= b.lo && v < b.hi).length,
  }));

  const perScenario = scenarios
    .map((s) => {
      const rs = data.filter((r) => r.scenarioId === s.id);
      const sc = rs.map((r) => r.score ?? 0);
      return {
        s,
        n: rs.length,
        learners: learnerCount(rs),
        mean: Math.round(mean(sc)),
        pass: pct(
          sc.filter((v) => v >= gradingConfig().passMark).length,
          sc.length,
        ),
        gate: pct(rs.filter((r) => r.safetyGate).length, rs.length),
      };
    })
    .filter((x) => x.n > 0 || x.s.status === "published")
    .sort((a, b) => b.n - a.n);

  // Shares per decision block: % of runs choosing each option at that decision (T8).
  // Groups of fewer than MIN_GROUP learners are not shown to researchers (PRD G04); educators
  // and admins see them as a preview (round 5, task 9).
  const hidden = (learners: number) =>
    analyticsAccess(role, learners) === "hidden";
  const shares = decisionShares(data, scenarios).filter(
    (b) =>
      !hidden(learnerCount(data.filter((r) => r.scenarioId === b.scenarioId))),
  );
  const access = analyticsAccess(role, participants);
  const small = access === "hidden";
  const soFar = t.n(
    participants,
    "There is {n} learner so far.",
    "There are {n} learners so far.",
  );

  return (
    <div className="space-y-6">
      <div data-page-hero className="relative isolate flex flex-wrap items-end justify-between gap-4 overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 dark:from-violet-950/50 dark:via-zinc-900 dark:to-fuchsia-950/25 p-5 sm:p-7">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-60 [background-size:22px_22px] [mask-image:linear-gradient(to_left,black,transparent_70%)]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, rgb(139 92 246/0.18) 1px, transparent 0)" }}
        />
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[12.5px] font-medium shadow-sm ring-1 backdrop-blur dark:bg-zinc-900/70 text-violet-600 ring-violet-500/20 dark:text-violet-300">
            {today()} · {t("anonymised dataset")}
          </p>
          <h1 className="mt-3 text-[26px] font-semibold tracking-tight text-ink sm:text-[30px]">
            {t("Research analytics")}
          </h1>
          <p className="mt-1 max-w-2xl text-[14px] text-muted">
            {slot(
              t.n(
                participants,
                "{runs} from {n} participant.",
                "{runs} from {n} participants.",
              ),
              "{runs}",
              <span className="font-medium text-ok">
                {t.n(data.length, "{n} completed run", "{n} completed runs")}
              </span>,
            )}{" "}
            {t(
              "Names are replaced with codes (P-001 …) and educators' test runs are left out.",
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/results">
            <Button>{t("Open dataset")}</Button>
          </Link>
          <Button
            variant="primary"
            disabled={!data.length}
            onClick={() => (
              logRuns(data, "exported", "Research CSV export"),
              downloadRunsCsv(data, scenarios, who, competencies)
            )}
          >
            <Download size={15} /> {t("Export CSV")}
          </Button>
          <ExportMenu
            runs={data}
            scenarios={scenarios}
            opts={{ who, research: true }}
          />
        </div>
      </div>

      {small && (
        <Card className="flex items-center gap-3 p-4 text-[13.5px] text-ink-2">
          <ShieldAlert size={17} className="shrink-0 text-warn" />
          {t(
            "Results are shown for groups of at least {n} learners, so no one can be singled out.",
            { n: MIN_GROUP },
          )}{" "}
          {soFar}
        </Card>
      )}
      {access === "preview" && (
        <Card className="flex items-center gap-3 border-warn/40 bg-warn-soft p-4 text-[13.5px] text-ink-2">
          <ShieldAlert size={17} className="shrink-0 text-warn" />
          <span role="status">
            <b>
              {t(
                "Fewer than {n} learners: preview only, not for research use",
                {
                  n: MIN_GROUP,
                },
              )}
            </b>{" "}
            {soFar}
          </span>
        </Card>
      )}
      {!small && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label={t("Participants")}
              value={participants}
              icon={<Users size={14} />}
              delta={t.n(data.length, "{n} run", "{n} runs")}
              meta={t("pseudonymised")}
              bar={participants ? 100 : 0}
              color="var(--ai)"
            />
            <StatCard
              label={t("Mean score")}
              value={scores.length ? avg.toFixed(1) : "–"}
              icon={<Gauge size={14} />}
              delta={t("SD {n}", { n: sd.toFixed(1) })}
              meta={t("0–100 scale")}
              spark={scores}
              color="var(--brand)"
              tone="brand"
            />
            <StatCard
              label={t("Pass rate")}
              value={`${pct(passed, scores.length)}%`}
              icon={<Target size={14} />}
              delta={`${passed}/${scores.length}`}
              meta={t("score ≥ {n}", { n: gradingConfig().passMark })}
              bar={pct(passed, scores.length)}
            />
            <StatCard
              label={t("Safety-gate rate")}
              value={`${pct(gated, data.length)}%`}
              icon={<ShieldAlert size={14} />}
              delta={t.n(gated, "{n} run", "{n} runs")}
              meta={t("unsafe choice made")}
              tone={gated ? "danger" : "ok"}
              color="var(--danger)"
              bar={pct(gated, data.length)}
            />
          </div>

          {/* Research questionnaires (PRD R10-R14) */}
          {(() => {
            const both = data.filter((r) => r.surveys?.pre && r.surveys?.post);
            const gain = mean(
              both.map((r) => r.surveys!.post!.score - r.surveys!.pre!.score),
            );
            const sus = data.flatMap((r) =>
              r.surveys?.sus ? [r.surveys.sus.score] : [],
            );
            const tlx = data.flatMap((r) =>
              r.surveys?.tlx ? [r.surveys.tlx.raw] : [],
            );
            const mot = data.flatMap((r) =>
              r.surveys?.motivation ? [r.surveys.motivation.mean] : [],
            );
            const f = (v: number, n: number) => (n ? v.toFixed(1) : "–");
            return (
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard
                  label={t("Knowledge gain")}
                  value={
                    both.length
                      ? `${gain > 0 ? "+" : ""}${gain.toFixed(1)}`
                      : "–"
                  }
                  icon={<Target size={14} />}
                  delta={t.n(
                    both.length,
                    "{n} pre/post pair",
                    "{n} pre/post pairs",
                  )}
                  meta={t("post − pre, % correct")}
                  tone={gain >= 0 ? "ok" : "danger"}
                  color="var(--ok)"
                />
                <StatCard
                  label={t("Usability (SUS)")}
                  value={f(mean(sus), sus.length)}
                  icon={<Gauge size={14} />}
                  delta={t.n(sus.length, "{n} answer", "{n} answers")}
                  meta={t("0–100, 68 = average")}
                  bar={mean(sus)}
                  color="var(--brand)"
                />
                <StatCard
                  label={t("Workload (NASA-TLX)")}
                  value={f(mean(tlx), tlx.length)}
                  icon={<Gauge size={14} />}
                  delta={t.n(tlx.length, "{n} answer", "{n} answers")}
                  meta={t("raw TLX, 0–100")}
                  bar={mean(tlx)}
                  color="var(--warn)"
                />
                <StatCard
                  label={t("Motivation")}
                  value={f(mean(mot), mot.length)}
                  icon={<Users size={14} />}
                  delta={t.n(mot.length, "{n} answer", "{n} answers")}
                  meta={t("1–7 scale")}
                  bar={(mean(mot) / 7) * 100}
                  color="var(--ai)"
                />
              </div>
            );
          })()}

          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <Card className="p-5">
              <h3 className="text-[14px] font-semibold">
                {t("Score distribution")}
              </h3>
              <p className="text-[12.5px] text-muted">
                {t("Number of runs in each score band")}
              </p>
              <div className="mt-4">
                {data.length ? (
                  <BarChart bars={bins} />
                ) : (
                  <div className="flex h-[200px] items-center justify-center rounded-lg border border-dashed border-line text-[13px] text-muted">
                    {t("No runs yet.")}
                  </div>
                )}
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="text-[14px] font-semibold">
                {t("KPIs at the end of a run")}
              </h3>
              <p className="text-[12.5px] text-muted">
                {t("Mean final value, and change from the scenario start")}
              </p>
              <div className="mt-4 space-y-4">
                {KPI_KEYS.map((k) => {
                  const end = mean(data.map((r) => r.kpis[k]));
                  const start = mean(
                    data.map(
                      (r) =>
                        scenarios.find((s) => s.id === r.scenarioId)?.kpis[k] ??
                        r.kpis[k],
                    ),
                  );
                  const d = Math.round(end - start);
                  return (
                    <div key={k}>
                      <div className="flex items-center justify-between text-[13px]">
                        <span>{t(k)}</span>
                        <span className="flex items-center gap-2 font-mono text-[12px]">
                          {data.length > 0 && (
                            <span
                              className={
                                d > 0
                                  ? "text-ok"
                                  : d < 0
                                    ? "text-danger"
                                    : "text-muted"
                              }
                            >
                              {d > 0 ? `+${d}` : d}
                            </span>
                          )}
                          <span className="text-ink">
                            {data.length ? Math.round(end) : "–"}
                          </span>
                        </span>
                      </div>
                      <Progress
                        value={data.length ? end : 0}
                        color={KPI_COLOR[k]}
                        className="mt-1.5"
                      />
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          <div className="grid gap-4">
            <Card className="overflow-x-auto">
              <div className="px-5 pt-5">
                <h3 className="text-[14px] font-semibold">
                  {t("By simulation")}
                </h3>
                <p className="text-[12.5px] text-muted">
                  {t("Compare difficulty and safety across scenarios")}
                </p>
              </div>
              <table className="mt-3 w-full min-w-[560px] text-[13px]">
                <thead className="border-y border-line bg-subtle text-left text-[12px] text-muted">
                  <tr>
                    <th className="px-5 py-2 font-medium">{t("Simulation")}</th>
                    <th className="px-3 py-2 text-right font-medium">
                      {t("Runs")}
                    </th>
                    <th className="px-3 py-2 text-right font-medium">
                      {t("Mean")}
                    </th>
                    <th className="px-3 py-2 text-right font-medium">
                      {t("Pass")}
                    </th>
                    <th className="px-5 py-2 text-right font-medium">
                      {t("Safety gate")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {perScenario.map(
                    ({ s, n, learners, mean: m, pass, gate }) => (
                      <tr key={s.id}>
                        <td className="px-5 py-2.5">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ background: CATEGORY_DOT[s.category] }}
                            />
                            <span className="truncate font-medium">
                              {s.title}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono">
                          {n}
                        </td>
                        {n && hidden(learners) ? (
                          <td
                            colSpan={3}
                            className="px-5 py-2.5 text-right text-[12px] text-muted"
                          >
                            {t("Fewer than {n} learners: hidden", {
                              n: MIN_GROUP,
                            })}
                          </td>
                        ) : (
                          <>
                            <td className="px-3 py-2.5 text-right font-mono">
                              {n ? m : "–"}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono">
                              {n ? `${pass}%` : "–"}
                            </td>
                            <td className="px-5 py-2.5 text-right">
                              {n ? (
                                <Badge tone={gate ? "danger" : "ok"}>
                                  {gate}%
                                </Badge>
                              ) : (
                                <span className="font-mono text-muted">–</span>
                              )}
                            </td>
                          </>
                        )}
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </Card>
          </div>
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-semibold">
                  {t("Decisions, per decision point")}
                </h3>
                <p className="text-[12.5px] text-muted">
                  {t(
                    "For each decision: how many runs reached it and the share choosing each option.",
                  )}
                </p>
              </div>
              <FlaskConical size={16} className="text-ai" />
            </div>
            <div className="mt-4">
              <DecisionShares shares={shares} />
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
