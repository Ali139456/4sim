"use client";

import Link from "next/link";
import { Suspense, use, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, Mic, MicOff, RotateCcw, Send, Sparkles, Volume2, VolumeX } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { aiStatus, getAgentLine } from "@/lib/ai/client";
import { applyOption, blockById, evaluateCondition, moodOf, newRun, nextId, openAnswers, scoreRun } from "@/lib/engine";
import { assessAndSave } from "@/lib/assess";
import { speak, stopSpeaking, useSpeechInput } from "@/lib/speech";
import { KPI_KEYS, type Block, type DecisionOption, type KpiDelta, type FlagReason, type Run, type RunEvent, type RunFlag, type RunSurveys, type Scenario } from "@/lib/types";
import { Avatar, Badge, Button, KPI_COLOR, KpiMeter, Progress, Typing, cn } from "@/components/ui";
import { Cover } from "@/components/Cover";
import { PostSurveys, PreTest } from "@/components/Surveys";
import { FlagLine } from "@/components/FlagLine";
import { HotspotPicker, VideoEmbed, isHotspot } from "@/components/Media";
import { postSurveysDue, researchOf } from "@/lib/surveys";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();

export default function PlayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense>
      <Play id={id} />
    </Suspense>
  );
}

function Play({ id }: { id: string }) {
  const scenario = useStore((s) => s.scenarios.find((x) => x.id === id));
  if (!scenario)
    return (
      <div className="p-10">
        <p className="text-muted">This simulation was not found.</p>
        <Link href="/app/library" className="text-brand">
          Back to the library
        </Link>
      </div>
    );
  return <Room key={scenario.id} scenario={scenario} />;
}

