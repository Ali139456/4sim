"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, CheckCircle2, Clock, Gauge, LibraryBig, PenTool, Play, Plus, ShieldAlert, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { Avatar, Badge, Button, Card, Delta, Progress, Sparkline } from "@/components/ui";
import { Cover } from "@/components/Cover";
import { CATEGORY_DOT } from "@/components/AppShell";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** Area chart of run scores over time. */
function ScoreChart({ scores }: { scores: number[] }) {
  const W = 640;
  const H = 200;
  const pad = { l: 34, r: 8, t: 10, b: 22 };
  const data = scores.length > 1 ? scores : [scores[0] ?? 0, scores[0] ?? 0];
  const x = (i: number) => pad.l + (i / (data.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / 100) * (H - pad.t - pad.b);
  const line = data.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[220px] w-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id="score-area" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--brand)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeDasharray="3 4" />
          <text x={pad.l - 8} y={y(v) + 3.5} textAnchor="end" fill="var(--muted)" className="font-mono text-[10px]">
            {v}
          </text>
        </g>
      ))}
      <line x1={pad.l} x2={W - pad.r} y1={y(70)} y2={y(70)} stroke="var(--ok)" strokeOpacity="0.6" strokeDasharray="5 5" />
      <path d={`${line} L${x(data.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`} fill="url(#score-area)" />
      <path d={line} fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinejoin="round" />
      {data.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r="3" fill="var(--surface)" stroke="var(--brand)" strokeWidth="1.6" />
      ))}
    </svg>
  );
}

