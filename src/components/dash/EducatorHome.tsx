"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, ClipboardCheck, FilePen, LibraryBig, PenTool, Play, Plus, ShieldAlert, Sparkles, Users } from "lucide-react";
import { logRuns } from "@/lib/audit";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { isTestRun } from "@/lib/roles";
import { Avatar, Badge, Button, Card, Delta } from "@/components/ui";
import { Cover } from "@/components/Cover";
import { CATEGORY_DOT } from "@/components/AppShell";
import { ScoreChart, StatCard, greeting, mean, pct, today } from "./charts";

export function EducatorHome() {
  const session = useStore((s) => s.session)!;
  const scenarios = useStore((s) => s.scenarios);
  const agents = useStore((s) => s.agents);
  const knowledge = useStore((s) => s.knowledge);
  const runs = useStore((s) => s.runs);
  const updateRun = useStore((s) => s.updateRun);
  const t = useT();

  const published = scenarios.filter((s) => s.status === "published");
  const drafts = scenarios.filter((s) => s.status === "draft").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const done = runs.filter((r) => r.status === "completed" && !isTestRun(r)).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const scores = done.map((r) => r.score ?? 0);
  const pending = done.filter((r) => r.review === "pending").reverse();
  const gated = done.filter((r) => r.safetyGate).length;
  const approvedDocs = knowledge.filter((k) => k.approved).length;
  const castIds = new Set(scenarios.flatMap((s) => s.cast.map((c) => c.agentId))).size;
  const featured = published[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[12px] text-muted">{today()}</p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight sm:text-[28px]">
            {greeting()}, {session.name.split(" ")[0]}
          </h1>
          <p className="mt-1 max-w-xl text-[14px] text-muted">
            <span className="font-medium text-ok">{published.length} simulations</span> are live.{" "}
            {pending.length ? (
              <>
                <span className="font-medium text-warn">{pending.length} result{pending.length > 1 ? "s" : ""}</span> waiting for your review
              </>
            ) : (
              "No results waiting for review"
            )}
            {drafts.length ? ` and ${drafts.length} draft${drafts.length > 1 ? "s" : ""} to finish.` : "."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/library">
            <Button>
              <LibraryBig size={15} /> {t("library")}
            </Button>
          </Link>
          <Link href="/app/library?new=1">
            <Button variant="primary">
              <Plus size={15} /> {t("newSimulation")}
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Simulations" value={scenarios.length} icon={<PenTool size={14} />} delta={`${published.length} live`} meta={`${drafts.length} drafts`} bar={pct(published.length, scenarios.length)} />
        <StatCard label="AI characters" value={agents.length} icon={<Users size={14} />} delta={`${castIds} cast`} meta="in scenarios" bar={pct(castIds, agents.length)} />
        <StatCard label="Knowledge docs" value={knowledge.length} icon={<BookOpen size={14} />} delta={`${approvedDocs} approved`} meta="sources" bar={pct(approvedDocs, knowledge.length)} />
        <StatCard
          label="To review"
          value={pending.length}
          icon={<ClipboardCheck size={14} />}
          delta={`${done.length - pending.length} approved`}
          meta="results"
          tone={pending.length ? "brand" : "ok"}
          color="var(--brand)"
          bar={pct(done.length - pending.length, done.length)}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-[14px] font-semibold">Learner scores</h3>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-[26px] font-semibold tracking-tight tabular-nums">{scores.length ? Math.round(mean(scores)) : "–"}</span>
                <Delta tone={gated ? "danger" : "ok"}>
                  {gated ? <ShieldAlert size={11} /> : <CheckCircle2 size={11} />}
                  {gated ? `${gated} safety gate${gated > 1 ? "s" : ""}` : "no safety gate"}
                </Delta>
                <span className="text-[12.5px] text-muted">average across {done.length} {done.length === 1 ? "run" : "runs"} (test runs excluded)</span>
              </div>
            </div>
            <Link href="/app/results" className="text-[12.5px] font-medium text-brand hover:underline">
              All results
            </Link>
          </div>
          {done.length ? (
            <ScoreChart scores={scores.slice(-14)} />
          ) : (
            <div className="mt-4 mb-3 flex h-[220px] items-center justify-center rounded-lg border border-dashed border-line text-[13px] text-muted">
              Learner runs will show up here.
            </div>
          )}
          <div className="flex items-center gap-4 border-t border-line pt-3 text-[12px] text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded bg-brand" /> Score per run
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 border-t border-dashed border-ok" /> Pass mark 70
            </span>
          </div>
        </Card>

        <Card className="flex flex-col p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-[14px] font-semibold">Review queue</h3>
              <p className="text-[12.5px] text-muted">Open a result to mark answers, comment and change the grade</p>
            </div>
            {pending.length > 0 && <Badge tone="warn">{pending.length} pending</Badge>}
          </div>
          <div className="mt-3 flex-1 space-y-1">
            {pending.slice(0, 5).map((r) => {
              const s = scenarios.find((x) => x.id === r.scenarioId);
              return (
                <div key={r.id} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-subtle">
                  <Link href={`/app/results/${r.id}`} className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium">{r.learner}</div>
                    <div className="flex items-center gap-1.5 truncate text-[12px] text-muted">
                      {r.safetyGate && <ShieldAlert size={11} className="text-danger" />}
                      {s?.title ?? "Deleted simulation"}
                    </div>
                  </Link>
                  <span className="font-mono text-[13px] font-semibold">{r.score}</span>
                  <Link href={`/app/results/${r.id}`} className="inline-flex h-8 items-center gap-1 rounded-lg bg-brand px-2.5 text-[12.5px] font-medium text-white hover:bg-brand-strong">
                    <FilePen size={13} /> Assess
                  </Link>
                  <Button size="sm" title="Approve the score as it is" onClick={() => (updateRun(r.id, { review: "approved", approvedBy: session.name, approvedAt: new Date().toISOString() }), logRuns([r], "approved"))}>
                    <CheckCircle2 size={13} /> Approve
                  </Button>
                </div>
              );
            })}
            {pending.length === 0 && (
              <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 rounded-lg bg-subtle text-center text-[13px] text-muted">
                <CheckCircle2 size={20} className="text-ok" />
                All caught up.
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
        {featured && (
          <Card className="overflow-hidden">
            <div className="relative h-52">
              <Cover art={featured.art} image={featured.image} className="absolute inset-0 h-full w-full" />
              <div className="absolute inset-0 bg-black/45" />
              <div className="absolute bottom-0 p-5 text-white">
                <span className="rounded-md bg-black/40 px-2 py-0.5 font-mono text-[11.5px]">
                  {featured.category} · {featured.minutes} min
                </span>
                <h2 className="mt-2 text-[20px] font-semibold">{featured.title}</h2>
                <p className="mt-1 max-w-lg text-[13.5px] text-white/80">{featured.summary}</p>
              </div>
            </div>
            <div className="flex items-center justify-between px-5 py-3.5">
              <div className="flex items-center -space-x-2">
                {featured.cast.map((c) => (
                  <Avatar key={c.agentId} agent={agents.find((a) => a.id === c.agentId)} size={28} ring />
                ))}
                <span className="pl-4 text-[12.5px] text-muted">{featured.cast.length} {featured.cast.length === 1 ? "character" : "characters"}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/app/builder/${featured.id}`}>
                  <Button size="sm">{t("edit")}</Button>
                </Link>
                <Link href={`/app/play/${featured.id}?test=1`}>
                  <Button size="sm" variant="primary">
                    <Play size={13} /> Play-test
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        )}

        <Card className="flex flex-col p-5">
          <h3 className="text-[14px] font-semibold">Drafts to finish</h3>
          <p className="text-[12.5px] text-muted">Only you can see these</p>
          <div className="mt-3 flex-1 space-y-1">
            {drafts.slice(0, 4).map((s) => (
              <Link key={s.id} href={`/app/builder/${s.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-subtle">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warn-soft text-warn">
                  <FilePen size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{s.title}</div>
                  <div className="flex items-center gap-1.5 text-[12px] text-muted">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: CATEGORY_DOT[s.category] }} />
                    {s.nodes.length} {s.nodes.length === 1 ? "block" : "blocks"} · {s.cast.length} cast
                  </div>
                </div>
                <ArrowRight size={14} className="text-muted" />
              </Link>
            ))}
            {drafts.length === 0 && <p className="rounded-lg bg-subtle px-4 py-6 text-center text-[13px] text-muted">No drafts. Everything is published.</p>}
          </div>
          <Link href="/app/library?new=1" className="mt-3">
            <Button variant="ai" className="w-full">
              <Sparkles size={15} /> Draft one with the Co-Builder
            </Button>
          </Link>
        </Card>
      </div>

      <div>
        <h3 className="mb-3 text-[14px] font-semibold">How a simulation comes together</h3>
        <div className="grid gap-3 md:grid-cols-4">
          {[
            { n: 1, title: "Describe or upload", text: "Chat with the Co-Builder or upload an SOP. It drafts the flow.", href: "/app/library?new=1" },
            { n: 2, title: "Cast the characters", text: "Pick agents and give each a role, goal and mood for this scene.", href: "/app/agents" },
            { n: 3, title: "Link the knowledge", text: "Attach ISO standards and SOPs so agents answer from real sources.", href: "/app/knowledge" },
            { n: 4, title: "Verify and publish", text: "Check the flow, play-test, then publish to learners.", href: "/app/library" },
          ].map((s) => (
            <Link key={s.n} href={s.href}>
              <Card className="group h-full p-4 transition-colors hover:border-line-strong">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[12px] text-brand">0{s.n}</span>
                  <ArrowRight size={14} className="text-muted transition-transform group-hover:translate-x-0.5" />
                </div>
                <div className="mt-2 text-[14px] font-medium">{s.title}</div>
                <p className="mt-1 text-[12.5px] text-muted">{s.text}</p>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