function Room({ scenario }: { scenario: Scenario }) {
  const session = useStore((s) => s.session)!;
  const agents = useStore((s) => s.agents);
  const knowledge = useStore((s) => s.knowledge);
  const lang = useStore((s) => s.lang);
  const saveRun = useStore((s) => s.saveRun);
  const updateRun = useStore((s) => s.updateRun);
  const deleteRuns = useStore((s) => s.deleteRuns);
  const allRuns = useStore((s) => s.runs);
  const t = useT();
  const test = useSearchParams().get("test") === "1";

  const [run, setRun] = useState<Run | null>(null);
  const runRef = useRef<Run | null>(null);
  const [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState<string | null>(null);
  const [delta, setDelta] = useState<KpiDelta | null>(null);
  const [voice, setVoice] = useState(false);
  const [aiLive, setAiLive] = useState(false);
  const [talkTo, setTalkTo] = useState<string>(scenario.cast[0]?.agentId ?? "");
  const [input, setInput] = useState("");
  const [preTest, setPreTest] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  const speech = useSpeechInput(lang, (txt) => setInput((v) => (v ? `${v} ${txt}` : txt)));

  useEffect(() => {
    aiStatus().then((s) => setAiLive(s.configured));
    return () => stopSpeaking();
  }, []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [run?.events.length, typing]);
  useEffect(() => {
    if (!delta) return;
    const tm = setTimeout(() => setDelta(null), 3500);
    return () => clearTimeout(tm);
  }, [delta]);

  const agentOf = (aid?: string) => agents.find((a) => a.id === aid);
  const current = run ? blockById(scenario, run.currentBlockId) : undefined;
  const waiting = run?.status === "in_progress" && !busy ? current : undefined;

  function commit(r: Run) {
    runRef.current = r;
    setRun(r);
    saveRun(r);
  }
  function push(ev: RunEvent, patch: Partial<Run> = {}) {
    const r = runRef.current!;
    commit({ ...r, ...patch, events: [...r.events, ev] });
  }

  /** The learner reports an AI line; it goes to the trainer's quality monitor. */
  function flagLine(event: number, agentId: string, reason: FlagReason, note?: string) {
    const r = runRef.current!;
    const f: RunFlag = { event, agentId, reason, note, by: session.name, at: now() };
    commit({ ...r, flags: [...(r.flags ?? []), f] });
  }

  async function voiceLine(agentId: string, opts: { intent?: string; fallback?: string; learnerMessage?: string; blockId?: string; noQuestion?: boolean }) {
    const agent = agentOf(agentId);
    if (!agent) return;
    setTyping(agentId);
    const r = runRef.current!;
    const [{ text, ai }] = await Promise.all([
      getAgentLine({ lang, agent, scenario, agents, knowledge, run: r, kpis: r.kpis, ...opts }),
      sleep(700),
    ]);
    setTyping(null);
    push({ kind: "agent", blockId: opts.blockId, agentId, text, ai, at: now() });
    if (voiceRef.current) speak(text, lang);
  }

  function finish(end: Block | null) {
    const r = runRef.current!;
    const outcome = end?.data.outcome ?? "partial";
    const events: RunEvent[] = end?.data.text ? [...r.events, { kind: "narration", blockId: end.id, text: end.data.text, at: now() }] : r.events;
    const done: Run = { ...r, events, outcome, finishedAt: now(), status: "completed", currentBlockId: null };
    const { score, safetyGate } = scoreRun(scenario, done);
    commit({ ...done, score, safetyGate });
    // Open answers go to the AI assessor in the background; the trainer confirms its marks.
    if (openAnswers(scenario, done).length) setTimeout(() => assessAndSave(done.id), 0);
  }

  async function advanceFrom(id: string | null) {
    setBusy(true);
    let cur = id;
    for (let guard = 0; cur && guard < 60; guard++) {
      const b = blockById(scenario, cur);
      if (!b) break;
      if (b.type === "start") {
        cur = nextId(scenario, b.id);
        continue;
      }
      if (b.type === "message") {
        await sleep(450);
        push({ kind: "narration", blockId: b.id, text: b.data.text ?? "", video: b.data.video || undefined, at: now() }, { currentBlockId: b.id });
        cur = nextId(scenario, b.id);
        continue;
      }
      if (b.type === "agent") {
        commit({ ...runRef.current!, currentBlockId: b.id });
        const after = blockById(scenario, nextId(scenario, b.id));
        const closing =
          after?.type === "end"
            ? " This is the last line before the scene ends: do not ask the learner a question."
            : after?.type === "question"
              ? " Do not ask the learner a question yourself: the question comes straight after this line."
              : "";
        if (b.data.agentId) await voiceLine(b.data.agentId, { intent: (b.data.intent || b.data.text || "") + closing, fallback: b.data.text, blockId: b.id, noQuestion: !!closing });
        cur = nextId(scenario, b.id);
        continue;
      }
      if (b.type === "condition") {
        cur = nextId(scenario, b.id, evaluateCondition(b, runRef.current!, scenario));
        continue;
      }
      if (b.type === "scene") {
        await sleep(350);
        push({ kind: "narration", blockId: b.id, text: b.data.text ?? "", scene: b.data.title || "New scene", image: b.data.image, video: b.data.video || undefined, at: now() }, { currentBlockId: b.id });
        cur = nextId(scenario, b.id);
        continue;
      }
      if (b.type === "decision") {
        commit({ ...runRef.current!, currentBlockId: b.id });
        setBusy(false);
        return;
      }
      if (b.type === "question") {
        await sleep(400);
        if (b.data.agentId) push({ kind: "agent", blockId: b.id, agentId: b.data.agentId, text: b.data.text ?? "", ai: false, at: now() }, { currentBlockId: b.id });
        else push({ kind: "narration", blockId: b.id, text: b.data.text ?? "", at: now() }, { currentBlockId: b.id });
        if (voiceRef.current && b.data.text) speak(b.data.text, lang);
        if (b.data.agentId) setTalkTo(b.data.agentId);
        setBusy(false);
        return;
      }
      if (b.type === "end") {
        await sleep(400);
        finish(b);
        setBusy(false);
        return;
      }
    }
    finish(null);
    setBusy(false);
  }

  // Staff plays (educator, researcher, admin) are always test runs, so they never land in the review queue or the research data.
  const me = test || session.role !== "learner" ? `${session.name} (test)` : session.name;
  // A run this learner left half-way, which they can pick up again.
  const unfinished = run
    ? undefined
    : [...allRuns].reverse().find((r) => r.scenarioId === scenario.id && r.learner === me && r.status === "in_progress" && r.events.length > 0);

  function resume(r: Run) {
    runRef.current = r;
    setRun(r);
    const cur = blockById(scenario, r.currentBlockId);
    if (!cur) return advanceFrom(r.currentBlockId);
    if (cur.type === "decision" || cur.type === "question" || cur.type === "end") {
      // Already waiting for the learner (or about to finish).
      if (cur.type === "question" && !r.events.some((e) => "blockId" in e && e.blockId === cur.id)) advanceFrom(cur.id);
      if (cur.type === "end") advanceFrom(cur.id);
      return;
    }
    // Left while a line was playing: carry on from the next block.
    const played = r.events.some((e) => "blockId" in e && e.blockId === cur.id);
    advanceFrom(played ? nextId(scenario, cur.id) : cur.id);
  }

  // Research questionnaires are for real learner runs, not play-tests (PRD R10-R14).
  const research = session.role === "learner" && !test;
  const items = scenario.testItems ?? [];
  const askPre = research && researchOf(scenario).pre && items.length > 0;

  function start(pre?: RunSurveys["pre"]) {
    setPreTest(false);
    if (unfinished) deleteRuns([unfinished.id]);
    const r = newRun(scenario, me);
    commit({ ...r, currentBlockId: null, ...(pre ? { surveys: { pre } } : {}) });
    advanceFrom(r.currentBlockId);
  }

  function choose(b: Block, o: DecisionOption) {
    const r = runRef.current!;
    push(
      { kind: "decision", blockId: b.id, optionId: o.id, label: o.label, effects: o.effects, safetyCritical: o.safetyCritical, at: now() },
      applyOption(scenario, r, o),
    );
    setDelta(o.effects);
    advanceFrom(nextId(scenario, b.id, o.id));
  }

  async function answer(b: Block) {
    const text = input.trim();
    if (!text) return;
    setInput("");
    push({ kind: "learner", blockId: b.id, text, to: b.data.agentId, at: now() });
    setBusy(true);
    if (aiLive && b.data.agentId)
      await voiceLine(b.data.agentId, {
        learnerMessage: text,
        intent: "React to the learner's answer in one short sentence. Do not ask a question: the scene moves on straight after.",
        noQuestion: true,
      });
    advanceFrom(nextId(scenario, b.id));
  }

  async function ask() {
    const text = input.trim();
    if (!text || !talkTo) return;
    setInput("");
    push({ kind: "learner", text, to: talkTo, at: now() });
    setBusy(true);
    await voiceLine(talkTo, { learnerMessage: text });
    setBusy(false);
  }

  // ------------------------------------------------------------ pre-test
  if (!run && preTest) {
    return (
      <div className="h-full overflow-y-auto bg-bg px-4 py-6 sm:py-10">
        <PreTest items={items} onDone={(pre) => start(pre)} onSkip={() => start()} />
      </div>
    );
  }

  // ------------------------------------------------------------ briefing
  if (!run) {
    return (
      <div className="h-full overflow-y-auto bg-bg">
        <div className="relative h-64">
          <Cover art={scenario.art} image={scenario.image} w={1800} className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-black/10" />
          <Link href="/app/library" className="absolute top-4 left-4 flex items-center gap-1.5 rounded-lg bg-black/40 px-3 py-1.5 text-[13px] text-white backdrop-blur">
            <ArrowLeft size={15} /> {t("library")}
          </Link>
        </div>
        <div className="relative mx-auto max-w-3xl px-4 pt-6 pb-16 sm:px-6">
          <div className="flex flex-wrap gap-2">
            <Badge className="bg-surface shadow-sm">{scenario.category}</Badge>
            <Badge className="bg-surface shadow-sm">{scenario.minutes} min</Badge>
            <Badge className="bg-surface shadow-sm">Level {scenario.level}</Badge>
            {(test || session.role !== "learner") && <Badge tone="warn">Play-test</Badge>}
          </div>
          <h1 className="mt-3 text-[26px] font-semibold tracking-tight sm:text-[32px]">{scenario.title}</h1>
          <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">{scenario.briefing || scenario.summary}</p>

          <h2 className="mt-8 text-[13px] font-semibold uppercase tracking-wide text-muted">Who you&apos;ll work with</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {scenario.cast.map((c) => {
              const a = agentOf(c.agentId);
              if (!a) return null;
              return (
                <div key={c.agentId} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
                  <Avatar agent={a} size={42} />
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium">{a.name}</div>
                    <div className="truncate text-[12.5px] text-muted">
                      {a.title}
                      {c.roleInScenario && ` · ${c.roleInScenario}`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <h2 className="mt-8 text-[13px] font-semibold uppercase tracking-wide text-muted">Starting position</h2>
          <div className="mt-3 grid grid-cols-2 gap-4 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-4">
            {KPI_KEYS.map((k) => (
              <KpiMeter key={k} kpi={k} label={t(k)} value={scenario.kpis[k]} />
            ))}
          </div>

          <h2 className="mt-8 text-[13px] font-semibold uppercase tracking-wide text-muted">What will be assessed</h2>
          <ul className="mt-3 space-y-1.5 rounded-2xl border border-line bg-surface p-5 text-[14px] text-ink-2">
            <li>
              Your <b>decisions</b> ({scenario.nodes.filter((n) => n.type === "decision").length}) and how they move production, quality, safety and morale.
              A choice that breaks a safety-critical rule caps the score at 45.
            </li>
            {scenario.nodes.some((n) => n.type === "question") && (
              <li>
                Your <b>written answers</b> ({scenario.nodes.filter((n) => n.type === "question").length}), checked against what a strong answer contains.
              </li>
            )}
            <li>A trainer reviews every result before it counts.</li>
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            {unfinished ? (
              <>
                <Button variant="primary" size="lg" onClick={() => resume(unfinished)}>
                  <RotateCcw size={16} /> Resume where you left off
                </Button>
                <Button size="lg" onClick={() => (askPre ? setPreTest(true) : start())} disabled={scenario.nodes.length < 2}>
                  Start over
                </Button>
              </>
            ) : (
              <Button variant="primary" size="lg" onClick={() => (askPre ? setPreTest(true) : start())} disabled={scenario.nodes.length < 2}>
                {t("startSimulation")} <ArrowRight size={17} />
              </Button>
            )}
            <span className="flex items-center gap-1.5 text-[13px] text-muted">
              <Sparkles size={14} className="text-ai" />
              {aiLive
                ? "The characters are AI, not real people. Your decisions are scored by fixed rules; written answers are checked by AI and confirmed by your trainer."
                : "AI is offline: characters use scripted lines."}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- room
  const done = run.status === "completed";
  // The stored copy picks up the AI assessor's marks after the run ends.
  const stored = allRuns.find((r) => r.id === run.id) ?? run;
  const result = done ? scoreRun(scenario, stored) : null;
  const verdict = result?.verdict ?? null;
  const grading = stored.assessment?.aiStatus === "running";
  // After the end: questionnaires first (if any are due and not skipped), then the result.
  const due = done && research && !stored.surveys?.skipped ? postSurveysDue(scenario, stored, allRuns) : null;
  const surveysDue = !!due && Object.values(due).some(Boolean);
  // Saved through the store so the AI assessor's marks on the stored run are kept.
  const saveSurveys = (patch: RunSurveys) => {
    const surveys = { ...stored.surveys, ...patch };
    updateRun(run.id, { surveys });
    runRef.current = { ...run, surveys };
    setRun(runRef.current);
  };

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col bg-bg">
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 sm:gap-3 sm:px-4">
          <Link href="/app/library" className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle" aria-label="Leave">
            <ArrowLeft size={17} />
          </Link>
          <span className="truncate text-[14px] font-semibold">{scenario.title}</span>
          {(test || session.role !== "learner") && <Badge tone="warn">Play-test</Badge>}
          <span className="ml-auto hidden shrink-0 text-[12px] text-muted sm:inline">
            {(() => { const n = run.events.filter((e) => e.kind === "decision").length; return `${n} ${n === 1 ? "decision" : "decisions"} made`; })()}
          </span>
        </div>

        {/* Phones and tablets: the KPI side panel is hidden, so show a compact strip. */}
        <div className="grid shrink-0 grid-cols-4 gap-3 border-b border-line bg-surface px-3 py-2 lg:hidden">
          {KPI_KEYS.map((k) => (
            <div key={k} className="min-w-0">
              <div className="flex items-baseline justify-between gap-1 text-[11px]">
                <span className="truncate text-muted">{t(k)}</span>
                <span className="font-mono font-semibold">
                  {run.kpis[k]}
                  {delta?.[k] ? <span className={delta[k]! > 0 ? "text-ok" : "text-danger"}> {delta[k]! > 0 ? "+" : ""}{delta[k]}</span> : null}
                </span>
              </div>
              <Progress value={run.kpis[k]} color={KPI_COLOR[k]} className="mt-1 h-1" />
            </div>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-2xl space-y-4 px-4 py-5 sm:px-6 sm:py-8 2xl:max-w-3xl">
            {run.events.map((e, i) => (
              <EventView
                key={i}
                e={e}
                agentOf={agentOf}
                aiLabel={t("aiCharacter")}
                flag={run.flags?.find((f) => f.event === i)}
                onFlag={e.kind === "agent" && e.ai ? (reason, note) => flagLine(i, e.agentId, reason, note) : undefined}
              />
            ))}
            {typing && (
              <div className="animate-rise flex items-center gap-3">
                <Avatar agent={agentOf(typing)} size={34} />
                <div className="rounded-2xl rounded-tl-md border border-line bg-surface px-4 py-3 text-muted">
                  <Typing />
                </div>
              </div>
            )}
            {done && surveysDue && due && (
              <div className="animate-rise">
                <PostSurveys due={due} items={items} onDone={saveSurveys} onSkip={() => saveSurveys({ skipped: true })} />
              </div>
            )}
            {done && !surveysDue && (
              <div className="animate-rise rounded-2xl border border-line bg-surface p-6 text-center">
                <div className="text-[12px] font-semibold uppercase tracking-wide text-muted">Simulation complete</div>
                <div className="mt-2 font-mono text-[44px] font-semibold">{stored.score}</div>
                <div className={cn("font-medium", verdict === "Strong" ? "text-ok" : verdict === "Competent" ? "text-brand" : "text-danger")}>{verdict}</div>
                {run.safetyGate && (
                  <p className="mx-auto mt-2 flex max-w-sm items-center justify-center gap-1.5 text-[13px] text-danger">
                    <AlertTriangle size={14} /> A safety-critical rule was broken. Score capped at 45.
                  </p>
                )}
                {grading ? (
                  <p className="mt-2 flex items-center justify-center gap-1.5 text-[12px] text-ai">
                    <Typing /> Checking your written answers…
                  </p>
                ) : result && result.ungraded > 0 ? (
                  <p className="mt-2 text-[12px] text-muted">Your written answers are not scored yet. Your trainer will grade them.</p>
                ) : null}
                <p className="mt-1 text-[12px] text-muted">Your trainer will confirm this score.</p>
                <div className="mt-5 flex justify-center gap-2">
                  <Button
                    onClick={() => {
                      runRef.current = null;
                      setRun(null);
                    }}
                  >
                    <RotateCcw size={15} /> Play again
                  </Button>
                  <Link href={`/app/results/${run.id}`}>
                    <Button variant="primary">
                      {t("debrief")} <ArrowRight size={15} />
                    </Button>
                  </Link>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        </div>

        {!done && (
          <div className="border-t border-line bg-surface">
            <div className="mx-auto max-h-[46dvh] max-w-2xl overflow-y-auto px-3 py-3 sm:px-6 sm:py-4 lg:max-h-none">
              {waiting?.type === "decision" && (
                <div className="animate-rise space-y-2.5">
                  <div className="text-[13px] font-semibold text-ink-2">{waiting.data.text || waiting.data.title || "What do you do?"}</div>
                  {isHotspot(waiting.data.image, waiting.data.options) ? (
                    <HotspotPicker image={waiting.data.image!} options={waiting.data.options!} onChoose={(o) => choose(waiting, o)} disabled={busy} />
                  ) : (waiting.data.options ?? []).map((o, i) => (
                    <button
                      key={o.id}
                      onClick={() => choose(waiting, o)}
                      className="group flex w-full items-start gap-3 rounded-xl border border-line bg-surface p-3.5 text-left transition hover:border-brand hover:shadow-sm"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-subtle text-[12px] font-semibold group-hover:bg-brand group-hover:text-white">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="text-[14px] leading-snug">{o.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {(waiting?.type === "decision" || waiting?.type === "question") && (
                <div className={cn(waiting.type === "decision" && "mt-4 border-t border-line pt-3")}>
                  {waiting.type === "decision" ? (
                    <div className="mb-2 flex items-center gap-2 text-[12px] text-muted">
                      Before you decide, ask someone:
                      <select value={talkTo} onChange={(e) => setTalkTo(e.target.value)} className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[12px] text-ink">
                        {scenario.cast.map((c) => (
                          <option key={c.agentId} value={c.agentId}>
                            {agentOf(c.agentId)?.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="mb-2 text-[12px] text-muted">Answer {agentOf(waiting.data.agentId)?.name ?? ""} in your own words</div>
                  )}
                  <div className="flex items-end gap-2">
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          if (waiting.type === "question") answer(waiting);
                          else ask();
                        }
                      }}
                      rows={waiting.type === "question" ? 3 : 1}
                      placeholder={speech.listening ? "Listening…" : t("typeMessage")}
                      className="flex-1 resize-none rounded-xl border border-line-strong/70 px-3 py-2.5 text-[14px] focus:border-brand focus:outline-none"
                    />
                    {speech.supported && (
                      <button
                        onClick={speech.listening ? speech.stop : speech.start}
                        aria-label={speech.listening ? "Stop listening" : "Speak"}
                        className={cn("flex h-11 w-11 items-center justify-center rounded-xl border", speech.listening ? "border-danger bg-danger-soft text-danger" : "border-line text-ink-2 hover:bg-subtle")}
                      >
                        {speech.listening ? <MicOff size={18} /> : <Mic size={18} />}
                      </button>
                    )}
                    <Button variant="primary" className="h-11" disabled={!input.trim()} onClick={() => (waiting.type === "question" ? answer(waiting) : ask())}>
                      <Send size={15} />
                    </Button>
                  </div>
                </div>
              )}

              {!waiting && (
                <div className="flex items-center justify-center gap-2 py-2 text-[13px] text-muted">
                  <Typing /> The scene is playing…
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <aside className="hidden w-[300px] shrink-0 flex-col gap-6 overflow-y-auto border-l border-line bg-surface p-5 lg:flex">
        <section>
          <h3 className="text-[12px] font-semibold uppercase tracking-wide text-muted">Plant status</h3>
          <div className="mt-3 space-y-3.5">
            {KPI_KEYS.map((k) => (
              <KpiMeter key={k} kpi={k} label={t(k)} value={run.kpis[k]} delta={delta?.[k]} />
            ))}
          </div>
        </section>
        <section>
          <h3 className="text-[12px] font-semibold uppercase tracking-wide text-muted">In the room</h3>
          <div className="mt-3 space-y-1">
            {scenario.cast.map((c) => {
              const a = agentOf(c.agentId);
              if (!a) return null;
              return (
                <button
                  key={c.agentId}
                  onClick={() => setTalkTo(c.agentId)}
                  className={cn("flex w-full items-center gap-3 rounded-xl p-2 text-left", talkTo === c.agentId ? "bg-subtle" : "hover:bg-subtle/60")}
                >
                  <span className="relative">
                    <Avatar agent={a} size={40} />
                    <span
                      className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-surface"
                      style={{ background: moodOf(scenario, run ?? {}, c.agentId) < 35 ? "#059669" : moodOf(scenario, run ?? {}, c.agentId) < 70 ? "#d97706" : "#dc2626" }}
                      title={`Stress ${moodOf(scenario, run ?? {}, c.agentId)}/100`}
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-medium">{a.name}</span>
                    <span className="block truncate text-[12px] text-muted">{a.title}</span>
                  </span>
                  {typing === a.id && <Typing />}
                </button>
              );
            })}
          </div>
        </section>
        <section className="mt-auto space-y-2">
          <button
            onClick={() => {
              if (voice) stopSpeaking();
              setVoice(!voice);
            }}
            className={cn("flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-[13px]", voice ? "border-brand bg-brand-soft text-brand-strong" : "border-line text-ink-2")}
          >
            {voice ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {voice ? "Reading lines aloud" : "Read lines aloud"}
          </button>
          <div className="flex items-center gap-2 px-1 text-[12px] text-muted">
            <span className={cn("h-2 w-2 rounded-full", aiLive ? "bg-ok" : "bg-warn")} />
            {aiLive ? "AI characters live" : "Scripted mode"}
          </div>
        </section>
      </aside>
    </div>
  );
}

function EventView({
  e,
  agentOf,
  aiLabel,
  flag,
  onFlag,
}: {
  e: RunEvent;
  agentOf: (id?: string) => ReturnType<typeof useStore.getState>["agents"][number] | undefined;
  aiLabel: string;
  flag?: RunFlag;
  onFlag?: (reason: FlagReason, note?: string) => void;
}) {
  if (e.kind === "narration" && e.scene)
    return (
      <div className="animate-rise overflow-hidden rounded-2xl border border-line bg-surface">
        {e.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.image} alt="" className="h-40 w-full object-cover sm:h-52" />
        )}
        <div className="px-5 py-4">
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-brand">Scene</div>
          <div className="mt-0.5 text-[17px] font-semibold tracking-tight">{e.scene}</div>
          {e.text && <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{e.text}</p>}
          {e.video && <VideoEmbed url={e.video} className="mt-3" />}
        </div>
      </div>
    );
  if (e.kind === "narration")
    return (
      <div className="animate-rise rounded-2xl border border-dashed border-line-strong bg-surface/60 px-5 py-4 text-[14.5px] leading-relaxed text-ink-2 italic">
        {e.text}
        {e.video && <VideoEmbed url={e.video} className="mt-3 not-italic" />}
      </div>
    );
  if (e.kind === "agent") {
    const a = agentOf(e.agentId);
    return (
      <div className="animate-rise flex items-start gap-3">
        <Avatar agent={a} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="font-semibold">{a?.name ?? "Unknown"}</span>
            <span className="text-muted">{a?.title}</span>
            {e.ai ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-ai-soft px-1.5 py-0.5 text-[10.5px] font-medium text-ai">
                {aiLabel}
              </span>
            ) : (
              <span className="rounded-full bg-subtle px-1.5 py-0.5 text-[10.5px] font-medium text-muted">Scripted line</span>
            )}
          </div>
          <div className="mt-1 inline-block rounded-2xl rounded-tl-md border border-line bg-surface px-4 py-2.5 text-[14.5px] leading-relaxed">{e.text}</div>
          {(onFlag || flag) && <div>{<FlagLine flag={flag} onFlag={onFlag ?? (() => {})} />}</div>}
        </div>
      </div>
    );
  }
  if (e.kind === "learner") {
    const to = agentOf(e.to);
    return (
      <div className="animate-rise flex flex-col items-end">
        <div className="text-[12px] text-muted">You{to ? ` → ${to.name}` : ""}</div>
        <div className="mt-1 max-w-[85%] rounded-2xl rounded-tr-md bg-brand px-4 py-2.5 text-[14.5px] leading-relaxed text-white">{e.text}</div>
      </div>
    );
  }
  if (e.kind === "decision")
    return (
      <div className="animate-rise flex flex-col items-end">
        <div className="text-[12px] text-muted">You decided</div>
        <div className={cn("mt-1 max-w-[85%] rounded-2xl rounded-tr-md px-4 py-2.5 text-[14.5px] text-white", e.safetyCritical ? "bg-danger" : "bg-brand")}>{e.label}</div>
        <div className="mt-1.5 flex gap-1">
          {KPI_KEYS.filter((k) => e.effects[k]).map((k) => (
            <span key={k} className={cn("rounded-md px-1.5 py-0.5 font-mono text-[11px]", (e.effects[k] ?? 0) > 0 ? "bg-ok-soft text-ok" : "bg-danger-soft text-danger")}>
              {k} {(e.effects[k] ?? 0) > 0 ? "+" : ""}
              {e.effects[k]}
            </span>
          ))}
        </div>
      </div>
    );
  return <div className="text-center text-[12px] text-muted">{e.text}</div>;
}
