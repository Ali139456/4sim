"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Clock, PenTool, Play, Sparkles, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { Badge, Button, Card, Avatar, IconTile } from "@/components/ui";
import { Cover } from "@/components/Cover";

export default function HomePage() {
  const session = useStore((s) => s.session)!;
  const scenarios = useStore((s) => s.scenarios);
  const agents = useStore((s) => s.agents);
  const knowledge = useStore((s) => s.knowledge);
  const runs = useStore((s) => s.runs);
  const t = useT();
  const staff = session.role === "educator" || session.role === "admin";

  const published = scenarios.filter((s) => s.status === "published");
  const myRuns = staff ? runs : runs.filter((r) => r.learner === session.name);
  const completed = myRuns.filter((r) => r.status === "completed");
  const avg = completed.length ? Math.round(completed.reduce((a, r) => a + (r.score ?? 0), 0) / completed.length) : null;
  const pending = runs.filter((r) => r.status === "completed" && r.review === "pending");
  const featured = published[0];
  const first = session.name.split(" ")[0];

  const stats = staff
    ? [
        { label: "Simulations", value: scenarios.length, sub: `${published.length} published`, icon: PenTool, tone: "teal" },
        { label: "AI characters", value: agents.length, sub: "reusable across scenarios", icon: Users, tone: "violet" },
        { label: "Knowledge docs", value: knowledge.length, sub: `${knowledge.filter((k) => k.approved).length} approved`, icon: BookOpen, tone: "amber" },
        { label: "Awaiting review", value: pending.length, sub: "results to approve", icon: CheckCircle2, tone: "rose" },
      ]
    : [
        { label: "Available", value: published.length, sub: "simulations", icon: Play, tone: "teal" },
        { label: "Completed", value: completed.length, sub: "runs", icon: CheckCircle2, tone: "emerald" },
        { label: "Average score", value: avg ?? "–", sub: "rule-based", icon: Sparkles, tone: "violet" },
        { label: "Minutes trained", value: completed.reduce((a, r) => a + (scenarios.find((s) => s.id === r.scenarioId)?.minutes ?? 0), 0), sub: "estimated", icon: Clock, tone: "amber" },
      ];

  return (
    <div className="space-y-8">
      <div className="hero-band band-teal animate-rise flex flex-wrap items-center justify-between gap-4 rounded-3xl px-8 py-8 shadow-lg shadow-cyan-900/10">
        <div>
          <p className="text-sm text-white/75">{t("welcome")},</p>
          <h1 className="text-[32px] font-semibold tracking-tight">{first} 👋</h1>
          <p className="mt-1 max-w-xl text-sm text-white/80">
            {staff
              ? "Build, test and publish multi-character simulations for the factory floor."
              : "Pick a simulation, make the calls, and get a rule-based debrief."}
          </p>
        </div>
        {staff ? (
          <Link href="/app/library?new=1">
            <Button variant="ai" size="lg">
              <Sparkles size={17} /> {t("newSimulation")}
            </Button>
          </Link>
        ) : (
          <Link href="/app/library">
            <Button variant="primary" size="lg">
              {t("library")} <ArrowRight size={16} />
            </Button>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="p-5">
              <div className="flex items-center justify-between text-[13px] text-muted">
                {s.label}
                <IconTile tone={s.tone} size={36}>
                  <Icon size={17} />
                </IconTile>
              </div>
              <div className="mt-3 font-mono text-[30px] font-semibold tabular-nums">{s.value}</div>
              <div className="text-[12px] text-muted">{s.sub}</div>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {featured && (
          <Card className="overflow-hidden">
            <div className="relative h-56">
              <Cover art={featured.art} image={featured.image} className="absolute inset-0 h-full w-full" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute bottom-0 p-6 text-white">
                <Badge tone="brand" className="bg-white/15 text-white backdrop-blur">
                  {featured.category} · {featured.minutes} min
                </Badge>
                <h2 className="mt-2 text-[22px] font-semibold">{featured.title}</h2>
                <p className="mt-1 max-w-lg text-[14px] text-white/75">{featured.summary}</p>
              </div>
            </div>
            <div className="flex items-center justify-between p-5">
              <div className="flex -space-x-2">
                {featured.cast.map((c) => (
                  <Avatar key={c.agentId} agent={agents.find((a) => a.id === c.agentId)} size={32} ring />
                ))}
                <span className="pl-4 text-[13px] text-muted">{featured.cast.length} characters in this scene</span>
              </div>
              <div className="flex gap-2">
                {staff && (
                  <Link href={`/app/builder/${featured.id}`}>
                    <Button>{t("edit")}</Button>
                  </Link>
                )}
                <Link href={`/app/play/${featured.id}`}>
                  <Button variant="primary">
                    <Play size={15} /> {t("startSimulation")}
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        )}

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">{staff ? "Recent results" : "Your recent runs"}</h3>
            <Link href="/app/results" className="text-[13px] text-brand hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-4 space-y-2">
            {completed.slice(0, 5).map((r) => {
              const s = scenarios.find((x) => x.id === r.scenarioId);
              return (
                <Link key={r.id} href={`/app/results/${r.id}`} className="flex items-center justify-between rounded-xl px-3 py-2.5 hover:bg-subtle">
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-medium">{s?.title ?? "Deleted simulation"}</div>
                    <div className="text-[12px] text-muted">
                      {r.learner} · {new Date(r.startedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {r.review === "pending" && <Badge tone="warn">Provisional</Badge>}
                    <span className="font-mono text-[15px] font-semibold">{r.score}</span>
                  </div>
                </Link>
              );
            })}
            {completed.length === 0 && (
              <p className="rounded-xl bg-subtle px-4 py-6 text-center text-[13px] text-muted">
                No completed runs yet. Play a simulation to see results here.
              </p>
            )}
          </div>
        </Card>
      </div>

      {staff && (
        <div>
          <h3 className="mb-3 font-semibold">How a simulation comes together</h3>
          <div className="grid gap-3 md:grid-cols-4">
            {[
              { n: 1, title: "Describe or upload", text: "Chat with the Co-Builder or upload an SOP. It drafts the flow.", href: "/app/library?new=1" },
              { n: 2, title: "Cast the characters", text: "Pick agents and give each a role, goal and mood for this scene.", href: "/app/agents" },
              { n: 3, title: "Link the knowledge", text: "Attach ISO standards and SOPs so agents answer from real sources.", href: "/app/knowledge" },
              { n: 4, title: "Verify and publish", text: "Check the flow, play-test, then publish to learners.", href: "/app/library" },
            ].map((s) => (
              <Link key={s.n} href={s.href}>
                <Card className="h-full p-4 transition-colors hover:border-line-strong">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br text-[13px] font-semibold text-white shadow-md ${["from-teal-400 to-cyan-600", "from-violet-500 to-fuchsia-600", "from-amber-400 to-orange-600", "from-emerald-400 to-green-600"][s.n - 1]}`}>{s.n}</span>
                  <div className="mt-3 text-[14px] font-medium">{s.title}</div>
                  <p className="mt-1 text-[13px] text-muted">{s.text}</p>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
