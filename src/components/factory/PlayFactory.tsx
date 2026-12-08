"use client";

// The factory inside the player (virtual factory §3.1): the Story / Factory tabs, the slim story rail
// shown during a factory step, the step bar with "I'm done here", and the summary card the step posts
// to the feed when it ends.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, Factory as FactoryIcon, Footprints, Search, Trash2 } from "lucide-react";
import type { T } from "@/lib/i18n";
import type { FactoryStep, RunEvent } from "@/lib/types";
import { HAZARD_TYPES, type HazardType, type Scale5 } from "@/lib/factory/types";
import { LEVEL1_COUNT_AFTER_MS, type HuntResult, type Mark } from "@/lib/factory/hunt";
import { Button, cn } from "@/components/ui";

export type PlayView = "story" | "factory";

/** The two tabs above the feed when the scenario has a factory. */
export function PlayTabs({ view, onChange, stepOpen, t }: { view: PlayView; onChange: (v: PlayView) => void; stepOpen: boolean; t: T }) {
  const tab = (v: PlayView, label: string, Icon: typeof BookOpen) => (
    <button
      role="tab"
      id={`play-tab-${v}`}
      aria-selected={view === v}
      aria-controls={`play-panel-${v}`}
      tabIndex={view === v ? 0 : -1}
      onClick={() => onChange(v)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const next = v === "story" ? "factory" : "story";
          onChange(next);
          document.getElementById(`play-tab-${next}`)?.focus();
        }
      }}
      className={cn(
        "relative flex h-11 items-center gap-1.5 px-3 text-[14px] font-medium",
        view === v ? "text-brand-strong" : "text-ink-2 hover:text-ink",
      )}
    >
      <Icon size={16} />
      {label}
      {v === "factory" && stepOpen && view !== "factory" && (
        <span className="ml-1 h-2 w-2 rounded-full bg-warn" aria-label={t("A factory step is waiting")} />
      )}
      {view === v && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-brand" />}
    </button>
  );
  return (
    <div role="tablist" aria-label={t("View")} data-play-tabs className="flex shrink-0 items-center gap-1 border-b border-line bg-surface px-3">
      {tab("story", t("Story"), BookOpen)}
      {tab("factory", t("Factory"), FactoryIcon)}
    </div>
  );
}

/** The latest message in the story, for the slim rail. */
export function lastStoryEvent(events: RunEvent[]): RunEvent | undefined {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.kind === "narration" || e.kind === "agent" || e.kind === "learner" || e.kind === "event") return e;
  }
  return undefined;
}

/** The story feed folded to a slim side rail during a factory step. */
export function StoryRail({
  last,
  speaker,
  live,
  onBack,
  t,
}: {
  last?: RunEvent;
  /** Name of whoever said `last` (or is speaking now). */
  speaker?: string;
  /** A reply being written right now; shown instead of `last`. */
  live?: string;
  onBack: () => void;
  t: T;
}) {
  const text = live ?? (last && "text" in last ? last.text : last?.kind === "event" ? last.title : "");
  const who = speaker ?? (last?.kind === "learner" ? t("You") : last?.kind === "narration" ? last.scene : undefined);
  return (
    <aside data-story-rail aria-label={t("Latest in the story")} className="flex w-56 shrink-0 flex-col gap-3 border-r border-line bg-surface p-3">
      <Button onClick={onBack} className="h-11 w-full justify-center">
        <ArrowLeft size={15} /> {t("Back to story")}
      </Button>
      <div className="text-[12px] font-semibold tracking-wide text-muted uppercase">{t("Latest in the story")}</div>
      <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-line bg-bg/60 p-3 text-[14px] leading-[1.55] text-ink" aria-live="polite" data-rail-last>
        {who && <div className="mb-1 text-[13px] font-semibold">{who}</div>}
        {text ? <p className="whitespace-pre-wrap">{text}</p> : <p className="text-muted">{t("Nothing yet.")}</p>}
      </div>
    </aside>
  );
}

