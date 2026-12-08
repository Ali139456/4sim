"use client";

// The factory inside the player (virtual factory §3.1): the Story / Factory tabs, the slim story rail
// shown during a factory step, the step bar with "I'm done here", and the summary card the step posts
// to the feed when it ends.

import type { ReactNode } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, Factory as FactoryIcon, Footprints } from "lucide-react";
import type { T } from "@/lib/i18n";
import type { FactoryStep, RunEvent } from "@/lib/types";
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

const STEP_TITLE: Record<FactoryStep, string> = {
  walk: "Factory walk",
  hunt: "Hazard hunt",
  measure: "Measurement",
  run: "Run the line",
  vsm: "Value stream map",
};

/** The task bar over the plan during a factory step. */
export function FactoryStepBar({
  step,
  title,
  task,
  zones,
  inspected,
  busy,
  onDone,
  t,
}: {
  step: FactoryStep;
  title?: string;
  task?: string;
  zones: number;
  inspected: number;
  busy: boolean;
  onDone: () => void;
  t: T;
}) {
  return (
    <section data-factory-step={step} aria-labelledby="factory-step-title" className="flex shrink-0 flex-wrap items-start gap-3 border-b border-line bg-surface px-4 py-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-600 text-white">
        <Footprints size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[12px] font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-400">{t(STEP_TITLE[step])}</div>
        <h2 id="factory-step-title" className="text-[15px] font-semibold text-ink">
          {title || t(STEP_TITLE[step])}
        </h2>
        {task && <p className="mt-0.5 text-[14px] leading-snug text-ink-2">{task}</p>}
        <p className="mt-1 text-[13px] text-muted">
          {t("How this works: move between zones, look at things and talk to people. Press “I'm done here” when you are ready.")}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-[13px] text-ink-2" data-step-progress>
          {t.n(zones, "{n} zone visited", "{n} zones visited")} · {t.n(inspected, "{n} thing looked at", "{n} things looked at")}
        </span>
        <Button variant="primary" onClick={onDone} disabled={busy} className="h-11">
          <CheckCircle2 size={16} /> {t("I'm done here")}
        </Button>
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
