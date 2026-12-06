"use client";

import Link from "next/link";
import { Fragment, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ExternalLink,
  ImageUp,
  Plus,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { LANGS, useT } from "@/lib/i18n";
import {
  applyTranslations,
  collectTexts,
  needsNativeReview,
} from "@/lib/translateScenario";
import { translateScenarioTexts } from "@/lib/ai/client";
import {
  KPI_KEYS,
  type Art,
  type CastMember,
  type Category,
  type Lang,
  type Scenario,
  type ScenarioVar,
} from "@/lib/types";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Empty,
  Field,
  IconButton,
  Input,
  KPI_COLOR,
  Textarea,
  cn,
} from "../ui";
import { Cover, PHOTOS, fileToCover } from "../Cover";
import { MdTextarea } from "../MdTextarea";
import { DEFAULT_REFLECTION } from "../play/Reflection";
import { scenarioDocIds } from "@/lib/docs";
import { storyOrder } from "@/lib/outline";
import {
  EventsCard,
  HintsSetting,
  ShuffleSetting,
  IndicatorsCard,
  RouteBudgetCard,
} from "./RulesCards";
import { confirmDialog } from "@/components/Dialogs";

// ------------------------------------------------------------------ Cast
export function CastTab({ scenario }: { scenario: Scenario }) {
  const agents = useStore((s) => s.agents);
  const knowledge = useStore((s) => s.knowledge);
  const updateScenario = useStore((s) => s.updateScenario);
  const [picking, setPicking] = useState(false);

  const setCast = (agentId: string, patch: Partial<CastMember>) =>
    updateScenario(scenario.id, (s) => ({
      ...s,
      cast: s.cast.map((c) => (c.agentId === agentId ? { ...c, ...patch } : c)),
    }));
  const addCast = (agentId: string) =>
    updateScenario(scenario.id, (s) => ({
      ...s,
      cast: [
        ...s.cast,
        {
          agentId,
          roleInScenario: "",
          goal: "",
          mood: 50,
          rules: [],
          hidden: "",
          knowledgeIds: [],
        },
      ],
    }));
  const removeCast = (agentId: string) =>
    updateScenario(scenario.id, (s) => ({
      ...s,
      cast: s.cast.filter((c) => c.agentId !== agentId),
    }));
  const available = agents.filter(
    (a) => !scenario.cast.some((c) => c.agentId === a.id),
  );
  const lines = (id: string) =>
    scenario.nodes.filter((n) => n.data.agentId === id).length;

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-8">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-xl font-semibold">Cast for this simulation</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Characters keep their base personality from Agents. Here you add the
            layer that only applies in this scene: their role, goal, mood and
            private rules. All cast members can talk to each other and to the
            learner.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/app/agents?new=1">
            <Button>
              <Plus size={15} /> New agent
            </Button>
          </Link>
          <Button
            variant="primary"
            onClick={() => setPicking(!picking)}
            disabled={available.length === 0}
          >
            <UserPlus size={15} /> Add to cast
          </Button>
        </div>
      </div>

      {picking && (
        <Card className="animate-rise grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3">
          {available.map((a) => (
            <button
              key={a.id}
              onClick={() => {
                addCast(a.id);
                if (available.length === 1) setPicking(false);
              }}
              className="flex items-center gap-3 rounded-xl p-2.5 text-left hover:bg-subtle"
            >
              <Avatar agent={a} size={40} />
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-medium">
                  {a.name}
                </span>
                <span className="block truncate text-[12px] text-muted">
                  {a.title}
                </span>
              </span>
              <Plus size={16} className="ml-auto text-muted" />
            </button>
          ))}
        </Card>
      )}

      {scenario.cast.length === 0 && (
        <Empty
          title="No characters yet"
          text="Add at least two characters so the learner has someone to work with and someone to push back."
        />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {scenario.cast.map((c) => {
          const a = agents.find((x) => x.id === c.agentId);
          if (!a) return null;
          return (
            <Card key={c.agentId} className="p-5">
              <div className="flex items-start gap-3">
                <Avatar agent={a} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{a.name}</span>
                    <Badge>{lines(a.id)} lines</Badge>
                  </div>
                  <div className="text-[13px] text-muted">{a.title}</div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {a.traits.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className="rounded-md bg-subtle px-1.5 py-0.5 text-[11px] text-ink-2"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <Link
                  href={`/app/agents?id=${a.id}`}
                  className="text-muted hover:text-ink"
                  title="Open base character"
                >
                  <ExternalLink size={15} />
                </Link>
                <IconButton
                  label="Remove from cast"
                  onClick={() => removeCast(a.id)}
                  className="h-8 w-8 hover:text-danger"
                >
                  <Trash2 size={15} />
                </IconButton>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="Role in this scene">
                  <Input
                    value={c.roleInScenario}
                    onChange={(e) =>
                      setCast(a.id, { roleInScenario: e.target.value })
                    }
                    placeholder="Pushes to restart the line"
                  />
                </Field>
                <Field label="Goal">
                  <Input
                    value={c.goal}
                    onChange={(e) => setCast(a.id, { goal: e.target.value })}
                    placeholder="Ship the order on time"
                  />
                </Field>
              </div>
              <div className="mt-3">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-ink-2">Mood</span>
                  <span className="text-muted">
                    {c.mood < 35 ? "Calm" : c.mood < 70 ? "Tense" : "Stressed"}{" "}
                    · {c.mood}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={c.mood}
                  onChange={(e) =>
                    setCast(a.id, { mood: Number(e.target.value) })
                  }
                  className="mt-1 w-full accent-[var(--brand)]"
                />
              </div>
              <div className="mt-3 space-y-3">
                <Field
                  label="Rules in this scene (one per line)"
                  hint='e.g. "If the learner mentions lock-out, back down."'
                >
                  <Textarea
                    rows={2}
                    value={c.rules.join("\n")}
                    onChange={(e) =>
                      setCast(a.id, { rules: e.target.value.split("\n") })
                    }
                    onBlur={(e) =>
                      setCast(a.id, {
                        rules: e.target.value
                          .split("\n")
                          .map((x) => x.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </Field>
                <Field
                  label="Hidden knowledge"
                  hint="A fact this character keeps back. Shared in their own words, only when the condition below is met."
                >
                  <Input
                    value={c.hidden}
                    onChange={(e) => setCast(a.id, { hidden: e.target.value })}
                  />
                </Field>
                <Field
                  label="Reveal only when"
                  hint='Checked by AI before each reply, e.g. "the learner asks specifically about the bake oven records".'
                >
                  <Input
                    value={c.revealWhen ?? ""}
                    onChange={(e) =>
                      setCast(a.id, { revealWhen: e.target.value || undefined })
                    }
                  />
                </Field>
                <div>
                  <span className="text-[13px] font-medium text-ink-2">
                    Extra documents for this scene
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {knowledge.map((k) => {
                      const on =
                        c.knowledgeIds.includes(k.id) ||
                        a.knowledgeIds.includes(k.id);
                      const base = a.knowledgeIds.includes(k.id);
                      return (
                        <button
                          key={k.id}
                          disabled={base}
                          onClick={() =>
                            setCast(a.id, {
                              knowledgeIds: on
                                ? c.knowledgeIds.filter((x) => x !== k.id)
                                : [...c.knowledgeIds, k.id],
                            })
                          }
                          className={cn(
                            "flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px]",
                            on
                              ? "border-brand bg-brand-soft text-brand-strong"
                              : "border-line text-muted hover:border-line-strong",
                            base && "cursor-default opacity-80",
                          )}
                          title={
                            base ? "Linked on the base character" : undefined
                          }
                        >
                          {k.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// --------------------------------------------------------------- Scoring
export function ScoringTab({ scenario }: { scenario: Scenario }) {
  const grading = useStore((s) => s.grading);
  const updateScenario = useStore((s) => s.updateScenario);
  const t = useT();
  const decisions = scenario.nodes.filter((n) => n.type === "decision");
  const critical = decisions.flatMap((d) =>
    (d.data.options ?? [])
      .filter((o) => o.safetyCritical)
      .map((o) => ({ block: d, o })),
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-8">
      <div>
        <h2 className="text-xl font-semibold">KPIs and scoring</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          The score is calculated by rules, not by the AI. Decisions move the
          four KPIs; safety is weighted double; any safety-critical choice caps
          the score at 45 and the verdict at &quot;Not yet competent&quot;. A
          trainer approves every result.
        </p>
      </div>
      <Card className="p-6">
        <h3 className="font-medium">Starting values</h3>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          {KPI_KEYS.map((k) => (
            <div key={k}>
              <div className="flex justify-between text-[13px]">
                <span className="font-medium">{t(k)}</span>
                <span className="font-mono">{scenario.kpis[k]}</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={scenario.kpis[k]}
                onChange={(e) =>
                  updateScenario(scenario.id, {
                    kpis: { ...scenario.kpis, [k]: Number(e.target.value) },
                  })
                }
                className="mt-2 w-full"
                style={{ accentColor: KPI_COLOR[k] }}
              />
            </div>
          ))}
        </div>
      </Card>
      <VariablesCard scenario={scenario} />
      <RouteBudgetCard scenario={scenario} />
      <EventsCard scenario={scenario} />
      <IndicatorsCard scenario={scenario} />
      <HintsSetting scenario={scenario} />
      <ShuffleSetting scenario={scenario} />

      <Card className="overflow-hidden">
        <div className="border-b border-line px-6 py-4">
          <h3 className="font-medium">Decision effects</h3>
        </div>
        <table className="w-full text-[13px]">
          <thead className="bg-subtle text-left text-[12px] text-muted">
            <tr>
              <th className="px-6 py-2 font-medium">Option</th>
              {KPI_KEYS.map((k) => (
                <th
                  key={k}
                  className="w-24 px-2 py-2 text-center font-medium capitalize"
                >
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {decisions.map((d) => (
              <Fragment key={d.id}>
                <tr className="border-t border-line bg-bg/50">
                  <td
                    colSpan={5}
                    className="px-6 py-2 text-[12px] font-semibold text-ink-2"
                  >
                    {d.data.title}
                  </td>
                </tr>
                {(d.data.options ?? []).map((o) => (
                  <tr key={o.id} className="border-t border-line">
                    <td className="px-6 py-2.5">
                      <span className="flex items-center gap-1.5">
                        {o.safetyCritical && (
                          <AlertTriangle
                            size={13}
                            className="shrink-0 text-danger"
                          />
                        )}
                        {o.label}
                      </span>
                    </td>
                    {KPI_KEYS.map((k) => {
                      const v = o.effects[k] ?? 0;
                      return (
                        <td
                          key={k}
                          className={cn(
                            "px-2 text-center font-mono",
                            v > 0 && "text-ok",
                            v < 0 && "text-danger",
                            v === 0 && "text-muted",
                          )}
                        >
                          {v > 0 ? `+${v}` : v}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
            {decisions.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-muted">
                  No decision blocks yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <div className="text-[12px] font-medium uppercase tracking-wide text-muted">
            Safety gate
          </div>
          <div className="mt-2 text-2xl font-semibold">{critical.length}</div>
          <p className="text-[13px] text-muted">
            safety-critical options. Choosing one caps the score at 45.
          </p>
        </Card>
        <Card className="p-5">
          <div className="text-[12px] font-medium uppercase tracking-wide text-muted">
            Verdict bands
          </div>
          <p className="mt-2 text-[13px] leading-relaxed">
            <b>Strong</b> {grading.strong}+ · <b>Competent</b>{" "}
            {grading.competent}–{grading.strong - 1} · <b>Developing</b>{" "}
            {grading.developing}–{grading.competent - 1} ·{" "}
            <b>Not yet competent</b> under {grading.developing}
          </p>
        </Card>
        <Card className="p-5">
          <div className="text-[12px] font-medium uppercase tracking-wide text-muted">
            Human review
          </div>
          <p className="mt-2 text-[13px] leading-relaxed">
            Scores stay &quot;Provisional&quot; until a trainer approves them in
            Results.
          </p>
        </Card>
      </div>
    </div>
  );
}

// --------------------------------------------------------------- Details
const CATS: Category[] = [
  "Safety",
  "Health",
  "Quality",
  "Lean",
  "Human factors",
  "Ergonomics",
];
const ARTS: Art[] = [
  "line",
  "warehouse",
  "cobot",
  "mezzanine",
  "lab",
  "packing",
];

export function DetailsTab({ scenario }: { scenario: Scenario }) {
  const updateScenario = useStore((s) => s.updateScenario);
  const deleteScenario = useStore((s) => s.deleteScenario);
  const router = useRouter();
  const set = (patch: Partial<Scenario>) => updateScenario(scenario.id, patch);
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="mx-auto grid max-w-5xl gap-6 p-4 sm:p-8 lg:grid-cols-[1fr_320px]">
      <Card className="space-y-4 p-6">
        <Field label="Title">
          <Input
            value={scenario.title}
            onChange={(e) => set({ title: e.target.value })}
          />
        </Field>
        <Field label="Summary" hint="Shown on the library card.">
          <Textarea
            rows={2}
            value={scenario.summary}
            onChange={(e) => set({ summary: e.target.value })}
          />
        </Field>
        <Group
          label="Briefing"
          hint="What the learner reads before starting. Also given to every AI character as context. Markdown works."
        >
          <MdTextarea
            rows={5}
            value={scenario.briefing}
            onChange={(e) => set({ briefing: e.target.value })}
            aria-label="Briefing"
          />
        </Group>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Category">
            <select
              value={scenario.category}
              onChange={(e) => set({ category: e.target.value as Category })}
              className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm"
            >
              {CATS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Minutes">
            <Input
              type="number"
              min={3}
              max={90}
              value={scenario.minutes}
              onChange={(e) => set({ minutes: Number(e.target.value) })}
            />
          </Field>
          <Field label="Level">
            <select
              value={scenario.level}
              onChange={(e) =>
                set({ level: Number(e.target.value) as 1 | 2 | 3 })
              }
              className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm"
            >
              <option value={1}>1 · Foundation</option>
              <option value={2}>2 · Intermediate</option>
              <option value={3}>3 · Advanced</option>
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Pacing"
            hint="Learner-controlled: long narration waits for Continue. Auto: pauses for reading time (200 words a minute)."
          >
            <select
              value={scenario.pacing ?? "learner"}
              onChange={(e) =>
                set({ pacing: e.target.value as Scenario["pacing"] })
              }
              className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm"
            >
              <option value="learner">Learner-controlled</option>
              <option value="auto">Auto (reading time)</option>
            </select>
          </Field>
          <Field
            label="KPI changes"
            hint="Diminishing: gains shrink near 100 and losses near 0, so KPIs don't max out early."
          >
            <select
              value={scenario.kpiCurve ?? "diminishing"}
              onChange={(e) =>
                set({ kpiCurve: e.target.value as Scenario["kpiCurve"] })
              }
              className="h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm"
            >
              <option value="diminishing">Diminishing near the limits</option>
              <option value="linear">Linear</option>
            </select>
          </Field>
        </div>
        <Group
          label="Reflection prompts"
          hint="Asked after the last block, before the questionnaires. One per line; leave empty for none."
        >
          <Textarea
            rows={2}
            aria-label="Reflection prompts"
            value={(scenario.reflection ?? DEFAULT_REFLECTION).join("\n")}
            onChange={(e) => set({ reflection: e.target.value.split("\n") })}
            onBlur={(e) =>
              set({
                reflection: e.target.value
                  .split("\n")
                  .map((x) => x.trim())
                  .filter(Boolean),
              })
            }
          />
        </Group>
        <FrameworkPicker scenario={scenario} />
      </Card>
      <ScenarioDocsCard scenario={scenario} />
      <TranslateCard scenario={scenario} />
      <Card className="h-fit space-y-3 p-5">
        <div className="text-[13px] font-medium text-ink-2">Cover photo</div>
        <div className="relative overflow-hidden rounded-xl">
          <Cover
            art={scenario.art}
            image={scenario.image}
            w={700}
            className="block aspect-[16/9] w-full"
          />
          {scenario.image && (
            <button
              onClick={() => set({ image: undefined })}
              className="absolute top-2 right-2 rounded-md bg-black/60 px-2 py-1 text-[11px] text-white"
            >
              Remove own photo
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) set({ image: await fileToCover(f) });
            e.target.value = "";
          }}
        />
        <Button className="w-full" onClick={() => fileRef.current?.click()}>
          <ImageUp size={15} /> Upload your own photo
        </Button>
        <div className="pt-1 text-[12px] text-muted">Or pick a setting</div>
        <div className="grid grid-cols-2 gap-2">
          {ARTS.map((a) => (
            <button
              key={a}
              onClick={() => set({ art: a, image: undefined })}
              className={cn(
                "relative overflow-hidden rounded-xl border-2",
                !scenario.image && scenario.art === a
                  ? "border-brand"
                  : "border-transparent",
              )}
            >
              <Cover art={a} w={320} className="block aspect-[16/9] w-full" />
              <span className="absolute inset-x-0 bottom-0 bg-black/60 px-2 pt-3 pb-1 text-left text-[11px] text-white">
                {PHOTOS[a].label}
              </span>
            </button>
          ))}
        </div>
        <p className="text-[11.5px] text-muted">
          Real photographs from Unsplash (
          {ARTS.map((a) => PHOTOS[a].credit).join(", ")}). Use photos of your
          own plant where you can.
        </p>
      </Card>
      <Card className="border-danger/30 p-5 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[14px] font-semibold text-danger">
              Delete this simulation
            </h3>
            <p className="text-[12.5px] text-muted">
              Removes the flow, cast and settings. Learner results already
              recorded are kept.
            </p>
          </div>
          <Button
            variant="ghost"
            className="text-danger hover:bg-danger-soft"
            onClick={async () => {
              if (
                await confirmDialog({
                  title: `Delete "${scenario.title}"?`,
                  message: "This cannot be undone.",
                  tone: "danger",
                  confirmLabel: "Delete",
                })
              ) {
                deleteScenario(scenario.id);
                router.replace("/app/library");
              }
            }}
          >
            <Trash2 size={15} /> Delete simulation
          </Button>
        </div>
      </Card>
    </div>
  );
}

/** Documents this scenario uses, and which of them learners can open while playing (T3). */
/** "Translate scenario" (T14): a draft copy in another language, made by the AI. */
function TranslateCard({ scenario }: { scenario: Scenario }) {
  const t = useT();
  const router = useRouter();
  const scenarios = useStore((s) => s.scenarios);
  const createScenario = useStore((s) => s.createScenario);
  const source = scenario.sourceId ?? scenario.id;
  const own = (scenario.lang ?? "en") as Lang;
  const copies = scenarios.filter(
    (x) => (x.sourceId ?? x.id) === source && x.id !== scenario.id,
  );
  const [to, setTo] = useState<Lang>(LANGS.find((l) => l.code !== own)!.code);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const run = async () => {
    setError("");
    const items = collectTexts(scenario);
    setBusy(
      t("Translating {done} of {total} texts…", {
        done: 0,
        total: items.length,
      }),
    );
    try {
      const tr = await translateScenarioTexts(items, to, (done, total) =>
        setBusy(t("Translating {done} of {total} texts…", { done, total })),
      );
      const copy = createScenario(applyTranslations(scenario, tr, to));
      router.push(`/app/builder/${copy.id}?tab=details`);
    } catch (e) {
      setError(
        e instanceof Error
          ? t(e.message)
          : t("Translation failed. Try again in a minute."),
      );
    } finally {
      setBusy(null);
    }
  };
  return (
    <Card className="space-y-3 p-6 lg:col-start-2">
      <div>
        <h3 className="font-semibold">{t("Translate scenario")}</h3>
        <p className="mt-0.5 text-[12.5px] text-muted">
          {t(
            "Makes a draft copy in another language: all texts, options, questions and test items. Check it before you publish. Characters always answer in the learner's language.",
          )}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <select
          value={to}
          onChange={(e) => setTo(e.target.value as Lang)}
          aria-label={t("Target language")}
          className="h-9 flex-1 rounded-xl border border-line-strong/70 bg-surface px-2 text-sm"
        >
          {LANGS.filter((l) => l.code !== own).map((l) => (
            <option key={l.code} value={l.code}>
              {l.native}
            </option>
          ))}
        </select>
        <Button variant="primary" disabled={!!busy} onClick={run}>
          {t("Translate")}
        </Button>
      </div>
      {busy && (
        <p className="text-[12.5px] text-ai" role="status">
          {busy}
        </p>
      )}
      {error && (
        <p className="text-[12.5px] text-danger" role="alert">
          {error}
        </p>
      )}
      {copies.length > 0 && (
        <ul className="space-y-1 text-[12.5px]">
          {copies.map((c) => (
            <li key={c.id}>
              <Link
                href={`/app/builder/${c.id}`}
                className="text-brand hover:underline"
              >
                {LANGS.find((l) => l.code === (c.lang ?? "en"))?.native}:{" "}
                {c.title}
              </Link>{" "}
              <span className="text-muted">
                ({c.status === "published" ? t("published") : t("draft")}
                {needsNativeReview(c) && ` · ${t("Needs native review")}`})
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function ScenarioDocsCard({ scenario }: { scenario: Scenario }) {
  const updateScenario = useStore((s) => s.updateScenario);
  const updateDoc = useStore((s) => s.updateDoc);
  const knowledge = useStore((s) => s.knowledge);
  const agents = useStore((s) => s.agents);
  const t = useT();
  const linked = new Set(scenarioDocIds(scenario, agents));
  const docs = knowledge.filter((d) => linked.has(d.id));
  const others = knowledge.filter((d) => !linked.has(d.id));
  // Blocks a document can be released at, in the order learners meet them (round 5 task 10).
  const steps = storyOrder(scenario)
    .map((x) => x.block)
    .filter((b) => b.type !== "start");
  const release = (docId: string, blockId: string) => {
    const next = { ...scenario.docRelease };
    if (blockId) next[docId] = blockId;
    else delete next[docId];
    updateScenario(scenario.id, {
      docRelease: Object.keys(next).length ? next : undefined,
    });
  };
  return (
    <Card className="space-y-3 p-6 lg:col-span-2">
      <div>
        <h3 className="text-[14px] font-semibold">
          Documents learners can open in this scenario
        </h3>
        <p className="text-[12.5px] text-muted">
          Linked through the cast or added here. Ticked documents appear under
          &quot;Case documents&quot; in the player, and opening them is logged.
          Only approved documents are shown to learners.
        </p>
        <p className="mt-1 text-[12.5px] text-muted">
          {t(
            '"Available from" releases a document later in the story: until the learner reaches that block it is listed as "Available later" and can\'t be opened.',
          )}
        </p>
      </div>
      {docs.length === 0 && (
        <p className="text-[13px] text-muted">No documents linked yet.</p>
      )}
      <ul className="divide-y divide-line rounded-xl border border-line">
        {docs.map((d) => (
          <li key={d.id} className="flex items-center gap-3 px-3 py-2">
            <input
              id={`lv-${d.id}`}
              type="checkbox"
              checked={!!d.learnerVisible}
              onChange={(e) =>
                updateDoc(d.id, { learnerVisible: e.target.checked })
              }
              className="accent-[var(--brand)]"
            />
            <label
              htmlFor={`lv-${d.id}`}
              className="min-w-0 flex-1 text-[13.5px]"
            >
              <span className="block truncate">{d.title}</span>
              <span className="text-[11.5px] text-muted">
                {d.kind} ·{" "}
                {d.approved ? "approved" : "draft: not shown until approved"}
              </span>
            </label>
            {d.learnerVisible && (
              <label className="flex shrink-0 items-center gap-1.5 text-[12px] text-muted">
                {t("Available from")}
                <select
                  aria-label={t("Available from block, for {doc}", {
                    doc: d.title,
                  })}
                  value={
                    steps.some((b) => b.id === scenario.docRelease?.[d.id])
                      ? scenario.docRelease![d.id]
                      : ""
                  }
                  onChange={(e) => release(d.id, e.target.value)}
                  className="h-8 max-w-[200px] rounded-lg border border-line-strong/70 bg-surface px-2 text-[12px] text-ink"
                >
                  <option value="">{t("the start")}</option>
                  {steps.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id} · {(b.data.title ?? b.type).slice(0, 40)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {(scenario.documents ?? []).includes(d.id) && (
              <IconButton
                label="Remove from this scenario"
                onClick={() =>
                  updateScenario(scenario.id, {
                    documents: (scenario.documents ?? []).filter(
                      (x) => x !== d.id,
                    ),
                  })
                }
              >
                <Trash2 size={14} />
              </IconButton>
            )}
          </li>
        ))}
      </ul>
      {others.length > 0 && (
        <select
          aria-label="Add a document to this scenario"
          value=""
          onChange={(e) =>
            e.target.value &&
            updateScenario(scenario.id, {
              documents: [...(scenario.documents ?? []), e.target.value],
            })
          }
          className="h-9 rounded-xl border border-line-strong/70 bg-surface px-3 text-[13px]"
        >
          <option value="">+ Add a document to this scenario…</option>
          {others.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title}
            </option>
          ))}
        </select>
      )}
    </Card>
  );
}

/** Story variables: numbers decisions can set and checks can branch on (PRD S07-S08). */
function VariablesCard({ scenario }: { scenario: Scenario }) {
  const updateScenario = useStore((s) => s.updateScenario);
  const vars = scenario.variables ?? [];
  const set = (variables: ScenarioVar[]) =>
    updateScenario(scenario.id, { variables });
  const slug = (t: string) =>
    t
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 32) || "var";
  const used = (key: string) =>
    scenario.nodes.some(
      (n) =>
        (n.type === "condition" && n.data.varKey === key) ||
        (n.data.options ?? []).some((o) =>
          (o.sets ?? []).some((c) => c.key === key),
        ),
    );

  function add() {
    let key = `flag_${vars.length + 1}`;
    while (vars.some((v) => v.key === key)) key += "_";
    set([...vars, { key, label: `Flag ${vars.length + 1}`, initial: 0 }]);
  }

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-medium">Story variables</h3>
          <p className="mt-1 max-w-2xl text-[13px] text-muted">
            Remember what happened, e.g. &quot;Reported the near miss&quot; (0
            or 1) or &quot;Trust with Jari&quot; (a number). Decision options
            change them; Check blocks branch on them. Learners don&apos;t see
            them.
          </p>
        </div>
        <Button size="sm" onClick={add}>
          <Plus size={14} /> Add variable
        </Button>
      </div>
      {vars.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="grid grid-cols-[1fr_160px_90px_32px] gap-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
            <span>Name</span>
            <span>Key</span>
            <span>Starts at</span>
            <span />
          </div>
          {vars.map((v, i) => (
            <div
              key={i}
              className="grid grid-cols-[1fr_160px_90px_32px] items-center gap-2"
            >
              <Input
                value={v.label}
                onChange={(e) => {
                  const label = e.target.value;
                  // Keep the key in step with the name until the variable is used somewhere.
                  const key = used(v.key) ? v.key : slug(label);
                  set(
                    vars.map((x, j) =>
                      j === i
                        ? {
                            ...x,
                            label,
                            key: vars.some((y, k) => k !== i && y.key === key)
                              ? v.key
                              : key,
                          }
                        : x,
                    ),
                  );
                }}
                className="h-9"
                aria-label="Variable name"
              />
              <span
                className="truncate font-mono text-[12px] text-muted"
                title={used(v.key) ? "In use: the key stays fixed" : undefined}
              >
                {v.key}
              </span>
              <Input
                type="number"
                value={v.initial}
                onChange={(e) =>
                  set(
                    vars.map((x, j) =>
                      j === i ? { ...x, initial: Number(e.target.value) } : x,
                    ),
                  )
                }
                className="h-9"
                aria-label="Starting value"
              />
              <IconButton
                label="Delete variable"
                onClick={async () =>
                  (!used(v.key) ||
                    (await confirmDialog({
                      title: `Delete "${v.label}" anyway?`,
                      message:
                        "It is used in this simulation. Conditions and effects that use it stop working.",
                      tone: "danger",
                      confirmLabel: "Delete",
                    }))) &&
                  set(vars.filter((_, j) => j !== i))
                }
              >
                <Trash2 size={14} />
              </IconButton>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

/** Factors and competencies this simulation addresses, picked from the shared frameworks (PRD F02, F06). */
function FrameworkPicker({ scenario }: { scenario: Scenario }) {
  const updateScenario = useStore((s) => s.updateScenario);
  const factors = useStore((s) => s.factors);
  const competencies = useStore((s) => s.competencies);
  const [q, setQ] = useState("");
  const code = (entry: string) => entry.split(" ")[0];
  const chosen = new Set(scenario.factors.map(code));
  const unknown = scenario.factors.filter(
    (x) => !factors.some((f) => f.code === code(x)),
  );
  const matches = factors
    .filter(
      (f) =>
        !chosen.has(f.code) &&
        q.trim() &&
        `${f.code} ${f.name}`.toLowerCase().includes(q.toLowerCase()),
    )
    .slice(0, 6);
  const comps = scenario.competencies ?? [];

  return (
    <div className="space-y-4">
      <Group
        label="Factors addressed"
        hint="From the factor library (Frameworks page)."
      >
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {scenario.factors.map((x) => {
              const f = factors.find((y) => y.code === code(x));
              return (
                <span
                  key={x}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px]",
                    f ? "border-line" : "border-warn/50 text-warn",
                  )}
                  title={f?.description ?? "Not in the factor library"}
                >
                  {f ? `${f.code} ${f.name}` : x}
                  <button
                    onClick={() =>
                      updateScenario(scenario.id, {
                        factors: scenario.factors.filter((y) => y !== x),
                      })
                    }
                    aria-label={`Remove ${x}`}
                    className="text-muted hover:text-danger"
                  >
                    ×
                  </button>
                </span>
              );
            })}
            {scenario.factors.length === 0 && (
              <span className="text-[12.5px] text-muted">None yet</span>
            )}
          </div>
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search the library: code or name…"
            className="h-9"
            aria-label="Search factors"
          />
          {matches.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {matches.map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    updateScenario(scenario.id, {
                      factors: [...scenario.factors, f.code],
                    });
                    setQ("");
                  }}
                  className="rounded-full border border-dashed border-line-strong px-2.5 py-0.5 text-[12px] hover:bg-subtle"
                >
                  + {f.code} {f.name}
                </button>
              ))}
            </div>
          )}
          {unknown.length > 0 && (
            <p className="text-[11.5px] text-warn">
              Orange codes are not in the library; add them on the Frameworks
              page.
            </p>
          )}
        </div>
      </Group>
      <Group
        label="Competencies trained"
        hint="Link open questions to one of these in the Flow inspector."
      >
        <div className="flex flex-wrap gap-1.5">
          {competencies.map((c) => {
            const on = comps.includes(c.id);
            return (
              <button
                key={c.id}
                onClick={() =>
                  updateScenario(scenario.id, {
                    competencies: on
                      ? comps.filter((x) => x !== c.id)
                      : [...comps, c.id],
                  })
                }
                aria-pressed={on}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-[12px]",
                  on
                    ? "border-brand bg-brand-soft text-brand-strong"
                    : "border-line text-muted hover:bg-subtle",
                )}
                title={c.description}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </Group>
    </div>
  );
}

/** Like Field, but a plain group: for controls that hold several buttons (a <label> would forward stray clicks). */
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