export const STEP_TITLE: Record<FactoryStep, string> = {
  walk: "Factory walk",
  hunt: "Hazard hunt",
  measure: "Measurement",
  run: "Run the line",
  vsm: "Value stream map",
};

export const STEP_HOW: Record<FactoryStep, string> = {
  walk: "How this works: move between zones, look at things and talk to people. Press “I'm done here” when you are ready.",
  hunt: "How this works: look around, then switch to “Mark” and click where you see a hazard, or use “Mark this”. Say what kind of hazard it is. Press “I'm done here” when you have finished.",
  measure: "How this works: move between zones, look at things and talk to people. Press “I'm done here” when you are ready.",
  run: "How this works: move between zones, look at things and talk to people. Press “I'm done here” when you are ready.",
  vsm: "How this works: move between zones, look at things and talk to people. Press “I'm done here” when you are ready.",
};

/** The task bar over the plan during a factory step. */
export function FactoryStepBar({
  step,
  title,
  task,
  status,
  blocked,
  busy,
  onDone,
  t,
}: {
  step: FactoryStep;
  title?: string;
  task?: string;
  /** Progress, counts and timers. */
  status?: ReactNode;
  /** Why "I'm done here" is still locked. */
  blocked?: string;
  busy: boolean;
  onDone: () => void;
  t: T;
}) {
  const Icon = step === "hunt" ? Search : Footprints;
  return (
    <section data-factory-step={step} aria-labelledby="factory-step-title" className="flex shrink-0 flex-wrap items-start gap-3 border-b border-line bg-surface px-4 py-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-600 text-white">
        <Icon size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[12px] font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-400">{t(STEP_TITLE[step])}</div>
        <h2 id="factory-step-title" className="text-[15px] font-semibold text-ink">
          {title || t(STEP_TITLE[step])}
        </h2>
        {task && <p className="mt-0.5 text-[14px] leading-snug text-ink-2">{task}</p>}
        <p className="mt-1 text-[13px] text-muted">{t(STEP_HOW[step])}</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <div className="flex items-center gap-3">
          <span className="text-[13px] text-ink-2" data-step-progress aria-live="polite">
            {status}
          </span>
          <Button variant="primary" onClick={onDone} disabled={busy || !!blocked} className="h-11">
            <CheckCircle2 size={16} /> {t("I'm done here")}
          </Button>
        </div>
        {blocked && (
          <span className="text-[13px] text-warn" data-step-blocked>
            {blocked}
          </span>
        )}
      </div>
    </section>
  );
}

/** Hazard types as the learner reads them. */
export const HAZARD_LABEL: Record<HazardType, string> = {
  noise: "Noise",
  dust: "Dust",
  manual_handling: "Manual handling",
  machine_guarding: "Machine guarding",
  fire: "Fire",
  chemical: "Chemical",
  electrical: "Electrical",
  slip_trip: "Slips and trips",
  struck_by: "Struck by an object",
  ergonomic: "Ergonomics",
  psychosocial: "Psychosocial",
  quality: "Quality",
  waste_lean: "Waste (lean)",
  other: "Other",
};

export interface NumberedMark extends Mark {
  n: number;
}

