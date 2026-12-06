"use client";

// Debrief cards for the newer play features: the AI Advisor (PRD A44), error types (S35), level,
// team and retention runs (S12, P16, AD04), supervisor corrections (A13), the verifiable
// certificate (AS09) and the supervisor transfer survey (AS10).

import Link from "next/link";
import { useState } from "react";
import {
  Award,
  Bot,
  Briefcase,
  CheckCircle2,
  PencilLine,
  XCircle,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { ERROR_TYPES, adviceSummary, errorsInRun } from "@/lib/adapt";
import type { Run, Scenario } from "@/lib/types";
import { MdInline } from "@/components/Markdown";
import { Badge, Button, Card, Input, Textarea, cn } from "../ui";

export function AdvisorCard({
  run,
  scenario,
}: {
  run: Run;
  scenario: Scenario;
}) {
  const t = useT();
  const { rows, calibrated, total } = adviceSummary(run);
  if (!rows.length) return null;
  return (
    <Card className="p-7">
      <h2 className="flex items-center gap-2 font-semibold">
        <Bot size={17} className="text-ai" /> {t("The AI Advisor's advice")}
      </h2>
      <p className="mt-1 text-[13px] text-muted">
        {t(
          "{name} was wrong on purpose some of the time. Good use of automation means following it when it is right and catching it when it is wrong.",
          {
            name: scenario.advisor?.name ?? t("The Advisor"),
          },
        )}
      </p>
      <div className="mt-3 text-[14px]">
        <b>
          {t("{n} of {total} calls handled well", { n: calibrated, total })}
        </b>
      </div>
      <ul className="mt-3 space-y-2">
        {rows.map(({ advice, followed }, i) => {
          const good = followed != null && followed === advice.right;
          return (
            <li key={i} className="flex items-start gap-2 text-[13.5px]">
              {good ? (
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-ok" />
              ) : (
                <XCircle size={16} className="mt-0.5 shrink-0 text-danger" />
              )}
              <span>
                “<MdInline text={advice.label} />
                ”:{" "}
                {advice.right
                  ? t("the advice was right")
                  : t("the advice was wrong")}
                ,{" "}
                {followed == null
                  ? t("no decision made")
                  : followed
                    ? t("you followed it")
                    : t("you did not follow it")}
                .
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function ErrorTypesCard({
  run,
  scenario,
}: {
  run: Run;
  scenario: Scenario;
}) {
  const t = useT();
  const errors = errorsInRun(scenario, run);
  if (!errors.length) return null;
  const counts = ERROR_TYPES.map((x) => ({
    ...x,
    n: errors.filter((e) => e.type === x.value).length,
  })).filter((x) => x.n);
  return (
    <Card className="p-7">
      <h2 className="font-semibold">{t("Kinds of error in your choices")}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {counts.map((c) => (
          <Badge
            key={c.value}
            tone={c.value === "violation" ? "danger" : "warn"}
          >
            {t(c.label)} × {c.n}
          </Badge>
        ))}
      </div>
      <ul className="mt-3 space-y-2 text-[13.5px]">
        {errors.map((e, i) => (
          <li key={i}>
            <b>{t(ERROR_TYPES.find((x) => x.value === e.type)!.label)}</b>: “
            <MdInline text={e.label} />”
            <span className="text-muted">
              {" "}
              · {t(ERROR_TYPES.find((x) => x.value === e.type)!.hint)}
            </span>
            {e.feedback && (
              <div className="text-ink-2">
                <MdInline text={e.feedback} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Level, team and retention-run context, shown above the decisions. */
export function PlayContext({ run }: { run: Run }) {
  const t = useT();
  if (!run.level && !run.team?.length && run.mode !== "retention") return null;
  return (
    <div className="flex flex-wrap gap-2 text-[12.5px]">
      {run.level && (
        <Badge tone="brand">{t("Level {level}", { level: run.level })}</Badge>
      )}
      {run.mode === "retention" && (
        <Badge tone="ai">{t("Retention run")}</Badge>
      )}
      {run.team?.length ? (
        <Badge>{t("Team: {names}", { names: run.team.join(", ") })}</Badge>
      ) : null}
    </div>
  );
}

/**
 * A supervisor corrects a character's reply (PRD A13). The correction is saved on the run and as a
 * draft knowledge note for the character; once approved in the Knowledge base, the character uses it.
 */
export function CorrectReply({
  run,
  index,
  agentId,
  text,
}: {
  run: Run;
  index: number;
  agentId: string;
  text: string;
}) {
  const t = useT();
  const session = useStore((s) => s.session)!;
  const agents = useStore((s) => s.agents);
  const knowledge = useStore((s) => s.knowledge);
  const updateRun = useStore((s) => s.updateRun);
  const addDoc = useStore((s) => s.addDoc);
  const updateAgent = useStore((s) => s.updateAgent);
  const existing = run.corrections?.[String(index)];
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(existing?.text ?? "");
  const agent = agents.find((a) => a.id === agentId);
  const doc = existing?.docId
    ? knowledge.find((d) => d.id === existing.docId)
    : undefined;
  if (existing && !open)
    return (
      <div className="mt-1 rounded-lg border border-ok/30 bg-ok-soft/40 px-2.5 py-1.5 text-[12.5px]">
        <b>{t("Correction by {name}:", { name: existing.by })}</b>{" "}
        {existing.text}
        <span className="ml-1 text-muted">
          ·{" "}
          {doc?.status === "approved" || doc?.approved
            ? t("approved, in the character's knowledge")
            : t("waiting for approval in the Knowledge base")}
        </span>
      </div>
    );
  if (!open)
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-brand hover:underline"
      >
        <PencilLine size={12} /> {t("Correct this answer")}
      </button>
    );
  const save = () => {
    const at = new Date().toISOString();
    const d = addDoc({
      title: `Correction for ${agent?.name ?? "character"}: ${text.slice(0, 50)}${text.length > 50 ? "…" : ""}`,
      kind: "Note",
      content: `A supervisor corrected this reply.\n\nThe character said: "${text}"\n\nThe correct answer: ${value.trim()}`,
      approved: false,
      status: "draft",
      learnerVisible: false,
    });
    if (agent)
      updateAgent(agent.id, { knowledgeIds: [...agent.knowledgeIds, d.id] });
    updateRun(run.id, {
      corrections: {
        ...run.corrections,
        [String(index)]: {
          text: value.trim(),
          by: session.name,
          at,
          docId: d.id,
        },
      },
    });
    setOpen(false);
  };
  return (
    <div className="mt-1 space-y-1.5 rounded-lg border border-line p-2.5">
      <label className="text-[12px] font-medium" htmlFor={`fix-${index}`}>
        {t("What should {name} have said?", {
          name: agent?.name ?? t("the character"),
        })}
      </label>
      <Textarea
        id={`fix-${index}`}
        rows={2}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="primary"
          disabled={value.trim().length < 5}
          onClick={save}
        >
          {t("Save correction")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          {t("Cancel")}
        </Button>
        <span className="self-center text-[11.5px] text-muted">
          {t(
            "Added to the character's knowledge after approval in the Knowledge base.",
          )}
        </span>
      </div>
    </div>
  );
}

/** Link to the printable, verifiable certificate (PRD AS09): only after the trainer approved a pass. */
export function CertificateLink({
  run,
  passed,
}: {
  run: Run;
  passed: boolean;
}) {
  const t = useT();
  if (run.review !== "approved" || !passed || run.learner.endsWith("(test)"))
    return null;
  return (
    <Link
      href={`/cert/${run.id}`}
      target="_blank"
      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-2 text-[13px] font-medium hover:bg-subtle"
    >
      <Award size={15} className="text-warn" /> {t("Certificate (PDF)")}
    </Link>
  );
}

export const TRANSFER_QUESTIONS = [
  "Applies what was trained in daily work.",
  "Recognises the situation trained here when it happens on the job.",
  "Follows the safety-critical rules under time pressure.",
  "Asks the right people for facts before deciding.",
  "Explains the reasons for decisions to the team.",
];

/** Supervisor transfer survey (PRD AS10): the learner agrees and names the supervisor; staff record the answers. */
export function TransferCard({
  run,
  staff,
  mine,
}: {
  run: Run;
  staff: boolean;
  mine: boolean;
}) {
  const t = useT();
  const session = useStore((s) => s.session)!;
  const updateRun = useStore((s) => s.updateRun);
  const [agree, setAgree] = useState(false);
  const [sup, setSup] = useState("");
  const [answers, setAnswers] = useState<number[]>(
    run.transfer?.answers ?? TRANSFER_QUESTIONS.map(() => 0),
  );
  const [comment, setComment] = useState(run.transfer?.comment ?? "");
  const tr = run.transfer;
  if (run.review !== "approved" || run.learner.endsWith("(test)")) return null;
  if (!tr && !mine) return null;
  return (
    <Card className="p-7">
      <h2 className="flex items-center gap-2 font-semibold">
        <Briefcase size={17} className="text-brand" /> {t("Back at work")}
      </h2>
      {!tr && mine && (
        <div className="mt-2 space-y-3 text-[13.5px]">
          <p className="text-ink-2">
            {t(
              "A few weeks from now, your supervisor can answer five short questions on whether this training shows in your work. Only with your consent; you can withdraw it on My data.",
            )}
          </p>
          <div className="max-w-sm">
            <Input
              value={sup}
              onChange={(e) => setSup(e.target.value)}
              placeholder={t("Supervisor's name")}
              aria-label={t("Supervisor's name")}
            />
          </div>
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              className="mt-1"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
            />
            <span>
              {t(
                "I agree that my supervisor is asked about how I apply this training, and that the answers are added to this result.",
              )}
            </span>
          </label>
          <Button
            variant="primary"
            disabled={!agree || sup.trim().length < 2}
            onClick={() => {
              const at = new Date().toISOString();
              updateRun(run.id, {
                transfer: {
                  consentAt: at,
                  requestedAt: at,
                  supervisor: sup.trim(),
                },
              });
            }}
          >
            {t("Ask my supervisor")}
          </Button>
        </div>
      )}
      {tr && !tr.answers && (
        <div className="mt-2 text-[13.5px]">
          <p className="text-ink-2">
            {t("Waiting for {name} to answer. Asked on {date}.", {
              name: tr.supervisor,
              date: new Date(tr.requestedAt).toLocaleDateString(),
            })}
          </p>
          {mine && (
            <button
              className="mt-1 text-[12.5px] text-danger hover:underline"
              onClick={() => updateRun(run.id, { transfer: undefined })}
            >
              {t("Withdraw my consent")}
            </button>
          )}
          {staff && (
            <div className="mt-4 space-y-3">
              <p className="text-[12.5px] text-muted">
                {t(
                  "Record the answers of {name} (1 = not at all, 5 = fully):",
                  {
                    name: tr.supervisor,
                  },
                )}
              </p>
              {TRANSFER_QUESTIONS.map((q, i) => (
                <div key={q} className="flex flex-wrap items-center gap-3">
                  <span className="min-w-[260px] flex-1">{t(q)}</span>
                  <div
                    className="flex gap-1"
                    role="radiogroup"
                    aria-label={t(q)}
                  >
                    {[1, 2, 3, 4, 5].map((v) => (
                      <button
                        key={v}
                        role="radio"
                        aria-checked={answers[i] === v}
                        onClick={() =>
                          setAnswers(answers.map((x, j) => (j === i ? v : x)))
                        }
                        className={cn(
                          "h-8 w-8 rounded-lg border text-[13px]",
                          answers[i] === v
                            ? "border-brand bg-brand text-white"
                            : "border-line hover:bg-subtle",
                        )}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <Textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={t("Supervisor's comment (optional)")}
                aria-label={t("Supervisor's comment (optional)")}
              />
              <Button
                variant="primary"
                disabled={answers.some((a) => !a)}
                onClick={() =>
                  updateRun(run.id, {
                    transfer: {
                      ...tr,
                      answers,
                      comment: comment.trim() || undefined,
                      by: session.name,
                      at: new Date().toISOString(),
                    },
                  })
                }
              >
                {t("Save the supervisor's answers")}
              </Button>
            </div>
          )}
        </div>
      )}
      {tr?.answers && (
        <div className="mt-3 space-y-1.5 text-[13.5px]">
          <p className="text-muted">
            {tr.supervisor}, {tr.at ? new Date(tr.at).toLocaleDateString() : ""}{" "}
            ·{" "}
            {t("average {n} of 5", {
              n: (
                tr.answers.reduce((a, b) => a + b, 0) / tr.answers.length
              ).toFixed(1),
            })}
          </p>
          {TRANSFER_QUESTIONS.map((q, i) => (
            <div key={q} className="flex items-center justify-between gap-3">
              <span>{t(q)}</span>
              <span className="font-mono">{tr.answers![i]}/5</span>
            </div>
          ))}
          {tr.comment && (
            <p className="mt-2 italic text-ink-2">“{tr.comment}”</p>
          )}
        </div>
      )}
    </Card>
  );
}
