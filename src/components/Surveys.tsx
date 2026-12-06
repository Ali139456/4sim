"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ClipboardList } from "lucide-react";
import type { RunSurveys, TestItem } from "@/lib/types";
import {
  MOTIVATION_ITEMS,
  SUS_ITEMS,
  TLX_SCALES,
  pageComplete,
  postPagePatch,
  postPages,
  shuffleOrder,
  testScore,
} from "@/lib/surveys";
import { Button, cn } from "@/components/ui";
import { useT, type T } from "@/lib/i18n";

const now = () => new Date().toISOString();

function Shell({
  step,
  steps,
  title,
  intro,
  children,
}: {
  step?: number;
  steps?: number;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  const t = useT();
  return (
    <div className="mx-auto w-full max-w-2xl rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-brand">
          <ClipboardList size={14} /> {t("Questionnaire")}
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
function TestQuestions({
  items,
  answers,
  set,
  order,
}: {
  items: TestItem[];
  answers: number[];
  set: (a: number[]) => void;
  order?: number[][];
}) {
  return (
    <>
      {items.map((it, i) => (
        <fieldset key={it.id}>
          <legend className="text-[14px] font-medium">
            {i + 1}. {it.question}
          </legend>
          <div className="mt-2 grid gap-1.5">
            {(order?.[i] ?? it.options.map((_, k) => k))
              .map((k) => [it.options[k], k] as const)
              .map(([o, k]) => (
                <label
                  key={k}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-[13.5px] transition-colors",
                    answers[i] === k
                      ? "border-brand bg-brand-soft"
                      : "border-line hover:bg-subtle",
                  )}
                >
                  <input
                    type="radio"
                    name={`q-${it.id}`}
                    checked={answers[i] === k}
                    onChange={() =>
                      set(Object.assign([...answers], { [i]: k }))
                    }
                    className="accent-[var(--brand)]"
                  />
                  {o}
                </label>
              ))}
          </div>
        </fieldset>
      ))}
    </>
  );
}

function Likert({
  label,
  n,
  value,
  onChange,
  low,
  high,
}: {
  label: string;
  n: number;
  value?: number;
  onChange: (v: number) => void;
  low: string;
  high: string;
}) {
  const t = useT();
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
            aria-label={t("{v} of {n}", { v, n })}
            onClick={() => onChange(v)}
            className={cn(
              "h-10 flex-1 rounded-lg border font-mono text-[13px] transition-colors",
              value === v
                ? "border-brand bg-brand text-white"
                : "border-line hover:bg-subtle",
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
export function PreTest({
  items,
  seed,
  onDone,
  onSkip,
}: {
  items: TestItem[];
  seed: string;
  onDone: (s: NonNullable<RunSurveys["pre"]>) => void;
  onSkip: () => void;
}) {
  const [answers, setAnswers] = useState<number[]>([]);
  const [order] = useState(() => shuffleOrder(items, `${seed}:pre`));
  const complete = items.every((_, i) => answers[i] !== undefined);
  const missing = items.filter((_, i) => answers[i] === undefined).length;
  const t = useT();
  return (
    <Shell
      title={t("Before you start: a short check")}
      intro={t.n(
        items.length,
        "{n} quick question about what you already know. It doesn't count towards your result. You'll see the same question at the end.",
        "{n} quick questions about what you already know. It doesn't count towards your result. You'll see the same questions at the end.",
      )}
    >
      <TestQuestions
        items={items}
        answers={answers}
        set={setAnswers}
        order={order}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          disabled={!complete}
          onClick={() =>
            onDone({
              answers,
              score: testScore(items, answers),
              at: now(),
              order,
            })
          }
        >
          {t("Start the simulation")} <ArrowRight size={15} />
        </Button>
        {!complete && (
          <span className="text-[12.5px] text-muted" aria-live="polite">
            {t.n(
              missing,
              "Answer {n} more question to start.",
              "Answer {n} more questions to start.",
            )}
          </span>
        )}
        <button
          className="text-[13px] text-muted hover:text-ink"
          onClick={onSkip}
        >
          {t("Skip the check")}
        </button>
      </div>
    </Shell>
  );
}

/** Retention check some days later: the same items, shuffled again (T16). */
export function RetentionTest({
  items,
  seed,
  onDone,
}: {
  items: TestItem[];
  seed: string;
  onDone: (r: { answers: number[]; score: number; at: string }) => void;
}) {
  const [answers, setAnswers] = useState<number[]>([]);
  const [order] = useState(() => shuffleOrder(items, seed));
  const missing = items.filter((_, i) => answers[i] === undefined).length;
  const t = useT();
  return (
    <div className="space-y-5">
      <p className="text-[13.5px] text-muted">
        {t(
          "The questions from the simulation. It doesn't change your result; it shows your trainer what you remember.",
        )}
      </p>
      <TestQuestions
        items={items}
        answers={answers}
        set={setAnswers}
        order={order}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          disabled={missing > 0}
          onClick={() =>
            onDone({ answers, score: testScore(items, answers), at: now() })
          }
        >
          {t("Done")}
        </Button>
        {missing > 0 && (
          <span className="text-[12.5px] text-muted" aria-live="polite">
            {t.n(
              missing,
              "Answer {n} more question.",
              "Answer {n} more questions.",
            )}
          </span>
        )}
      </div>
    </div>
  );
}

/** After the simulation: knowledge post-test, NASA-TLX, motivation and (once) SUS. */
export function PostSurveys({
  due,
  items,
  seed,
  onDone,
  onSkip,
}: {
  due: { post: boolean; tlx: boolean; motivation: boolean; sus: boolean };
  items: TestItem[];
  seed: string;
  /** Saves one page as the learner leaves it with "Next" (round 5, task 16). */
  onDone: (s: RunSurveys) => void;
  /** "Skip the rest": the current page if it is fully answered; the pages already left are saved. */
  onSkip: (s: RunSurveys) => void;
}) {
  // Fixed when the questionnaire opens: saving a page changes what is still due.
  const [pages] = useState(() => postPages(due));
  const [page, setPage] = useState(0);
  const [post, setPost] = useState<number[]>([]);
  const [tlx, setTlx] = useState<Record<string, number>>({});
  const [mot, setMot] = useState<number[]>([]);
  const [sus, setSus] = useState<number[]>([]);
  const [order] = useState(() => shuffleOrder(items, `${seed}:post`));
  const t = useT();
  if (!pages.length) return null;
  const key = pages[page];
  // Tell the learner exactly what is still missing when "Next" is disabled (T12).
  const missingText =
    key === "post"
      ? (() => {
          const n = items.filter((_, i) => post[i] === undefined).length;
          return n
            ? t.n(n, "Answer {n} more question.", "Answer {n} more questions.")
            : "";
        })()
      : key === "tlx"
        ? (() => {
            const left = TLX_SCALES.filter((x) => tlx[x.key] === undefined).map(
              (x) => t(x.label),
            );
            return left.length
              ? t.n(
                  left.length,
                  "Move the {list} slider.",
                  "Move the {list} sliders.",
                  { list: listJoin(left, t) },
                )
              : "";
          })()
        : key === "motivation"
          ? (() => {
              const n = MOTIVATION_ITEMS.filter(
                (_, i) => mot[i] === undefined,
              ).length;
              return n
                ? t.n(
                    n,
                    "Rate {n} more statement.",
                    "Rate {n} more statements.",
                  )
                : "";
            })()
          : (() => {
              const n = SUS_ITEMS.filter((_, i) => sus[i] === undefined).length;
              return n
                ? t.n(
                    n,
                    "Rate {n} more statement.",
                    "Rate {n} more statements.",
                  )
                : "";
            })();

  const answers = { post, tlx, motivation: mot, sus };
  const complete = pageComplete(key, answers, items);
  const pagePatch = () => postPagePatch(key, answers, items, order, now());

  // Each page is saved as the learner leaves it, so skipping later pages keeps the earlier answers.
  function next() {
    onDone(pagePatch());
    if (page < pages.length - 1) setPage(page + 1);
  }

  const common = { step: page + 1, steps: pages.length };
  return (
    <div>
      {key === "post" && (
        <Shell
          {...common}
          title={t("The same check again")}
          intro={t(
            "The questions from the start. This shows what you learned; it doesn't change your result.",
          )}
        >
          <TestQuestions
            items={items}
            answers={post}
            set={setPost}
            order={order}
          />
        </Shell>
      )}
      {key === "tlx" && (
        <Shell
          {...common}
          title={t("How demanding was it?")}
          intro={t(
            "Move each slider to show how you experienced this simulation (NASA-TLX).",
          )}
        >
          {TLX_SCALES.map((x) => (
            <TlxSlider
              key={x.key}
              scale={x}
              value={tlx[x.key]}
              onChange={(v) => setTlx((cur) => ({ ...cur, [x.key]: v }))}
            />
          ))}
        </Shell>
      )}
      {key === "motivation" && (
        <Shell
          {...common}
          title={t("How do you feel about it?")}
          intro={t("How much do you agree? 1 = not at all, 7 = completely.")}
        >
          {MOTIVATION_ITEMS.map((q, i) => (
            <Likert
              key={i}
              label={t(q)}
              n={7}
              value={mot[i]}
              onChange={(v) =>
                setMot((cur) => Object.assign([...cur], { [i]: v }))
              }
              low={t("Not at all")}
              high={t("Completely")}
            />
          ))}
        </Shell>
      )}
      {key === "sus" && (
        <Shell
          {...common}
          title={t("About 4SiM itself")}
          intro={t(
            "Asked only once. How much do you agree? 1 = strongly disagree, 5 = strongly agree (System Usability Scale).",
          )}
        >
          {SUS_ITEMS.map((q, i) => (
            <Likert
              key={i}
              label={t(q)}
              n={5}
              value={sus[i]}
              onChange={(v) =>
                setSus((cur) => Object.assign([...cur], { [i]: v }))
              }
              low={t("Strongly disagree")}
              high={t("Strongly agree")}
            />
          ))}
        </Shell>
      )}
      <div className="mx-auto mt-4 flex max-w-2xl flex-wrap items-center gap-3">
        <Button variant="primary" disabled={!complete} onClick={next}>
          {page < pages.length - 1 ? t("Next") : t("Finish and see my result")}{" "}
          <ArrowRight size={15} />
        </Button>
        {page > 0 && (
          <Button onClick={() => setPage(page - 1)}>{t("Back")}</Button>
        )}
        <button
          className="text-[13px] text-muted hover:text-ink"
          onClick={() => onSkip(pagePatch())}
        >
          {t("Skip the rest")}
        </button>
        {!complete && missingText && (
          <span
            className="basis-full text-[12.5px] text-muted"
            aria-live="polite"
          >
            {missingText}
          </span>
        )}
      </div>
    </div>
  );
}

const listJoin = (xs: string[], t: T) =>
  xs.length <= 1
    ? xs.join("")
    : t("{list} and {last}", {
        list: xs.slice(0, -1).join(", "),
        last: xs[xs.length - 1],
      });

/**
 * One NASA-TLX scale (T12). Native range input: arrows, Page Up/Down, Home/End all work.
 * Listens to native "input" and "change" too, so values set by scripts or assistive tech register.
 */
function TlxSlider({
  scale,
  value,
  onChange,
}: {
  scale: (typeof TLX_SCALES)[number];
  value?: number;
  onChange: (v: number) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const cb = useRef(onChange);
  cb.current = onChange;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const h = () => cb.current(Number(el.value));
    el.addEventListener("input", h);
    el.addEventListener("change", h);
    return () => {
      el.removeEventListener("input", h);
      el.removeEventListener("change", h);
    };
  }, []);
  const id = `tlx-${scale.key}`;
  const t = useT();
  const [label, q, low, high] = [
    t(scale.label),
    t(scale.q),
    t(scale.low),
    t(scale.high),
  ];
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[14px] font-medium">
          {label}
        </label>
        <span className="font-mono text-[12px] text-muted" aria-hidden>
          {value ?? t("not set")}
        </span>
      </div>
      <div id={`${id}-q`} className="text-[12.5px] text-muted">
        {q}
      </div>
      <input
        ref={ref}
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        aria-label={`${label}: ${q}`}
        aria-describedby={`${id}-q`}
        aria-valuetext={
          value === undefined
            ? t("Not set yet")
            : t("{value} of 100 ({low} 0, {high} 100)", { value, low, high })
        }
        value={value ?? 50}
        onChange={(e) => onChange(Number(e.target.value))}
        onClick={(e) => onChange(Number((e.target as HTMLInputElement).value))}
        onKeyDown={(e) => {
          // First key press on an untouched slider counts as setting it, even at 50.
          if (value === undefined && ["Enter", " "].includes(e.key))
            onChange(50);
        }}
        className={cn(
          "mt-2 w-full accent-[var(--brand)]",
          value === undefined && "opacity-50",
        )}
      />
      <div
        className="flex justify-between text-[11.5px] text-muted"
        aria-hidden
      >
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  );
}
