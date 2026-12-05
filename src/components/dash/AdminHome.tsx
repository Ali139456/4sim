"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Activity, Bot, Check, Database, Globe, Layers, Minus, Settings, UserCog, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { aiStatus } from "@/lib/ai/client";
import { supabaseEnabled } from "@/lib/supabase/client";
import { LANGS } from "@/lib/i18n";
import { DEMO_ACCOUNTS, ROLE_META, isTestRun } from "@/lib/roles";
import type { Role } from "@/lib/types";
import { Badge, Button, Card } from "@/components/ui";
import { StatCard, pct, today } from "./charts";

const ROLES: Role[] = ["learner", "educator", "researcher", "admin"];

const PERMISSIONS: { label: string; roles: Role[] }[] = [
  { label: "Play published simulations", roles: ["learner", "educator", "researcher", "admin"] },
  { label: "See own debriefs", roles: ["learner", "educator", "researcher", "admin"] },
  { label: "Build and publish simulations", roles: ["educator", "admin"] },
  { label: "Manage AI characters and knowledge", roles: ["educator", "admin"] },
  { label: "Approve learner results", roles: ["educator", "admin"] },
  { label: "Anonymised analytics and CSV export", roles: ["researcher", "admin"] },
  { label: "Manage users and roles", roles: ["admin"] },
  { label: "Reset demo data", roles: ["educator", "admin"] },
];