/** The hunt's marks beside the plan: pick one, say what kind of hazard it is, rate it, move or remove it. */
export function HuntPanel({
  marks,
  max,
  selected,
  moving,
  askRisk,
  onSelect,
  onChange,
  onMove,
  onRemove,
  message,
  t,
}: {
  marks: NumberedMark[];
  max: number;
  selected?: string;
  moving: boolean;
  askRisk?: boolean;
  onSelect: (id: string) => void;
  onChange: (id: string, patch: Partial<Pick<Mark, "hazardType" | "likelihood" | "severity">>) => void;
  onMove: (id: string | null) => void;
  onRemove: (id: string) => void;
  message?: string;
  t: T;
}) {
  const m = marks.find((x) => x.id === selected);
  const sel = "h-11 w-full rounded-lg border border-line-strong/70 bg-surface px-2 text-[14px]";
  return (
    <aside aria-labelledby="hunt-marks" data-hunt-panel className="flex h-full flex-col gap-3 overflow-y-auto rounded-xl border border-line bg-surface p-3">
      <h3 id="hunt-marks" className="text-[14px] font-semibold text-ink">
        {t("Your marks ({n} of {max})", { n: marks.length, max })}
      </h3>
      {message && (
        <p role="status" className="rounded-lg bg-warn-soft px-2.5 py-1.5 text-[13px] text-warn">
          {message}
        </p>
      )}
      {marks.length === 0 ? (
        <p className="text-[14px] text-muted">{t("No marks yet. Switch to “Mark” and click where you see a hazard, or use “Mark this”.")}</p>
      ) : (
        <ul className="space-y-1.5">
          {marks.map((x) => (
            <li key={x.id}>
              <button
                type="button"
                aria-pressed={x.id === selected}
                onClick={() => onSelect(x.id)}
                data-mark-item={x.id}
                className={cn(
                  "flex min-h-11 w-full items-center gap-2 rounded-lg border px-3 text-left text-[14px]",
                  x.id === selected ? "border-brand bg-brand-soft" : "border-line hover:bg-subtle",
                )}
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-[12px] font-bold text-white">{x.n}</span>
                <span className="min-w-0 flex-1 truncate">{x.hazardType ? t(HAZARD_LABEL[x.hazardType]) : t("Kind not chosen yet")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {m && (
        <section aria-labelledby="mark-edit" className="space-y-2 border-t border-line pt-3" data-mark-editor={m.id}>
          <h4 id="mark-edit" className="text-[13px] font-semibold text-muted">
            {t("Mark {n}", { n: m.n })}
          </h4>
          <label className="block text-[13px] text-ink-2">
            {t("What kind of hazard?")}
            <select
              className={cn(sel, "mt-1")}
              value={m.hazardType ?? ""}
              onChange={(e) => onChange(m.id, { hazardType: (e.target.value || undefined) as HazardType | undefined })}
            >
              <option value="">{t("Choose…")}</option>
              {HAZARD_TYPES.map((h) => (
                <option key={h} value={h}>
                  {t(HAZARD_LABEL[h])}
                </option>
              ))}
            </select>
          </label>
          {askRisk && (
            <div className="grid grid-cols-2 gap-2">
              {(["likelihood", "severity"] as const).map((k) => (
                <label key={k} className="block text-[13px] text-ink-2">
                  {k === "likelihood" ? t("Likelihood (1–5)") : t("Severity (1–5)")}
                  <select
                    className={cn(sel, "mt-1")}
                    value={m[k] ?? ""}
                    onChange={(e) => onChange(m.id, { [k]: e.target.value ? (Number(e.target.value) as Scale5) : undefined })}
                  >
                    <option value="">–</option>
                    {[1, 2, 3, 4, 5].map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <Button onClick={() => onMove(moving ? null : m.id)} className="h-11 flex-1" aria-pressed={moving}>
              {moving ? t("Cancel move") : t("Move")}
            </Button>
            <Button onClick={() => onRemove(m.id)} className="h-11 flex-1">
              <Trash2 size={15} /> {t("Remove")}
            </Button>
          </div>
          {moving && <p className="text-[13px] text-ink-2">{t("Click the new spot on the plan.")}</p>}
        </section>
      )}
    </aside>
  );
}

/** Feed card: the hazard hunt's rule-based result (§5.2). The annotated plan is in the debrief. */
export function HuntResultCard({ result, t }: { result: HuntResult; t: T }) {
  return (
    <section data-hunt-result aria-label={t("Hazard hunt")} className="animate-rise rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <div className="flex items-center gap-2 text-[0.75em] font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-400">
        <Search size={14} /> {t("{step} done", { step: t("Hazard hunt") })}
      </div>
      <div className="mt-1.5 text-ink">
        {t("Score {score}/100", { score: result.score })} · {t("{hits} of {n} hazards found", { hits: result.hits.length, n: result.hazards })} ·{" "}
        {t.n(result.falseAlarms.length, "{n} false alarm", "{n} false alarms")}
      </div>
      <div className="mt-1 text-[0.875em] text-ink-2">
        {result.passed ? t("Passed.") : t("Not passed yet (pass mark {n}).", { n: result.passMark })} {t("Your debrief shows every hazard on the plan.")}
      </div>
    </section>
  );
}

/** Feed card: the factory step waits for the learner (they went back to the story). */
export function FactoryWaitingCard({ onOpen, t }: { onOpen: () => void; t: T }) {
  return (
    <section data-factory-waiting className="animate-rise flex flex-wrap items-center gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/60 p-4 dark:bg-amber-400/10">
      <FactoryIcon size={18} className="text-amber-700 dark:text-amber-400" />
      <span className="min-w-0 flex-1 text-ink">{t("The factory step is waiting for you.")}</span>
      <Button variant="primary" onClick={onOpen} className="h-11">
        {t("Open the factory")}
      </Button>
    </section>
  );
}

/** Feed card: what the learner did in a factory step (§5.1 output). */
export function FactorySummaryCard({ e, t }: { e: Extract<RunEvent, { kind: "factory_step_done" }>; t: T }) {
  const row = (label: string, items: string[]): ReactNode =>
    items.length > 0 && (
      <div>
        <span className="font-medium text-ink">{label}: </span>
        {items.join(", ")}
      </div>
    );
  return (
    <section data-factory-summary aria-label={t(STEP_TITLE[e.step])} className="animate-rise rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <div className="flex items-center gap-2 text-[0.75em] font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-400">
        <FactoryIcon size={14} /> {t("{step} done", { step: t(STEP_TITLE[e.step]) })}
      </div>
      <div className="mt-1.5 text-ink">
        {t.n(e.zones.length, "{n} zone visited", "{n} zones visited")} · {t.n(e.inspected.length, "{n} thing looked at", "{n} things looked at")} · {t("Walking time: {s} s", { s: e.seconds })}
      </div>
      <div className="mt-1.5 space-y-0.5 text-[0.875em] text-ink-2">
        {row(t("Zones"), e.zones)}
        {row(t("Looked at"), e.inspected)}
      </div>
    </section>
  );
}

/**
 * Hunt status (§3.6): marks used; level 1 shows how many hazards in this zone remain after 2 minutes,
 * level 2 how many were found so far, level 3 no count. A time limit counts down and ends the hunt.
 */
export function HuntStatus({
  startedAt,
  level,
  limitMin,
  marks,
  max,
  remainingHere,
  found,
  onTimeUp,
  t,
}: {
  startedAt: number;
  level: 1 | 2 | 3;
  limitMin?: number;
  marks: number;
  max: number;
  remainingHere: number;
  found: number;
  onTimeUp: () => void;
  t: T;
}) {
  const [nowMs, setNow] = useState(() => Date.now());
  const fired = useRef(false);
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);
  const left = limitMin ? Math.max(0, Math.ceil((startedAt + limitMin * 60_000 - nowMs) / 1000)) : null;
  useEffect(() => {
    if (left === 0 && !fired.current) {
      fired.current = true;
      onTimeUp();
    }
  }, [left, onTimeUp]);
  const parts: ReactNode[] = [t("{n} of {max} marks", { n: marks, max })];
  if (level === 1 && nowMs - startedAt >= LEVEL1_COUNT_AFTER_MS)
    parts.push(<span data-hunt-remaining>{t.n(remainingHere, "{n} hazard in this zone remains", "{n} hazards in this zone remain")}</span>);
  if (level === 2) parts.push(<span data-hunt-found>{t("Found so far: {n}", { n: found })}</span>);
  if (left !== null)
    parts.push(
      <span data-hunt-timer className={cn("font-mono", left <= 30 && "font-semibold text-danger")}>
        {t("{time} left", { time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` })}
      </span>,
    );
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 && " · "}
          {p}
        </span>
      ))}
    </>
  );
}
