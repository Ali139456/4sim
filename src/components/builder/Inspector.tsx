"use client";

import { nanoid } from "nanoid";
import { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  Copy,
  ImageUp,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store";
import {
  KPI_KEYS,
  type Block,
  type BlockData,
  type ConditionSubject,
  type DecisionOption,
  type Emotion,
  type ErrorType,
  type Scenario,
} from "@/lib/types";
import { fileToCover } from "../Cover";
import { MediaPicker } from "../MediaPicker";
import { HotspotEditor, parseVideo } from "../Media";
import { EMOTIONS, ERROR_TYPES } from "@/lib/adapt";
import { Button, Field, IconButton, Input, Textarea, cn } from "../ui";
import { MdTextarea } from "../MdTextarea";
import { pinnedFactory } from "@/lib/factory/versions";
import { huntPassReachable } from "@/lib/factory/ready";
import { BLOCK_META } from "./nodes";
import { FactorySetEditor, useScenarioFactory } from "./FactoryFields";

export function Inspector({
  scenario,
  block,
  onClose,
}: {
  scenario: Scenario;
  block: Block;
  onClose: () => void;
}) {
  const agents = useStore((s) => s.agents);
  const session = useStore((s) => s.session);
  const updateScenario = useStore((s) => s.updateScenario);
  const meta = BLOCK_META[block.type];
  const d = block.data;

  const setData = (patch: Partial<BlockData>) =>
    updateScenario(scenario.id, (s) => ({
      ...s,
      nodes: s.nodes.map((n) =>
        n.id === block.id ? { ...n, data: { ...n.data, ...patch } } : n,
      ),
    }));

  const setOption = (id: string, patch: Partial<DecisionOption>) =>
    setData({
      options: (d.options ?? []).map((o) =>
        o.id === id ? { ...o, ...patch } : o,
      ),
    });

  const removeOption = (id: string) =>
    updateScenario(scenario.id, (s) => ({
      ...s,
      nodes: s.nodes.map((n) =>
        n.id === block.id
          ? {
              ...n,
              data: {
                ...n.data,
                options: (n.data.options ?? []).filter((o) => o.id !== id),
              },
            }
          : n,
      ),
      edges: s.edges.filter(
        (e) => !(e.source === block.id && e.sourceHandle === id),
      ),
    }));

  const removeBlock = () => {
    updateScenario(scenario.id, (s) => ({
      ...s,
      nodes: s.nodes.filter((n) => n.id !== block.id),
      edges: s.edges.filter(
        (e) => e.source !== block.id && e.target !== block.id,
      ),
    }));
    onClose();
  };

  const duplicateBlock = () => {
    const id = nanoid(8);
    updateScenario(scenario.id, (s) => ({
      ...s,
      nodes: [
        ...s.nodes,
        {
          ...block,
          id,
          position: { x: block.position.x + 40, y: block.position.y + 120 },
          data: {
            ...block.data,
            title: `${block.data.title ?? meta.label} (copy)`,
            options: block.data.options?.map((o) => ({ ...o, id: nanoid(6) })),
          },
        },
      ],
    }));
  };

  const castAgents = scenario.cast
    .map((c) => agents.find((a) => a.id === c.agentId))
    .filter(Boolean);
  const otherAgents = agents.filter(
    (a) => !scenario.cast.some((c) => c.agentId === a.id),
  );

  return (
    <aside className="absolute inset-y-0 right-0 z-30 flex min-h-0 w-full flex-col border-l border-line bg-surface shadow-xl sm:w-[340px] md:static md:z-auto md:shrink-0 md:shadow-none">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4">
        <div
          className="flex items-center gap-2 text-[13px] font-semibold"
          style={{ color: meta.color }}
        >
          <meta.icon size={15} /> {meta.label}
        </div>
        <div className="flex items-center gap-0.5">
          {block.type !== "start" && (
            <IconButton
              label="Duplicate block"
              onClick={duplicateBlock}
              className="text-muted hover:text-ink"
            >
              <Copy size={15} />
            </IconButton>
          )}
          {block.type !== "start" && (
            <IconButton
              label="Delete block"
              onClick={removeBlock}
              className="text-muted hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 size={16} />
            </IconButton>
          )}
          <IconButton label="Close inspector" onClick={onClose}>
            <X size={17} />
          </IconButton>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <p className="text-[12px] text-muted">{meta.hint}</p>
        {d.needsCheck && (
          <div
            className={cn(
              "rounded-xl border p-3 text-[12.5px]",
              d.checkedBy
                ? "border-ok/30 bg-ok-soft"
                : "border-warn/40 bg-warn-soft",
            )}
          >
            <div
              className={cn(
                "flex items-center gap-1.5 font-semibold",
                d.checkedBy ? "text-ok" : "text-warn",
              )}
            >
              <AlertTriangle size={14} />{" "}
              {d.checkedBy ? "Checked by an expert" : "Needs expert check"}
            </div>
            <p className="mt-1 text-ink-2">
              The Co-Builder added a fact it had no source for: {d.needsCheck}
            </p>
            {d.checkedBy ? (
              <div className="mt-2 flex items-center justify-between gap-2 text-muted">
                <span>
                  {d.checkedBy.by},{" "}
                  {new Date(d.checkedBy.at).toLocaleDateString()}
                </span>
                <button
                  className="text-brand hover:underline"
                  onClick={() => setData({ checkedBy: undefined })}
                >
                  Undo
                </button>
              </div>
            ) : (
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    setData({
                      checkedBy: {
                        by: session?.name ?? "Educator",
                        at: new Date().toISOString(),
                      },
                    })
                  }
                >
                  I checked it, it&rsquo;s correct
                </Button>
                <Button
                  size="sm"
                  onClick={() => setData({ needsCheck: undefined })}
                >
                  Not a fact, remove flag
                </Button>
              </div>
            )}
          </div>
        )}
        <Field label="Title">
          <Input
            value={d.title ?? ""}
            onChange={(e) => setData({ title: e.target.value })}
          />
        </Field>
        {block.type !== "start" && (
          <Field
            label="Phase"
            hint="Group long scenarios into phases (e.g. D3 Containment). Phases get a colour and can be shown or hidden."
          >
            <Input
              list="phase-names"
              value={d.phase ?? ""}
              placeholder="No phase"
              onChange={(e) => setData({ phase: e.target.value || undefined })}
            />
            <datalist id="phase-names">
              {[
                ...new Set(
                  scenario.nodes
                    .map((n) => n.data.phase?.trim())
                    .filter(Boolean),
                ),
              ].map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </Field>
        )}

        {(block.type === "agent" || block.type === "question") && (
          <Field
            label="Speaker"
            hint={
              castAgents.length === 0
                ? "Add characters in the Cast tab first."
                : undefined
            }
          >
            <select
              value={d.agentId ?? ""}
              onChange={(e) =>
                setData({ agentId: e.target.value || undefined })
              }
              className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm"
            >
              <option value="">Choose a character…</option>
              <optgroup label="In this simulation">
                {castAgents.map((a) => (
                  <option key={a!.id} value={a!.id}>
                    {a!.name} · {a!.title}
                  </option>
                ))}
              </optgroup>
              {otherAgents.length > 0 && (
                <optgroup label="Not cast yet">
                  {otherAgents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} · {a.title}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </Field>
        )}

        {block.type !== "start" && block.type !== "condition" && (
          <Group
            label={
              block.type === "agent"
                ? "Scripted line"
                : block.type === "question"
                  ? "Question to the learner"
                  : block.type === "decision"
                    ? "Prompt"
                    : block.type === "end"
                      ? "Ending text"
                      : block.type === "scene"
                        ? "What the learner sees"
                        : block.type === "factory"
                          ? "Task for the learner"
                          : "Narration"
            }
            hint={
              block.type === "agent"
                ? "Used as-is when AI is off, and as a guide when AI voices the character."
                : block.type === "message" || block.type === "scene"
                  ? "Over 60 words: learners read it and press Continue."
                  : undefined
            }
          >
            {block.type === "message" ||
            block.type === "scene" ||
            block.type === "end" ||
            block.type === "decision" ? (
              <MdTextarea
                rows={block.type === "decision" ? 2 : 5}
                value={d.text ?? ""}
                onChange={(e) => setData({ text: e.target.value })}
                aria-label="Text"
              />
            ) : (
              <Textarea
                rows={4}
                value={d.text ?? ""}
                onChange={(e) => setData({ text: e.target.value })}
                aria-label="Text"
              />
            )}
          </Group>
        )}

        {block.type === "agent" && (
          <Field
            label="Direction for the AI"
            hint="What this character is trying to say or do at this moment."
          >
            <Textarea
              rows={2}
              value={d.intent ?? ""}
              onChange={(e) => setData({ intent: e.target.value })}
            />
          </Field>
        )}
        {block.type === "agent" && (
          <Field
            label="Emotion"
            hint="Changes the portrait's expression and the voice's tone. Automatic follows the character's stress."
          >
            <select
              value={d.emotion ?? ""}
              onChange={(e) =>
                setData({
                  emotion: (e.target.value || undefined) as Emotion | undefined,
                })
              }
              className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm capitalize"
            >
              <option value="">Automatic (from stress)</option>
              {EMOTIONS.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </Field>
        )}
        {(block.type === "message" || block.type === "scene") && (
          <div className="space-y-2">
            <Field
              label="Audio clip (optional)"
              hint="Plays with this block; the caption is always shown for people who can't listen."
            >
              <div className="flex gap-2">
                <Input
                  value={d.audio ?? ""}
                  placeholder="https://… .mp3"
                  onChange={(e) =>
                    setData({ audio: e.target.value || undefined })
                  }
                />
                <MediaPicker
                  kind="audio"
                  onPick={(url) => setData({ audio: url })}
                />
              </div>
            </Field>
            {d.audio && (
              <Field label="Caption">
                <Input
                  value={d.audioCaption ?? ""}
                  onChange={(e) =>
                    setData({ audioCaption: e.target.value || undefined })
                  }
                  placeholder="[Alarm rings] Supervisor: Line 2 is down."
                />
              </Field>
            )}
          </div>
        )}

        {block.type === "question" && (
          <>
            <Field
              label="What a good answer contains"
              hint="Used for the debrief and for trainer review."
            >
              <Textarea
                rows={3}
                value={d.rubric ?? ""}
                onChange={(e) => setData({ rubric: e.target.value })}
              />
            </Field>
            <CompetencySelect
              scenario={scenario}
              value={d.competencyId}
              onChange={(competencyId) => setData({ competencyId })}
            />
            <Field label="Must mention (comma separated)">
              <Input
                value={(d.mustMention ?? []).join(", ")}
                onChange={(e) =>
                  setData({
                    mustMention: e.target.value
                      .split(",")
                      .map((x) => x.trim())
                      .filter(Boolean),
                  })
                }
              />
            </Field>
          </>
        )}

        {block.type === "condition" && (
          <ConditionFields
            scenario={scenario}
            block={block}
            setData={setData}
          />
        )}

        {block.type === "factory" && (
          <FactoryStepFields scenario={scenario} data={d} setData={setData} />
        )}

        {block.type === "scene" && (
          <ScenePicture
            image={d.image}
            onChange={(image) => setData({ image })}
          />
        )}

        {(block.type === "scene" || block.type === "message") && (
          <Field
            label="Video (optional)"
            hint={
              d.video && !parseVideo(d.video)
                ? "Use a YouTube or Vimeo link, or an https link to an .mp4 file."
                : "YouTube, Vimeo or an https link to an .mp4 file."
            }
          >
            <div className="space-y-2">
              <Input
                value={d.video ?? ""}
                onChange={(e) =>
                  setData({ video: e.target.value || undefined })
                }
                placeholder="https://www.youtube.com/watch?v=…"
              />
              <MediaPicker
                kind="video"
                onPick={(video) => setData({ video })}
              />
            </div>
          </Field>
        )}

        {block.type === "decision" && (
          <div className="space-y-2">
            <ScenePicture
              label="Picture choice (optional)"
              hint="Add a picture and learners click on it instead of reading buttons, e.g. to spot the hazard."
              image={d.image}
              onChange={(image) => setData({ image })}
              preview={false}
            />
            {d.image && (d.options ?? []).length > 0 && (
              <HotspotEditor
                image={d.image}
                options={d.options ?? []}
                onPlace={(id, x, y) => setOption(id, { x, y })}
              />
            )}
          </div>
        )}

        {block.type === "end" && (
          <Field label="Outcome">
            <div className="grid grid-cols-3 gap-1.5">
              {(["success", "partial", "fail"] as const).map((o) => (
                <button
                  key={o}
                  onClick={() => setData({ outcome: o })}
                  className={cn(
                    "h-9 rounded-lg border text-[13px] capitalize",
                    (d.outcome ?? "partial") === o
                      ? "border-brand bg-brand text-white"
                      : "border-line hover:border-line-strong",
                  )}
                >
                  {o}
                </button>
              ))}
            </div>
          </Field>
        )}

        {(block.type === "decision" || block.type === "question") && (
          <HintsField
            hints={d.hints}
            onChange={(hints) => setData({ hints })}
          />
        )}

        {block.type === "decision" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-ink-2">
                Options
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  setData({
                    options: [
                      ...(d.options ?? []),
                      {
                        id: `o-${nanoid(5)}`,
                        label: "New option",
                        effects: {},
                      },
                    ],
                  })
                }
              >
                <Plus size={14} /> Add
              </Button>
            </div>
            {(d.options ?? []).map((o, i) => (
              <div
                key={o.id}
                className={cn(
                  "space-y-2.5 rounded-xl border p-3",
                  o.safetyCritical
                    ? "border-danger/40 bg-danger-soft/40"
                    : "border-line",
                )}
              >
                <div className="flex items-start gap-2">
                  <span className="mt-2 text-[12px] font-semibold text-muted">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <Textarea
                    rows={2}
                    value={o.label}
                    onChange={(e) => setOption(o.id, { label: e.target.value })}
                    className="text-[13px]"
                  />
                  <IconButton
                    label="Remove option"
                    onClick={() => removeOption(o.id)}
                    className="mt-1 h-8 w-8 hover:text-danger"
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {KPI_KEYS.map((k) => (
                    <label key={k} className="text-center">
                      <span className="block text-[10.5px] capitalize text-muted">
                        {k}
                      </span>
                      <input
                        type="number"
                        value={o.effects[k] ?? 0}
                        onChange={(e) =>
                          setOption(o.id, {
                            effects: {
                              ...o.effects,
                              [k]: Number(e.target.value),
                            },
                          })
                        }
                        className={cn(
                          "h-8 w-full rounded-lg border border-line bg-surface text-center font-mono text-[13px]",
                          (o.effects[k] ?? 0) > 0 && "text-ok",
                          (o.effects[k] ?? 0) < 0 && "text-danger",
                        )}
                      />
                    </label>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-[12.5px]">
                  <input
                    type="checkbox"
                    checked={Boolean(o.safetyCritical)}
                    onChange={(e) =>
                      setOption(o.id, { safetyCritical: e.target.checked })
                    }
                  />
                  <AlertTriangle size={13} className="text-danger" /> Breaks a
                  safety-critical rule
                </label>
                <Input
                  placeholder="Debrief feedback for this choice"
                  value={o.feedback ?? ""}
                  onChange={(e) =>
                    setOption(o.id, { feedback: e.target.value })
                  }
                  className="h-9 text-[13px]"
                />
                <select
                  aria-label="Error type"
                  value={o.errorType ?? ""}
                  onChange={(e) =>
                    setOption(o.id, {
                      errorType: (e.target.value || undefined) as
                        ErrorType | undefined,
                    })
                  }
                  className="h-9 w-full rounded-lg border border-line bg-surface px-2 text-[12.5px]"
                  title={ERROR_TYPES.find((x) => x.value === o.errorType)?.hint}
                >
                  <option value="">
                    No error type (good or neutral choice)
                  </option>
                  {ERROR_TYPES.map((x) => (
                    <option key={x.value} value={x.value}>
                      {x.label}: {x.hint.toLowerCase()}
                    </option>
                  ))}
                </select>
                <MoreEffects
                  scenario={scenario}
                  option={o}
                  onChange={(patch) => setOption(o.id, patch)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {block.type !== "start" && (
        <div className="shrink-0 border-t border-line p-3">
          <Button
            variant="ghost"
            className="w-full text-danger hover:bg-danger-soft"
            onClick={removeBlock}
          >
            <Trash2 size={15} /> Delete block
          </Button>
          <p className="mt-1 text-center text-[11px] text-muted">
            Tip: select a block or line and press Delete
          </p>
        </div>
      )}
    </aside>
  );
}

const SELECT =
  "h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-2 text-sm";

/** Condition block: what to check (PRD S08). */
function ConditionFields({
  scenario,
  block,
  setData,
}: {
  scenario: Scenario;
  block: Block;
  setData: (p: Partial<BlockData>) => void;
}) {
  const agents = useStore((s) => s.agents);
  const factory = useScenarioFactory(scenario);
  const d = block.data;
  const subject = d.subject ?? "kpi";
  const hunts = scenario.nodes.filter((n) => n.type === "factory" && n.data.step === "hunt");
  const asset = factory?.assets.find((a) => a.id === d.assetId);
  const vars = scenario.variables ?? [];
  const options = scenario.nodes
    .filter((n) => n.type === "decision" && n.id !== block.id)
    .flatMap((n) => (n.data.options ?? []).map((o) => ({ o, n })));
  const opSelect = (
    <Field label="Is">
      <select
        value={d.op ?? "<"}
        onChange={(e) => setData({ op: e.target.value as BlockData["op"] })}
        className={SELECT}
      >
        <option value="<">&lt;</option>
        <option value=">=">≥</option>
        <option value="==">=</option>
      </select>
    </Field>
  );
  const valueInput = (
    <Field label="Value">
      <Input
        type="number"
        value={d.value ?? 50}
        onChange={(e) => setData({ value: Number(e.target.value) })}
      />
    </Field>
  );
  return (
    <div className="space-y-3">
      <Field label="Check">
        <select
          value={subject}
          onChange={(e) =>
            setData({ subject: e.target.value as ConditionSubject })
          }
          className={SELECT}
        >
          <option value="kpi">A KPI</option>
          <option value="var">A story variable</option>
          <option value="mood">A character&apos;s stress</option>
          <option value="chose">An earlier choice</option>
          {(factory || subject === "hunt") && <option value="hunt">A hazard hunt result</option>}
          {(factory || subject === "asset") && <option value="asset">A machine in the factory</option>}
        </select>
      </Field>
      {subject === "hunt" && (
        <>
          <Field label="Hunt" hint="Missing hunt result = NO.">
            <select value={d.huntBlock ?? ""} onChange={(e) => setData({ huntBlock: e.target.value || undefined })} className={SELECT}>
              <option value="">The latest hunt</option>
              {hunts.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.data.title ?? h.id}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-[1fr_70px_80px] gap-2">
            <Field label="Number">
              <select
                value={d.huntMetric ?? "found"}
                onChange={(e) => setData({ huntMetric: e.target.value as BlockData["huntMetric"] })}
                className={SELECT}
              >
                <option value="found">Hazards found</option>
                <option value="criticalMissed">Critical hazards missed</option>
                <option value="recall">Hazards found (%)</option>
              </select>
            </Field>
            {opSelect}
            {valueInput}
          </div>
        </>
      )}
      {subject === "asset" && factory && (
        <div className="grid grid-cols-[1fr_1fr_70px_1fr] gap-2">
          <Field label="Machine">
            <select
              value={d.assetId ?? ""}
              onChange={(e) => {
                const a = factory.assets.find((x) => x.id === e.target.value);
                const k = Object.keys(a?.state ?? {})[0];
                setData({ assetId: e.target.value, stateKey: k, stateValue: k ? String(a?.state[k]) : "" });
              }}
              className={SELECT}
            >
              <option value="">Choose…</option>
              {[...factory.assets]
                .sort((a, b) => a.label.localeCompare(b.label))
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="State">
            <select value={d.stateKey ?? ""} onChange={(e) => setData({ stateKey: e.target.value })} className={SELECT}>
              {Object.keys(asset?.state ?? {}).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </Field>
          {opSelect}
          <Field label="Value">
            <Input value={d.stateValue ?? ""} onChange={(e) => setData({ stateValue: e.target.value })} />
          </Field>
        </div>
      )}
      {subject === "kpi" && (
        <div className="grid grid-cols-[1fr_70px_80px] gap-2">
          <Field label="KPI">
            <select
              value={d.kpi ?? "production"}
              onChange={(e) =>
                setData({ kpi: e.target.value as BlockData["kpi"] })
              }
              className={cn(SELECT, "capitalize")}
            >
              {KPI_KEYS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </Field>
          {opSelect}
          {valueInput}
        </div>
      )}
      {subject === "var" && (
        <div className="grid grid-cols-[1fr_70px_80px] gap-2">
          <Field
            label="Variable"
            hint={vars.length ? undefined : "Add variables in the Scoring tab."}
          >
            <select
              value={d.varKey ?? ""}
              onChange={(e) => setData({ varKey: e.target.value })}
              className={SELECT}
            >
              <option value="">Choose…</option>
              {vars.map((v) => (
                <option key={v.key} value={v.key}>
                  {v.label}
                </option>
              ))}
            </select>
          </Field>
          {opSelect}
          {valueInput}
        </div>
      )}
      {subject === "mood" && (
        <div className="grid grid-cols-[1fr_70px_80px] gap-2">
          <Field label="Character">
            <select
              value={d.agentId ?? ""}
              onChange={(e) => setData({ agentId: e.target.value })}
              className={SELECT}
            >
              <option value="">Choose…</option>
              {scenario.cast.map((c) => (
                <option key={c.agentId} value={c.agentId}>
                  {agents.find((a) => a.id === c.agentId)?.name ?? c.agentId}
                </option>
              ))}
            </select>
          </Field>
          {opSelect}
          {valueInput}
        </div>
      )}
      {subject === "chose" && (
        <Field
          label="The learner chose"
          hint="YES if they picked this option at any point before this block."
        >
          <select
            value={d.optionRef ?? ""}
            onChange={(e) => setData({ optionRef: e.target.value })}
            className={SELECT}
          >
            <option value="">Choose an option…</option>
            {options.map(({ o, n }) => (
              <option key={o.id} value={o.id}>
                {(n.data.title ?? "Decision").slice(0, 24)}:{" "}
                {o.label.slice(0, 50)}
              </option>
            ))}
          </select>
        </Field>
      )}
    </div>
  );
}

/** Decision option: story variables and characters' stress it changes (PRD S07, S09). */
function MoreEffects({
  scenario,
  option,
  onChange,
}: {
  scenario: Scenario;
  option: DecisionOption;
  onChange: (p: Partial<DecisionOption>) => void;
}) {
  const agents = useStore((s) => s.agents);
  const vars = scenario.variables ?? [];
  const sets = option.sets ?? [];
  const factory = useScenarioFactory(scenario);
  const n =
    sets.length +
    Object.values(option.moods ?? {}).filter(Boolean).length +
    (option.factorySet ?? []).reduce((a, x) => a + Object.keys(x.state).length, 0);
  const [open, setOpen] = useState(n > 0);
  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 text-[12px] font-medium text-muted hover:text-ink"
      >
        <ChevronDown
          size={13}
          className={cn("transition-transform", !open && "-rotate-90")}
        />{" "}
        {factory ? "Variables, stress and factory" : "Variables and stress"}
        {n ? ` (${n})` : ""}
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {sets.map((c, i) => (
            <div key={i} className="grid grid-cols-[1fr_64px_56px_28px] gap-1">
              <select
                value={c.key}
                onChange={(e) =>
                  onChange({
                    sets: sets.map((x, j) =>
                      j === i ? { ...x, key: e.target.value } : x,
                    ),
                  })
                }
                className="h-8 rounded-lg border border-line bg-surface px-1.5 text-[12px]"
                aria-label="Variable"
              >
                <option value="">Variable…</option>
                {vars.map((v) => (
                  <option key={v.key} value={v.key}>
                    {v.label}
                  </option>
                ))}
              </select>
              <select
                value={c.op}
                onChange={(e) =>
                  onChange({
                    sets: sets.map((x, j) =>
                      j === i
                        ? { ...x, op: e.target.value as "set" | "add" }
                        : x,
                    ),
                  })
                }
                className="h-8 rounded-lg border border-line bg-surface px-1 text-[12px]"
                aria-label="Set or add"
              >
                <option value="set">set to</option>
                <option value="add">add</option>
              </select>
              <input
                type="number"
                value={c.value}
                onChange={(e) =>
                  onChange({
                    sets: sets.map((x, j) =>
                      j === i ? { ...x, value: Number(e.target.value) } : x,
                    ),
                  })
                }
                className="h-8 rounded-lg border border-line bg-surface text-center font-mono text-[12px]"
                aria-label="Value"
              />
              <IconButton
                label="Remove"
                onClick={() =>
                  onChange({ sets: sets.filter((_, j) => j !== i) })
                }
                className="h-8 w-7"
              >
                <X size={13} />
              </IconButton>
            </div>
          ))}
          <button
            disabled={!vars.length}
            onClick={() =>
              onChange({
                sets: [
                  ...sets,
                  { key: vars[0]?.key ?? "", op: "set", value: 1 },
                ],
              })
            }
            className="text-[12px] text-brand hover:underline disabled:text-muted disabled:no-underline"
          >
            {vars.length
              ? "+ Change a variable"
              : "Add variables in the Scoring tab first"}
          </button>
          {scenario.cast.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {scenario.cast.map((c) => (
                <label
                  key={c.agentId}
                  className="flex items-center justify-between gap-1.5 text-[11.5px] text-muted"
                >
                  <span className="truncate">
                    {agents
                      .find((a) => a.id === c.agentId)
                      ?.name.split(" ")[0] ?? "?"}{" "}
                    stress
                  </span>
                  <input
                    type="number"
                    value={option.moods?.[c.agentId] ?? 0}
                    onChange={(e) =>
                      onChange({
                        moods: {
                          ...option.moods,
                          [c.agentId]: Number(e.target.value),
                        },
                      })
                    }
                    className={cn(
                      "h-7 w-14 rounded-md border border-line bg-surface text-center font-mono text-[12px]",
                      (option.moods?.[c.agentId] ?? 0) > 0 && "text-danger",
                      (option.moods?.[c.agentId] ?? 0) < 0 && "text-ok",
                    )}
                  />
                </label>
              ))}
            </div>
          )}
          {factory && (
            <div className="pt-1">
              <span className="text-[11.5px] font-medium text-muted">In the factory, this choice changes</span>
              <FactorySetEditor factory={factory} value={option.factorySet} onChange={(v) => onChange({ factorySet: v })} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Scene block: optional background picture (upload or link). */
function ScenePicture({
  image,
  onChange,
  label = "Picture",
  hint = "Shown above the scene title. JPG or PNG; it is resized to save space.",
  preview = true,
}: {
  preview?: boolean;
  image?: string;
  onChange: (v: string | undefined) => void;
  label?: string;
  hint?: string;
}) {
  const [error, setError] = useState("");
  return (
    <Group label={label} hint={hint}>
      <div className="space-y-2">
        {image && preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt=""
            className="h-28 w-full rounded-lg object-cover"
          />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-[12.5px] hover:bg-subtle">
            <ImageUp size={14} /> {image ? "Replace" : "Upload"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                setError("");
                if (!f.type.startsWith("image/"))
                  return setError("Please choose an image.");
                try {
                  onChange(await fileToCover(f, 1280));
                } catch {
                  setError("Could not read this image.");
                }
              }}
            />
          </label>
          <MediaPicker kind="image" onPick={onChange} />
          {image && (
            <button
              onClick={() => onChange(undefined)}
              className="text-[12.5px] text-muted hover:text-danger"
            >
              Remove
            </button>
          )}
        </div>
        {error && <p className="text-[12px] text-danger">{error}</p>}
      </div>
    </Group>
  );
}

/** Open question: which competency the answer shows; its level descriptors guide the AI assessor (PRD F07). */
function CompetencySelect({
  scenario,
  value,
  onChange,
}: {
  scenario: Scenario;
  value?: string;
  onChange: (v: string | undefined) => void;
}) {
  const competencies = useStore((s) => s.competencies);
  const mine = competencies.filter((c) =>
    scenario.competencies?.includes(c.id),
  );
  const others = competencies.filter(
    (c) => !scenario.competencies?.includes(c.id),
  );
  const cur = competencies.find((c) => c.id === value);
  return (
    <Field
      label="Competency"
      hint={
        cur
          ? cur.levels.map((l) => l.label).join(" · ")
          : "Optional. The assessor then judges against its levels."
      }
    >
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || undefined)}
        className={SELECT}
      >
        <option value="">None</option>
        {mine.length > 0 && (
          <optgroup label="Trained in this simulation">
            {mine.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label={mine.length ? "Other competencies" : "Competencies"}>
          {others.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </optgroup>
      </select>
    </Field>
  );
}

/** Like Field, but a plain group: for controls that hold several buttons (a <label> would forward stray clicks). */
/** Coach hints for this block, mildest first (PRD P09). Empty = the Coach writes them from the block. */
function HintsField({
  hints,
  onChange,
}: {
  hints?: string[];
  onChange: (h: string[] | undefined) => void;
}) {
  const list = hints ?? [];
  const set = (i: number, v: string) =>
    onChange(list.map((x, k) => (k === i ? v : x)));
  return (
    <Field
      label="Coach hints"
      hint={
        list.length
          ? "Learners unlock them one by one; every hint used is counted."
          : "None written: the Coach gives three generated hints (general, who to ask, specific)."
      }
    >
      <div className="space-y-1.5">
        {list.map((h, i) => (
          <div key={i} className="flex items-start gap-1.5">
            <span className="mt-2 w-4 shrink-0 text-right text-[11px] text-muted">
              {i + 1}
            </span>
            <Textarea
              rows={2}
              value={h}
              onChange={(e) => set(i, e.target.value)}
              aria-label={`Hint ${i + 1}`}
            />
            <IconButton
              label={`Remove hint ${i + 1}`}
              onClick={() =>
                onChange(
                  list.filter((_, k) => k !== i).length
                    ? list.filter((_, k) => k !== i)
                    : undefined,
                )
              }
              className="text-muted hover:text-danger"
            >
              <Trash2 size={14} />
            </IconButton>
          </div>
        ))}
        {list.length < 3 && (
          <Button size="sm" onClick={() => onChange([...list, ""])}>
            <Plus size={14} /> Add hint
          </Button>
        )}
      </div>
    </Field>
  );
}

function Group({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className="space-y-1.5">
      <span className="block text-[13px] font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="block text-[12px] text-muted">{hint}</span>}
    </div>
  );
}

const FACTORY_STEPS: { id: NonNullable<BlockData["step"]>; label: string; ready: boolean }[] = [
  { id: "walk", label: "Walk around", ready: true },
  { id: "hunt", label: "Hazard hunt", ready: true },
  { id: "measure", label: "Measure", ready: false },
  { id: "run", label: "Run the line", ready: false },
  { id: "vsm", label: "Value stream map", ready: false },
];

/** Factory step (virtual factory §5): which step and where the learner starts. */
function FactoryStepFields({
  scenario,
  data,
  setData,
}: {
  scenario: Scenario;
  data: BlockData;
  setData: (patch: Partial<BlockData>) => void;
}) {
  const versions = useStore((s) => s.factoryVersions);
  const factory = pinnedFactory(scenario.factory, versions);
  return (
    <>
      <Field label="Step">
        <select
          value={data.step ?? "walk"}
          onChange={(e) => setData({ step: e.target.value as BlockData["step"] })}
          className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm"
        >
          {FACTORY_STEPS.map((x) => (
            <option key={x.id} value={x.id} disabled={!x.ready}>
              {x.ready ? x.label : `${x.label} (coming later)`}
            </option>
          ))}
        </select>
      </Field>
      <Field
        label="Start in zone"
        hint={factory ? undefined : "Pick and publish a factory in the Details tab first."}
      >
        <select
          value={data.startZone ?? ""}
          onChange={(e) => setData({ startZone: e.target.value || undefined })}
          disabled={!factory}
          className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm"
        >
          <option value="">Where the learner last was</option>
          {factory?.zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
      </Field>
      {factory && (
        <IdChecks
          legend="Zones in this step"
          hint="None ticked: every zone."
          items={factory.zones.map((z) => ({ id: z.id, label: z.name }))}
          value={data.zones ?? []}
          onChange={(zones) => setData({ zones: zones.length ? zones : undefined })}
        />
      )}
      {(data.step ?? "walk") === "walk" && (
        <>
          <Field label="“I'm done here” unlocks">
            <select
              value={data.walkRule ?? "any"}
              onChange={(e) => setData({ walkRule: e.target.value as BlockData["walkRule"] })}
              className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm"
            >
              <option value="any">Any time</option>
              <option value="inspections">After looking at a number of things</option>
              <option value="zones">After visiting chosen zones</option>
            </select>
          </Field>
          {data.walkRule === "inspections" && (
            <Field label="Things to look at first">
              <Input
                type="number"
                min={0}
                value={data.minInspections ?? 0}
                onChange={(e) => setData({ minInspections: Math.max(0, Number(e.target.value) || 0) })}
              />
            </Field>
          )}
          {data.walkRule === "zones" && factory && (
            <IdChecks
              legend="Zones to visit first"
              items={factory.zones.map((z) => ({ id: z.id, label: z.name }))}
              value={data.requiredZones ?? []}
              onChange={(requiredZones) => setData({ requiredZones })}
            />
          )}
          <Field label="Walking time budget (seconds, optional)" hint="Simulated: 1.2 s per metre walked.">
            <Input
              type="number"
              min={0}
              value={data.timeBudgetSec ?? ""}
              onChange={(e) => setData({ timeBudgetSec: Number(e.target.value) > 0 ? Number(e.target.value) : undefined })}
            />
          </Field>
        </>
      )}
      {data.step === "hunt" && factory && (
        <>
          <IdChecks
            legend="Hazards that count"
            hint="None ticked: every hazard in the step's zones. Learners never see this list."
            items={factory.hotspots
              .filter((h) => h.kind === "hazard")
              .map((h) => ({
                id: h.id,
                label: `${factory.assets.find((a) => a.id === h.assetId)?.label ?? factory.zones.find((z) => z.id === h.zoneId)?.name ?? h.id} · ${h.hazardType ?? "hazard"}${h.critical ? " · critical" : ""}`,
              }))}
            value={data.hotspotIds ?? []}
            onChange={(hotspotIds) => setData({ hotspotIds: hotspotIds.length ? hotspotIds : undefined })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Most marks" hint="Empty: hazards + 3.">
              <Input
                type="number"
                min={1}
                value={data.maxMarks ?? ""}
                onChange={(e) => setData({ maxMarks: Number(e.target.value) > 0 ? Number(e.target.value) : undefined })}
              />
            </Field>
            <Field label="Pass mark" hint="Empty: 60.">
              <Input
                type="number"
                min={0}
                max={100}
                value={data.passMark ?? ""}
                onChange={(e) => setData({ passMark: e.target.value === "" ? undefined : Math.min(100, Math.max(0, Number(e.target.value))) })}
              />
            </Field>
          </div>
          {factory &&
            (() => {
              const r = huntPassReachable(factory, data);
              return r.ok ? null : (
                <p role="status" data-pass-unreachable className="rounded-lg bg-warn-soft px-2.5 py-1.5 text-[12.5px] text-warn">
                  The pass mark {r.passMark} can&apos;t be reached at level {r.level}: the best possible score there is {r.best} ({r.hazards} hazards).
                </p>
              );
            })()}
          <fieldset className="space-y-1.5">
            <legend className="text-[13px] font-medium text-ink-2">Time limit per level (minutes, optional)</legend>
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 3] as const).map((lv) => (
                <label key={lv} className="block text-[12.5px] text-muted">
                  Level {lv}
                  <Input
                    type="number"
                    min={0}
                    value={data.timeLimitMin?.[lv] ?? ""}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      const next = { ...data.timeLimitMin, [lv]: v > 0 ? v : undefined };
                      setData({ timeLimitMin: Object.values(next).some(Boolean) ? next : undefined });
                    }}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!data.askRisk} onChange={(e) => setData({ askRisk: e.target.checked || undefined })} />
            Ask for likelihood × severity on each mark
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!data.askControl} onChange={(e) => setData({ askControl: e.target.checked || undefined })} />
            Ask for a control afterwards (marked like a written answer)
          </label>
          {data.askControl && (
            <>
              <Field label="Control question" hint="Empty: “What would you do to control the most serious hazard you found?”">
                <Input value={data.controlQuestion ?? ""} onChange={(e) => setData({ controlQuestion: e.target.value || undefined })} />
              </Field>
              <Field label="A strong answer (for the marker)">
                <Textarea rows={3} value={data.rubric ?? ""} onChange={(e) => setData({ rubric: e.target.value || undefined })} />
              </Field>
            </>
          )}
        </>
      )}
    </>
  );
}

/** A group of checkboxes over ids. */
function IdChecks({
  legend,
  hint,
  items,
  value,
  onChange,
}: {
  legend: string;
  hint?: string;
  items: { id: string; label: string }[];
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-[13px] font-medium text-ink-2">{legend}</legend>
      <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-line p-2">
        {items.map((it) => (
          <label key={it.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={value.includes(it.id)}
              onChange={(e) => onChange(e.target.checked ? [...value, it.id] : value.filter((x) => x !== it.id))}
            />
            {it.label}
          </label>
        ))}
      </div>
      {hint && <p className="text-[12px] text-muted">{hint}</p>}
    </fieldset>
  );
}
