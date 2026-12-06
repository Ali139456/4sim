"use client";

import { nanoid } from "nanoid";
import { useRef } from "react";
import {
  BarChart3,
  Bot,
  Gauge,
  Plus,
  Shuffle,
  Trash2,
  Upload,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { ADAPT_LABEL, DEFAULT_ADAPT_RULES, defaultLevels } from "@/lib/adapt";
import { parseDataCsv } from "@/lib/dataPanel";
import { levelSupportLines } from "@/lib/levelText";
import {
  KPI_KEYS,
  type AdaptRule,
  type HintMode,
  type KpiKey,
  type LevelSetting,
  type Scenario,
} from "@/lib/types";
import { Button, Card, Field, IconButton, Input, Select } from "../ui";
import { DataChart } from "../play/DataChart";
import { alertDialog } from "@/components/Dialogs";

const HINT_LABEL: Record<HintMode, string> = {
  full: "Full: up to 3 hints",
  partial: "Partial: first hint only",
  none: "None",
};

/** Levels, adaptation, the AI Advisor and the data panel (PRD S12, A42, A44, AD02-AD04, M08). */
export function LevelsTab({ scenario }: { scenario: Scenario }) {
  const updateScenario = useStore((s) => s.updateScenario);
  const levels = scenario.levels ?? [];
  const setLevels = (next: LevelSetting[]) =>
    updateScenario(scenario.id, { levels: next.length ? next : undefined });
  const patchLevel = (l: number, p: Partial<LevelSetting>) =>
    setLevels(levels.map((x) => (x.level === l ? { ...x, ...p } : x)));
  const rules = scenario.adaptRules ?? [];
  const setRules = (next: AdaptRule[]) =>
    updateScenario(scenario.id, { adaptRules: next.length ? next : undefined });
  const patchRule = (id: string, p: Partial<AdaptRule>) =>
    setRules(rules.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const file = useRef<HTMLInputElement>(null);

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-8">
      <div>
        <h2 className="text-xl font-semibold">Levels &amp; adaptation</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Let learners repeat the simulation at three levels with less help each
          time, adapt the support to how they are doing, and add an Advisor or a
          live data panel.
        </p>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-1.5 font-medium">
              <Gauge size={15} className="text-brand" /> Levels
            </h3>
            <p className="mt-1 max-w-2xl text-[13px] text-muted">
              Level 1 is open to everyone; passing a level unlocks the next.
              Each level sets the Coach hints (full, partial, none), a time
              limit, and which events fire (set per event in Scoring → Events).
              The learner profile and pre-test can suggest a higher start level.
            </p>
          </div>
          {levels.length ? (
            <Button size="sm" onClick={() => setLevels([])}>
              Use one level
            </Button>
          ) : (
            <Button
              size="sm"
              variant="primary"
              onClick={() => setLevels(defaultLevels(scenario.minutes))}
            >
              <Plus size={14} /> Set up levels 1-3
            </Button>
          )}
        </div>
        {levels.length > 0 && (
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {levels.map((l) => (
              <div
                key={l.level}
                className="space-y-3 rounded-2xl border border-line p-4"
              >
                <div className="font-medium">Level {l.level}</div>
                <Field label="Coach hints">
                  <Select
                    className="h-9 text-[13px]"
                    value={l.hints}
                    onChange={(e) =>
                      patchLevel(l.level, { hints: e.target.value as HintMode })
                    }
                  >
                    {(Object.keys(HINT_LABEL) as HintMode[]).map((h) => (
                      <option key={h} value={h}>
                        {HINT_LABEL[h]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  label="Time limit (minutes)"
                  hint="Empty = no limit. When time is up the run ends at the next decision."
                >
                  <Input
                    type="number"
                    min={1}
                    className="h-9"
                    value={l.timeLimit ?? ""}
                    onChange={(e) =>
                      patchLevel(l.level, {
                        timeLimit: e.target.value
                          ? Math.max(1, Number(e.target.value))
                          : undefined,
                      })
                    }
                  />
                </Field>
                <label className="flex items-start gap-2 text-[12.5px]">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={!!l.supportRemoved}
                    onChange={(e) =>
                      patchLevel(l.level, {
                        supportRemoved: e.target.checked || undefined,
                      })
                    }
                  />
                  <span>
                    <b>Remove all support</b> at this level
                    {l.supportRemoved
                      ? ". A retention run is offered 7-14 days after the last run."
                      : ""}
                  </span>
                </label>
                <p className="text-[12px] text-muted">
                  {levelSupportLines(l, scenario).join(" ")}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-1.5 font-medium">
              <Shuffle size={15} className="text-ai" /> Adaptation rules
            </h3>
            <p className="mt-1 max-w-2xl text-[13px] text-muted">
              While the learner plays, each rule that holds moves the Coach
              support one step (none ↔ partial ↔ full) or fires an event. The
              learner sees when support changes; the trainer sees every change
              in the run.
            </p>
          </div>
          <div className="flex gap-2">
            {!rules.length && (
              <Button
                size="sm"
                onClick={() =>
                  setRules(
                    DEFAULT_ADAPT_RULES.map((r) => ({
                      ...r,
                      id: `ar-${nanoid(5)}`,
                    })),
                  )
                }
              >
                Use suggested rules
              </Button>
            )}
            <Button
              size="sm"
              onClick={() =>
                setRules([
                  ...rules,
                  {
                    id: `ar-${nanoid(5)}`,
                    when: "safety_breach",
                    then: "more_support",
                  },
                ])
              }
            >
              <Plus size={14} /> Add rule
            </Button>
          </div>
        </div>
        <div className="mt-4 space-y-2">
          {rules.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-3 text-[13px]"
            >
              <span className="text-muted">When</span>
              <div className="w-60">
                <Select
                  className="h-9 text-[13px]"
                  value={r.when}
                  onChange={(e) =>
                    patchRule(r.id, {
                      when: e.target.value as AdaptRule["when"],
                    })
                  }
                >
                  {(Object.keys(ADAPT_LABEL) as AdaptRule["when"][]).map(
                    (k) => (
                      <option key={k} value={k}>
                        {ADAPT_LABEL[k]}
                      </option>
                    ),
                  )}
                </Select>
              </div>
              {r.when === "kpi_below" && (
                <div className="w-32">
                  <Select
                    className="h-9 text-[13px] capitalize"
                    value={r.kpi ?? "safety"}
                    onChange={(e) =>
                      patchRule(r.id, { kpi: e.target.value as KpiKey })
                    }
                  >
                    {KPI_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              {r.when !== "safety_breach" && (
                <div className="w-20">
                  <Input
                    type="number"
                    className="h-9"
                    value={r.value ?? 0}
                    onChange={(e) =>
                      patchRule(r.id, { value: Number(e.target.value) })
                    }
                    aria-label="Value"
                  />
                </div>
              )}
              <span className="text-muted">then</span>
              <div className="w-48">
                <Select
                  className="h-9 text-[13px]"
                  value={r.then}
                  onChange={(e) =>
                    patchRule(r.id, {
                      then: e.target.value as AdaptRule["then"],
                    })
                  }
                >
                  <option value="more_support">give more support</option>
                  <option value="less_support">give less support</option>
                  <option value="fire_event">fire an event</option>
                </Select>
              </div>
              {r.then === "fire_event" && (
                <div className="w-48">
                  <Select
                    className="h-9 text-[13px]"
                    value={r.eventId ?? ""}
                    onChange={(e) =>
                      patchRule(r.id, { eventId: e.target.value || undefined })
                    }
                  >
                    <option value="">Choose an event…</option>
                    {(scenario.events ?? []).map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              <IconButton
                label="Delete rule"
                className="ml-auto hover:text-danger"
                onClick={() => setRules(rules.filter((x) => x.id !== r.id))}
              >
                <Trash2 size={14} />
              </IconButton>
            </div>
          ))}
          {!rules.length && (
            <p className="text-[13px] text-muted">
              No rules: support stays as the level sets it.
            </p>
          )}
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-1.5 font-medium">
              <Bot size={15} className="text-ai" /> AI Advisor
            </h3>
            <p className="mt-1 max-w-2xl text-[13px] text-muted">
              An in-world assistant that recommends an option at each decision,
              and is wrong a set share of the time. Trains appropriate trust in
              automation: the debrief shows when the advice was right or wrong
              and whether the learner followed it.
            </p>
          </div>
          <label className="flex shrink-0 items-center gap-2 text-[13px] font-medium">
            <input
              type="checkbox"
              checked={!!scenario.advisor}
              onChange={(e) =>
                updateScenario(scenario.id, {
                  advisor: e.target.checked
                    ? { name: "ARIA, the line assistant", wrongRate: 30 }
                    : undefined,
                })
              }
            />
            On
          </label>
        </div>
        {scenario.advisor && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Name">
              <Input
                value={scenario.advisor.name}
                onChange={(e) =>
                  updateScenario(scenario.id, {
                    advisor: { ...scenario.advisor!, name: e.target.value },
                  })
                }
              />
            </Field>
            <Field
              label={`Wrong advice: ${scenario.advisor.wrongRate}% of decisions`}
            >
              <input
                type="range"
                min={0}
                max={60}
                step={5}
                value={scenario.advisor.wrongRate}
                onChange={(e) =>
                  updateScenario(scenario.id, {
                    advisor: {
                      ...scenario.advisor!,
                      wrongRate: Number(e.target.value),
                    },
                  })
                }
                className="w-full"
              />
            </Field>
          </div>
        )}
      </Card>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-1.5 font-medium">
              <BarChart3 size={15} className="text-brand" /> Data panel
            </h3>
            <p className="mt-1 max-w-2xl text-[13px] text-muted">
              Upload a CSV (first column = labels such as hours or batches,
              other columns = numbers with a header). Learners see it as a chart
              while they play; events can add points (set in Scoring → Events).
            </p>
          </div>
          <div className="flex gap-2">
            <input
              ref={file}
              type="file"
              accept=".csv,.tsv,text/csv"
              className="hidden"
              aria-label="Data panel CSV"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const panel = parseDataCsv(
                  await f.text(),
                  f.name.replace(/\.\w+$/, ""),
                );
                if (!panel)
                  return void alertDialog({
                    title: "No numbers found",
                    message:
                      "The first row needs column names, the first column labels, the others numbers.",
                    tone: "warn",
                  });
                updateScenario(scenario.id, { dataPanel: panel });
                e.target.value = "";
              }}
            />
            <Button size="sm" onClick={() => file.current?.click()}>
              <Upload size={14} />{" "}
              {scenario.dataPanel ? "Replace CSV" : "Upload CSV"}
            </Button>
            {scenario.dataPanel && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  updateScenario(scenario.id, { dataPanel: undefined })
                }
              >
                Remove
              </Button>
            )}
          </div>
        </div>
        {scenario.dataPanel && (
          <div className="mt-4 grid gap-4 md:grid-cols-[260px_1fr]">
            <div className="space-y-3">
              <Field label="Title">
                <Input
                  value={scenario.dataPanel.title}
                  onChange={(e) =>
                    updateScenario(scenario.id, {
                      dataPanel: {
                        ...scenario.dataPanel!,
                        title: e.target.value,
                      },
                    })
                  }
                />
              </Field>
              <Field label="Chart">
                <Select
                  className="h-9 text-[13px]"
                  value={scenario.dataPanel.chart}
                  onChange={(e) =>
                    updateScenario(scenario.id, {
                      dataPanel: {
                        ...scenario.dataPanel!,
                        chart: e.target.value as "line" | "bar",
                      },
                    })
                  }
                >
                  <option value="line">Line</option>
                  <option value="bar">Bar</option>
                </Select>
              </Field>
              <p className="text-[12px] text-muted">
                {scenario.dataPanel.labels.length} rows ·{" "}
                {scenario.dataPanel.series.map((s) => s.name).join(", ")}
              </p>
            </div>
            <div className="rounded-2xl border border-line p-3">
              <DataChart panel={scenario.dataPanel} />
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
