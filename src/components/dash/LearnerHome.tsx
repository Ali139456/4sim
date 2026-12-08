"use client";

import Link from "next/link";
import { gradingConfig, verdictFor } from "@/lib/engine";
import {
  ArrowRight,
  Award,
  CalendarClock,
  CheckCircle2,
  Clock,
  Gauge,
  Play,
  RotateCcw,
  ShieldAlert,
  Target,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import {
  STATE_LABEL,
  STATE_TONE,
  daysLeft,
  daysSince,
  dueReminders,
  myAssignments,
  retentionDue,
} from "@/lib/classes";
import { useState } from "react";
import { BellRing, Brain } from "lucide-react";
import { Modal } from "@/components/Modal";
import { RetentionTest } from "@/components/Surveys";
import { Avatar, Badge, Button, Card, Progress } from "@/components/ui";
import { Cover } from "@/components/Cover";
import { CATEGORY_DOT } from "@/components/AppShell";
import { ScoreChart, StatCard, greeting, pct, slot, today } from "./charts";
import { fmtDate } from "@/lib/format";
import { confirmedLabel, pendingLabel, scoreSummary } from "@/lib/learnerStats";
import { ProfileCard, RetentionRuns, SkillEstimates } from "./LearnerGrowth";

export function LearnerHome() {
  const session = useStore((s) => s.session)!;
  const scenarios = useStore((s) => s.scenarios);
  const agents = useStore((s) => s.agents);
  const runs = useStore((s) => s.runs);
  const classes = useStore((s) => s.classes);
  const t = useT();
  const assigned = myAssignments(classes, session, runs).filter((x) =>
    scenarios.some((s) => s.id === x.a.scenarioId),
  );
  const openAssigned = assigned.filter((x) => x.state !== "passed");
  const lang = useStore((s) => s.lang);
  const updateRun = useStore((s) => s.updateRun);
  const reminders = dueReminders(assigned);
  const retention = retentionDue(
    assigned,
    (id) => (scenarios.find((s) => s.id === id)?.testItems ?? []).length > 0,
  );
  const [retake, setRetake] = useState<(typeof retention)[number] | null>(null);

  /** Due-date label in the UI language. */
  function dueText(due?: string) {
    if (!due) return t("No due date");
    const days = daysLeft(due);
    const date = fmtDate(due, lang);
    if (days < 0) return t("Was due {date}", { date });
    if (days === 0) return t("Due today");
    if (days === 1) return t("Due tomorrow");
    return t.n(days, "Due {date} · {n} day", "Due {date} · {n} days", { date });
  }

  const published = scenarios.filter((s) => s.status === "published");
  const mine = runs
    .filter((r) => r.learner === session.name)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const done = mine.filter((r) => r.status === "completed");
  // Average and best count only runs the trainer confirmed (round 5, task 5).
  const summary = scoreSummary(done);
  const best = summary.best;
  const scores = done.map((r) => r.score ?? 0);
  const gates = done.filter((r) => r.safetyGate).length;
  const minutes = done.reduce(
    (a, r) => a + (scenarios.find((s) => s.id === r.scenarioId)?.minutes ?? 0),
    0,
  );
  const completedIds = new Set(done.map((r) => r.scenarioId));
  const finishedCount = published.filter((s) => completedIds.has(s.id)).length;

  const inProgress = [...mine]
    .reverse()
    .find(
      (r) =>
        r.status === "in_progress" &&
        published.some((s) => s.id === r.scenarioId),
    );
  const next = inProgress
    ? published.find((s) => s.id === inProgress.scenarioId)
    : (published.find((s) => s.id === openAssigned[0]?.a.scenarioId) ??
      published.find((s) => !completedIds.has(s.id)) ??
      published[0]);

  function statusOf(id: string) {
    const runsHere = done.filter((r) => r.scenarioId === id);
    if (runsHere.length) {
      const top = runsHere.reduce((a, r) =>
        (r.score ?? 0) > (a.score ?? 0) ? r : a,
      );
      return {
        label: t("Best {n}", { n: top.score ?? 0 }),
        tone:
          (top.score ?? 0) >= gradingConfig().passMark
            ? ("ok" as const)
            : ("warn" as const),
        run: top,
      };
    }
    if (mine.some((r) => r.scenarioId === id && r.status === "in_progress"))
      return { label: t("In progress"), tone: "brand" as const };
    return { label: t("Not started"), tone: "neutral" as const };
  }

  return (
    <div className="space-y-6">
      <div data-page-hero className="relative isolate flex flex-wrap items-end justify-between gap-4 overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-teal-50 via-white to-emerald-50 dark:from-teal-950/45 dark:via-zinc-900 dark:to-emerald-950/25 p-5 sm:p-7">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-60 [background-size:22px_22px] [mask-image:linear-gradient(to_left,black,transparent_70%)]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, rgb(20 184 166/0.2) 1px, transparent 0)" }}
        />
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[12.5px] font-medium shadow-sm ring-1 backdrop-blur dark:bg-zinc-900/70 text-teal-700 ring-teal-500/20 dark:text-teal-300">{today()}</p>
          <h1 className="mt-3 text-[26px] font-semibold tracking-tight text-ink sm:text-[30px]">
            {greeting(t, session.name.split(" ")[0])}
          </h1>
          <p className="mt-1 max-w-xl text-[14px] text-muted">
            {slot(
              t("You have finished {count} simulations."),
              "{count}",
              <span className="font-medium text-ok">
                {t("{done} of {total}", {
                  done: finishedCount,
                  total: published.length,
                })}
              </span>,
            )}{" "}
            {finishedCount < published.length
              ? t("Keep going — every run gets a full debrief.")
              : t("Try one again to beat your best score.")}
          </p>
        </div>
        <Link href="/app/results">
          <Button>
            <Award size={15} /> {t("myTraining")}
          </Button>
        </Link>
      </div>

      {reminders.length > 0 && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-warn/40 bg-warn-soft px-4 py-3 text-[13.5px]"
        >
          <BellRing size={17} className="mt-0.5 shrink-0 text-warn" />
          <div className="min-w-0">
            {reminders.map((x) => {
              const s = scenarios.find((y) => y.id === x.a.scenarioId);
              const d = daysLeft(x.a.due!);
              return (
                <div key={`${x.cls.id}-${x.a.id}`}>
                  <Link
                    href={`/app/play/${x.a.scenarioId}`}
                    className="font-medium hover:underline"
                  >
                    {s?.title}
                  </Link>{" "}
                  <span className={d < 0 ? "text-danger" : "text-ink-2"}>
                    ·{" "}
                    {d < 0
                      ? t("Overdue · {due}", { due: dueText(x.a.due) })
                      : dueText(x.a.due)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {retention.length > 0 && (
        <Card className="flex flex-wrap items-center gap-3 p-5">
          <Brain size={20} className="text-ai" />
          <div className="min-w-0 flex-1">
            <h3 className="text-[14px] font-semibold">
              {t("Quick memory check")}
            </h3>
            <p className="text-[12.5px] text-muted">
              {retention.length === 1
                ? t.n(
                    daysSince(retention[0].best?.finishedAt),
                    "It's been {n} day since “{title}”. Answer the same questions again to see what stuck.",
                    "It's been {n} days since “{title}”. Answer the same questions again to see what stuck.",
                    {
                      title:
                        scenarios.find(
                          (s) => s.id === retention[0].a.scenarioId,
                        )?.title ?? "",
                    },
                  )
                : t.n(
                    retention.length,
                    "{n} simulation is ready for a memory check.",
                    "{n} simulations are ready for a memory check.",
                  )}
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setRetake(retention[0])}
          >
            {t("Start the check")}
          </Button>
        </Card>
      )}
      <Modal
        open={!!retake}
        title={t("Memory check")}
        onClose={() => setRetake(null)}
        wide
      >
        {retake && (
          <RetentionTest
            items={
              scenarios.find((s) => s.id === retake.a.scenarioId)?.testItems ??
              []
            }
            seed={`${session.name}:${retake.best!.id}:retention`}
            onDone={(r) => {
              updateRun(retake.best!.id, {
                retention: {
                  ...r,
                  daysAfter: daysSince(retake.best!.finishedAt),
                },
              });
              setRetake(null);
            }}
          />
        )}
      </Modal>

      <RetentionRuns />

      {assigned.length > 0 && (
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-[14px] font-semibold">
                <CalendarClock size={15} /> {t("Assigned to you")}
              </h3>
              <p className="text-[12.5px] text-muted">
                {openAssigned.length
                  ? t("{n} to do", { n: openAssigned.length })
                  : t("All done")}{" "}
                ·{" "}
                {t("from {classes}", {
                  classes: [...new Set(assigned.map((x) => x.cls.name))].join(
                    ", ",
                  ),
                })}
              </p>
            </div>
          </div>
          <div className="mt-3 divide-y divide-line">
            {assigned.map((x) => {
              const s = scenarios.find((y) => y.id === x.a.scenarioId)!;
              const finished = x.state === "passed";
              return (
                <div
                  key={`${x.cls.id}-${x.a.id}`}
                  className="flex flex-wrap items-center gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-medium">
                      {s.title}
                    </div>
                    <div
                      className={`text-[12px] ${x.state === "overdue" ? "text-danger" : "text-muted"}`}
                    >
                      {dueText(x.a.due)}
                      {x.a.passScore !== undefined &&
                        ` · ${t("pass mark {n}", { n: x.a.passScore })}`}
                      {x.a.note && ` · ${x.a.note}`}
                    </div>
                  </div>
                  <Badge tone={STATE_TONE[x.state]}>
                    {t(STATE_LABEL[x.state])}
                    {x.best ? ` · ${x.best.score}` : ""}
                  </Badge>
                  <Link
                    href={
                      finished && x.best
                        ? `/app/results/${x.best.id}`
                        : `/app/play/${s.id}`
                    }
                  >
                    <Button size="sm" variant={finished ? "ghost" : "primary"}>
                      {finished
                        ? t("See result")
                        : x.state === "in_progress"
                          ? t("continue")
                          : x.state === "below"
                            ? t("Try again")
                            : t("Start")}
                    </Button>
                  </Link>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {next && (
        <Card className="overflow-hidden">
          <div className="grid md:grid-cols-[1.1fr_1fr]">
            <div className="relative min-h-[220px]">
              <Cover
                art={next.art}
                image={next.image}
                className="absolute inset-0 h-full w-full"
              />
              <div className="absolute inset-0 bg-black/30" />
              <span className="absolute top-4 left-4 rounded-md bg-black/50 px-2 py-0.5 font-mono text-[11.5px] text-white">
                {inProgress
                  ? t("Continue where you left off")
                  : completedIds.has(next.id)
                    ? t("Play again")
                    : t("Up next")}
              </span>
            </div>
            <div className="flex flex-col p-6">
              <div className="flex items-center gap-2 text-[12.5px] text-muted">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: CATEGORY_DOT[next.category] }}
                />
                {t(next.category)} · {t("{n} min", { n: next.minutes })} ·{" "}
                {t("Level {n}", { n: next.level })}
              </div>
              <h2 className="mt-2 text-[22px] font-semibold tracking-tight">
                {next.title}
              </h2>
              <p className="mt-1.5 flex-1 text-[14px] leading-relaxed text-muted">
                {next.summary}
              </p>
              <div className="mt-4 flex items-center -space-x-2">
                {next.cast.map((c) => (
                  <Avatar
                    key={c.agentId}
                    agent={agents.find((a) => a.id === c.agentId)}
                    size={30}
                    ring
                  />
                ))}
                <span className="pl-4 text-[12.5px] text-muted">
                  {t.n(
                    next.cast.length,
                    "You'll talk to {n} AI character",
                    "You'll talk to {n} AI characters",
                  )}
                </span>
              </div>
              <Link href={`/app/play/${next.id}`} className="mt-5">
                <Button variant="primary" size="lg" className="w-full">
                  {inProgress ? <RotateCcw size={16} /> : <Play size={16} />}
                  {inProgress ? t("Continue simulation") : t("startSimulation")}
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={t("Progress")}
          value={`${pct(finishedCount, published.length)}%`}
          icon={<Target size={14} />}
          delta={`${finishedCount}/${published.length}`}
          meta={t("simulations done")}
          bar={pct(finishedCount, published.length)}
        />
        <StatCard
          label={t("Average score")}
          value={summary.average ?? "–"}
          icon={<Gauge size={14} />}
          delta={confirmedLabel(t, summary) || t.n(0, "{n} run", "{n} runs")}
          meta={pendingLabel(t, summary)}
          spark={summary.scores}
          color="var(--brand)"
        />
        <StatCard
          label={t("Best score")}
          value={best ?? "–"}
          icon={<Award size={14} />}
          delta={
            best !== null
              ? t(verdictFor(best))
              : t("pass at {n}", { n: gradingConfig().passMark })
          }
          meta={t("your top confirmed run")}
          bar={best ?? 0}
        />
        <StatCard
          label={t("Safety gates")}
          value={gates}
          icon={<ShieldAlert size={14} />}
          delta={gates ? t("review these") : t("all safe")}
          meta={t("{n} min trained", { n: minutes })}
          tone={gates ? "danger" : "ok"}
          color={gates ? "var(--danger)" : "var(--ok)"}
          bar={done.length ? pct(done.length - gates, done.length) : 0}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
        <SkillEstimates />
        <ProfileCard />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-semibold">
                {t("Your simulations")}
              </h3>
              <p className="text-[12.5px] text-muted">
                {t("Everything your trainer has published")}
              </p>
            </div>
            <Link
              href="/app/library"
              className="text-[12.5px] font-medium text-brand hover:underline"
            >
              {t("Browse all")}
            </Link>
          </div>
          <div className="mt-3 divide-y divide-line">
            {published.map((s) => {
              const st = statusOf(s.id);
              return (
                <div key={s.id} className="flex items-center gap-3 py-3">
                  <Cover
                    art={s.art}
                    image={s.image}
                    w={200}
                    className="h-11 w-16 shrink-0 rounded-md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-medium">
                      {s.title}
                    </div>
                    <div className="flex items-center gap-1.5 text-[12px] text-muted">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: CATEGORY_DOT[s.category] }}
                      />
                      {t(s.category)} · {t("{n} min", { n: s.minutes })}
                    </div>
                  </div>
                  <Badge tone={st.tone}>{st.label}</Badge>
                  {st.run ? (
                    <Link href={`/app/results/${st.run.id}`}>
                      <Button size="sm">{t("debrief")}</Button>
                    </Link>
                  ) : null}
                  <Link href={`/app/play/${s.id}`}>
                    <Button size="sm" variant="primary">
                      <Play size={13} /> {t("play")}
                    </Button>
                  </Link>
                </div>
              );
            })}
            {published.length === 0 && (
              <p className="py-6 text-center text-[13px] text-muted">
                {t("Your trainer has not published anything yet.")}
              </p>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="text-[14px] font-semibold">{t("Score trend")}</h3>
            <p className="text-[12.5px] text-muted">
              {t("Each dot is one finished run")}
            </p>
            {done.length ? (
              <ScoreChart scores={scores.slice(-10)} height={150} />
            ) : (
              <div className="mt-3 flex h-[150px] items-center justify-center rounded-lg border border-dashed border-line text-[13px] text-muted">
                {t("Finish a simulation to see your trend.")}
              </div>
            )}
          </Card>
          <Card className="p-5">
            <h3 className="text-[14px] font-semibold">
              {t("Recent debriefs")}
            </h3>
            <div className="mt-2 space-y-1">
              {[...done]
                .reverse()
                .slice(0, 4)
                .map((r) => {
                  const s = scenarios.find((x) => x.id === r.scenarioId);
                  return (
                    <Link
                      key={r.id}
                      href={`/app/results/${r.id}`}
                      className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-subtle"
                    >
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full ${r.safetyGate ? "bg-danger-soft text-danger" : "bg-ok-soft text-ok"}`}
                      >
                        {r.safetyGate ? (
                          <ShieldAlert size={14} />
                        ) : (
                          <CheckCircle2 size={14} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium">
                          {s?.title ?? t("Deleted simulation")}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11.5px] text-muted">
                          <Clock size={11} /> {fmtDate(r.startedAt)}
                          {" · "}
                          {r.review === "pending"
                            ? t("provisional")
                            : t("approved")}
                        </div>
                      </div>
                      <span className="font-mono text-[13px] font-semibold">
                        {r.score}
                      </span>
                      <ArrowRight size={13} className="text-muted" />
                    </Link>
                  );
                })}
              {done.length === 0 && (
                <p className="rounded-lg bg-subtle px-4 py-5 text-center text-[13px] text-muted">
                  {t("No debriefs yet.")}
                </p>
              )}
            </div>
            {done.length > 0 && (
              <Progress
                value={pct(
                  done.filter((r) => r.review === "approved").length,
                  done.length,
                )}
                className="mt-3"
                color="var(--ok)"
              />
            )}
            {done.length > 0 && (
              <p className="mt-1.5 text-[11.5px] text-muted">
                {t("{done} of {total} approved by your trainer", {
                  done: done.filter((r) => r.review === "approved").length,
                  total: done.length,
                })}
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
