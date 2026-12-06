"use client";

import { nanoid } from "nanoid";
import { positionBias } from "@/lib/surveys";
import { Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Scenario, TestItem } from "@/lib/types";
import { researchOf } from "@/lib/surveys";
import { useT } from "@/lib/i18n";
import { Button, Card, Field, IconButton, Input, cn } from "../ui";

const SURVEYS = [
  {
    key: "pre",
    label: "Knowledge test before",
    text: "Learners answer your test questions before the simulation starts.",
  },
  {
    key: "post",
    label: "Knowledge test after",
    text: "The same questions at the end, to measure learning (pre/post gain).",
  },
  {
    key: "tlx",
    label: "Workload (NASA-TLX)",
    text: "Six sliders on mental demand, time pressure, effort and frustration.",
  },
  {
    key: "motivation",
    label: "Motivation and confidence",
    text: "Four short statements, 1 to 7.",
  },
  {
    key: "sus",
    label: "Usability (SUS)",
    text: "Ten standard statements about 4SiM. Asked only once per learner.",
  },
] as const;

/** Research questionnaires per simulation (PRD R10-R15). */
export function ResearchTab({ scenario }: { scenario: Scenario }) {
  const t = useT();
  const updateScenario = useStore((s) => s.updateScenario);
  const runs = useStore((s) => s.runs);
  const items = scenario.testItems ?? [];
  const settings = researchOf(scenario);
  const setItems = (testItems: TestItem[]) =>
    updateScenario(scenario.id, { testItems });
  const setItem = (i: number, patch: Partial<TestItem>) =>
    setItems(items.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  const answered = runs.filter(
    (r) => r.scenarioId === scenario.id && r.surveys && !r.surveys.skipped,
  ).length;

  return (
    <div className="mx-auto grid max-w-5xl gap-6 p-4 sm:p-8 lg:grid-cols-[1fr_320px]">
      <Card className="space-y-5 p-6">
        <div>
          <h2 className="text-[16px] font-semibold">{t("Knowledge test")}</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            {t(
              "Multiple-choice questions asked before and after the simulation. Mark the right answer with the round button.",
            )}
          </p>
        </div>
        {items.length === 0 && (
          <div className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-muted">
            {t(
              "No questions yet. Add 3 to 5 for a useful pre/post comparison.",
            )}
          </div>
        )}
        {items.map((it, i) => (
          <div
            key={it.id}
            className="space-y-2.5 rounded-xl border border-line p-4"
          >
            <div className="flex items-start gap-2">
              <span className="mt-2 font-mono text-[12px] text-muted">
                {i + 1}.
              </span>
              <Input
                value={it.question}
                placeholder={t("Question")}
                onChange={(e) => setItem(i, { question: e.target.value })}
                aria-label={t("Question {n}", { n: i + 1 })}
              />
              <IconButton
                label={t("Delete question")}
                onClick={() => setItems(items.filter((_, k) => k !== i))}
              >
                <Trash2 size={15} />
              </IconButton>
            </div>
            {it.options.map((o, k) => (
              <div key={k} className="flex items-center gap-2 pl-5">
                <input
                  type="radio"
                  name={`correct-${it.id}`}
                  checked={it.correct === k}
                  onChange={() => setItem(i, { correct: k })}
                  aria-label={t("Option {n} is correct", { n: k + 1 })}
                  className="accent-[var(--ok)]"
                />
                <Input
                  value={o}
                  placeholder={t("Option {n}", { n: k + 1 })}
                  onChange={(e) =>
                    setItem(i, {
                      options: it.options.map((x, j) =>
                        j === k ? e.target.value : x,
                      ),
                    })
                  }
                  className={cn("h-9", it.correct === k && "border-ok")}
                />
                {it.options.length > 2 && (
                  <IconButton
                    label={t("Remove option")}
                    onClick={() =>
                      setItem(i, {
                        options: it.options.filter((_, j) => j !== k),
                        correct:
                          it.correct === k
                            ? 0
                            : it.correct > k
                              ? it.correct - 1
                              : it.correct,
                      })
                    }
                  >
                    <Trash2 size={14} />
                  </IconButton>
                )}
              </div>
            ))}
            {it.options.length < 5 && (
              <button
                className="pl-11 text-[12.5px] text-brand hover:underline"
                onClick={() => setItem(i, { options: [...it.options, ""] })}
              >
                {t("Add option")}
              </button>
            )}
            <Input
              value={it.explanation ?? ""}
              placeholder={t(
                "Why this answer is right (one line, shown in the debrief)",
              )}
              onChange={(e) =>
                setItem(i, { explanation: e.target.value || undefined })
              }
              aria-label={t("Explanation for question {n}", { n: i + 1 })}
              className="h-9 text-[13px]"
            />
          </div>
        ))}
        {(() => {
          const bias = positionBias(items);
          return bias ? (
            <p
              className="rounded-lg bg-warn-soft px-3 py-2 text-[12.5px] text-warn"
              role="status"
            >
              {t(
                "The right answer is option {letter} in {pct}% of the questions. Learners can guess the pattern: mix up the positions. (Options are also shuffled for each learner.)",
                {
                  letter: String.fromCharCode(65 + bias.position),
                  pct: Math.round(bias.share * 100),
                },
              )}
            </p>
          ) : null;
        })()}
        <Button
          onClick={() =>
            setItems([
              ...items,
              {
                id: `t-${nanoid(6)}`,
                question: "",
                options: ["", "", ""],
                correct: 0,
              },
            ])
          }
        >
          <Plus size={15} /> {t("Add question")}
        </Button>
      </Card>

      <div className="space-y-4">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold">{t("Questionnaires")}</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">
            {t(
              "Asked to learners only, never in play-tests. Learners can skip them.",
            )}
          </p>
          <div className="mt-3 space-y-2">
            {SURVEYS.map((s) => {
              const on = settings[s.key];
              const needsItems =
                (s.key === "pre" || s.key === "post") && items.length === 0;
              return (
                <label
                  key={s.key}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-xl p-2.5 hover:bg-subtle",
                    needsItems && "opacity-60",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={on && !needsItems}
                    disabled={needsItems}
                    onChange={(e) =>
                      updateScenario(scenario.id, {
                        research: {
                          ...scenario.research,
                          [s.key]: e.target.checked,
                        },
                      })
                    }
                    className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand)]"
                  />
                  <span>
                    <span className="block text-[13.5px] font-medium">
                      {t(s.label)}
                    </span>
                    <span className="block text-[12px] text-muted">
                      {needsItems ? t("Add test questions first.") : t(s.text)}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </Card>
        <Field label={t("Answers so far")}>
          <div className="rounded-xl border border-line bg-surface px-4 py-3 text-[13px] text-muted">
            <span className="font-mono text-[20px] font-semibold text-ink">
              {answered}
            </span>{" "}
            {t("runs with questionnaire answers")}
          </div>
        </Field>
      </div>
    </div>
  );
}
