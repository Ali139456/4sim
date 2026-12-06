"use client";

import Link from "next/link";
import { gradingConfig, verdictFor } from "@/lib/engine";
import { ArrowRight, Award, CalendarClock, CheckCircle2, Clock, Gauge, Play, RotateCcw, ShieldAlert, Target } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { STATE_LABEL, STATE_TONE, daysLeft, daysSince, dueLabel, dueReminders, myAssignments, retentionDue } from "@/lib/classes";
import { useState } from "react";
import { BellRing, Brain } from "lucide-react";
import { Modal } from "@/components/Modal";
import { RetentionTest } from "@/components/Surveys";
import { Avatar, Badge, Button, Card, Progress } from "@/components/ui";
import { Cover } from "@/components/Cover";
import { CATEGORY_DOT } from "@/components/AppShell";
import { ScoreChart, StatCard, greeting, mean, pct, today } from "./charts";

export function LearnerHome() {
  const session = useStore((s) => s.session)!;
  const scenarios = useStore((s) => s.scenarios);
  const agents = useStore((s) => s.agents);
  const runs = useStore((s) => s.runs);
  const classes = useStore((s) => s.classes);
  const t = useT();
  const assigned = myAssignments(classes, session, runs).filter((x) => scenarios.some((s) => s.id === x.a.scenarioId));
  const openAssigned = assigned.filter((x) => x.state !== "passed");
  const lang = useStore((s) => s.lang);
  const updateRun = useStore((s) => s.updateRun);
  const reminders = dueReminders(assigned);
  const retention = retentionDue(assigned, (id) => (scenarios.find((s) => s.id === id)?.testItems ?? []).length > 0);
  const [retake, setRetake] = useState<(typeof retention)[number] | null>(null);

  const published = scenarios.filter((s) => s.status === "published");
  const mine = runs.filter((r) => r.learner === session.name).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const done = mine.filter((r) => r.status === "completed");
  const scores = done.map((r) => r.score ?? 0);
  const best = scores.length ? Math.max(...scores) : null;
  const gates = done.filter((r) => r.safetyGate).length;
  const minutes = done.reduce((a, r) => a + (scenarios.find((s) => s.id === r.scenarioId)?.minutes ?? 0), 0);
  const completedIds = new Set(done.map((r) => r.scenarioId));
  const finishedCount = published.filter((s) => completedIds.has(s.id)).length;

  const inProgress = [...mine].reverse().find((r) => r.status === "in_progress" && published.some((s) => s.id === r.scenarioId));
  const next = inProgress
    ? published.find((s) => s.id === inProgress.scenarioId)
    : (published.find((s) => s.id === openAssigned[0]?.a.scenarioId) ?? published.find((s) => !completedIds.has(s.id)) ?? published[0]);

  function statusOf(id: string) {
    const runsHere = done.filter((r) => r.scenarioId === id);
    if (runsHere.length) {
      const top = runsHere.reduce((a, r) => ((r.score ?? 0) > (a.score ?? 0) ? r : a));
      return { label: `Best ${top.score}`, tone: (top.score ?? 0) >= gradingConfig().passMark ? ("ok" as const) : ("warn" as const), run: top };
    }
    if (mine.some((r) => r.scenarioId === id && r.status === "in_progress")) return { label: "In progress", tone: "brand" as const };
    return { label: "Not started", tone: "neutral" as const };
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[12px] text-muted">{today()}</p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight sm:text-[28px]">
            {greeting()}, {session.name.split(" ")[0]}
          </h1>
          <p className="mt-1 max-w-xl text-[14px] text-muted">
            You have finished <span className="font-medium text-ok">{finishedCount} of {published.length}</span> simulations.
            {finishedCount < published.length ? " Keep going — every run gets a full debrief." : " Try one again to beat your best score."}
          </p>
        </div>
        <Link href="/app/results">
          <Button>
            <Award size={15} /> {t("myTraining")}
          </Button>
        </Link>
      </div>

      {reminders.length > 0 && (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-warn/40 bg-warn-soft px-4 py-3 text-[13.5px]">
          <BellRing size={17} className="mt-0.5 shrink-0 text-warn" />
          <div className="min-w-0">
            {reminders.map((x) => {
              const s = scenarios.find((y) => y.id === x.a.scenarioId);
              const d = daysLeft(x.a.due!);
              return (
                <div key={`${x.cls.id}-${x.a.id}`}>
                  <Link href={`/app/play/${x.a.scenarioId}`} className="font-medium hover:underline">
                    {s?.title}
                  </Link>{" "}
                  <span className={d < 0 ? "text-danger" : "text-ink-2"}>{d < 0 ? `is overdue (${dueLabel(x.a.due, lang).toLowerCase()})` : `is ${dueLabel(x.a.due, lang).toLowerCase()}`}</span>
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
            <h3 className="text-[14px] font-semibold">Quick memory check</h3>
            <p className="text-[12.5px] text-muted">
              {retention.length === 1
                ? `It's been ${daysSince(retention[0].best?.finishedAt)} days since "${scenarios.find((s) => s.id === retention[0].a.scenarioId)?.title}". Answer the same questions again to see what stuck.`
                : `${retention.length} simulations are ready for a memory check.`}
            </p>
          </div>
          <Button variant="primary" size="sm" onClick={() => setRetake(retention[0])}>
            Start the check
          </Button>
        </Card>
      )}
      <Modal open={!!retake} title="Memory check" onClose={() => setRetake(null)} wide>
        {retake && (
          <RetentionTest
            items={scenarios.find((s) => s.id === retake.a.scenarioId)?.testItems ?? []}
            seed={`${session.name}:${retake.best!.id}:retention`}
            onDone={(r) => {
              updateRun(retake.best!.id, { retention: { ...r, daysAfter: daysSince(retake.best!.finishedAt) } });
              setRetake(null);
            }}
          />
        )}
      </Modal>

      {assigned.length > 0 && (
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-[14px] font-semibold">
                <CalendarClock size={15} /> Assigned to you
              </h3>
              <p className="text-[12.5px] text-muted">
                {openAssigned.length ? `${openAssigned.length} to do` : "All done"} · from {[...new Set(assigned.map((x) => x.cls.name))].join(", ")}
              </p>
            </div>
          </div>
          <div className="mt-3 divide-y divide-line">
            {assigned.map((x) => {
              const s = scenarios.find((y) => y.id === x.a.scenarioId)!;
              const finished = x.state === "passed";
              return (
                <div key={`${x.cls.id}-${x.a.id}`} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-medium">{s.title}</div>
                    <div className={`text-[12px] ${x.state === "overdue" ? "text-danger" : "text-muted"}`}>
                      {dueLabel(x.a.due, lang)}
                      {x.a.passScore !== undefined && ` · pass mark ${x.a.passScore}`}
                      {x.a.note && ` · ${x.a.note}`}
                    </div>
                  </div>
                  <Badge tone={STATE_TONE[x.state]}>
                    {STATE_LABEL[x.state]}
                    {x.best ? ` · ${x.best.score}` : ""}
                  </Badge>
                  <Link href={finished && x.best ? `/app/results/${x.best.id}` : `/app/play/${s.id}`}>
                    <Button size="sm" variant={finished ? "ghost" : "primary"}>
                      {finished ? "See result" : x.state === "in_progress" ? "Continue" : x.state === "below" ? "Try again" : "Start"}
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
              <Cover art={next.art} image={next.image} className="absolute inset-0 h-full w-full" />
              <div className="absolute inset-0 bg-black/30" />
              <span className="absolute top-4 left-4 rounded-md bg-black/50 px-2 py-0.5 font-mono text-[11.5px] text-white">
                {inProgress ? "Continue where you left off" : completedIds.has(next.id) ? "Play again" : "Up next"}
              </span>
            </div>
            <div className="flex flex-col p-6">
              <div className="flex items-center gap-2 text-[12.5px] text-muted">
                <span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_DOT[next.category] }} />
                {next.category} · {next.minutes} min · Level {next.level}
              </div>
              <h2 className="mt-2 text-[22px] font-semibold tracking-tight">{next.title}</h2>
              <p className="mt-1.5 flex-1 text-[14px] leading-relaxed text-muted">{next.summary}</p>
              <div className="mt-4 flex items-center -space-x-2">
                {next.cast.map((c) => (
                  <Avatar key={c.agentId} agent={agents.find((a) => a.id === c.agentId)} size={30} ring />
                ))}
                <span className="pl-4 text-[12.5px] text-muted">You will talk to {next.cast.length} people</span>
              </div>
              <Link href={`/app/play/${next.id}`} className="mt-5">
                <Button variant="primary" size="lg" className="w-full">
                  {inProgress ? <RotateCcw size={16} /> : <Play size={16} />}
                  {inProgress ? "Continue simulation" : t("startSimulation")}
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Progress" value={`${pct(finishedCount, published.length)}%`} icon={<Target size={14} />} delta={`${finishedCount}/${published.length}`} meta="simulations done" bar={pct(finishedCount, published.length)} />
        <StatCard label="Average score" value={scores.length ? Math.round(mean(scores)) : "–"} icon={<Gauge size={14} />} delta={`${done.length} ${done.length === 1 ? "run" : "runs"}`} meta="confirmed by trainer" spark={scores} color="var(--brand)" />
        <StatCard label="Best score" value={best ?? "–"} icon={<Award size={14} />} delta={best !== null ? verdictFor(best) : `pass at ${gradingConfig().passMark}`} meta="your top run" bar={best ?? 0} />
        <StatCard
          label="Safety gates"
          value={gates}
          icon={<ShieldAlert size={14} />}
          delta={gates ? "review these" : "all safe"}
          meta={`${minutes} min trained`}
          tone={gates ? "danger" : "ok"}
          color={gates ? "var(--danger)" : "var(--ok)"}
          bar={done.length ? pct(done.length - gates, done.length) : 0}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-semibold">Your simulations</h3>
              <p className="text-[12.5px] text-muted">Everything your trainer has published</p>
            </div>
            <Link href="/app/library" className="text-[12.5px] font-medium text-brand hover:underline">
              Browse all
            </Link>
          </div>
          <div className="mt-3 divide-y divide-line">
            {published.map((s) => {
              const st = statusOf(s.id);
              return (
                <div key={s.id} className="flex items-center gap-3 py-3">
                  <Cover art={s.art} image={s.image} w={200} className="h-11 w-16 shrink-0 rounded-md" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-medium">{s.title}</div>
                    <div className="flex items-center gap-1.5 text-[12px] text-muted">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: CATEGORY_DOT[s.category] }} />
                      {s.category} · {s.minutes} min
                    </div>
                  </div>
                  <Badge tone={st.tone}>{st.label}</Badge>
                  {st.run ? (
                    <Link href={`/app/results/${st.run.id}`}>
                      <Button size="sm">Debrief</Button>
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
            {published.length === 0 && <p className="py-6 text-center text-[13px] text-muted">Your trainer has not published anything yet.</p>}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="text-[14px] font-semibold">Score trend</h3>
            <p className="text-[12.5px] text-muted">Each dot is one finished run</p>
            {done.length ? (
              <ScoreChart scores={scores.slice(-10)} height={150} />
            ) : (
              <div className="mt-3 flex h-[150px] items-center justify-center rounded-lg border border-dashed border-line text-[13px] text-muted">
                Finish a simulation to see your trend.
              </div>
            )}
          </Card>
          <Card className="p-5">
            <h3 className="text-[14px] font-semibold">Recent debriefs</h3>
            <div className="mt-2 space-y-1">
              {[...done]
                .reverse()
                .slice(0, 4)
                .map((r) => {
                  const s = scenarios.find((x) => x.id === r.scenarioId);
                  return (
                    <Link key={r.id} href={`/app/results/${r.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-subtle">
                      <span className={`flex h-7 w-7 items-center justify-center rounded-full ${r.safetyGate ? "bg-danger-soft text-danger" : "bg-ok-soft text-ok"}`}>
                        {r.safetyGate ? <ShieldAlert size={14} /> : <CheckCircle2 size={14} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium">{s?.title ?? "Deleted simulation"}</div>
                        <div className="flex items-center gap-1.5 text-[11.5px] text-muted">
                          <Clock size={11} /> {new Date(r.startedAt).toLocaleDateString()}
                          {r.review === "pending" ? " · provisional" : " · approved"}
                        </div>
                      </div>
                      <span className="font-mono text-[13px] font-semibold">{r.score}</span>
                      <ArrowRight size={13} className="text-muted" />
                    </Link>
                  );
                })}
              {done.length === 0 && <p className="rounded-lg bg-subtle px-4 py-5 text-center text-[13px] text-muted">No debriefs yet.</p>}
            </div>
            {done.length > 0 && <Progress value={pct(done.filter((r) => r.review === "approved").length, done.length)} className="mt-3" color="var(--ok)" />}
            {done.length > 0 && (
              <p className="mt-1.5 text-[11.5px] text-muted">{done.filter((r) => r.review === "approved").length} of {done.length} approved by your trainer</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