export function AdminHome() {
  const scenarios = useStore((s) => s.scenarios);
  const agents = useStore((s) => s.agents);
  const knowledge = useStore((s) => s.knowledge);
  const runs = useStore((s) => s.runs);
  const [ai, setAi] = useState<{ configured: boolean; model: string } | null>(null);

  useEffect(() => {
    aiStatus().then(setAi);
  }, []);

  const demoNames = new Set(DEMO_ACCOUNTS.map((d) => d.name));
  const extraLearners = new Set(runs.filter((r) => !isTestRun(r) && !demoNames.has(r.learner)).map((r) => r.learner));
  const accounts = DEMO_ACCOUNTS.length + extraLearners.size;
  const completed = runs.filter((r) => r.status === "completed");
  const tests = completed.filter(isTestRun).length;
  const published = scenarios.filter((s) => s.status === "published").length;

  const status = [
    {
      icon: Bot,
      label: "AI characters",
      value: ai === null ? "Checking…" : ai.configured ? `Live · ${ai.model}` : "Offline · scripted lines",
      ok: !!ai?.configured,
      hint: ai?.configured ? undefined : "Add GEMINI_API_KEY in Vercel to turn on live characters.",
    },
    { icon: Database, label: "Data storage", value: supabaseEnabled ? "Supabase (synced)" : "This browser only", ok: supabaseEnabled },
    { icon: Globe, label: "Languages", value: LANGS.map((l) => l.code.toUpperCase()).join(" · "), ok: true },
    { icon: Layers, label: "Content", value: `${published} live · ${scenarios.length - published} draft`, ok: published > 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[12px] text-muted">{today()} · admin console</p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight sm:text-[28px]">Platform overview</h1>
          <p className="mt-1 max-w-2xl text-[14px] text-muted">
            Accounts, roles, content and system health for the whole 4SiM workspace.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/settings">
            <Button>
              <Settings size={15} /> Settings
            </Button>
          </Link>
          <Link href="/app/users">
            <Button variant="primary">
              <UserCog size={15} /> Manage users
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Accounts" value={accounts} icon={<Users size={14} />} delta={`${ROLES.length} roles`} meta={`${extraLearners.size} extra learners`} bar={100} color="var(--kpi-morale)" />
        <StatCard label="Content" value={scenarios.length + agents.length + knowledge.length} icon={<Layers size={14} />} delta={`${scenarios.length} ${scenarios.length === 1 ? "sim" : "sims"}`} meta={`${agents.length} ${agents.length === 1 ? "agent" : "agents"} · ${knowledge.length} ${knowledge.length === 1 ? "doc" : "docs"}`} bar={pct(published, scenarios.length)} />
        <StatCard label="Runs" value={completed.length} icon={<Activity size={14} />} delta={`${completed.length - tests} learner`} meta={`${tests} test runs`} bar={pct(completed.length - tests, completed.length)} color="var(--brand)" tone="brand" />
        <StatCard
          label="System"
          value={status.filter((s) => s.ok).length + "/" + status.length}
          icon={<Bot size={14} />}
          delta={ai?.configured ? "AI live" : "AI offline"}
          meta="checks passing"
          tone={ai?.configured ? "ok" : "neutral"}
          bar={pct(status.filter((s) => s.ok).length, status.length)}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="overflow-x-auto">
          <div className="px-5 pt-5">
            <h3 className="text-[14px] font-semibold">Roles and permissions</h3>
            <p className="text-[12.5px] text-muted">What each role can do in 4SiM</p>
          </div>
          <table className="mt-3 w-full min-w-[560px] text-[13px]">
            <thead className="border-y border-line bg-subtle text-[12px] text-muted">
              <tr>
                <th className="px-5 py-2 text-left font-medium">Permission</th>
                {ROLES.map((r) => (
                  <th key={r} className="px-2 py-2 text-center font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: ROLE_META[r].color }} />
                      {ROLE_META[r].label}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PERMISSIONS.map((p) => (
                <tr key={p.label}>
                  <td className="px-5 py-2.5">{p.label}</td>
                  {ROLES.map((r) => (
                    <td key={r} className="px-2 py-2.5 text-center">
                      {p.roles.includes(r) ? (
                        <Check size={15} className="mx-auto" style={{ color: ROLE_META[r].color }} />
                      ) : (
                        <Minus size={14} className="mx-auto text-line-strong" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="text-[14px] font-semibold">System status</h3>
            <div className="mt-3 space-y-3">
              {status.map((s) => (
                <div key={s.label} className="flex items-start gap-3">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${s.ok ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"}`}>
                    <s.icon size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-medium">{s.label}</span>
                      <span className={`h-2 w-2 rounded-full ${s.ok ? "bg-ok" : "bg-warn"}`} />
                    </div>
                    <div className="truncate font-mono text-[12px] text-muted">{s.value}</div>
                    {s.hint && <div className="mt-0.5 text-[11.5px] text-warn">{s.hint}</div>}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-[14px] font-semibold">Accounts by role</h3>
            <div className="mt-3 space-y-2.5">
              {ROLES.map((r) => {
                const n = DEMO_ACCOUNTS.filter((d) => d.role === r).length + (r === "learner" ? extraLearners.size : 0);
                return (
                  <div key={r} className="flex items-center gap-3 text-[13px]">
                    <span className="h-2 w-2 rounded-full" style={{ background: ROLE_META[r].color }} />
                    <span className="flex-1">{ROLE_META[r].label}</span>
                    <span className="font-mono text-[12px] text-muted">{n}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-[14px] font-semibold">Latest activity</h3>
          <Link href="/app/results" className="text-[12.5px] font-medium text-brand hover:underline">
            All results
          </Link>
        </div>
        <div className="mt-2 divide-y divide-line">
          {[...completed]
            .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
            .slice(0, 6)
            .map((r) => {
              const s = scenarios.find((x) => x.id === r.scenarioId);
              return (
                <Link key={r.id} href={`/app/results/${r.id}`} className="flex items-center gap-3 py-2.5 text-[13px] hover:bg-subtle">
                  <span className="w-28 shrink-0 font-mono text-[12px] text-muted">{new Date(r.startedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{r.learner}</span> <span className="text-muted">finished</span> {s?.title ?? "a deleted simulation"}
                  </span>
                  {isTestRun(r) ? <Badge>test</Badge> : r.review === "pending" ? <Badge tone="warn">provisional</Badge> : <Badge tone="ok">approved</Badge>}
                  <span className="w-8 text-right font-mono font-semibold">{r.score}</span>
                </Link>
              );
            })}
          {completed.length === 0 && <p className="py-6 text-center text-[13px] text-muted">No runs yet.</p>}
        </div>
      </Card>
    </div>
  );
}