export default function HomePage() {
  const session = useStore((s) => s.session)!;
  const scenarios = useStore((s) => s.scenarios);
  const agents = useStore((s) => s.agents);
  const knowledge = useStore((s) => s.knowledge);
  const runs = useStore((s) => s.runs);
  const t = useT();
  const staff = session.role === "educator" || session.role === "admin";

  const published = scenarios.filter((s) => s.status === "published");
  const myRuns = staff || session.role === "researcher" ? runs : runs.filter((r) => r.learner === session.name);
  const completed = myRuns.filter((r) => r.status === "completed").sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const scores = completed.map((r) => r.score ?? 0);
  const avg = scores.length ? Math.round(scores.reduce((a, v) => a + v, 0) / scores.length) : null;
  const pending = runs.filter((r) => r.status === "completed" && r.review === "pending");
  const gated = completed.filter((r) => r.safetyGate).length;
  const approvedDocs = knowledge.filter((k) => k.approved).length;
  const castIds = new Set(scenarios.flatMap((s) => s.cast.map((c) => c.agentId))).size;
  const approvedRuns = completed.filter((r) => r.review === "approved").length;
  const minutes = completed.reduce((a, r) => a + (scenarios.find((s) => s.id === r.scenarioId)?.minutes ?? 0), 0);
  const featured = published[0];
  const first = session.name.split(" ")[0];
  const today = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

  const stats: { label: string; value: number | string; icon: typeof PenTool; delta: string; meta: string; bar?: number; spark?: number[] }[] = staff
    ? [
        { label: "Simulations", value: scenarios.length, icon: PenTool, delta: `${published.length} live`, meta: "published", bar: scenarios.length ? (published.length / scenarios.length) * 100 : 0 },
        { label: "AI characters", value: agents.length, icon: Users, delta: `${castIds} cast`, meta: "in scenarios", bar: agents.length ? (castIds / agents.length) * 100 : 0 },
        { label: "Knowledge docs", value: knowledge.length, icon: BookOpen, delta: `${approvedDocs} approved`, meta: "sources", bar: knowledge.length ? (approvedDocs / knowledge.length) * 100 : 0 },
        { label: "Average score", value: avg ?? "–", icon: Gauge, delta: `${completed.length} runs`, meta: `${pending.length} to review`, spark: scores },
      ]
    : [
        { label: "Available", value: published.length, icon: LibraryBig, delta: "ready", meta: "to play", bar: 100 },
        { label: "Completed", value: completed.length, icon: CheckCircle2, delta: `${approvedRuns} approved`, meta: "by a trainer", bar: completed.length ? (approvedRuns / completed.length) * 100 : 0 },
        { label: "Average score", value: avg ?? "–", icon: Gauge, delta: "rule-based", meta: "out of 100", spark: scores },
        { label: "Minutes trained", value: minutes, icon: Clock, delta: "estimated", meta: "in simulations", bar: Math.min(100, minutes) },
      ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[12px] text-muted">{today}</p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight">
            {greeting()}, {first}
          </h1>
          <p className="mt-1 max-w-xl text-[14px] text-muted">
            {staff ? (
              <>
                <span className="font-medium text-ok">{published.length} simulations</span> are live for learners.{" "}
                {pending.length ? `${pending.length} result${pending.length > 1 ? "s are" : " is"} waiting for your review.` : "No results waiting for review."}
              </>
            ) : (
              <>
                You have <span className="font-medium text-ok">{published.length} simulations</span> to practise. Make the calls, then read your debrief.
              </>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/app/library">
            <Button>
              <LibraryBig size={15} /> {t("library")}
            </Button>
          </Link>
          {staff ? (
            <Link href="/app/library?new=1">
              <Button variant="primary">
                <Plus size={15} /> {t("newSimulation")}
              </Button>
            </Link>
          ) : (
            featured && (
              <Link href={`/app/play/${featured.id}`}>
                <Button variant="primary">
                  <Play size={15} /> {t("startSimulation")}
                </Button>
              </Link>
            )
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="p-4">
              <div className="flex items-center gap-2 text-[13px] text-ink-2">
                <Icon size={14} className="text-muted" />
                {s.label}
              </div>
              <div className="mt-2 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[28px] font-semibold tracking-tight tabular-nums">{s.value}</div>
                  <div className="mt-1 flex items-center gap-1.5 text-[12px] text-muted">
                    <Delta>
                      <ArrowUpRight size={11} />
                      {s.delta}
                    </Delta>
                    <span className="truncate">{s.meta}</span>
                  </div>
                </div>
                {s.spark && s.spark.length > 1 ? <Sparkline data={s.spark} /> : null}
              </div>
              {s.bar !== undefined && <Progress value={s.bar} className="mt-3" color="var(--ok)" />}
            </Card>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-[14px] font-semibold">Score analytics</h3>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-[26px] font-semibold tracking-tight tabular-nums">{avg ?? "–"}</span>
                <Delta tone={gated ? "danger" : "ok"}>
                  {gated ? <ShieldAlert size={11} /> : <CheckCircle2 size={11} />}
                  {gated ? `${gated} safety gate${gated > 1 ? "s" : ""}` : "no safety gate"}
                </Delta>
                <span className="text-[12.5px] text-muted">average across {completed.length} completed runs</span>
              </div>
            </div>
            <Link href="/app/results" className="text-[12.5px] font-medium text-brand hover:underline">
              All results
            </Link>
          </div>
          {completed.length ? (
            <ScoreChart scores={scores.slice(-14)} />
          ) : (
            <div className="mt-4 mb-3 flex h-[220px] items-center justify-center rounded-lg border border-dashed border-line text-[13px] text-muted">
              Play a simulation to see the score trend.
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
          <h3 className="text-[14px] font-semibold">Simulations by category</h3>
          <p className="text-[12.5px] text-muted">What learners can practise</p>
          <div className="mt-4 flex-1 space-y-3.5">
            {(Object.keys(CATEGORY_DOT) as (keyof typeof CATEGORY_DOT)[]).map((c) => {
              const pool = scenarios.filter((s) => staff || s.status === "published");
              const n = pool.filter((s) => s.category === c).length;
              return (
                <div key={c}>
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_DOT[c] }} />
                      {c}
                    </span>
                    <span className="font-mono text-[12px] text-muted">{n}</span>
                  </div>
                  <Progress value={(n / (pool.length || 1)) * 100} color={CATEGORY_DOT[c]} className="mt-1.5" />
                </div>
              );
            })}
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
                <span className="pl-4 text-[12.5px] text-muted">{featured.cast.length} characters</span>
              </div>
              <div className="flex gap-2">
                {staff && (
                  <Link href={`/app/builder/${featured.id}`}>
                    <Button size="sm">{t("edit")}</Button>
                  </Link>
                )}
                <Link href={`/app/play/${featured.id}`}>
                  <Button size="sm" variant="primary">
                    <Play size={13} /> {t("startSimulation")}
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        )}

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-semibold">{staff ? "Recent activity" : "Your recent runs"}</h3>
            <span className="flex items-center gap-1.5 rounded-full bg-ok-soft px-2 py-0.5 text-[11.5px] font-medium text-ok">
              <span className="h-1.5 w-1.5 rounded-full bg-ok" /> Live
            </span>
          </div>
          <div className="mt-3 space-y-1">
            {[...completed]
              .reverse()
              .slice(0, 5)
              .map((r) => {
                const s = scenarios.find((x) => x.id === r.scenarioId);
                const ini = r.learner
                  .replace(/[()]/g, "")
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();
                return (
                  <Link key={r.id} href={`/app/results/${r.id}`} className="-mx-2 flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-subtle">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand">{ini}</span>
                    <div className="min-w-0 flex-1 text-[13px]">
                      <span className="font-medium">{r.learner}</span> <span className="text-muted">finished</span>{" "}
                      <span className="font-medium">{s?.title ?? "a deleted simulation"}</span>
                      <div className="mt-0.5 flex items-center gap-2 text-[12px] text-muted">
                        {new Date(r.startedAt).toLocaleDateString()}
                        {r.review === "pending" && <Badge tone="warn">Provisional</Badge>}
                      </div>
                    </div>
                    <span className="font-mono text-[13px] font-semibold">{r.score}</span>
                  </Link>
                );
              })}
            {completed.length === 0 && <p className="rounded-lg bg-subtle px-4 py-6 text-center text-[13px] text-muted">No completed runs yet.</p>}
          </div>
        </Card>
      </div>

      {staff && (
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
      )}
    </div>
  );
}
