"use client";

import Link from "next/link";
import { Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, GitBranch, Mic, MicOff, PenLine, RotateCcw, Send, ShieldCheck, Sparkles, Volume2, VolumeX } from "lucide-react";
import { useStore } from "@/lib/store";
import { playable } from "@/lib/scenarioIo";
import { useT, type T } from "@/lib/i18n";
import { aiStatus, getAgentLine } from "@/lib/ai/client";
import { applyOption, blockById, evaluateCondition, gradeTone, kpiChange, moodOf, newRun, nextId, openAnswers, scoreRun } from "@/lib/engine";
import { assessAndSave } from "@/lib/assess";
import { speak, stopSpeaking, useSpeechInput } from "@/lib/speech";
import { KPI_KEYS, type Block, type DecisionOption, type KnowledgeDoc, type KpiDelta, type FlagReason, type Run, type RunEvent, type RunFlag, type RunSurveys, type Scenario } from "@/lib/types";
import { Avatar, Badge, Button, KPI_COLOR, KpiMeter, Progress, Typing, cn } from "@/components/ui";
import { Cover } from "@/components/Cover";
import { PostSurveys, PreTest } from "@/components/Surveys";
import { FlagLine } from "@/components/FlagLine";
import { HotspotPicker, VideoEmbed, isHotspot } from "@/components/Media";
import { postSurveysDue, researchOf } from "@/lib/surveys";
import { Markdown, wordCount } from "@/components/Markdown";
import { Modal } from "@/components/Modal";
import { CaseDocsButton, DocViewer, SourceChips } from "@/components/play/CaseDocs";
import { DEFAULT_REFLECTION, ReflectionStep } from "@/components/play/Reflection";
import { learnerDocs } from "@/lib/docs";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();
/** Narration longer than this waits for "Continue" (or a reading-time pause in auto mode). */
const LONG_WORDS = 60;
const isLong = (b?: Block) => !!b && (b.type === "message" || b.type === "scene") && wordCount(b.data.text) > LONG_WORDS;

export default function PlayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense>
      <Play id={id} />
    </Suspense>
  );
}

