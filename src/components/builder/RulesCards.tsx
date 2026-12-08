"use client";

import { nanoid } from "nanoid";
import { AlertTriangle, Plus, Trash2, Zap } from "lucide-react";
import { useStore } from "@/lib/store";
import { INSERTABLE, describeTrigger } from "@/lib/engine";
import {
  UNEVEN_POINTS,
  analyzeRoutesCached,
  tightRequirements,
} from "@/lib/routeAnalysis";
import { useT } from "@/lib/i18n";
import { scenarioDocIds } from "@/lib/docs";
import { shuffleOn } from "@/lib/optionOrder";
import { FactorySetEditor, FactoryTargetFields, useScenarioFactory } from "./FactoryFields";
import {
  KPI_KEYS,
  type EventTrigger,
  type Indicator,
  type IndicatorRule,
  type KpiKey,
  type Kpis,
  type Scenario,
  type StoryEvent,
} from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  Field,
  IconButton,
  Input,
  Select,
  Textarea,
  cn,
} from "../ui";

const sel = "h-9 text-[13px]";

// ----------------------------------------------------------- score budget
/**
 * Every route to every ending, played through with the scenario's KPI curve so checks take the
 * branch the learner would get (PRD B38, round 5 task 8). Recomputed when the story changes.
 */
