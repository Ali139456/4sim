"use client";

import Link from "next/link";
import { use } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, MessageSquareQuote, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { scoreRun } from "@/lib/engine";
import { KPI_KEYS } from "@/lib/types";
import { Avatar, Badge, Button, Card, KPI_COLOR, cn } from "@/components/ui";

export default function DebriefPage({ params }: { params: Promise<{ runId: string }> }) {
  const { runId } = use(params);
  const run = useStore((s) => s.runs.find((r) => r.id === runId));
  const scenario = useStore((s) => s.scenarios.find((x) => x.id === run?.scenarioId));
  const agents = useStore((s) => s.agents);
  const session = useStore((s) => s.session)!;
  const updateRun = useStore((s) => s.updateRun);
  const deleteRuns = useStore((s) => s.deleteRuns);
  const router = useRouter();
  const t = useT();

  if (!run || !scenario)
    return (
      <div>
        <p className="text-muted">This result was not found.</p>
        <Link href="/app/results" className="text-brand">
          Back to results
        </Link>
      </div>
    );

  const { score, verdict, safetyGate } = scoreRun(scenario, run);
  const staff = session.role === "educator" || session.role === "admin";
  const decisions = run.events.filter((e) => e.kind === "decision");
  const answers = run.events.filter((e) => e.kind === "learner" && e.blockId);
  const conversations = run.events.filter((e) => e.kind === "learner" && !e.blockId).length;

  return (
    <div className="space-y-6">
      <Link href="/app/results" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
        <ArrowLeft size={15} /> {t("results")}
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="p-7">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-muted">{t("debrief")}</div>
          <h1 className="mt-1 text-[26px] font-semibold tracking-tight">{scenario.title}</h1>
          <p className="mt-1 text-[13px] text-muted">
            {run.learner} · {new Date(run.startedAt).toLocaleString()}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-8">
            <div>
              <div className="font-mono text-[56px] leading-none font-semibold">{score}</div>
              <div className={cn("mt-1 font-medium", verdict === "Strong" ? "text-ok" : verdict === "Competent" ? "text-brand" : "text-danger")}>{verdict}</div>
            </div>
            <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
              {KPI_KEYS.map((k) => {
                const d = run.kpis[k] - scenario.kpis[k];
                return (
                  <div key={k}>
                    <div className="text-[12px] text-muted">{t(k)}</div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-[20px] font-semibold" style={{ color: KPI_COLOR[k] }}>
                        {run.kpis[k]}
                      </span>
                      <span className={cn("text-[12px] font-semibold", d > 0 ? "text-ok" : d < 0 ? "text-danger" : "text-muted")}>{d > 0 ? `+${d}` : d}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {safetyGate && (
            <div className="mt-6 flex items-start gap-3 rounded-xl bg-danger-soft p-4 text-[13.5px] text-danger">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              A safety-critical rule was broken during this run. The score is capped at 45 regardless of the other KPIs.
            </div>
          )}
        </Card>

        <Card className="h-fit p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className={run.review === "approved" ? "text-ok" : "text-warn"} />
            <span className="font-semibold">{run.review === "approved" ? "Approved by trainer" : "Provisional result"}</span>
          </div>
          <p className="mt-2 text-[13px] text-muted">
            The score comes from fixed rules. The AI only voiced the characters. A trainer confirms every result before it counts.
          </p>
          {staff && (
            <Button
              className="mt-4 w-full"
              variant={run.review === "approved" ? "secondary" : "primary"}
              onClick={() => updateRun(run.id, { review: run.review === "approved" ? "pending" : "approved" })}
            >
              {run.review === "approved" ? (
                "Reopen review"
              ) : (
                <>
                  <CheckCircle2 size={16} /> Approve result
                </>
              )}
            </Button>
          )}
          <Link href={`/app/play/${scenario.id}`}>
            <Button className="mt-2 w-full">
              <RotateCcw size={15} /> Play again
            </Button>
          </Link>
          {staff && (
            <Button
              variant="ghost"
              className="mt-2 w-full text-danger hover:bg-danger-soft"
              onClick={() => {
                if (confirm(`Delete this result for ${run.learner}? This cannot be undone.`)) {
                  router.replace("/app/results");
                  deleteRuns([run.id]);
                }
              }}
            >
              <Trash2 size={15} /> Delete result
            </Button>
          )}
          <div className="mt-5 space-y-1.5 border-t border-line pt-4 text-[13px]">
            <div className="flex justify-between">
              <span className="text-muted">Outcome</span>
              <Badge tone={run.outcome === "success" ? "ok" : run.outcome === "fail" ? "danger" : "warn"}>{run.outcome}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Decisions</span>
              <span>{decisions.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Questions asked to characters</span>
              <span>{conversations}</span>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-7">
        <h2 className="font-semibold">Your decisions</h2>
        <div className="mt-4 space-y-4">
          {decisions.map((e, i) => {
            if (e.kind !== "decision") return null;
            const block = scenario.nodes.find((n) => n.id === e.blockId);
            const opt = block?.data.options?.find((o) => o.id === e.optionId);
            const best = block?.data.options
              ?.slice()
              .sort((a, b) => (b.effects.safety ?? 0) * 2 + sum(b.effects) - ((a.effects.safety ?? 0) * 2 + sum(a.effects)))[0];
            return (
              <div key={i} className={cn("rounded-xl border p-4", e.safetyCritical ? "border-danger/40 bg-danger-soft/40" : "border-line")}>
                <div className="text-[12px] font-medium text-muted">{block?.data.title}</div>
                <div className="mt-1 flex items-start gap-2 font-medium">
                  {e.safetyCritical ? <AlertTriangle size={16} className="mt-0.5 shrink-0 text-danger" /> : <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-ok" />}
                  {e.label}
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {KPI_KEYS.filter((k) => e.effects[k]).map((k) => (
                    <span key={k} className={cn("rounded-md px-1.5 py-0.5 font-mono text-[11px]", (e.effects[k] ?? 0) > 0 ? "bg-ok-soft text-ok" : "bg-danger-soft text-danger")}>
                      {k} {(e.effects[k] ?? 0) > 0 ? "+" : ""}
                      {e.effects[k]}
                    </span>
                  ))}
                </div>
                {opt?.feedback && <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">{opt.feedback}</p>}
                {best && best.id !== e.optionId && (
                  <p className="mt-2 text-[12.5px] text-muted">
                    Stronger option: <span className="text-ink-2">{best.label}</span>
                  </p>
                )}
              </div>
            );
          })}
          {decisions.length === 0 && <p className="text-[13px] text-muted">No decisions were made.</p>}
        </div>
      </Card>

      {answers.length > 0 && (
        <Card className="p-7">
          <h2 className="font-semibold">Your answers</h2>
          <div className="mt-4 space-y-4">
            {answers.map((e, i) => {
              if (e.kind !== "learner") return null;
              const block = scenario.nodes.find((n) => n.id === e.blockId);
              const must = block?.data.mustMention ?? [];
              const hit = must.filter((m) => e.text.toLowerCase().includes(m.toLowerCase()));
              return (
                <div key={i} className="rounded-xl border border-line p-4">
                  <div className="flex items-center gap-2 text-[13px] text-muted">
                    <Avatar agent={agents.find((a) => a.id === block?.data.agentId)} size={22} /> {block?.data.text}
                  </div>
                  <p className="mt-2 flex gap-2 text-[14px]">
                    <MessageSquareQuote size={16} className="mt-0.5 shrink-0 text-muted" />
                    {e.text}
                  </p>
                  {block?.data.rubric && <p className="mt-2 text-[12.5px] text-muted">A strong answer: {block.data.rubric}</p>}
                  {must.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {must.map((m) => (
                        <Badge key={m} tone={hit.includes(m) ? "ok" : "neutral"}>
                          {hit.includes(m) ? "✓" : "○"} {m}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card className="p-7">
        <h2 className="font-semibold">Full transcript</h2>
        <div className="mt-4 space-y-2.5 text-[13.5px]">
          {run.events.map((e, i) => {
            if (e.kind === "narration") return <p key={i} className="text-muted italic">{e.text}</p>;
            if (e.kind === "agent") {
              const a = agents.find((x) => x.id === e.agentId);
              return (
                <p key={i}>
                  <span className="font-semibold" style={{ color: a?.color }}>
                    {a?.name}:
                  </span>{" "}
                  {e.text} {e.ai && <span className="text-[11px] text-ai">(AI)</span>}
                </p>
              );
            }
            if (e.kind === "learner") return <p key={i}><span className="font-semibold">You:</span> {e.text}</p>;
            if (e.kind === "decision") return <p key={i} className="font-medium text-brand">→ {e.label}</p>;
            return null;
          })}
        </div>
      </Card>
    </div>
  );
}

function sum(e: Partial<Record<string, number>>) {
  return Object.values(e).reduce<number>((a, b) => a + (b ?? 0), 0);
}