function Play({ id }: { id: string }) {
  const current = useStore((s) => s.scenarios.find((x) => x.id === id));
  const test = useSearchParams().get("test") === "1";
  // Learners play the published copy while the educator edits the next version (T15).
  const scenario = useMemo(() => playable(current, test), [current, test]);
  const t = useT();
  if (!scenario)
    return (
      <div className="p-10">
        <p className="text-muted">{t("This simulation was not found.")}</p>
        <Link href="/app/library" className="text-brand">
          {t("Back to the library")}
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
  const [draft, setDraft] = useState("");
  const [confirmAnswer, setConfirmAnswer] = useState(false);
  const [openDoc, setOpenDoc] = useState<KnowledgeDoc | null>(null);
  const [canContinue, setCanContinue] = useState(false);
  const continueRef = useRef<(() => void) | null>(null);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    const [{ text, ai, fallback, sources, revealed }] = await Promise.all([
      getAgentLine({ lang, agent, scenario, agents, knowledge, run: r, kpis: r.kpis, ...opts }),
      sleep(700),
    ]);
    setTyping(null);
    if (revealed) push({ kind: "reveal", agentId, at: now() });
    push({ kind: "agent", blockId: opts.blockId, agentId, text, ai, ...(fallback ? { fallback } : {}), ...(sources?.length ? { sources } : {}), at: now() });
    if (voiceRef.current) speak(text, lang);
  }

  /** Wait for the learner to press "Continue", or for `ms` (auto pacing). */
  function waitContinue(ms: number | null) {
    return new Promise<void>((resolve) => {
      let tm: ReturnType<typeof setTimeout> | null = null;
      const go = () => {
        if (tm) clearTimeout(tm);
        continueRef.current = null;
        setCanContinue(false);
        resolve();
      };
      continueRef.current = go;
      setCanContinue(true);
      if (ms != null) tm = setTimeout(go, ms);
    });
  }

  /** Reading pace after a narration or scene block (T2). Short blocks flow on; long ones wait. */
  async function pace(b: Block) {
    if (!isLong(b)) return;
    const words = wordCount(b.data.text);
    await waitContinue((scenario.pacing ?? "learner") === "auto" ? Math.min(120_000, (words / 200) * 60_000) : null);
  }

  /** The learner opened a case document: show it and log it (T3). */
  function openDocument(d: KnowledgeDoc) {
    setOpenDoc(d);
    const r = runRef.current;
    if (r && r.status === "in_progress") push({ kind: "doc_open", docId: d.id, title: d.title, at: now() });
  }

  /** Autosave the written answer while the learner types (T1). */
  function editDraft(blockId: string, text: string) {
    setDraft(text);
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => {
      const r = runRef.current;
      if (r && r.status === "in_progress") commit({ ...r, draft: { blockId, text } });
    }, 500);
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
        await pace(b);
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
        push({ kind: "narration", blockId: b.id, text: b.data.text ?? "", scene: b.data.title || t("New scene"), image: b.data.image, video: b.data.video || undefined, at: now() }, { currentBlockId: b.id });
        await pace(b);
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
        const saved = runRef.current?.draft;
        setDraft(saved?.blockId === b.id ? saved.text : "");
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
    if (cur.type === "question") setDraft(r.draft?.blockId === cur.id ? r.draft.text : "");
    if (cur.type === "decision" || cur.type === "question" || cur.type === "end") {
      // Already waiting for the learner (or about to finish).
      if (cur.type === "question" && !r.events.some((e) => "blockId" in e && e.blockId === cur.id)) advanceFrom(cur.id);
      if (cur.type === "end") advanceFrom(cur.id);
      return;
    }
    // Left while a line was playing: carry on from the next block.
    const played = r.events.some((e) => "blockId" in e && e.blockId === cur.id);
    if (played && isLong(cur)) {
      // They were reading a long block: let them finish it first.
      setBusy(true);
      waitContinue((scenario.pacing ?? "learner") === "auto" ? 4000 : null).then(() => advanceFrom(nextId(scenario, cur.id)));
      return;
    }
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
    const order: RunEvent[] = pre?.order ? [{ kind: "test_order", phase: "pre", order: pre.order, at: now() }] : [];
    commit({ ...r, currentBlockId: null, lang, events: order, ...(pre ? { surveys: { pre } } : {}) });
    advanceFrom(r.currentBlockId);
  }

  function choose(b: Block, o: DecisionOption) {
    const r = runRef.current!;
    const applied = applyOption(scenario, r, o);
    push({ kind: "decision", blockId: b.id, optionId: o.id, label: o.label, effects: o.effects, safetyCritical: o.safetyCritical, at: now() }, applied);
    setDelta(kpiChange(r.kpis, applied.kpis));
    advanceFrom(nextId(scenario, b.id, o.id));
  }

  /** Submit the written answer (after the learner confirmed). Chat messages never count as the answer. */
  async function answer(b: Block) {
    const text = draft.trim();
    if (!text) return;
    setConfirmAnswer(false);
    if (draftTimer.current) clearTimeout(draftTimer.current);
    setDraft("");
    push({ kind: "learner", blockId: b.id, text, to: b.data.agentId, at: now() }, { draft: undefined });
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
        <PreTest items={items} seed={me} onDone={(pre) => start(pre)} onSkip={() => start()} />
      </div>
    );
  }

  // ------------------------------------------------------------ briefing
  if (!run) {
    const nDecisions = scenario.nodes.filter((n) => n.type === "decision").length;
    const nQuestions = scenario.nodes.filter((n) => n.type === "question").length;
    const startNow = () => (askPre ? setPreTest(true) : start());
    return (
      <div className="h-full overflow-y-auto bg-bg">
        {/* Hero: cover art fading into the page, title on top of it */}
        <div className="relative h-[300px] sm:h-[340px]">
          <Cover art={scenario.art} image={scenario.image} w={1800} className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/20 to-bg" />
          <Link
            href="/app/library"
            className="absolute top-4 left-4 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3.5 py-1.5 text-[13px] text-white backdrop-blur-md transition hover:bg-black/55"
          >
            <ArrowLeft size={15} /> {t("library")}
          </Link>
          <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-4 pb-6 sm:px-8 lg:pr-[440px]">
            <div className="flex flex-wrap gap-2">
              {[scenario.category, t("{n} min", { n: scenario.minutes }), t("Level {level}", { level: scenario.level })].map((x) => (
                <span key={x} className="rounded-full border border-white/20 bg-black/30 px-3 py-1 text-[12.5px] font-medium text-white backdrop-blur-md">
                  {x}
                </span>
              ))}
              {(test || session.role !== "learner") && (
                <span className="rounded-full bg-amber-400/90 px-3 py-1 text-[12.5px] font-semibold text-black">{t("Play-test")}</span>
              )}
            </div>
            <h1 className="mt-3 max-w-3xl text-[28px] leading-tight font-semibold tracking-tight text-ink sm:text-[40px]">{scenario.title}</h1>
          </div>
        </div>

        <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Right column first on small screens: start card and cast */}
          <aside className="relative z-10 space-y-5 lg:sticky lg:top-6 lg:order-2 lg:-mt-[264px] lg:self-start">
            <div className="relative overflow-hidden rounded-3xl border border-line bg-surface p-5 shadow-lg">
              <span aria-hidden className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-brand/25 blur-3xl" />
              <span aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-ai/20 blur-3xl" />
              <div className="relative">
                <div className="text-[11.5px] font-semibold tracking-[0.08em] text-brand uppercase">{t("Ready when you are")}</div>
                <div className="mt-3 grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-subtle/50 text-center">
                  {[
                    [scenario.minutes, t("Minutes")],
                    [nDecisions, t("Decisions")],
                    [nQuestions, t("Written answers")],
                  ].map(([v, l]) => (
                    <div key={String(l)} className="px-2 py-2.5">
                      <div className="text-[20px] leading-none font-semibold tabular-nums">{v}</div>
                      <div className="mt-1 truncate text-[11.5px] text-muted">{l}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 space-y-2">
                  {unfinished ? (
                    <>
                      <Button variant="primary" size="lg" className="w-full justify-center rounded-2xl" onClick={() => resume(unfinished)}>
                        <RotateCcw size={16} /> {t("Resume where you left off")}
                      </Button>
                      <Button size="lg" className="w-full justify-center rounded-2xl" onClick={startNow} disabled={scenario.nodes.length < 2}>
                        {t("Start over")}
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="primary"
                      size="lg"
                      className="group w-full justify-center rounded-2xl shadow-[0_10px_30px_-10px_var(--brand)]"
                      onClick={startNow}
                      disabled={scenario.nodes.length < 2}
                    >
                      {t("startSimulation")} <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
                    </Button>
                  )}
                </div>
                <p className="mt-3 flex items-start gap-1.5 text-[12px] leading-snug text-muted">
                  <Sparkles size={13} className="mt-0.5 shrink-0 text-ai" />
                  {aiLive
                    ? t("The characters are AI, not real people. Your decisions are scored by fixed rules; written answers are checked by AI and confirmed by your trainer.")
                    : t("AI is offline: characters use scripted lines.")}
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-line bg-surface p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[13px] font-semibold">{t.n(scenario.cast.length, "You'll talk to {n} AI character", "You'll talk to {n} AI characters")}</h2>
              </div>
              <p className="mt-0.5 text-[12px] text-muted">{t("Ask any of them for facts before you decide.")}</p>
              <ol className="relative mt-4 space-y-1">
                <span aria-hidden className="absolute top-5 bottom-5 left-[21px] w-px bg-gradient-to-b from-line-strong via-line to-transparent" />
                {scenario.cast.map((c) => {
                  const a = agentOf(c.agentId);
                  if (!a) return null;
                  return (
                    <li key={c.agentId} className="group relative flex items-center gap-3 rounded-2xl p-1.5 transition-colors hover:bg-subtle/70">
                      <span className="relative z-10 rounded-full" style={{ boxShadow: `0 0 0 3px var(--surface), 0 0 0 4.5px color-mix(in srgb, ${a.color} 55%, transparent)` }}>
                        <Avatar agent={a} size={32} />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[13.5px] font-semibold">{a.name}</div>
                        <div className="truncate text-[12px] text-muted">{a.title}</div>
                        {c.roleInScenario && (
                          <div className="mt-0.5 truncate text-[11.5px] font-medium" style={{ color: `color-mix(in srgb, ${a.color} 70%, var(--ink))` }}>
                            {c.roleInScenario}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </aside>

          {/* Left: briefing, starting position, assessment */}
          <div className="min-w-0 space-y-8 lg:order-1">
            <section className="rounded-3xl border border-line bg-surface p-6 sm:p-7">
              <div className="text-[11.5px] font-semibold tracking-[0.08em] text-muted uppercase">{t("Briefing")}</div>
              <Markdown text={scenario.briefing || scenario.summary} className="mt-3 text-[15px] leading-relaxed text-ink-2" />
            </section>

            <section>
              <h2 className="text-[11.5px] font-semibold tracking-[0.08em] text-muted uppercase">{t("Starting position")}</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {KPI_KEYS.map((k) => {
                  const v = scenario.kpis[k];
                  const color = `var(--kpi-${k})`;
                  const C = 2 * Math.PI * 26;
                  return (
                    <div key={k} className="flex flex-col items-center rounded-3xl border border-line bg-surface px-3 py-4">
                      <div className="relative h-[72px] w-[72px]">
                        <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
                          <circle cx="32" cy="32" r="26" fill="none" stroke="var(--subtle)" strokeWidth="6" />
                          <circle cx="32" cy="32" r="26" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(C * v) / 100} ${C}`} />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-[18px] font-semibold tabular-nums">{v}</span>
                      </div>
                      <div className="mt-2 flex items-center gap-1.5 text-[13px] font-medium">
                        <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                        {t(k)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section>
              <h2 className="text-[11.5px] font-semibold tracking-[0.08em] text-muted uppercase">{t("What will be assessed")}</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div className="rounded-3xl border border-line bg-surface p-5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <GitBranch size={17} />
                  </span>
                  <div className="mt-3 text-[14px] leading-snug text-ink-2">
                    <Bold text={t("Your **decisions** ({n}) and how they move production, quality, safety and morale.", { n: nDecisions })} />
                  </div>
                  <div className="mt-2 flex items-start gap-1.5 text-[12px] text-warn">
                    <AlertTriangle size={13} className="mt-px shrink-0" /> {t("A choice that breaks a safety-critical rule caps the score at 45.")}
                  </div>
                </div>
                {nQuestions > 0 && (
                  <div className="rounded-3xl border border-line bg-surface p-5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ai-soft text-ai">
                      <PenLine size={17} />
                    </span>
                    <div className="mt-3 text-[14px] leading-snug text-ink-2">
                      <Bold text={t("Your **written answers** ({n}), checked against what a strong answer contains.", { n: nQuestions })} />
                    </div>
                  </div>
                )}
                <div className="rounded-3xl border border-line bg-surface p-5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ok-soft text-ok">
                    <ShieldCheck size={17} />
                  </span>
                  <div className="mt-3 text-[14px] leading-snug font-semibold">{t("Trainer review")}</div>
                  <div className="mt-1 text-[13px] text-ink-2">{t("A trainer reviews every result before it counts.")}</div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- room
  const done = run.status === "completed";
  const docs = learnerDocs(scenario, agents, knowledge);
  const docById = (id: string) => docs.find((d) => d.id === id);
  // The stored copy picks up the AI assessor's marks after the run ends.
  const stored = allRuns.find((r) => r.id === run.id) ?? run;
  const result = done ? scoreRun(scenario, stored) : null;
  const verdict = result?.verdict ?? null;
  const grading = stored.assessment?.aiStatus === "running";
  // After the end: reflection, then questionnaires (if any are due and not skipped), then the result.
  const prompts = (scenario.reflection ?? DEFAULT_REFLECTION).filter((p) => p.trim());
  const reflectionDue = done && prompts.length > 0 && !stored.reflection;
  const due = done && !reflectionDue && research && !stored.surveys?.skipped ? postSurveysDue(scenario, stored, allRuns) : null;
  const surveysDue = !!due && Object.values(due).some(Boolean);
  const saveReflection = (reflection: NonNullable<Run["reflection"]>) => {
    updateRun(run.id, { reflection });
    runRef.current = { ...run, reflection };
    setRun(runRef.current);
  };
  // Written answers still being marked (or waiting for the trainer): hold the number back (T10).
  const answersPending = !!result && (grading || result.ungraded > 0);
  // Saved through the store so the AI assessor's marks on the stored run are kept.
  const saveSurveys = (patch: RunSurveys) => {
    const surveys = { ...stored.surveys, ...patch };
    const events: RunEvent[] = patch.post?.order ? [...stored.events, { kind: "test_order", phase: "post", order: patch.post.order, at: now() }] : stored.events;
    updateRun(run.id, { surveys, events });
    runRef.current = { ...run, surveys, events };
    setRun(runRef.current);
  };

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col bg-bg">
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 sm:gap-3 sm:px-4">
          <Link href="/app/library" className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle" aria-label={t("Leave")}>
            <ArrowLeft size={17} />
          </Link>
          <span className="truncate text-[14px] font-semibold">{scenario.title}</span>
          {(test || session.role !== "learner") && <Badge tone="warn">{t("Play-test")}</Badge>}
          <span className="ml-auto" />
          {!done && <CaseDocsButton docs={docs} onOpen={openDocument} />}
          <span className="hidden shrink-0 text-[12px] text-muted sm:inline">
            {t.n(run.events.filter((e) => e.kind === "decision").length, "{n} decision made", "{n} decisions made")}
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
        <div className="flex-1 overflow-y-auto" tabIndex={0} role="region" aria-label={t("Scene")}>
          <div className="mx-auto max-w-2xl space-y-4 px-4 py-5 sm:px-6 sm:py-8 2xl:max-w-3xl">
            {run.events.map((e, i) => (
              <EventView
                key={i}
                e={e}
                agentOf={agentOf}
                t={t}
                flag={run.flags?.find((f) => f.event === i)}
                onFlag={e.kind === "agent" && e.ai ? (reason, note) => flagLine(i, e.agentId, reason, note) : undefined}
                canOpen={(id) => !!docById(id)}
                onOpenDoc={(id) => {
                  const d = docById(id);
                  if (d) openDocument(d);
                }}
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
            {reflectionDue && (
              <div className="animate-rise">
                <ReflectionStep prompts={prompts} onDone={saveReflection} />
              </div>
            )}
            {done && surveysDue && due && (
              <div className="animate-rise">
                <PostSurveys due={due} items={items} seed={`${me}:${run.id}`} onDone={saveSurveys} onSkip={() => saveSurveys({ skipped: true })} />
              </div>
            )}
            {done && !reflectionDue && !surveysDue && (
              <div className="animate-rise rounded-2xl border border-line bg-surface p-6 text-center" aria-live="polite">
                <div className="text-[12px] font-semibold uppercase tracking-wide text-muted">{t("Simulation complete")}</div>
                {answersPending ? (
                  grading ? (
                    <p className="mt-4 flex items-center justify-center gap-1.5 text-[14px] text-ai">
                      <Typing /> {t("Checking your written answers…")}
                    </p>
                  ) : (
                    <p className="mx-auto mt-4 max-w-sm text-[14px] text-ink-2">
                      {t("Your written answers are waiting for your trainer. Your score appears once they're marked.")}
                    </p>
                  )
                ) : (
                  <>
                    <div className="mt-2 font-mono text-[44px] font-semibold">{result?.score ?? stored.score}</div>
                    <div className={cn("font-medium", `text-${gradeTone(verdict)}`)}>{verdict && t(verdict)}</div>
                  </>
                )}
                {run.safetyGate && (
                  <p className="mx-auto mt-2 flex max-w-sm items-center justify-center gap-1.5 text-[13px] text-danger">
                    <AlertTriangle size={14} /> {t("A safety-critical rule was broken. Score capped at 45.")}
                  </p>
                )}
                <p className="mt-1 text-[12px] text-muted">{t("Your trainer will confirm this score.")}</p>
                <div className="mt-5 flex justify-center gap-2">
                  <Button
                    onClick={() => {
                      runRef.current = null;
                      setRun(null);
                    }}
                  >
                    <RotateCcw size={15} /> {t("Play again")}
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
                  <Markdown text={waiting.data.text || waiting.data.title || t("What do you do?")} className="text-[13px] font-semibold text-ink-2" />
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

              {waiting?.type === "question" && (
                <div className="animate-rise space-y-3">
                  <div>
                    <label htmlFor="answer-box" className="text-[13px] font-semibold text-ink-2">
                      {agentOf(waiting.data.agentId) ? t("Your answer to {name}", { name: agentOf(waiting.data.agentId)!.name }) : t("Your answer")}
                    </label>
                    <p className="text-[12px] text-muted">{t("Only what you submit here is marked. Your draft is saved as you type.")}</p>
                    <textarea
                      id="answer-box"
                      value={draft}
                      onChange={(e) => editDraft(waiting.id, e.target.value)}
                      rows={3}
                      placeholder={t("Write your answer in your own words…")}
                      className="mt-1.5 w-full resize-y rounded-xl border border-line-strong/70 px-3 py-2.5 text-[14px] focus:border-brand focus:outline-none"
                    />
                    <div className="mt-1.5 flex items-center gap-2">
                      <Button variant="primary" disabled={!draft.trim()} onClick={() => setConfirmAnswer(true)}>
                        <CheckCircle2 size={15} /> {t("Submit answer")}
                      </Button>
                      <span className="text-[12px] text-muted">{t.n(wordCount(draft), "{n} word", "{n} words")}</span>
                    </div>
                  </div>
                  <ChatBox
                    label={t("Need more information first? Ask someone:")}
                    cast={scenario.cast.map((c) => ({ id: c.agentId, name: agentOf(c.agentId)?.name ?? c.agentId }))}
                    talkTo={talkTo}
                    setTalkTo={setTalkTo}
                    input={input}
                    setInput={setInput}
                    onSend={ask}
                    speech={speech}
                    placeholder={t("typeMessage")}
                  />
                </div>
              )}

              {waiting?.type === "decision" && (
                <div className="mt-4 border-t border-line pt-3">
                  <ChatBox
                    label={t("Before you decide, ask someone:")}
                    cast={scenario.cast.map((c) => ({ id: c.agentId, name: agentOf(c.agentId)?.name ?? c.agentId }))}
                    talkTo={talkTo}
                    setTalkTo={setTalkTo}
                    input={input}
                    setInput={setInput}
                    onSend={ask}
                    speech={speech}
                    placeholder={t("typeMessage")}
                  />
                </div>
              )}

              {!waiting && canContinue && (
                <div className="flex justify-center py-1">
                  <Button variant="primary" onClick={() => continueRef.current?.()} autoFocus>
                    {t("continue")} <ArrowRight size={15} />
                  </Button>
                </div>
              )}

              {!waiting && !canContinue && (
                <div className="flex items-center justify-center gap-2 py-2 text-[13px] text-muted">
                  <Typing /> {t("The scene is playing…")}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <DocViewer doc={openDoc} onClose={() => setOpenDoc(null)} />
      <Modal
        open={confirmAnswer && waiting?.type === "question"}
        title={t("Submit this as your answer?")}
        onClose={() => setConfirmAnswer(false)}
        footer={
          <>
            <Button onClick={() => setConfirmAnswer(false)}>{t("Keep editing")}</Button>
            <Button variant="primary" onClick={() => waiting?.type === "question" && answer(waiting)}>
              {t("Submit answer")}
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-ink-2">{t("You can't change it afterwards.")}</p>
        <blockquote className="mt-3 max-h-48 overflow-y-auto rounded-xl border border-line bg-subtle/50 px-3 py-2 text-[13.5px] whitespace-pre-wrap">{draft}</blockquote>
      </Modal>

      <aside className="hidden w-[300px] shrink-0 flex-col gap-6 overflow-y-auto border-l border-line bg-surface p-5 lg:flex">
        <section>
          <h3 className="text-[12px] font-semibold uppercase tracking-wide text-muted">{t("Plant status")}</h3>
          <div className="mt-3 space-y-3.5">
            {KPI_KEYS.map((k) => (
              <KpiMeter key={k} kpi={k} label={t(k)} value={run.kpis[k]} delta={delta?.[k]} />
            ))}
          </div>
        </section>
        <section>
          <h3 className="text-[12px] font-semibold uppercase tracking-wide text-muted">{t("In the room")}</h3>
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
                      title={t("Stress {n}/100", { n: moodOf(scenario, run ?? {}, c.agentId) })}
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
            {voice ? t("Reading lines aloud") : t("Read lines aloud")}
          </button>
          <div className="flex items-center gap-2 px-1 text-[12px] text-muted">
            <span className={cn("h-2 w-2 rounded-full", aiLive ? "bg-ok" : "bg-warn")} />
            {aiLive ? t("AI characters live") : t("Scripted mode")}
          </div>
        </section>
      </aside>
    </div>
  );
}

function ChatBox({
  label,
  cast,
  talkTo,
  setTalkTo,
  input,
  setInput,
  onSend,
  speech,
  placeholder,
}: {
  label: string;
  cast: { id: string; name: string }[];
  talkTo: string;
  setTalkTo: (id: string) => void;
  input: string;
  setInput: (v: string) => void;
  onSend: () => void;
  speech: ReturnType<typeof useSpeechInput>;
  placeholder: string;
}) {
  const t = useT();
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-[12px] text-muted">
        <label htmlFor="talk-to">{label}</label>
        <select id="talk-to" value={talkTo} onChange={(e) => setTalkTo(e.target.value)} className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[12px] text-ink">
          {cast.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-end gap-2">
        <textarea
          aria-label={t("Message to {name}", { name: cast.find((c) => c.id === talkTo)?.name ?? t("character") })}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSend();
            }
          }}
          rows={1}
          placeholder={speech.listening ? t("Listening…") : placeholder}
          className="flex-1 resize-none rounded-xl border border-line-strong/70 px-3 py-2.5 text-[14px] focus:border-brand focus:outline-none"
        />
        {speech.supported && (
          <button
            onClick={speech.listening ? speech.stop : speech.start}
            aria-label={speech.listening ? t("Stop listening") : t("Speak")}
            className={cn("flex h-11 w-11 items-center justify-center rounded-xl border", speech.listening ? "border-danger bg-danger-soft text-danger" : "border-line text-ink-2 hover:bg-subtle")}
          >
            {speech.listening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
        )}
        <Button variant="primary" className="h-11" disabled={!input.trim()} onClick={onSend} aria-label={t("Send message")}>
          <Send size={15} />
        </Button>
      </div>
    </div>
  );
}

function EventView({
  e,
  agentOf,
  t,
  flag,
  onFlag,
  canOpen,
  onOpenDoc,
}: {
  e: RunEvent;
  agentOf: (id?: string) => ReturnType<typeof useStore.getState>["agents"][number] | undefined;
  t: T;
  flag?: RunFlag;
  onFlag?: (reason: FlagReason, note?: string) => void;
  canOpen: (docId: string) => boolean;
  onOpenDoc: (docId: string) => void;
}) {
  if (e.kind === "reveal" || e.kind === "test_order") return null;
  if (e.kind === "doc_open")
    return <div className="text-center text-[12px] text-muted">{t("You opened “{title}”", { title: e.title ?? t("a document") })}</div>;
  if (e.kind === "narration" && e.scene)
    return (
      <div className="animate-rise overflow-hidden rounded-2xl border border-line bg-surface">
        {e.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.image} alt="" className="h-40 w-full object-cover sm:h-52" />
        )}
        <div className="px-5 py-4">
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-brand">{t("Scene")}</div>
          <div className="mt-0.5 text-[17px] font-semibold tracking-tight">{e.scene}</div>
          {e.text && <Markdown text={e.text} className="mt-1 text-[14px] leading-relaxed text-ink-2" />}
          {e.video && <VideoEmbed url={e.video} className="mt-3" />}
        </div>
      </div>
    );
  if (e.kind === "narration")
    return (
      <div className="animate-rise rounded-2xl border border-dashed border-line-strong bg-surface/60 px-5 py-4 text-[14.5px] leading-relaxed text-ink-2">
        <Markdown text={e.text} />
        {e.video && <VideoEmbed url={e.video} className="mt-3" />}
      </div>
    );
  if (e.kind === "agent") {
    const a = agentOf(e.agentId);
    return (
      <div className="animate-rise flex items-start gap-3">
        <Avatar agent={a} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="font-semibold">{a?.name ?? t("Unknown")}</span>
            <span className="text-muted">{a?.title}</span>
            {e.ai ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-ai-soft px-1.5 py-0.5 text-[10.5px] font-medium text-ai">
                {t("aiCharacter")}
              </span>
            ) : (
              <span className="rounded-full bg-subtle px-1.5 py-0.5 text-[10.5px] font-medium text-muted" title={e.fallback ? t("The AI didn't answer in time, so a prepared line was used.") : undefined}>
                {t("Scripted line")}
              </span>
            )}
          </div>
          <div className="mt-1 inline-block rounded-2xl rounded-tl-md border border-line bg-surface px-4 py-2.5 text-[14.5px] leading-relaxed">{e.text}</div>
          {e.sources?.length ? <SourceChips sources={e.sources} canOpen={canOpen} onOpen={onOpenDoc} /> : null}
          {(onFlag || flag) && <div>{<FlagLine flag={flag} onFlag={onFlag ?? (() => {})} />}</div>}
        </div>
      </div>
    );
  }
  if (e.kind === "learner") {
    const to = agentOf(e.to);
    return (
      <div className="animate-rise flex flex-col items-end">
        <div className="text-[12px] text-muted">{e.blockId ? (to ? t("Your answer to {name}", { name: to.name }) : t("Your answer")) : to ? t("You → {name}", { name: to.name }) : t("You")}</div>
        <div className={cn("mt-1 max-w-[85%] rounded-2xl rounded-tr-md px-4 py-2.5 text-[14.5px] leading-relaxed text-white whitespace-pre-wrap", e.blockId ? "bg-brand-strong" : "bg-brand")}>{e.text}</div>
      </div>
    );
  }
  if (e.kind === "decision")
    return (
      <div className="animate-rise flex flex-col items-end">
        <div className="text-[12px] text-muted">{t("You decided")}</div>
        <div className={cn("mt-1 max-w-[85%] rounded-2xl rounded-tr-md px-4 py-2.5 text-[14.5px] text-white", e.safetyCritical ? "bg-danger" : "bg-brand")}>{e.label}</div>
        <div className="mt-1.5 flex gap-1">
          {KPI_KEYS.filter((k) => e.effects[k]).map((k) => (
            <span key={k} className={cn("rounded-md px-1.5 py-0.5 font-mono text-[11px]", (e.effects[k] ?? 0) > 0 ? "bg-ok-soft text-ok" : "bg-danger-soft text-danger")}>
              {t(k)} {(e.effects[k] ?? 0) > 0 ? "+" : ""}
              {e.effects[k]}
            </span>
          ))}
        </div>
      </div>
    );
  return <div className="text-center text-[12px] text-muted">{e.text}</div>;
}

/** Render a translated phrase where **text** is bold (keeps word order free per language). */
function Bold({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
    </>
  );
}