export function RouteBudgetCard({ scenario }: { scenario: Scenario }) {
  const t = useT();
  const a = analyzeRoutesCached(scenario);
  const tight = tightRequirements(a);
  const wins = a.endings.filter((r) => r.outcome === "success" && r.routes);
  const best = wins.length ? Math.max(...wins.map((r) => r.max)) : 0;
  const range = (lo: number, hi: number) =>
    lo === hi ? `${lo}` : `${lo}–${hi}`;
  const kpiLine = (k: Kpis) =>
    KPI_KEYS.map((x) => `${t(x)} ${k[x]}`).join(" · ");
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-line px-6 py-4">
        <h3 className="font-medium">{t("Score budget per route")}</h3>
        <p className="mt-1 max-w-2xl text-[13px] text-muted">
          {t(
            "Every route a learner can take to each ending, played through with the {curve} KPI curve, so each check takes the branch the KPIs lead to. Shows the highest and lowest decision score and the range of each KPI on arrival. Successful endings more than {n} points apart are flagged as uneven.",
            {
              curve: a.curve === "linear" ? t("linear") : t("diminishing"),
              n: UNEVEN_POINTS,
            },
          )}{" "}
          {a.truncated
            ? t(
                "The story is too large to walk every route: counts are a lower bound.",
              )
            : t.n(a.routes, "{n} route in total.", "{n} routes in total.")}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead className="bg-subtle text-left text-[12px] text-muted">
            <tr>
              <th className="px-6 py-2 font-medium">{t("Ending")}</th>
              <th className="px-2 py-2 font-medium">{t("Routes")}</th>
              <th className="px-2 py-2 font-medium">{t("Decisions")}</th>
              <th className="px-2 py-2 font-medium">{t("Max points")}</th>
              <th className="px-2 py-2 font-medium">{t("Min points")}</th>
              <th className="px-6 py-2 font-medium">
                {t("KPIs at this ending (lowest–highest)")}
              </th>
            </tr>
          </thead>
          <tbody>
            {a.endings.map((r) => {
              const uneven =
                r.outcome === "success" &&
                r.routes > 0 &&
                best - r.max > UNEVEN_POINTS;
              const unreachable = !r.routes && !a.truncated;
              const needs = tight.filter((x) => x.endId === r.endId);
              return (
                <tr key={r.endId} className="border-t border-line">
                  <td className="px-6 py-2.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <Badge
                        tone={
                          r.outcome === "success"
                            ? "ok"
                            : r.outcome === "fail"
                              ? "danger"
                              : "warn"
                        }
                      >
                        {r.outcome}
                      </Badge>
                      <span className="font-medium">{r.title}</span>
                      {unreachable && (
                        <span className="flex items-center gap-1 text-[12px] text-danger">
                          <AlertTriangle size={13} /> {t("cannot be reached")}
                        </span>
                      )}
                      {uneven && (
                        <span
                          className="flex items-center gap-1 text-[12px] text-warn"
                          title={t(
                            "{n} points below the best successful ending",
                            { n: best - r.max },
                          )}
                        >
                          <AlertTriangle size={13} /> {t("uneven")}
                        </span>
                      )}
                      {needs.length > 0 && (
                        <span
                          className="flex items-center gap-1 text-[12px] text-warn"
                          title={needs
                            .map((x) =>
                              t(
                                'Needs {kpi} ≥ {value} at "{check}"; routes reach {low}–{high} there.',
                                {
                                  kpi: t(x.kpi),
                                  value: x.value,
                                  check: x.conditionTitle,
                                  low: x.reachLow,
                                  high: x.reach,
                                },
                              ),
                            )
                            .join("\n")}
                        >
                          <AlertTriangle size={13} />{" "}
                          {t("near-perfect run needed")}
                        </span>
                      )}
                    </span>
                  </td>
                  <td
                    className={cn(
                      "px-2 font-mono",
                      unreachable && "text-danger",
                    )}
                  >
                    {r.routes}
                  </td>
                  <td className="px-2 font-mono text-muted">
                    {r.routes ? range(r.decisions.min, r.decisions.max) : "–"}
                  </td>
                  <td
                    className={cn(
                      "px-2 font-mono font-semibold",
                      uneven && "text-warn",
                    )}
                  >
                    {r.routes ? r.max : "–"}
                  </td>
                  <td className="px-2 font-mono text-muted">
                    {r.routes ? r.min : "–"}
                  </td>
                  <td
                    className="px-6 font-mono text-[12px] text-muted"
                    title={
                      r.routes
                        ? `${t("Best route")}: ${kpiLine(r.best)}\n${t("Worst route")}: ${kpiLine(r.worst)}`
                        : undefined
                    }
                  >
                    {r.routes
                      ? KPI_KEYS.map(
                          (k) =>
                            `${k[0].toUpperCase()}${range(r.low[k], r.high[k])}`,
                        ).join(" · ")
                      : ""}
                  </td>
                </tr>
              );
            })}
            {a.endings.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-muted">
                  {t("No End blocks yet.")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line px-6 py-2.5 text-[12px] text-muted">
        {t(
          "Written answers add up to 40% on top of this once marked; a safety-critical choice caps the total at 45. Timed events are not played through.",
        )}
      </p>
    </Card>
  );
}

// ------------------------------------------------------------- events
const TRIGGERS: { value: EventTrigger["kind"]; label: string }[] = [
  { value: "minutes", label: "After a time" },
  { value: "kpi", label: "A KPI crosses a threshold" },
  { value: "chose", label: "A choice was made" },
  { value: "var", label: "A story variable (flag)" },
  { value: "mood", label: "A character's stress" },
  { value: "decisions", label: "After a number of decisions" },
];

/** Things that happen on their own during the run: an alarm, a phone call (PRD S11). */
export function EventsCard({ scenario }: { scenario: Scenario }) {
  const agents = useStore((s) => s.agents);
  const updateScenario = useStore((s) => s.updateScenario);
  const factory = useScenarioFactory(scenario);
  const events = scenario.events ?? [];
  const set = (next: StoryEvent[]) =>
    updateScenario(scenario.id, { events: next.length ? next : undefined });
  const patch = (id: string, p: Partial<StoryEvent>) =>
    set(events.map((e) => (e.id === id ? { ...e, ...p } : e)));
  const cast = scenario.cast
    .map((c) => agents.find((a) => a.id === c.agentId))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));
  const options = scenario.nodes.flatMap((n) =>
    (n.data.options ?? []).map((o) => ({
      id: o.id,
      label: `${n.data.title ?? "Decision"}: ${o.label}`,
    })),
  );
  const insertable = scenario.nodes.filter((n) => INSERTABLE.includes(n.type));
  const name = (id?: string) => agents.find((a) => a.id === id)?.name ?? "?";

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-1.5 font-medium">
            <Zap size={15} className="text-warn" /> Events
          </h3>
          <p className="mt-1 max-w-2xl text-[13px] text-muted">
            Things that happen on their own: the customer calls after 10
            minutes, an alarm goes off when safety drops below 40. Each event
            fires once per run (unless it repeats), shows its message, changes
            KPIs, variables or stress, and can play an extra block before the
            story carries on.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() =>
            set([
              ...events,
              {
                id: `ev-${nanoid(6)}`,
                title: `Event ${events.length + 1}`,
                trigger: { kind: "minutes", value: 5 },
                text: "",
              },
            ])
          }
        >
          <Plus size={14} /> Add event
        </Button>
      </div>
      <div className="mt-4 space-y-3">
        {events.map((ev) => {
          const tr = ev.trigger;
          const setTr = (p: Partial<EventTrigger>) =>
            patch(ev.id, { trigger: { ...tr, ...p } });
          return (
            <div key={ev.id} className="rounded-2xl border border-line p-4">
              <div className="flex items-center gap-2">
                <Input
                  value={ev.title}
                  onChange={(e) => patch(ev.id, { title: e.target.value })}
                  className="h-9 font-medium"
                  aria-label="Event name"
                />
                <span className="hidden shrink-0 text-[12px] text-muted sm:inline">
                  {describeTrigger(tr, scenario, name)}
                </span>
                <IconButton
                  label="Delete event"
                  onClick={() => set(events.filter((e) => e.id !== ev.id))}
                  className="hover:text-danger"
                >
                  <Trash2 size={14} />
                </IconButton>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field label="When">
                  <Select
                    className={sel}
                    value={tr.kind}
                    onChange={(e) =>
                      patch(ev.id, {
                        trigger: {
                          kind: e.target.value as EventTrigger["kind"],
                          value:
                            e.target.value === "minutes"
                              ? 5
                              : e.target.value === "decisions"
                                ? 1
                                : 50,
                          op: "<",
                        },
                      })
                    }
                  >
                    {TRIGGERS.map((x) => (
                      <option key={x.value} value={x.value}>
                        {x.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <div className="grid grid-cols-[1fr_70px_80px] items-end gap-2">
                  {tr.kind === "kpi" && (
                    <Field label="KPI">
                      <Select
                        className={sel}
                        value={tr.kpi ?? "safety"}
                        onChange={(e) =>
                          setTr({ kpi: e.target.value as KpiKey })
                        }
                      >
                        {KPI_KEYS.map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </Select>
                    </Field>
                  )}
                  {tr.kind === "var" && (
                    <Field label="Variable">
                      <Select
                        className={sel}
                        value={tr.varKey ?? ""}
                        onChange={(e) => setTr({ varKey: e.target.value })}
                      >
                        <option value="">Pick…</option>
                        {(scenario.variables ?? []).map((v) => (
                          <option key={v.key} value={v.key}>
                            {v.label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  )}
                  {tr.kind === "mood" && (
                    <Field label="Character">
                      <Select
                        className={sel}
                        value={tr.agentId ?? ""}
                        onChange={(e) => setTr({ agentId: e.target.value })}
                      >
                        <option value="">Pick…</option>
                        {cast.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  )}
                  {tr.kind === "chose" && (
                    <div className="col-span-3">
                      <Field label="Choice">
                        <Select
                          className={sel}
                          value={tr.optionRef ?? ""}
                          onChange={(e) => setTr({ optionRef: e.target.value })}
                        >
                          <option value="">Pick…</option>
                          {options.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.label.slice(0, 80)}
                            </option>
                          ))}
                        </Select>
                      </Field>
                    </div>
                  )}
                  {(tr.kind === "kpi" ||
                    tr.kind === "var" ||
                    tr.kind === "mood") && (
                    <>
                      <Field label="Is">
                        <Select
                          className={sel}
                          value={tr.op ?? "<"}
                          onChange={(e) =>
                            setTr({ op: e.target.value as EventTrigger["op"] })
                          }
                        >
                          <option value="<">&lt;</option>
                          <option value=">=">≥</option>
                          <option value="==">=</option>
                        </Select>
                      </Field>
                      <Field label="Value">
                        <Input
                          type="number"
                          className="h-9"
                          value={tr.value ?? 0}
                          onChange={(e) =>
                            setTr({ value: Number(e.target.value) })
                          }
                        />
                      </Field>
                    </>
                  )}
                  {(tr.kind === "minutes" || tr.kind === "decisions") && (
                    <div className="col-span-3 grid grid-cols-[100px_1fr] items-end gap-2">
                      <Field
                        label={tr.kind === "minutes" ? "Minutes" : "Decisions"}
                      >
                        <Input
                          type="number"
                          min={0}
                          className="h-9"
                          value={tr.value ?? 0}
                          onChange={(e) =>
                            setTr({ value: Number(e.target.value) })
                          }
                        />
                      </Field>
                      <span className="pb-2 text-[12px] text-muted">
                        {tr.kind === "minutes"
                          ? "after the run starts"
                          : "made so far"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field
                  label="Message to the learner"
                  hint="e.g. 'The phone rings: it's the customer.'"
                >
                  <Textarea
                    rows={2}
                    value={ev.text ?? ""}
                    onChange={(e) => patch(ev.id, { text: e.target.value })}
                  />
                </Field>
                <div className="space-y-2">
                  <Field label="A character says (optional)">
                    <div className="flex gap-2">
                      <Select
                        className={cn(sel, "w-36 shrink-0")}
                        value={ev.agentId ?? ""}
                        onChange={(e) =>
                          patch(ev.id, { agentId: e.target.value || undefined })
                        }
                      >
                        <option value="">Nobody</option>
                        {cast.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </Select>
                      <Input
                        className="h-9"
                        value={ev.line ?? ""}
                        disabled={!ev.agentId}
                        onChange={(e) => patch(ev.id, { line: e.target.value })}
                        placeholder="Where's my order?"
                      />
                    </div>
                  </Field>
                  <Field label="Then play this block (optional)">
                    <Select
                      className={sel}
                      value={ev.insertBlockId ?? ""}
                      onChange={(e) =>
                        patch(ev.id, {
                          insertBlockId: e.target.value || undefined,
                        })
                      }
                    >
                      <option value="">None</option>
                      {insertable.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.data.title ?? b.type}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  {factory && (
                    <>
                      <Field label="Where on the plant (optional)" hint="The zone pulses and an alarm shows there.">
                        <FactoryTargetFields factory={factory} value={ev.factoryTarget} onChange={(v) => patch(ev.id, { factoryTarget: v })} />
                      </Field>
                      <Field label="Changes in the factory (optional)">
                        <FactorySetEditor factory={factory} value={ev.factorySet} onChange={(v) => patch(ev.id, { factorySet: v })} />
                      </Field>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-3">
                <span className="text-[13px] font-medium text-ink-2">
                  Effects
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {KPI_KEYS.map((k) => (
                    <label
                      key={k}
                      className="flex items-center gap-1.5 text-[12px] text-muted"
                    >
                      <span className="w-20 capitalize">{k}</span>
                      <Input
                        type="number"
                        className="h-8"
                        value={ev.effects?.[k] ?? 0}
                        onChange={(e) =>
                          patch(ev.id, {
                            effects: {
                              ...ev.effects,
                              [k]: Number(e.target.value) || undefined,
                            },
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
                {cast.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {cast.map((a) => (
                      <label
                        key={a.id}
                        className="flex items-center gap-1.5 text-[12px] text-muted"
                      >
                        {a.name} stress
                        <Input
                          type="number"
                          className="h-8 w-16"
                          value={ev.moods?.[a.id] ?? 0}
                          onChange={(e) =>
                            patch(ev.id, {
                              moods: {
                                ...ev.moods,
                                [a.id]: Number(e.target.value) || 0,
                              },
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                )}
                <label className="mt-2 flex items-center gap-2 text-[12.5px] text-ink-2">
                  <input
                    type="checkbox"
                    checked={!!ev.repeat}
                    onChange={(e) =>
                      patch(ev.id, { repeat: e.target.checked || undefined })
                    }
                  />
                  Can fire again after the learner&apos;s next decision
                </label>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field
                    label="Audio clip (optional)"
                    hint="Plays when the event fires; the caption is always shown."
                  >
                    <Input
                      className="h-9"
                      value={ev.audio ?? ""}
                      placeholder="https://… .mp3"
                      onChange={(e) =>
                        patch(ev.id, { audio: e.target.value || undefined })
                      }
                    />
                  </Field>
                  <Field label="Caption">
                    <Input
                      className="h-9"
                      value={ev.audioCaption ?? ""}
                      disabled={!ev.audio}
                      onChange={(e) =>
                        patch(ev.id, {
                          audioCaption: e.target.value || undefined,
                        })
                      }
                      placeholder="[Phone rings] Customer: Where is my order?"
                    />
                  </Field>
                </div>
                {scenario.dataPanel && (
                  <div className="mt-3">
                    <span className="text-[13px] font-medium text-ink-2">
                      Add a point to the data panel &ldquo;
                      {scenario.dataPanel.title}&rdquo;
                    </span>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <div className="w-28">
                        <Input
                          className="h-8"
                          placeholder="Label"
                          value={ev.data?.label ?? ""}
                          onChange={(e) =>
                            patch(ev.id, {
                              data: e.target.value
                                ? {
                                    label: e.target.value,
                                    values:
                                      ev.data?.values ??
                                      scenario.dataPanel!.series.map(() => 0),
                                  }
                                : undefined,
                            })
                          }
                        />
                      </div>
                      {scenario.dataPanel.series.map((se, i) => (
                        <label
                          key={se.name}
                          className="flex items-center gap-1.5 text-[12px] text-muted"
                        >
                          {se.name}
                          <div className="w-20">
                            <Input
                              type="number"
                              className="h-8"
                              disabled={!ev.data}
                              value={ev.data?.values[i] ?? 0}
                              onChange={(e) =>
                                ev.data &&
                                patch(ev.id, {
                                  data: {
                                    ...ev.data,
                                    values: ev.data.values.map((v, j) =>
                                      j === i ? Number(e.target.value) : v,
                                    ),
                                  },
                                })
                              }
                            />
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                {(scenario.levels?.length ?? 0) > 1 && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[12.5px] text-ink-2">
                    <span className="font-medium">Fires at level</span>
                    {([1, 2, 3] as const)
                      .filter((l) =>
                        scenario.levels!.some((x) => x.level === l),
                      )
                      .map((l) => (
                        <label key={l} className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={!ev.levels || ev.levels.includes(l)}
                            onChange={(e) => {
                              const all = scenario.levels!.map((x) => x.level);
                              const cur = ev.levels ?? all;
                              const next = e.target.checked
                                ? [...new Set([...cur, l])]
                                : cur.filter((x) => x !== l);
                              patch(ev.id, {
                                levels:
                                  next.length === all.length ? undefined : next,
                              });
                            }}
                          />
                          {l}
                        </label>
                      ))}
                    <span className="text-muted">
                      (an extra factor only at higher levels)
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

// --------------------------------------------------------- indicators
const RULES: { value: IndicatorRule["kind"]; label: string }[] = [
  { value: "asked", label: "Talked to a character" },
  { value: "opened", label: "Opened a document" },
  { value: "chose", label: "Chose an option" },
  { value: "avoided", label: "Did not choose an option" },
  { value: "kpi_end", label: "A KPI at the end" },
  { value: "no_safety_breach", label: "No safety-critical choice" },
  { value: "hints_max", label: "Used few hints" },
];
/** Factory indicators (virtual factory §5.6), offered when the scenario has a factory. */
const FACTORY_RULES: { value: IndicatorRule["kind"]; label: string }[] = [
  { value: "visited_zone", label: "Visited a factory zone" },
  { value: "inspected_asset", label: "Looked at a machine" },
  { value: "found_hazard", label: "Found a hazard" },
  { value: "no_critical_missed", label: "Missed no critical hazard" },
];

function defaultRule(kind: IndicatorRule["kind"]): IndicatorRule {
  switch (kind) {
    case "asked":
      return { kind, agentId: "" };
    case "opened":
      return { kind, docId: "" };
    case "chose":
    case "avoided":
      return { kind, optionRef: "" };
    case "kpi_end":
      return { kind, kpi: "safety", op: ">=", value: 70 };
    case "hints_max":
      return { kind, value: 1 };
    case "visited_zone":
      return { kind, zoneId: "" };
    case "inspected_asset":
      return { kind, assetId: "" };
    case "found_hazard":
      return { kind, hotspotId: "" };
    case "no_critical_missed":
      return { kind };
    default:
      return { kind: "no_safety_breach" };
  }
}

/** Observable behaviours, written as rules over what the learner did (PRD AS04). */
export function IndicatorsCard({ scenario }: { scenario: Scenario }) {
  const agents = useStore((s) => s.agents);
  const knowledge = useStore((s) => s.knowledge);
  const competencies = useStore((s) => s.competencies);
  const updateScenario = useStore((s) => s.updateScenario);
  const factory = useScenarioFactory(scenario);
  const list = scenario.indicators ?? [];
  const set = (next: Indicator[]) =>
    updateScenario(scenario.id, { indicators: next.length ? next : undefined });
  const patch = (id: string, p: Partial<Indicator>) =>
    set(list.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const cast = scenario.cast
    .map((c) => agents.find((a) => a.id === c.agentId))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));
  const docIds = new Set(scenarioDocIds(scenario, agents));
  const docs = knowledge.filter((d) => docIds.has(d.id));
  const options = scenario.nodes.flatMap((n) =>
    (n.data.options ?? []).map((o) => ({
      id: o.id,
      label: `${n.data.title ?? "Decision"}: ${o.label}`,
    })),
  );
  const blocks = scenario.nodes.filter((n) => n.type !== "start");
  const comps = competencies.filter((c) =>
    (scenario.competencies ?? []).includes(c.id),
  );

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-medium">Behaviour indicators</h3>
          <p className="mt-1 max-w-2xl text-[13px] text-muted">
            What a competent learner does, checked automatically against the
            run, e.g. &quot;Talked to the Safety Officer before the restart
            decision&quot;. Shown in the debrief and the trainer&apos;s review,
            linked to a competency.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() =>
            set([
              ...list,
              {
                id: `in-${nanoid(6)}`,
                label: "",
                rule: defaultRule("asked"),
                competencyId: comps[0]?.id,
              },
            ])
          }
        >
          <Plus size={14} /> Add indicator
        </Button>
      </div>
      <div className="mt-4 space-y-2.5">
        {list.map((ind) => {
          const r = ind.rule;
          const setRule = (p: Partial<IndicatorRule>) =>
            patch(ind.id, { rule: { ...r, ...p } as IndicatorRule });
          return (
            <div
              key={ind.id}
              className="grid gap-2 rounded-2xl border border-line p-3 lg:grid-cols-[1.3fr_1fr_1.6fr_auto]"
            >
              <Input
                value={ind.label}
                placeholder="Checks the facts with the Safety Officer"
                onChange={(e) => patch(ind.id, { label: e.target.value })}
                className="h-9"
                aria-label="Indicator"
              />
              <Select
                className={sel}
                value={r.kind}
                onChange={(e) =>
                  patch(ind.id, {
                    rule: defaultRule(e.target.value as IndicatorRule["kind"]),
                  })
                }
                aria-label="Rule"
              >
                {[...RULES, ...(factory || FACTORY_RULES.some((f) => f.value === r.kind) ? FACTORY_RULES : [])].map((x) => (
                  <option key={x.value} value={x.value}>
                    {x.label}
                  </option>
                ))}
              </Select>
              <div className="flex flex-wrap gap-2">
                {r.kind === "asked" && (
                  <Select
                    className={cn(sel, "min-w-0 flex-1")}
                    value={r.agentId}
                    onChange={(e) => setRule({ agentId: e.target.value })}
                    aria-label="Character"
                  >
                    <option value="">Who?</option>
                    {cast.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </Select>
                )}
                {r.kind === "opened" && (
                  <Select
                    className={cn(sel, "min-w-0 flex-1")}
                    value={r.docId}
                    onChange={(e) => setRule({ docId: e.target.value })}
                    aria-label="Document"
                  >
                    <option value="">Which document?</option>
                    {docs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title}
                      </option>
                    ))}
                  </Select>
                )}
                {r.kind === "visited_zone" && (
                  <Select className={cn(sel, "min-w-0 flex-1")} value={r.zoneId} onChange={(e) => setRule({ zoneId: e.target.value })} aria-label="Zone">
                    <option value="">Which zone?</option>
                    {(factory?.zones ?? []).map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name}
                      </option>
                    ))}
                  </Select>
                )}
                {r.kind === "inspected_asset" && (
                  <Select className={cn(sel, "min-w-0 flex-1")} value={r.assetId} onChange={(e) => setRule({ assetId: e.target.value })} aria-label="Machine">
                    <option value="">Which machine?</option>
                    {[...(factory?.assets ?? [])]
                      .sort((a, b) => a.label.localeCompare(b.label))
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                  </Select>
                )}
                {r.kind === "found_hazard" && (
                  <Select className={cn(sel, "min-w-0 flex-1")} value={r.hotspotId} onChange={(e) => setRule({ hotspotId: e.target.value })} aria-label="Hazard">
                    <option value="">Which hazard?</option>
                    {(factory?.hotspots ?? [])
                      .filter((h) => h.kind === "hazard")
                      .map((h) => (
                        <option key={h.id} value={h.id}>
                          {factory?.assets.find((a) => a.id === h.assetId)?.label ?? h.id}: {h.explanation.slice(0, 50)}
                        </option>
                      ))}
                  </Select>
                )}
                {(r.kind === "asked" || r.kind === "opened" || r.kind === "visited_zone" || r.kind === "inspected_asset") && (
                  <Select
                    className={cn(sel, "min-w-0 flex-1")}
                    value={r.beforeBlock ?? ""}
                    onChange={(e) =>
                      setRule({ beforeBlock: e.target.value || undefined })
                    }
                    aria-label="Before"
                  >
                    <option value="">At any time</option>
                    {blocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        before “{(b.data.title ?? b.type).slice(0, 40)}”
                      </option>
                    ))}
                  </Select>
                )}
                {(r.kind === "chose" || r.kind === "avoided") && (
                  <Select
                    className={cn(sel, "min-w-0 flex-1")}
                    value={r.optionRef}
                    onChange={(e) => setRule({ optionRef: e.target.value })}
                    aria-label="Option"
                  >
                    <option value="">Which option?</option>
                    {options.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label.slice(0, 80)}
                      </option>
                    ))}
                  </Select>
                )}
                {r.kind === "kpi_end" && (
                  <>
                    <Select
                      className={sel}
                      value={r.kpi}
                      onChange={(e) =>
                        setRule({ kpi: e.target.value as KpiKey })
                      }
                      aria-label="KPI"
                    >
                      {KPI_KEYS.map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </Select>
                    <Select
                      className={sel}
                      value={r.op}
                      onChange={(e) =>
                        setRule({ op: e.target.value as "<" | ">=" })
                      }
                      aria-label="Comparison"
                    >
                      <option value=">=">≥</option>
                      <option value="<">&lt;</option>
                    </Select>
                    <Input
                      type="number"
                      className="h-9 w-20"
                      value={r.value}
                      onChange={(e) =>
                        setRule({ value: Number(e.target.value) })
                      }
                      aria-label="Value"
                    />
                  </>
                )}
                {r.kind === "hints_max" && (
                  <label className="flex items-center gap-2 text-[12.5px] text-muted">
                    at most{" "}
                    <Input
                      type="number"
                      min={0}
                      className="h-9 w-16"
                      value={r.value}
                      onChange={(e) =>
                        setRule({ value: Number(e.target.value) })
                      }
                    />{" "}
                    hints
                  </label>
                )}
                <Select
                  className={cn(sel, "min-w-0 flex-1")}
                  value={ind.competencyId ?? ""}
                  onChange={(e) =>
                    patch(ind.id, { competencyId: e.target.value || undefined })
                  }
                  aria-label="Competency"
                >
                  <option value="">No competency</option>
                  {comps.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <IconButton
                label="Delete indicator"
                onClick={() => set(list.filter((x) => x.id !== ind.id))}
                className="hover:text-danger"
              >
                <Trash2 size={14} />
              </IconButton>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/** Shuffle decision options per run (round 5, task 19). */
export function ShuffleSetting({ scenario }: { scenario: Scenario }) {
  const updateScenario = useStore((s) => s.updateScenario);
  return (
    <Card className="flex items-start justify-between gap-4 p-6">
      <div>
        <h3 className="font-medium">Shuffle answer options</h3>
        <p className="mt-1 max-w-2xl text-[13px] text-muted">
          Each run shows the options of every decision in its own order, so
          learners can&apos;t learn that the best answer is always A. Links and
          scores don&apos;t change. The debrief shows the letters the learner
          saw.
        </p>
      </div>
      <label className="flex shrink-0 items-center gap-2 text-[13px] font-medium">
        <input
          type="checkbox"
          checked={shuffleOn(scenario)}
          onChange={(e) =>
            updateScenario(scenario.id, {
              shuffleOptions: e.target.checked ? undefined : false,
            })
          }
        />
        On
      </label>
    </Card>
  );
}

/** Whether learners may ask the Coach for hints (PRD P09). */
export function HintsSetting({ scenario }: { scenario: Scenario }) {
  const updateScenario = useStore((s) => s.updateScenario);
  const on = scenario.hintsAllowed !== false;
  return (
    <Card className="flex items-start justify-between gap-4 p-6">
      <div>
        <h3 className="font-medium">Coach hints</h3>
        <p className="mt-1 max-w-2xl text-[13px] text-muted">
          Learners can ask the Coach for up to three hints at each decision and
          question, from general to specific. Every hint used is counted and
          shown to the trainer. Turn off for exams.
        </p>
      </div>
      <label className="flex shrink-0 items-center gap-2 text-[13px] font-medium">
        <input
          type="checkbox"
          checked={on}
          onChange={(e) =>
            updateScenario(scenario.id, {
              hintsAllowed: e.target.checked ? undefined : false,
            })
          }
        />
        Allowed
      </label>
    </Card>
  );
}
