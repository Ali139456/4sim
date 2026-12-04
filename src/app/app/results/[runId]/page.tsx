"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, MessageSquareQuote, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { scoreRun } from "@/lib/engine";
import { KPI_KEYS } from "@/lib/types";
import { Avatar, Badge, Button, Card, Input, KPI_COLOR, Textarea, cn } from "@/components/ui";
import type { Grade, Rating, Run } from "@/lib/types";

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
              <div className="font-mono text-[56px] leading-none font-semibold">{run.scoreChange ? run.scoreChange.to : score}</div>
              {run.scoreChange && <div className="mt-1 text-[12px] text-muted">rule-based {run.scoreChange.from}, adjusted by trainer</div>}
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
          {run.review === "approved" && run.approvedBy && (
            <p className="mt-2 text-[12.5px] text-ok">
              Approved by {run.approvedBy}
              {run.approvedAt && ` on ${new Date(run.approvedAt).toLocaleDateString()}`}
            </p>
          )}
          {run.scoreChange && (
            <div className="mt-3 rounded-lg bg-subtle p-3 text-[12.5px]">
              <div className="font-medium">
                Score changed {run.scoreChange.from} → {run.scoreChange.to}
              </div>
              <div className="text-muted">
                “{run.scoreChange.reason}” · {run.scoreChange.by}, {new Date(run.scoreChange.at).toLocaleDateString()}
              </div>
            </div>
          )}
          {run.trainerNote && (!staff ? run.review === "approved" : false) && (
            <div className="mt-3 rounded-lg border border-brand/30 bg-brand-soft p-3 text-[13px]">
              <div className="text-[11.5px] font-semibold text-brand">Feedback from your trainer</div>
              <p className="mt-1 whitespace-pre-wrap">{run.trainerNote}</p>
            </div>
          )}
          {staff && <AssessPanel key={run.id} run={run} ruleScore={score} by={session.name} onSave={(patch) => updateRun(run.id, patch)} />}
          {staff && (
            <Button
              className="mt-4 w-full"
              variant={run.review === "approved" ? "secondary" : "primary"}
              onClick={() =>
                updateRun(
                  run.id,
                  run.review === "approved"
                    ? { review: "pending", approvedBy: undefined, approvedAt: undefined }
                    : { review: "approved", approvedBy: session.name, approvedAt: new Date().toISOString() },
                )
              }
            >
              {run.review === "approved" ? (
                "Reopen review"
              ) : (
                <>
                  <CheckCircle2 size={16} /> Approve and release to learner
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
        <h2 className="font-semibold">{staff ? "Decisions" : "Your decisions"}</h2>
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
                <ItemComment
                  staff={staff}
                  released={run.review === "approved"}
                  value={run.assessment?.decisions?.[String(run.events.indexOf(e))]}
                  onSave={(v) => updateRun(run.id, { assessment: { ...run.assessment, decisions: { ...run.assessment?.decisions, [String(run.events.indexOf(e))]: v } } })}
                />
              </div>
            );
          })}
          {decisions.length === 0 && <p className="text-[13px] text-muted">No decisions were made.</p>}
        </div>
      </Card>

      {answers.length > 0 && (
        <Card className="p-7">
          <h2 className="font-semibold">{staff ? "Open answers to mark" : "Your answers"}</h2>
          <div className="mt-4 space-y-4">
            {answers.map((e, i) => {
              if (e.kind !== "learner") return null;
              const block = scenario.nodes.find((n) => n.id === e.blockId);
              const must = block?.data.mustMention ?? [];
              const hit = must.filter((m) => e.text.toLowerCase().includes(m.toLowerCase()));
              return (
                <div key={i} className="rounded-xl border border-line p-4">
                  <div className="flex items-center gap-2 text-[13px] text-muted">
                    {(() => {
                      const sp = agents.find((a) => a.id === block?.data.agentId);
                      return (
                        <>
                          <Avatar agent={sp} size={30} />
                          {sp && (
                            <span className="shrink-0 font-medium text-ink-2">
                              {sp.name} <span className="font-normal text-muted">· {sp.title}</span>
                            </span>
                          )}
                          <span className="min-w-0">{block?.data.text}</span>
                        </>
                      );
                    })()}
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
                  <AnswerMark
                    staff={staff}
                    released={run.review === "approved"}
                    value={run.assessment?.answers?.[String(run.events.indexOf(e))]}
                    suggested={must.length ? (hit.length === must.length ? "met" : hit.length ? "partly" : "not") : undefined}
                    onSave={(v) => updateRun(run.id, { assessment: { ...run.assessment, answers: { ...run.assessment?.answers, [String(run.events.indexOf(e))]: v } } })}
                  />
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

const RATINGS: { value: Rating; label: string; tone: "ok" | "warn" | "danger" }[] = [
  { value: "met", label: "Met", tone: "ok" },
  { value: "partly", label: "Partly met", tone: "warn" },
  { value: "not", label: "Not met", tone: "danger" },
];
const GRADES: Grade[] = ["Not yet competent", "Competent", "Strong"];
const gradeFor = (score: number): Grade => (score >= 85 ? "Strong" : score >= 70 ? "Competent" : "Not yet competent");

/** Trainer comment under a decision; learners see it once the result is released. */
function ItemComment({ staff, released, value, onSave }: { staff: boolean; released: boolean; value?: string; onSave: (v: string) => void }) {
  if (!staff) {
    if (!released || !value) return null;
    return (
      <p className="mt-3 rounded-lg border-l-2 border-brand bg-brand-soft/60 px-3 py-2 text-[13px]">
        <span className="font-semibold text-brand">Trainer: </span>
        {value}
      </p>
    );
  }
  return (
    <Input
      defaultValue={value ?? ""}
      onBlur={(e) => e.target.value.trim() !== (value ?? "") && onSave(e.target.value.trim())}
      placeholder="Add a comment for the learner…"
      className="mt-3 h-9 text-[13px]"
    />
  );
}

/** Mark an open answer Met / Partly met / Not met, with a comment. */
function AnswerMark({
  staff,
  released,
  value,
  suggested,
  onSave,
}: {
  staff: boolean;
  released: boolean;
  value?: { rating?: Rating; comment?: string };
  suggested?: Rating;
  onSave: (v: { rating?: Rating; comment?: string }) => void;
}) {
  if (!staff) {
    if (!released || (!value?.rating && !value?.comment)) return null;
    const r = RATINGS.find((x) => x.value === value.rating);
    return (
      <div className="mt-3 rounded-lg border-l-2 border-brand bg-brand-soft/60 px-3 py-2 text-[13px]">
        <span className="font-semibold text-brand">Trainer: </span>
        {r && <Badge tone={r.tone}>{r.label}</Badge>} {value.comment}
      </div>
    );
  }
  return (
    <div className="mt-3 space-y-2 rounded-lg bg-subtle p-3">
      <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
        <span className="mr-1 font-medium text-ink-2">Your mark:</span>
        {RATINGS.map((r) => (
          <button
            key={r.value}
            onClick={() => onSave({ ...value, rating: r.value })}
            className={cn(
              "h-7 rounded-md border px-2.5 font-medium",
              value?.rating === r.value
                ? r.tone === "ok"
                  ? "border-ok bg-ok-soft text-ok"
                  : r.tone === "warn"
                    ? "border-warn bg-warn-soft text-warn"
                    : "border-danger bg-danger-soft text-danger"
                : "border-line bg-surface text-ink-2 hover:border-line-strong",
            )}
          >
            {r.label}
          </button>
        ))}
        {!value?.rating && suggested && <span className="text-muted">suggested from keywords: {RATINGS.find((r) => r.value === suggested)?.label}</span>}
      </div>
      <Input
        defaultValue={value?.comment ?? ""}
        onBlur={(e) => e.target.value.trim() !== (value?.comment ?? "") && onSave({ ...value, comment: e.target.value.trim() })}
        placeholder="Comment on this answer…"
        className="h-9 bg-surface text-[13px]"
      />
    </div>
  );
}

/** The trainer's overall grade: final score, grade, reason for any change, and feedback. */
function AssessPanel({ run, ruleScore, by, onSave }: { run: Run; ruleScore: number; by: string; onSave: (patch: Partial<Run>) => void }) {
  const current = run.scoreChange?.to ?? run.score ?? ruleScore;
  const [score, setScore] = useState(String(current));
  const [reason, setReason] = useState(run.scoreChange?.reason ?? "");
  const n = Math.round(Number(score));
  const valid = score !== "" && n >= 0 && n <= 100;
  const changed = valid && n !== (run.scoreChange?.from ?? ruleScore);
  const dirty = valid && (n !== current || (changed && reason.trim() !== (run.scoreChange?.reason ?? "")));

  function saveScore() {
    if (!valid) return;
    const from = run.scoreChange?.from ?? ruleScore;
    onSave(
      n === from
        ? { score: from, scoreChange: undefined }
        : { score: n, scoreChange: { from, to: n, reason: reason.trim(), by, at: new Date().toISOString() } },
    );
  }

  return (
    <div className="mt-4 space-y-3 border-t border-line pt-4">
      <div className="text-[13px] font-semibold">Your assessment</div>
      <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
        <span className="text-ink-2">Final score</span>
        <Input type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} className="h-8 w-20" />
        <span className="text-muted">rule-based {run.scoreChange?.from ?? ruleScore}</span>
      </div>
      {changed && <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for changing the score (required)" className="h-9 text-[13px]" />}
      {dirty && (
        <Button size="sm" variant="primary" disabled={changed && !reason.trim()} onClick={saveScore}>
          Save score
        </Button>
      )}
      <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
        <span className="text-ink-2">Grade</span>
        <select
          value={run.assessment?.grade ?? gradeFor(current)}
          onChange={(e) => onSave({ assessment: { ...run.assessment, grade: e.target.value as Grade } })}
          className="h-8 rounded-lg border border-line bg-surface px-2 text-[12.5px]"
        >
          {GRADES.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-[12.5px] text-ink-2">Overall feedback for the learner</label>
        <Textarea
          rows={3}
          defaultValue={run.trainerNote ?? ""}
          onBlur={(e) => e.target.value.trim() !== (run.trainerNote ?? "") && onSave({ trainerNote: e.target.value.trim() || undefined })}
          placeholder="What went well, what to practise next…"
          className="mt-1 text-[13px]"
        />
      </div>
      <p className="text-[11.5px] text-muted">Marks and comments save as you go. The learner sees them once you approve.</p>
    </div>
  );
}
