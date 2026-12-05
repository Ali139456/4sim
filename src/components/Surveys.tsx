"use client";

import { useState } from "react";
import { ArrowRight, ClipboardList } from "lucide-react";
import type { RunSurveys, TestItem } from "@/lib/types";
import { MOTIVATION_ITEMS, SUS_ITEMS, TLX_SCALES, mean, susScore, testScore } from "@/lib/surveys";
import { Button, cn } from "@/components/ui";

const now = () => new Date().toISOString();

function Shell({ step, steps, title, intro, children }: { step?: number; steps?: number; title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-2xl rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-brand">
          <ClipboardList size={14} /> Questionnaire
        </span>
        {steps && steps > 1 && (
          <span className="font-mono text-[12px] text-muted">
            {step} / {steps}
          </span>
        )}
      </div>
      <h2 className="mt-2 text-[19px] font-semibold tracking-tight">{title}</h2>
      <p className="mt-1 text-[13.5px] text-muted">{intro}</p>
      <div className="mt-5 space-y-5">{children}</div>
    </div>
  );
}

/** Multiple-choice knowledge test (used before and after the simulation). */
function TestQuestions({ items, answers, set }: { items: TestItem[]; answers: number[]; set: (a: number[]) => void }) {
  return (
    <>
      {items.map((it, i) => (
        <fieldset key={it.id}>
          <legend className="text-[14px] font-medium">
            {i + 1}. {it.question}
          </legend>
          <div className="mt-2 grid gap-1.5">
            {it.options.map((o, k) => (
              <label
                key={k}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-[13.5px] transition-colors",
                  answers[i] === k ? "border-brand bg-brand-soft" : "border-line hover:bg-subtle",
                )}
              >
                <input type="radio" name={`q-${it.id}`} checked={answers[i] === k} onChange={() => set(Object.assign([...answers], { [i]: k }))} className="accent-[var(--brand)]" />
                {o}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </>
  );
}

function Likert({ label, n, value, onChange, low, high }: { label: string; n: number; value?: number; onChange: (v: number) => void; low: string; high: string }) {
  return (
    <div role="radiogroup" aria-label={label}>
      <div className="text-[14px] font-medium">{label}</div>
      <div className="mt-2 flex gap-1.5">
        {Array.from({ length: n }, (_, k) => k + 1).map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            aria-label={`${v} of ${n}`}
            onClick={() => onChange(v)}
            className={cn(
              "h-10 flex-1 rounded-lg border font-mono text-[13px] transition-colors",
              value === v ? "border-brand bg-brand text-white" : "border-line hover:bg-subtle",
            )}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11.5px] text-muted">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  );
}

/** Before the simulation: the knowledge pre-test. */
export function PreTest({ items, onDone, onSkip }: { items: TestItem[]; onDone: (s: NonNullable<RunSurveys["pre"]>) => void; onSkip: () => void }) {
  const [answers, setAnswers] = useState<number[]>([]);
  const complete = items.every((_, i) => answers[i] !== undefined);
  return (
    <Shell title="Before you start: a short check" intro={`${items.length} quick questions about what you already know. It doesn't count towards your result. You'll see the same questions at the end.`}>
      <TestQuestions items={items} answers={answers} set={setAnswers} />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled={!complete} onClick={() => onDone({ answers, score: testScore(items, answers), at: now() })}>
          Start the simulation <ArrowRight size={15} />
        </Button>
        <button className="text-[13px] text-muted hover:text-ink" onClick={onSkip}>
          Skip the check
        </button>
      </div>
    </Shell>
  );
}

/** After the simulation: knowledge post-test, NASA-TLX, motivation and (once) SUS. */
export function PostSurveys({
  due,
  items,
  onDone,
  onSkip,
}: {
  due: { post: boolean; tlx: boolean; motivation: boolean; sus: boolean };
  items: TestItem[];
  onDone: (s: RunSurveys) => void;
  onSkip: () => void;
}) {
  const pages = (["post", "tlx", "motivation", "sus"] as const).filter((k) => due[k]);
  const [page, setPage] = useState(0);
  const [post, setPost] = useState<number[]>([]);
  const [tlx, setTlx] = useState<Record<string, number>>({});
  const [mot, setMot] = useState<number[]>([]);
  const [sus, setSus] = useState<number[]>([]);
  if (!pages.length) return null;
  const key = pages[page];

  const complete =
    key === "post"
      ? items.every((_, i) => post[i] !== undefined)
      : key === "tlx"
        ? TLX_SCALES.every((s) => tlx[s.key] !== undefined)
        : key === "motivation"
          ? MOTIVATION_ITEMS.every((_, i) => mot[i] !== undefined)
          : SUS_ITEMS.every((_, i) => sus[i] !== undefined);

  function next() {
    if (page < pages.length - 1) return setPage(page + 1);
    const at = now();
    const out: RunSurveys = {};
    if (due.post) out.post = { answers: post, score: testScore(items, post), at };
    if (due.tlx) out.tlx = { scores: tlx, raw: mean(Object.values(tlx)), at };
    if (due.motivation) out.motivation = { answers: mot, mean: mean(mot), at };
    if (due.sus) out.sus = { answers: sus, score: susScore(sus), at };
    onDone(out);
  }

  const common = { step: page + 1, steps: pages.length };
  return (
    <div>
      {key === "post" && (
        <Shell {...common} title="The same check again" intro="The questions from the start. This shows what you learned; it doesn't change your result.">
          <TestQuestions items={items} answers={post} set={setPost} />
        </Shell>
      )}
      {key === "tlx" && (
        <Shell {...common} title="How demanding was it?" intro="Move each slider to show how you experienced this simulation (NASA-TLX).">
          {TLX_SCALES.map((s) => (
            <div key={s.key}>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={`tlx-${s.key}`} className="text-[14px] font-medium">
                  {s.label}
                </label>
                <span className="font-mono text-[12px] text-muted">{tlx[s.key] ?? "–"}</span>
              </div>
              <div className="text-[12.5px] text-muted">{s.q}</div>
              <input
                id={`tlx-${s.key}`}
                type="range"
                min={0}
                max={100}
                step={5}
                value={tlx[s.key] ?? 50}
                onChange={(e) => { const v = Number(e.target.value); setTlx((cur) => ({ ...cur, [s.key]: v })); }}
                onClick={(e) => { const v = Number((e.target as HTMLInputElement).value); setTlx((cur) => ({ ...cur, [s.key]: v })); }}
                className={cn("mt-2 w-full accent-[var(--brand)]", tlx[s.key] === undefined && "opacity-50")}
              />
              <div className="flex justify-between text-[11.5px] text-muted">
                <span>{s.low}</span>
                <span>{s.high}</span>
              </div>
            </div>
          ))}
        </Shell>
      )}
      {key === "motivation" && (
        <Shell {...common} title="How do you feel about it?" intro="How much do you agree? 1 = not at all, 7 = completely.">
          {MOTIVATION_ITEMS.map((q, i) => (
            <Likert key={i} label={q} n={7} value={mot[i]} onChange={(v) => setMot((cur) => Object.assign([...cur], { [i]: v }))} low="Not at all" high="Completely" />
          ))}
        </Shell>
      )}
      {key === "sus" && (
        <Shell {...common} title="About 4SiM itself" intro="Asked only once. How much do you agree? 1 = strongly disagree, 5 = strongly agree (System Usability Scale).">
          {SUS_ITEMS.map((q, i) => (
            <Likert key={i} label={q} n={5} value={sus[i]} onChange={(v) => setSus((cur) => Object.assign([...cur], { [i]: v }))} low="Strongly disagree" high="Strongly agree" />
          ))}
        </Shell>
      )}
      <div className="mx-auto mt-4 flex max-w-2xl flex-wrap items-center gap-3">
        <Button variant="primary" disabled={!complete} onClick={next}>
          {page < pages.length - 1 ? "Next" : "Finish and see my result"} <ArrowRight size={15} />
        </Button>
        {page > 0 && <Button onClick={() => setPage(page - 1)}>Back</Button>}
        <button className="text-[13px] text-muted hover:text-ink" onClick={onSkip}>
          Skip the questionnaire
        </button>
      </div>
    </div>
  );
}
