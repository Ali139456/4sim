"use client";

import { useState } from "react";
import { CheckCircle2, FileText, Lightbulb, XCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { answerPoints, openAnswers } from "@/lib/engine";
import { learnerDocs, retrieve, scenarioDocIds } from "@/lib/docs";
import type { KnowledgeDoc, Run, Scenario } from "@/lib/types";
import { Card, cn } from "@/components/ui";
import { DocViewer } from "@/components/play/CaseDocs";
import { MdInline } from "@/components/Markdown";

/** Pre/post knowledge check: scores, gain and what changed per question (T5). */
export function KnowledgeCheck({
  run,
  scenario,
}: {
  run: Run;
  scenario: Scenario;
}) {
  const t = useT();
  const items = scenario.testItems ?? [];
  const pre = run.surveys?.pre;
  const post = run.surveys?.post;
  if (!items.length || (!pre && !post)) return null;
  const gain = pre && post ? post.score - pre.score : null;
  return (
    <Card className="p-7">
      <h2 className="font-semibold">{t("Your knowledge check")}</h2>
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        {[
          { label: t("Before"), value: pre ? `${pre.score}%` : "–" },
          { label: t("After"), value: post ? `${post.score}%` : "–" },
          {
            label: t("Change"),
            value: gain == null ? "–" : `${gain > 0 ? "+" : ""}${gain}%`,
            tone:
              gain == null
                ? ""
                : gain > 0
                  ? "text-ok"
                  : gain < 0
                    ? "text-danger"
                    : "",
          },
        ].map((x) => (
          <div
            key={x.label}
            className="rounded-xl border border-line bg-subtle/60 p-3"
          >
            <div className={cn("font-mono text-[22px] font-semibold", x.tone)}>
              {x.value}
            </div>
            <div className="text-[11.5px] text-muted">{x.label}</div>
          </div>
        ))}
      </div>
      <ol className="mt-5 space-y-3">
        {items.map((it, i) => {
          const before = pre ? pre.answers[i] === it.correct : null;
          const after = post ? post.answers[i] === it.correct : null;
          const status =
            before === false && after
              ? "Improved"
              : before && after === false
                ? "Slipped"
                : after
                  ? "Correct"
                  : after === false
                    ? "Still to learn"
                    : "";
          return (
            <li key={it.id} className="rounded-xl border border-line p-3.5">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[14px] font-medium">
                  {i + 1}. <MdInline text={it.question} />
                </span>
                {status && (
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-medium",
                      status === "Improved" || status === "Correct"
                        ? "bg-ok-soft text-ok"
                        : "bg-warn-soft text-warn",
                    )}
                  >
                    {t(status)}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted">
                {before != null && (
                  <span className="inline-flex items-center gap-1">
                    {before ? (
                      <CheckCircle2 size={13} className="text-ok" />
                    ) : (
                      <XCircle size={13} className="text-danger" />
                    )}{" "}
                    {t("Before")}
                  </span>
                )}
                {after != null && (
                  <span className="inline-flex items-center gap-1">
                    {after ? (
                      <CheckCircle2 size={13} className="text-ok" />
                    ) : (
                      <XCircle size={13} className="text-danger" />
                    )}{" "}
                    {t("After")}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[13px]">
                <span className="text-muted">{t("Correct answer:")} </span>
                {it.options[it.correct]}
              </p>
              {it.explanation && (
                <p className="mt-0.5 text-[12.5px] text-ink-2">
                  {it.explanation}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

/** "Next steps": the lowest-scoring written answers, with documents to read (T5). */
export function NextSteps({ run, scenario }: { run: Run; scenario: Scenario }) {
  const t = useT();
  const agents = useStore((s) => s.agents);
  const knowledge = useStore((s) => s.knowledge);
  const [open, setOpen] = useState<KnowledgeDoc | null>(null);
  const linked = new Set(scenarioDocIds(scenario, agents));
  const docs = knowledge.filter((d) => linked.has(d.id) && d.approved);
  const visible = new Set(
    learnerDocs(scenario, agents, knowledge).map((d) => d.id),
  );
  const weak = openAnswers(scenario, run)
    .map((a) => ({ a, p: answerPoints(run, a.key) }))
    .filter(
      (x): x is typeof x & { p: NonNullable<typeof x.p> } =>
        !!x.p && x.p.points < 70,
    )
    .sort((x, y) => x.p.points - y.p.points)
    .slice(0, 3);
  if (!weak.length) return null;
  return (
    <Card className="p-7">
      <h2 className="flex items-center gap-2 font-semibold">
        <Lightbulb size={17} className="text-warn" /> {t("Next steps")}
      </h2>
      <p className="mt-0.5 text-[12.5px] text-muted">
        {t("Where your written answers had the most room to grow.")}
      </p>
      <ul className="mt-4 space-y-3">
        {weak.map(({ a }) => {
          const b = a.block;
          const missed = (b?.data.mustMention ?? []).filter(
            (m) => !a.event.text.toLowerCase().includes(m.toLowerCase()),
          );
          const refs = retrieve(
            `${b?.data.text ?? ""} ${b?.data.rubric ?? ""}`,
            docs,
            2,
          );
          return (
            <li key={a.key} className="rounded-xl border border-line p-3.5">
              <div className="text-[13.5px] font-medium">
                {b?.data.title ? (
                  <MdInline text={b.data.title} />
                ) : (
                  t("Written answer")
                )}
              </div>
              {b?.data.rubric && (
                <p className="mt-1 text-[13px] text-ink-2">
                  {t("A strong answer:")} <MdInline text={b.data.rubric} />
                </p>
              )}
              {missed.length > 0 && (
                <p className="mt-1 text-[12.5px] text-muted">
                  {t("Not yet mentioned:")} {missed.join(", ")}
                </p>
              )}
              {refs.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {refs.map((r) =>
                    visible.has(r.docId) ? (
                      <button
                        key={r.docId}
                        onClick={() =>
                          setOpen(docs.find((d) => d.id === r.docId) ?? null)
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[11.5px] text-brand hover:border-brand"
                      >
                        <FileText size={11} /> {t("Read:")} {r.title}
                      </button>
                    ) : (
                      <span
                        key={r.docId}
                        className="inline-flex items-center gap-1 rounded-full bg-subtle px-2 py-0.5 text-[11.5px] text-muted"
                      >
                        <FileText size={11} /> {r.title}
                      </span>
                    ),
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <DocViewer doc={open} onClose={() => setOpen(null)} />
    </Card>
  );
}
