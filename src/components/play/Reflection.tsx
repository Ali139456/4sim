"use client";

import { useId, useState } from "react";
import { ArrowRight, NotebookPen } from "lucide-react";
import type { Run } from "@/lib/types";
import { Button } from "@/components/ui";
import { useT } from "@/lib/i18n";

export const DEFAULT_REFLECTION = ["What would you do differently next time?", "What will you use at work from this simulation?"];

/** Reflection step after the last block, before the questionnaires (T5). */
export function ReflectionStep({ prompts, onDone }: { prompts: string[]; onDone: (r: NonNullable<Run["reflection"]>) => void }) {
  const [answers, setAnswers] = useState<string[]>(prompts.map(() => ""));
  const id = useId();
  const t = useT();
  const missing = answers.filter((a) => a.trim().length < 3).length;
  return (
    <div className="mx-auto w-full max-w-2xl rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <span className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-brand">
        <NotebookPen size={14} /> {t("Reflection")}
      </span>
      <h2 className="mt-2 text-[19px] font-semibold tracking-tight">{t("Look back before you see your result")}</h2>
      <p className="mt-1 text-[13.5px] text-muted">{t("A few sentences each. Your trainer reads these; they help you remember what you learned.")}</p>
      <div className="mt-5 space-y-4">
        {prompts.map((p, i) => (
          <div key={i}>
            <label htmlFor={`${id}-${i}`} className="text-[14px] font-medium">
              {t(p)}
            </label>
            <textarea
              id={`${id}-${i}`}
              value={answers[i]}
              onChange={(e) => setAnswers(Object.assign([...answers], { [i]: e.target.value }))}
              rows={3}
              className="mt-1.5 w-full resize-y rounded-xl border border-line-strong/70 px-3 py-2.5 text-[14px] focus:border-brand focus:outline-none"
            />
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          disabled={missing > 0}
          onClick={() => {
            const at = new Date().toISOString();
            onDone(prompts.map((prompt, i) => ({ prompt, text: answers[i].trim(), at })));
          }}
        >
          {t("continue")} <ArrowRight size={15} />
        </Button>
        {missing > 0 && (
          <span className="text-[12.5px] text-muted" aria-live="polite">
            {missing === prompts.length && missing === 2
              ? t("Answer both questions to continue.")
              : t.n(missing, "Answer {n} more question to continue.", "Answer {n} more questions to continue.")}
          </span>
        )}
      </div>
    </div>
  );
}
