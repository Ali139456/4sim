"use client";

import Link from "next/link";
import {
  Suspense,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  GitBranch,
  Lightbulb,
  Lock,
  Mic,
  MicOff,
  PanelRightClose,
  PanelRightOpen,
  PenLine,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Timer,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { playable } from "@/lib/scenarioIo";
import { useT, type T } from "@/lib/i18n";
import {
  agentBlockPrompt,
  aiStatus,
  getAgentLine,
  mapFreeText,
} from "@/lib/ai/client";
import { aiBanner, getAiHealth, subscribeAiHealth } from "@/lib/ai/health";
import {
  applyOption,
  applyStoryEvent,
  blockById,
  dueEvents,
  evaluateCondition,
  gradeTone,
  kpiChange,
  moodOf,
  newRun,
  nextId,
  openAnswers,
  CONTROL_QUESTION,
  scoreRun,
} from "@/lib/engine";
import {
  DIRECTOR_TAG,
  interjector,
  needsNudge,
  planTurn,
} from "@/lib/director";
import { hintsFor, hintsUsed } from "@/lib/hints";
import {
  EMOTION_TONE,
  adaptEvents,
  advisorPick,
  bestPreTest,
  emotionOf,
  hintCap,
  levelSetting,
  levelsOf,
  startLevel,
  supportNow,
  unlockedLevel,
} from "@/lib/adapt";
import { panelNow } from "@/lib/dataPanel";
import { DataChart } from "@/components/play/DataChart";
import { answerHelp, helpTopics } from "@/lib/help";
import { CONFIRM_BELOW, NO_ACTION_BELOW } from "@/lib/intent";
import { agentAt } from "@/lib/agentVersions";
import { looksPersonal } from "@/lib/pii";
import {
  TalkingPortrait,
  type Speaking,
} from "@/components/play/TalkingPortrait";
import { assessAndSave } from "@/lib/assess";
import { speak, stopSpeaking, useSpeechInput } from "@/lib/speech";
import {
  KPI_KEYS,
  type Agent,
  type Block,
  type DecisionOption,
  type Emotion,
  type HintMode,
  type KnowledgeDoc,
  type KpiDelta,
  type FlagReason,
  type Run,
  type RunEvent,
  type RunFlag,
  type RunSurveys,
  type Scenario,
} from "@/lib/types";
import {
  Avatar,
  Badge,
  Button,
  KPI_COLOR,
  KpiMeter,
  Progress,
  Typing,
  cn,
} from "@/components/ui";
import { Cover } from "@/components/Cover";
import { PostSurveys, PreTest } from "@/components/Surveys";
import { FlagLine } from "@/components/FlagLine";
import { HotspotPicker, VideoEmbed, isHotspot } from "@/components/Media";
import { postSurveysDue, researchOf } from "@/lib/surveys";
import { Markdown, wordCount } from "@/components/Markdown";
import { Modal } from "@/components/Modal";
import {
  CaseDocsButton,
  DocViewer,
  SourceChips,
} from "@/components/play/CaseDocs";
import {
  DEFAULT_REFLECTION,
  ReflectionStep,
} from "@/components/play/Reflection";
import { docReleased, learnerDocs } from "@/lib/docs";
import { eventLine, eventMessage } from "@/lib/storyEvents";
import { levelSupportLines } from "@/lib/levelText";
import { playFeedback } from "@/lib/decisionFeedback";
import { optionOrders, orderedOptions, shuffleOn } from "@/lib/optionOrder";
import { TEXT_SIZES, useTextSize } from "@/lib/textSize";
import { runFactory } from "@/lib/factory/versions";
import { currentZone, locationContext, runFactoryView, stepSummary, stepVisits } from "@/lib/factory/runtime";
import { assetFootprint, zoneAt } from "@/lib/factory/plant";
import {
  currentMarks,
  foundSoFar,
  huntHazards,
  maxMarks,
  remainingInZone,
  scoreHunt,
  walkReady,
} from "@/lib/factory/hunt";
import { nanoid } from "nanoid";
import { playDocAccess } from "@/lib/factory/inspect";
import { FactoryViewer } from "@/components/factory/FactoryViewer";
import type { PlanAlert } from "@/components/factory/PlantView";
import {
  FactoryStepBar,
  FactorySummaryCard,
  FactoryWaitingCard,
  HAZARD_LABEL,
  HuntPanel,
  HuntResultCard,
  HuntStatus,
  PlayTabs,
  StoryRail,
  lastStoryEvent,
  type PlayView,
} from "@/components/factory/PlayFactory";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();
/** Narration longer than this waits for "Continue" (or a reading-time pause in auto mode). */
const LONG_WORDS = 60;
const isLong = (b?: Block) =>
  !!b &&
  (b.type === "message" || b.type === "scene") &&
  wordCount(b.data.text) > LONG_WORDS;

export default function PlayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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
  const params = useSearchParams();
  const test = params.get("test") === "1";
  // A retention run 7-14 days after the last one, with support removed (PRD AD04).
  const retention = params.get("retention") === "1";
  /** Opened from a SCORM package in an LMS: report the result to the frame around us (PRD W05). */
  const scorm = params.get("scorm") === "1";
  const passMark = useStore((s) => s.grading.passMark);
  const profile = useStore(
    (s) =>
      s.consents.find(
        (c) => c.email.toLowerCase() === session.email.toLowerCase(),
      )?.profile,
  );

  const [run, setRun] = useState<Run | null>(null);
  const [levelPicked, setLevelPicked] = useState(false);
  const [levelState, setLevelState] = useState<1 | 2 | 3>(1);
  const [teamOn, setTeamOn] = useState(false);
  const [team, setTeam] = useState<string[]>(["", ""]);
  const [helpOpen, setHelpOpen] = useState(false);
  const [, setTick] = useState(0);
  const runRef = useRef<Run | null>(null);
  const [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState<string | null>(null);
  const [delta, setDelta] = useState<KpiDelta | null>(null);
  const [voice, setVoice] = useState(false);
  // Follows real AI calls, not only the configuration check (round 5, task 17).
  const aiMode = aiBanner(
    useSyncExternalStore(subscribeAiHealth, getAiHealth, getAiHealth),
  );
  const aiLive = aiMode === "live";
  const [talkTo, setTalkTo] = useState<string>(scenario.cast[0]?.agentId ?? "");
  const [input, setInput] = useState("");
  const [preTest, setPreTest] = useState(false);
  const [draft, setDraft] = useState("");
  const [confirmAnswer, setConfirmAnswer] = useState(false);
  const [openDoc, setOpenDoc] = useState<KnowledgeDoc | null>(null);
  const [canContinue, setCanContinue] = useState(false);
  /** A reply being written right now (PRD A26). */
  const [stream, setStream] = useState<{
    agentId: string;
    text: string;
  } | null>(null);
  /** The line being read aloud, word by word (PRD M03). */
  const [speaking, setSpeaking] = useState<Speaking | null>(null);
  /** Free text at a decision (PRD A25). */
  const [freeText, setFreeText] = useState("");
  const [freeBusy, setFreeBusy] = useState(false);
  const [freeMsg, setFreeMsg] = useState<string | null>(null);
  const [pendingIntent, setPendingIntent] = useState<{
    blockId: string;
    text: string;
    option: DecisionOption;
    confidence: number;
  } | null>(null);
  const firing = useRef(false);
  const busyRef = useRef(busy);
  busyRef.current = busy;
  const continueRef = useRef<(() => void) | null>(null);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  // One scroll area: the story feed. Follow new messages unless the learner scrolled up.
  const feedRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const [unseen, setUnseen] = useState(false);
  /** "Type my own answer" opened on the decision card. */
  const [ownOpen, setOwnOpen] = useState(false);
  /** Plant status + In the room; folded to a KPI strip by default below 1440 px. */
  const [panelOpen, setPanelOpen] = useState(true);
  /** Story feed or the virtual factory (virtual factory §3.1). */
  // Kept per run, so a new or resumed run starts on the story unless it is inside a factory step.
  const [viewOf, setViewOf] = useState<{ runId?: string; view: PlayView }>({ view: "story" });
  const view: PlayView = viewOf.runId === run?.id ? viewOf.view : "story";
  const setView = (v: PlayView) => setViewOf({ runId: runRef.current?.id, view: v });
  /** Hazard hunt (virtual factory §5.2): the mark being edited, moving it, a notice, the control question. */
  const [huntSel, setHuntSel] = useState<string | undefined>();
  const [huntMoving, setHuntMoving] = useState(false);
  const [huntMsg, setHuntMsg] = useState<string | undefined>();
  const [controlFor, setControlFor] = useState<Block | null>(null);
  const [controlText, setControlText] = useState("");
  const factoryVersions = useStore((s) => s.factoryVersions);
  const [textStep, setTextStep] = useTextSize(session.email);
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  const speech = useSpeechInput(lang, (txt) =>
    setInput((v) => (v ? `${v} ${txt}` : txt)),
  );

  useEffect(() => {
    aiStatus();
    return () => stopSpeaking();
  }, []);
  useEffect(() => {
    setPanelOpen(window.innerWidth >= 1440);
  }, []);
  const followKey = `${run?.events.length}|${typing}|${!!stream}|${run?.currentBlockId}|${busy}|${canContinue}`;
  useEffect(() => {
    if (atBottom.current)
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    else setUnseen(true);
  }, [followKey]);
  useEffect(() => setOwnOpen(false), [run?.currentBlockId]);
  // Only the learner's own scrolling stops the feed from following (not our smooth auto-scroll).
  const onFeedScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) {
      atBottom.current = true;
      setUnseen(false);
    }
  };
  const learnerScrolled = () => {
    requestAnimationFrame(() => {
      const el = feedRef.current;
      if (el) atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    });
  };
  const toLatest = () => {
    atBottom.current = true;
    setUnseen(false);
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  };
  useEffect(() => {
    if (!delta) return;
    const tm = setTimeout(() => setDelta(null), 3500);
    return () => clearTimeout(tm);
  }, [delta]);

  /** The character as this run plays them: the version the simulation was tested with (PRD A16). */
  const agentOf = (aid?: string) => {
    const a = agents.find((x) => x.id === aid);
    const v = aid ? (runRef.current ?? run)?.agentVersions?.[aid] : undefined;
    return a && v ? agentAt(a, v) : a;
  };
  const castAgents = () =>
    scenario.cast.map((c) => agentOf(c.agentId)).filter((a): a is Agent => !!a);

  /** Read a line aloud and drive the talking portrait. */
  function say(agentId: string | undefined, text: string, set?: Emotion) {
    if (!voiceRef.current || !text) return;
    if (!agentId) return speak(text, lang);
    // Emotion from the line, else from the character's stress: face and voice tone follow it (PRD M04).
    const emotion = emotionOf(
      moodOf(scenario, runRef.current ?? {}, agentId),
      set,
    );
    const base = { agentId, text, emotion, emotionLabel: t(emotion) };
    setSpeaking({ ...base, at: -1, len: 0 });
    speak(text, lang, {
      tone: EMOTION_TONE[emotion],
      onWord: (at, len) => setSpeaking({ ...base, at, len }),
      onEnd: () => setSpeaking((s) => (s?.text === text ? null : s)),
    });
  }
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
  function flagLine(
    event: number,
    agentId: string,
    reason: FlagReason,
    note?: string,
  ) {
    const r = runRef.current!;
    const f: RunFlag = {
      event,
      agentId,
      reason,
      note,
      by: session.name,
      at: now(),
    };
    commit({ ...r, flags: [...(r.flags ?? []), f] });
  }

  /** Where the learner stands, for the character's chat context (virtual factory §3.4). */
  function factoryLocationFor(agentId: string, r: Run): string | undefined {
    const f = runFactory(r, scenario, useStore.getState().factoryVersions);
    if (!f) return undefined;
    const v = runFactoryView(f, scenario, r);
    return locationContext(v.factory, currentZone(f, r), agentId, v.people) || undefined;
  }

  /** The learner finished a factory step: post the summary card and carry on with the story. */
  function finishFactoryStep(b: Block) {
    const r = runRef.current!;
    const f = runFactory(r, scenario, useStore.getState().factoryVersions);
    const sum = f ? stepSummary(f, r.events, b.id) : { zones: [], inspected: [], seconds: 0 };
    push({ kind: "factory_step_done", blockId: b.id, step: b.data.step ?? "walk", ...sum, at: now() });
    setView("story");
    advanceFrom(nextId(scenario, b.id));
  }

  /** The hazard hunt ends: score the marks by the rules, post the result and carry on (§5.2). */
  function finishHunt(b: Block, control?: string, timedOut?: boolean) {
    const r = runRef.current!;
    if (r.currentBlockId !== b.id) return;
    const f = runFactory(r, scenario, useStore.getState().factoryVersions);
    const ctx = f ? runFactoryView(f, scenario, r).ctx : undefined;
    const hz = f ? huntHazards(f, b.data, r.level ?? 1, ctx) : [];
    const result = scoreHunt(currentMarks(r.events, b.id), hz, {
      askRisk: b.data.askRisk,
      passMark: b.data.passMark,
    });
    if (control?.trim())
      push({ kind: "learner", blockId: b.id, text: control.trim(), at: now() });
    push({
      kind: "factory_hunt_done",
      blockId: b.id,
      result,
      ...(timedOut ? { timedOut } : {}),
      at: now(),
    });
    setHuntSel(undefined);
    setHuntMoving(false);
    setHuntMsg(undefined);
    setControlFor(null);
    setControlText("");
    setView("story");
    advanceFrom(nextId(scenario, b.id));
  }

  async function voiceLine(
    agentId: string,
    {
      interjection,
      ...opts
    }: {
      intent?: string;
      fallback?: string;
      learnerMessage?: string;
      blockId?: string;
      noQuestion?: boolean;
      interjection?: boolean;
    },
  ): Promise<string> {
    const agent = agentOf(agentId);
    if (!agent) return "";
    setTyping(agentId);
    const r = runRef.current!;
    const [{ text, ai, fallback, sources, revealed, trace }] =
      await Promise.all([
        getAgentLine({
          lang,
          agent,
          scenario,
          agents,
          knowledge,
          run: r,
          kpis: r.kpis,
          ...opts,
          // The learner's own name never reaches the AI (PRD G05).
          redactNames: [session.name],
          factoryLocation: factoryLocationFor(agentId, r),
          onText: (soFar) => {
            setTyping(null);
            setStream({ agentId, text: soFar });
          },
        }),
        sleep(400),
      ]);
    setTyping(null);
    setStream(null);
    if (revealed) push({ kind: "reveal", agentId, at: now() });
    push({
      kind: "agent",
      blockId: opts.blockId,
      agentId,
      text,
      ai,
      ...(fallback ? { fallback } : {}),
      ...(sources?.length ? { sources } : {}),
      ...(trace ? { trace } : {}),
      ...(interjection ? { interjection } : {}),
      at: now(),
    });
    say(
      agentId,
      text,
      opts.blockId
        ? blockById(scenario, opts.blockId)?.data.emotion
        : undefined,
    );
    return text;
  }

  /** Play a narration, character or scene block that a story event inserts (PRD S11). */
  async function playInserted(id: string) {
    const b = blockById(scenario, id);
    if (!b) return;
    if (b.type === "agent" && b.data.agentId)
      await voiceLine(b.data.agentId, {
        intent: b.data.intent || b.data.text || "",
        fallback: b.data.text,
        blockId: b.id,
      });
    else if (b.type === "message" || b.type === "scene") {
      await sleep(350);
      push({
        kind: "narration",
        blockId: b.id,
        text: b.data.text ?? "",
        ...(b.type === "scene"
          ? { scene: b.data.title || t("New scene"), image: b.data.image }
          : {}),
        video: b.data.video || undefined,
        ...audioOf(b),
        at: now(),
      });
      await pace(b);
    }
  }

  /** Fire the story events whose trigger is met (PRD S11). `idle`: the learner was waiting for input. */
  async function fireEvents(idle = false) {
    const r = runRef.current;
    if (!r || r.status !== "in_progress" || firing.current) return;
    // Events whose trigger is met, plus events an adaptation rule fires (PRD AD03).
    const viaRules = adaptEvents(scenario, r)
      .map((id) => scenario.events?.find((e) => e.id === id))
      .filter((e): e is NonNullable<typeof e> => !!e);
    const due = [...dueEvents(scenario, r), ...viaRules].filter(
      (e, i, xs) => xs.findIndex((x) => x.id === e.id) === i,
    );
    if (!due.length) return;
    firing.current = true;
    if (idle) setBusy(true);
    try {
      for (const ev of due) {
        const cur = runRef.current!;
        const applied = applyStoryEvent(scenario, cur, ev);
        push(
          {
            kind: "event",
            eventId: ev.id,
            title: ev.title,
            // The message card; older data kept it in the speaker-less character line (round 5, task 1).
            text: eventMessage(ev),
            effects: ev.effects,
            ...(ev.audio ? { audio: ev.audio, caption: ev.audioCaption } : {}),
            at: now(),
          },
          applied,
        );
        if (ev.factorySet?.length)
          push({ kind: "factory_set", source: "event", ref: ev.id, sets: ev.factorySet, at: now() });
        if (ev.effects && Object.values(ev.effects).some(Boolean))
          setDelta(kpiChange(cur.kpis, applied.kpis));
        const line = eventLine(ev);
        if (ev.agentId && line)
          await voiceLine(ev.agentId, { intent: line, fallback: line });
        if (ev.insertBlockId) await playInserted(ev.insertBlockId);
      }
    } finally {
      firing.current = false;
      if (idle) setBusy(false);
    }
  }

  // Timed events fire while the learner is thinking (checked every 10 s).
  const timed = (scenario.events ?? []).some(
    (e) => e.trigger.kind === "minutes",
  );
  useEffect(() => {
    if (!timed || run?.status !== "in_progress") return;
    const iv = setInterval(() => {
      if (!busyRef.current) fireEvents(true);
    }, 10_000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timed, run?.status]);

  // The level's clock (PRD S12) ticks on screen.
  const limited = !!run?.level && !!levelSetting(scenario, run.level).timeLimit;
  useEffect(() => {
    if (!limited || run?.status !== "in_progress") return;
    const iv = setInterval(() => setTick((x) => x + 1), 15_000);
    return () => clearInterval(iv);
  }, [limited, run?.status]);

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
    await waitContinue(
      (scenario.pacing ?? "learner") === "auto"
        ? Math.min(120_000, (words / 200) * 60_000)
        : null,
    );
  }

  /** The learner opened a case document: show it and log it (T3). */
  function openDocument(d: KnowledgeDoc) {
    setOpenDoc(d);
    const r = runRef.current;
    if (r && r.status === "in_progress")
      push({ kind: "doc_open", docId: d.id, title: d.title, at: now() });
  }

  /** Autosave the written answer while the learner types (T1). */
  function editDraft(blockId: string, text: string) {
    setDraft(text);
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => {
      const r = runRef.current;
      if (r && r.status === "in_progress")
        commit({ ...r, draft: { blockId, text } });
    }, 500);
  }

  function finish(end: Block | null) {
    const r = runRef.current!;
    const outcome = end?.data.outcome ?? "partial";
    const events: RunEvent[] = end?.data.text
      ? [
          ...r.events,
          {
            kind: "narration",
            blockId: end.id,
            text: end.data.text,
            at: now(),
          },
        ]
      : r.events;
    const done: Run = {
      ...r,
      events,
      outcome,
      finishedAt: now(),
      status: "completed",
      currentBlockId: null,
    };
    const { score, safetyGate } = scoreRun(scenario, done);
    commit({ ...done, score, safetyGate });
    if (scorm && window.parent !== window)
      window.parent.postMessage(
        {
          type: "4sim-score",
          score: score ?? 0,
          passed: !safetyGate && (score ?? 0) >= passMark,
        },
        "*",
      );
    // Open answers go to the AI assessor in the background; the trainer confirms its marks.
    if (openAnswers(scenario, done).length)
      setTimeout(() => assessAndSave(done.id), 0);
  }

  /** Audio clip and caption of a narration or scene block (PRD M07). */
  function audioOf(b: Block) {
    return b.data.audio
      ? { audio: b.data.audio, caption: b.data.audioCaption }
      : {};
  }

  /** Minutes left at this level, or null without a time limit (PRD S12). */
  function timeLeft(r: Run): number | null {
    const limit = levelSetting(scenario, r.level).timeLimit;
    if (!limit) return null;
    return Math.max(
      0,
      Math.ceil(limit - (Date.now() - Date.parse(r.startedAt)) / 60_000),
    );
  }

  /** The Coach support now; a change made by an adaptation rule is shown and logged (PRD AD02). */
  function supportOf(r: Run): HintMode {
    return supportNow(scenario, r).mode;
  }
  function logSupport() {
    const r = runRef.current!;
    const { mode, fired } = supportNow(scenario, r);
    const last = [...r.events].reverse().find((e) => e.kind === "adapt");
    const before =
      last?.kind === "adapt"
        ? last.support
        : levelSetting(scenario, r.level).supportRemoved ||
            r.mode === "retention"
          ? "none"
          : levelSetting(scenario, r.level).hints;
    if (mode === before) return;
    push({
      kind: "adapt",
      rule: fired.map((f) => f.when).join(", "),
      support: mode,
      at: now(),
    });
  }

  /** The AI Advisor recommends an option, sometimes wrongly (PRD A44). Not on "support removed" levels. */
  function adviseAt(b: Block) {
    const r = runRef.current!;
    if (
      !scenario.advisor ||
      levelSetting(scenario, r.level).supportRemoved ||
      r.mode === "retention"
    )
      return;
    if (r.events.some((e) => e.kind === "advice" && e.blockId === b.id)) return;
    const pick = advisorPick(scenario, b, r.advisorSeed ?? r.id);
    if (pick)
      push({
        kind: "advice",
        blockId: b.id,
        optionId: pick.optionId,
        label: pick.label,
        right: pick.right,
        at: now(),
      });
  }

  async function advanceFrom(id: string | null) {
    setBusy(true);
    // A choice may have set off a story event: play it before the story carries on.
    await fireEvents();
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
        push(
          {
            kind: "narration",
            blockId: b.id,
            text: b.data.text ?? "",
            video: b.data.video || undefined,
            ...audioOf(b),
            at: now(),
          },
          { currentBlockId: b.id },
        );
        await pace(b);
        cur = nextId(scenario, b.id);
        continue;
      }
      if (b.type === "agent") {
        commit({ ...runRef.current!, currentBlockId: b.id });
        const after = blockById(scenario, nextId(scenario, b.id));
        // No "do not ask" note when the author's intent asks the learner something (round 6 task 4).
        const line = agentBlockPrompt(b.data, after?.type);
        if (b.data.agentId)
          await voiceLine(b.data.agentId, {
            intent: line.intent,
            fallback: b.data.text,
            blockId: b.id,
            noQuestion: line.noQuestion,
          });
        cur = nextId(scenario, b.id);
        continue;
      }
      if (b.type === "condition") {
        cur = nextId(
          scenario,
          b.id,
          evaluateCondition(
            b,
            runRef.current!,
            scenario,
            runFactory(runRef.current!, scenario, useStore.getState().factoryVersions),
          ),
        );
        continue;
      }
      if (b.type === "scene") {
        await sleep(350);
        push(
          {
            kind: "narration",
            blockId: b.id,
            text: b.data.text ?? "",
            scene: b.data.title || t("New scene"),
            image: b.data.image,
            video: b.data.video || undefined,
            ...audioOf(b),
            at: now(),
          },
          { currentBlockId: b.id },
        );
        await pace(b);
        cur = nextId(scenario, b.id);
        continue;
      }
      if (b.type === "decision") {
        commit({ ...runRef.current!, currentBlockId: b.id });
        await fireEvents();
        // Time is up at this level (PRD S12): the run ends here.
        if (timeLeft(runRef.current!) === 0) {
          push({
            kind: "system",
            text: DIRECTOR_TAG + t("Time is up. The shift ends here."),
            at: now(),
          });
          finish(null);
          setBusy(false);
          return;
        }
        logSupport();
        adviseAt(b);
        setFreeText("");
        setFreeMsg(null);
        setPendingIntent(null);
        setBusy(false);
        return;
      }
      if (b.type === "question") {
        await sleep(400);
        if (b.data.agentId)
          push(
            {
              kind: "agent",
              blockId: b.id,
              agentId: b.data.agentId,
              text: b.data.text ?? "",
              ai: false,
              at: now(),
            },
            { currentBlockId: b.id },
          );
        else
          push(
            {
              kind: "narration",
              blockId: b.id,
              text: b.data.text ?? "",
              at: now(),
            },
            { currentBlockId: b.id },
          );
        say(b.data.agentId, b.data.text ?? "", b.data.emotion);
        if (b.data.agentId) setTalkTo(b.data.agentId);
        const saved = runRef.current?.draft;
        setDraft(saved?.blockId === b.id ? saved.text : "");
        await fireEvents();
        logSupport();
        setBusy(false);
        return;
      }
      if (b.type === "factory") {
        const r = runRef.current!;
        const f = runFactory(r, scenario, useStore.getState().factoryVersions);
        // No playable factory (not published, or turned off): the story carries on.
        if (!f) {
          cur = nextId(scenario, b.id);
          continue;
        }
        const here = currentZone(f, r);
        const allowed = b.data.zones?.length ? b.data.zones : null;
        const zoneId =
          b.data.startZone && f.zones.some((z) => z.id === b.data.startZone)
            ? b.data.startZone
            : allowed && !allowed.includes(here)
              ? (f.zones.find((z) => allowed.includes(z.id))?.id ?? here)
              : here;
        push(
          { kind: "factory_enter", zoneId, blockId: b.id, at: now() },
          { currentBlockId: b.id, factoryZone: zoneId },
        );
        setView("factory");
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
  const me =
    test || session.role !== "learner"
      ? `${session.name} (test)`
      : session.name;
  // A run this learner left half-way, which they can pick up again.
  const unfinished = run
    ? undefined
    : [...allRuns]
        .reverse()
        .find(
          (r) =>
            r.scenarioId === scenario.id &&
            r.learner === me &&
            r.status === "in_progress" &&
            r.events.length > 0,
        );

  function resume(r: Run) {
    runRef.current = r;
    setRun(r);
    const cur = blockById(scenario, r.currentBlockId);
    if (!cur) return advanceFrom(r.currentBlockId);
    if (cur.type === "question")
      setDraft(r.draft?.blockId === cur.id ? r.draft.text : "");
    if (cur.type === "factory") {
      // Already in the factory step: open it again; otherwise start it.
      if (r.events.some((e) => e.kind === "factory_enter" && e.blockId === cur.id))
        setView("factory");
      else advanceFrom(cur.id);
      return;
    }
    if (
      cur.type === "decision" ||
      cur.type === "question" ||
      cur.type === "end"
    ) {
      // Already waiting for the learner (or about to finish).
      if (
        cur.type === "question" &&
        !r.events.some((e) => "blockId" in e && e.blockId === cur.id)
      )
        advanceFrom(cur.id);
      if (cur.type === "end") advanceFrom(cur.id);
      return;
    }
    // Left while a line was playing: carry on from the next block.
    const played = r.events.some((e) => "blockId" in e && e.blockId === cur.id);
    if (played && isLong(cur)) {
      // They were reading a long block: let them finish it first.
      setBusy(true);
      waitContinue(
        (scenario.pacing ?? "learner") === "auto" ? 4000 : null,
      ).then(() => advanceFrom(nextId(scenario, cur.id)));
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
    // Level (PRD S12, AD01): chosen, or suggested by the profile and the pre-test just taken.
    let lv = retention ? topLevel : level;
    const sys: RunEvent[] = [];
    if (!retention && !levelPicked && pre && levels.length > 1) {
      const rec = startLevel(profile, pre.score, topLevel);
      if (rec.level > lv) {
        lv = rec.level;
        sys.push({
          kind: "system",
          text:
            DIRECTOR_TAG +
            t("Your knowledge check puts you at level {n}.", { n: lv }),
          at: now(),
        });
      }
    }
    if (retention || levelSetting(scenario, lv).supportRemoved)
      sys.push({
        kind: "system",
        text:
          DIRECTOR_TAG +
          t(
            "Support removed: no Coach and no Advisor this time. Show what you can do on your own.",
          ),
        at: now(),
      });
    const members = teamOn ? team.map((x) => x.trim()).filter(Boolean) : [];
    const order: RunEvent[] = pre?.order
      ? [{ kind: "test_order", phase: "pre", order: pre.order, at: now() }]
      : [];
    // Pin each character to the version this simulation was published with (PRD A16); play-tests use the current one.
    const agentVersions = Object.fromEntries(
      scenario.cast.map((c) => [
        c.agentId,
        (!test && scenario.agentVersions?.[c.agentId]) ||
          agents.find((a) => a.id === c.agentId)?.version ||
          1,
      ]),
    );
    commit({
      ...r,
      currentBlockId: null,
      lang,
      events: [...order, ...sys],
      agentVersions,
      ...(levels.length > 1 || retention ? { level: lv } : {}),
      // Seeded per run and stored, so a reload shows the same order (round 5, task 19).
      ...(shuffleOn(scenario)
        ? { optionOrder: optionOrders(scenario, r.id) }
        : {}),
      ...(retention ? { mode: "retention" as const } : {}),
      ...(members.length >= 2 ? { team: members } : {}),
      ...(pre ? { surveys: { pre } } : {}),
    });
    advanceFrom(r.currentBlockId);
  }

  function choose(b: Block, o: DecisionOption) {
    const r = runRef.current!;
    const applied = applyOption(scenario, r, o);
    const turn = teamTurn(r);
    push(
      {
        kind: "decision",
        blockId: b.id,
        optionId: o.id,
        label: o.label,
        effects: o.effects,
        safetyCritical: o.safetyCritical,
        ...(turn ? { by: turn } : {}),
        at: now(),
      },
      applied,
    );
    if (o.factorySet?.length)
      push({ kind: "factory_set", source: "option", ref: o.id, sets: o.factorySet, at: now() });
    // The option's feedback, shown now or only in the debrief, by level (round 5, task 18).
    const fb = playFeedback(scenario, r, o);
    if (fb)
      push({
        kind: "feedback_shown",
        blockId: b.id,
        optionId: o.id,
        text: fb,
        at: now(),
      });
    setDelta(kpiChange(r.kpis, applied.kpis));
    advanceFrom(nextId(scenario, b.id, o.id));
  }

  /** Team mode: members take turns making the call (PRD P16). */
  function teamTurn(r: Run): string | undefined {
    if (!r.team?.length) return undefined;
    return r.team[
      r.events.filter((e) => e.kind === "decision").length % r.team.length
    ];
  }

  /** Submit the written answer (after the learner confirmed). Chat messages never count as the answer. */
  async function answer(b: Block) {
    const text = draft.trim();
    if (!text) return;
    setConfirmAnswer(false);
    if (draftTimer.current) clearTimeout(draftTimer.current);
    setDraft("");
    push(
      { kind: "learner", blockId: b.id, text, to: b.data.agentId, at: now() },
      { draft: undefined },
    );
    setBusy(true);
    if (aiLive && b.data.agentId)
      await voiceLine(b.data.agentId, {
        learnerMessage: text,
        intent:
          "React to the learner's answer in one short sentence. Do not ask a question: the scene moves on straight after.",
        noQuestion: true,
      });
    advanceFrom(nextId(scenario, b.id));
  }

  /**
   * The learner talks to the team. The Director picks who answers and in what order, lets at most
   * one other character join in, and nudges the learner when the talk goes on too long (PRD A22, A41).
   */
  async function ask() {
    const text = input.trim();
    if (!text || !talkTo) return;
    setInput("");
    push({ kind: "learner", text, to: talkTo, at: now() });
    setBusy(true);
    const cast = castAgents();
    const order = planTurn(text, talkTo, cast, runRef.current!);
    let interjected = false;
    for (const [i, aid] of order.entries()) {
      const prev = i > 0 ? agentOf(order[i - 1])?.name : undefined;
      const reply = await voiceLine(aid, {
        learnerMessage: text,
        ...(prev
          ? {
              intent: `${prev} has just answered. Add only what you know that they did not say, in one or two sentences, or agree briefly.`,
            }
          : {}),
      });
      if (!interjected && reply) {
        const j = interjector(reply, aid, cast, order);
        if (j) {
          interjected = true;
          await voiceLine(j.id, {
            learnerMessage: text,
            intent: `${agentOf(aid)?.name ?? "A colleague"} just mentioned you. React in one short sentence from your own point of view.`,
            interjection: true,
          });
        }
      }
    }
    const r = runRef.current!;
    if (
      r.status === "in_progress" &&
      blockById(scenario, r.currentBlockId)?.type === "decision" &&
      needsNudge(r, r.currentBlockId)
    )
      push({
        kind: "system",
        text: DIRECTOR_TAG + t("The team is waiting for your decision."),
        at: now(),
      });
    await fireEvents();
    setBusy(false);
  }

  /** The Coach gives the next hint for this block (PRD P09). */
  function coach(b: Block) {
    const r = runRef.current!;
    const list = hintsFor(
      scenario,
      b,
      agents,
      learnerDocs(scenario, agents, knowledge).filter((d) =>
        docReleased(scenario, r, d.id),
      ),
      t,
    ).slice(0, hintCap(supportOf(r)));
    const n = hintsUsed(r, b.id);
    if (n >= list.length) return;
    push({
      kind: "hint",
      blockId: b.id,
      level: n + 1,
      text: list[n],
      at: now(),
    });
  }

  /** The learner says what they would do; it is matched to one of the options (PRD A25). */
  async function sayWhatYouDo(b: Block) {
    const text = freeText.trim();
    if (!text) return;
    setFreeBusy(true);
    setFreeMsg(null);
    const options = b.data.options ?? [];
    const res = await mapFreeText({
      lang,
      situation: b.data.text || b.data.title || "",
      text,
      options,
      redactNames: [session.name],
    });
    setFreeBusy(false);
    const o = options.find((x) => x.id === res.optionId);
    if (!o || res.confidence < NO_ACTION_BELOW) {
      push({
        kind: "intent",
        blockId: b.id,
        text,
        optionId: null,
        confidence: res.confidence,
        confirmed: false,
        at: now(),
      });
      setFreeMsg(
        t(
          "That doesn't match any of the options. Pick one, or say it another way.",
        ),
      );
      return;
    }
    if (res.confidence >= CONFIRM_BELOW) {
      push({
        kind: "intent",
        blockId: b.id,
        text,
        optionId: o.id,
        confidence: res.confidence,
        confirmed: true,
        at: now(),
      });
      setFreeText("");
      choose(b, o);
      return;
    }
    setPendingIntent({
      blockId: b.id,
      text,
      option: o,
      confidence: res.confidence,
    });
  }

  function confirmIntent(b: Block, yes: boolean) {
    const p = pendingIntent;
    if (!p) return;
    setPendingIntent(null);
    push({
      kind: "intent",
      blockId: b.id,
      text: p.text,
      optionId: p.option.id,
      confidence: p.confidence,
      confirmed: yes,
      at: now(),
    });
    if (yes) {
      setFreeText("");
      choose(b, p.option);
    } else setFreeMsg(t("Then pick an option, or say it another way."));
  }

  // ------------------------------------------------------------ levels (PRD S12, AD01)
  const levels = levelsOf(scenario);
  const topLevel = levels.at(-1)!.level;
  const suggested = startLevel(
    profile,
    bestPreTest(allRuns, scenario.id, me),
    topLevel,
  );
  const unlocked = Math.max(
    unlockedLevel(scenario, allRuns, me, passMark),
    suggested.level,
  );
  const level = (
    levelPicked ? levelState : Math.min(suggested.level, unlocked)
  ) as 1 | 2 | 3;
  const setLevel = (l: 1 | 2 | 3) => {
    setLevelState(l);
    setLevelPicked(true);
  };

  // ------------------------------------------------------------ pre-test
  if (!run && preTest) {
    return (
      <div className="h-full overflow-y-auto bg-bg px-4 py-6 sm:py-10">
        <PreTest
          items={items}
          seed={me}
          onDone={(pre) => start(pre)}
          onSkip={() => start()}
        />
      </div>
    );
  }

  // ------------------------------------------------------------ briefing
  if (!run) {
    const nDecisions = scenario.nodes.filter(
      (n) => n.type === "decision",
    ).length;
    const nQuestions = scenario.nodes.filter(
      (n) => n.type === "question",
    ).length;
    const startNow = () => (askPre ? setPreTest(true) : start());
    return (
      <div className="h-full overflow-y-auto bg-bg">
        {/* Hero: cover art fading into the page, title on top of it */}
        <div className="relative h-[300px] sm:h-[340px]">
          <Cover
            art={scenario.art}
            image={scenario.image}
            w={1800}
            className="absolute inset-0 h-full w-full"
          />
          <div className="absolute inset-0 bg-black/50" />
          <Link
            href="/app/library"
            className="absolute top-4 left-4 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3.5 py-1.5 text-[13px] text-white backdrop-blur-md transition hover:bg-black/55"
          >
            <ArrowLeft size={15} /> {t("library")}
          </Link>
          <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-4 pb-6 sm:px-8">
            <div className="flex flex-wrap gap-2">
              {[
                scenario.category,
                t("{n} min", { n: scenario.minutes }),
                t("Level {level}", {
                  level: levels.length > 1 ? level : scenario.level,
                }),
              ].map((x) => (
                <span
                  key={x}
                  className="rounded-full border border-white/20 bg-black/30 px-3 py-1 text-[12.5px] font-medium text-white backdrop-blur-md"
                >
                  {x}
                </span>
              ))}
              {(test || session.role !== "learner") && (
                <span className="rounded-full bg-amber-400/90 px-3 py-1 text-[12.5px] font-semibold text-black">
                  {t("Play-test")}
                </span>
              )}
            </div>
            <h1 className="mt-3 max-w-3xl text-[28px] leading-tight font-semibold tracking-tight text-ink sm:text-[40px]">
              {scenario.title}
            </h1>
          </div>
        </div>

        <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Right column first on small screens: start card and cast */}
          <aside className="relative z-10 space-y-5 lg:sticky lg:top-6 lg:order-2 lg:self-start">
            <div className="relative overflow-hidden rounded-3xl border border-line bg-surface p-5 shadow-lg">
              <span
                aria-hidden
                className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-brand/25 blur-3xl"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-ai/20 blur-3xl"
              />
              <div className="relative">
                <div className="text-[11.5px] font-semibold tracking-[0.08em] text-brand uppercase">
                  {t("Ready when you are")}
                </div>
                <div className="mt-3 grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-subtle/50 text-center">
                  {[
                    [
                      scenario.minutes,
                      t.n(scenario.minutes, "Minute", "Minutes"),
                    ],
                    [nDecisions, t.n(nDecisions, "Decision", "Decisions")],
                    [
                      nQuestions,
                      t.n(nQuestions, "Written answer", "Written answers"),
                    ],
                  ].map(([v, l]) => (
                    <div key={String(l)} className="px-2 py-2.5">
                      <div className="text-[20px] leading-none font-semibold tabular-nums">
                        {v}
                      </div>
                      <div className="mt-1 truncate text-[11.5px] text-muted">
                        {l}
                      </div>
                    </div>
                  ))}
                </div>
                {retention ? (
                  <div className="mt-4 rounded-2xl border border-ai/30 bg-ai-soft/60 p-3 text-[12.5px] text-ink-2">
                    <div className="font-semibold text-ai">
                      {t("Retention run")}
                    </div>
                    {t(
                      "A week or two after your last run: the same situation at the top level, without the Coach or the Advisor.",
                    )}
                  </div>
                ) : levels.length > 1 ? (
                  <div className="mt-4">
                    <div className="text-[12px] font-semibold text-ink-2">
                      {t("Level")}
                    </div>
                    <div
                      className="mt-1.5 grid grid-cols-3 gap-1.5"
                      role="radiogroup"
                      aria-label={t("Level")}
                    >
                      {levels.map((l) => {
                        const locked = l.level > unlocked;
                        return (
                          <button
                            key={l.level}
                            role="radio"
                            aria-checked={level === l.level}
                            disabled={locked}
                            onClick={() => setLevel(l.level)}
                            title={
                              locked
                                ? t("Pass level {n} to unlock this one.", {
                                    n: l.level - 1,
                                  })
                                : undefined
                            }
                            className={cn(
                              "flex flex-col items-center rounded-xl border px-2 py-2 text-[12px] transition",
                              level === l.level
                                ? "border-brand bg-brand-soft text-brand-strong"
                                : "border-line hover:bg-subtle",
                              locked && "cursor-not-allowed opacity-50",
                            )}
                          >
                            <span className="flex items-center gap-1 text-[14px] font-semibold">
                              {locked && <Lock size={12} />} {l.level}
                            </span>
                            <span className="text-muted">
                              {l.supportRemoved
                                ? t("No support")
                                : l.hints === "full"
                                  ? t("Full hints")
                                  : l.hints === "partial"
                                    ? t("Fewer hints")
                                    : t("No hints")}
                            </span>
                            {l.timeLimit ? (
                              <span className="text-muted">
                                {t("{n} min", { n: l.timeLimit })}
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[11.5px] text-muted">
                      {levelSupportLines(
                        levelSetting(scenario, level),
                        scenario,
                      )
                        .map((x) => t(x))
                        .join(" ")}
                    </p>
                    {suggested.level > 1 && !levelPicked && (
                      <p className="mt-1.5 text-[11.5px] text-muted">
                        {t("Suggested start: level {n}.", {
                          n: suggested.level,
                        })}{" "}
                        {t(suggested.why)}
                      </p>
                    )}
                  </div>
                ) : null}
                <div className="mt-3">
                  <label className="flex items-center gap-2 text-[12.5px] font-medium text-ink-2">
                    <input
                      type="checkbox"
                      checked={teamOn}
                      onChange={(e) => setTeamOn(e.target.checked)}
                    />
                    <Users size={14} />{" "}
                    {t("Play as a team (2-4 people at this screen)")}
                  </label>
                  {teamOn && (
                    <div className="mt-2 space-y-1.5">
                      {team.map((m, i) => (
                        <input
                          key={i}
                          value={m}
                          onChange={(e) =>
                            setTeam(
                              team.map((x, j) =>
                                j === i ? e.target.value : x,
                              ),
                            )
                          }
                          placeholder={t("Team member {n}", { n: i + 1 })}
                          aria-label={t("Team member {n}", { n: i + 1 })}
                          className="w-full rounded-lg border border-line px-2.5 py-1.5 text-[13px]"
                        />
                      ))}
                      {team.length < 4 && (
                        <button
                          className="text-[12px] text-brand hover:underline"
                          onClick={() => setTeam([...team, ""])}
                        >
                          + {t("Add a member")}
                        </button>
                      )}
                      <p className="text-[11.5px] text-muted">
                        {t(
                          "You take turns making the call at each decision; talk it over first. Results are saved under your account.",
                        )}
                      </p>
                    </div>
                  )}
                </div>
                <div className="mt-4 space-y-2">
                  {unfinished ? (
                    <>
                      <Button
                        variant="primary"
                        size="lg"
                        className="w-full justify-center rounded-2xl"
                        onClick={() => resume(unfinished)}
                      >
                        <RotateCcw size={16} /> {t("Resume where you left off")}
                      </Button>
                      <Button
                        size="lg"
                        className="w-full justify-center rounded-2xl"
                        onClick={startNow}
                        disabled={scenario.nodes.length < 2}
                      >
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
                      {t("startSimulation")}{" "}
                      <ArrowRight
                        size={17}
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    </Button>
                  )}
                </div>
                <p className="mt-3 flex items-start gap-1.5 text-[12px] leading-snug text-muted">
                  <Sparkles size={13} className="mt-0.5 shrink-0 text-ai" />
                  {aiMode !== "offline"
                    ? t(
                        "The characters are AI, not real people. Your decisions are scored by fixed rules; written answers are checked by AI and confirmed by your trainer.",
                      )
                    : t("AI is offline: characters use scripted lines.")}
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-line bg-surface p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[13px] font-semibold">
                  {t.n(
                    scenario.cast.length,
                    "You'll talk to {n} AI character",
                    "You'll talk to {n} AI characters",
                  )}
                </h2>
              </div>
              <p className="mt-0.5 text-[12px] text-muted">
                {t("Ask any of them for facts before you decide.")}
              </p>
              <ol className="relative mt-4 space-y-1">
                <span
                  aria-hidden
                  className="absolute top-5 bottom-5 left-[21px] w-px bg-line"
                />
                {scenario.cast.map((c) => {
                  const a = agentOf(c.agentId);
                  if (!a) return null;
                  return (
                    <li
                      key={c.agentId}
                      className="group relative flex items-center gap-3 rounded-2xl p-1.5 transition-colors hover:bg-subtle/70"
                    >
                      <span
                        className="relative z-10 rounded-full"
                        style={{
                          boxShadow: `0 0 0 3px var(--surface), 0 0 0 4.5px color-mix(in srgb, ${a.color} 55%, transparent)`,
                        }}
                      >
                        <Avatar agent={a} size={32} />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[13.5px] font-semibold">
                          {a.name}
                        </div>
                        <div className="truncate text-[12px] text-muted">
                          {a.title}
                        </div>
                        {c.roleInScenario && (
                          <div
                            className="mt-0.5 truncate text-[11.5px] font-medium"
                            style={{
                              color: `color-mix(in srgb, ${a.color} 70%, var(--ink))`,
                            }}
                          >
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
              <div className="text-[11.5px] font-semibold tracking-[0.08em] text-muted uppercase">
                {t("Briefing")}
              </div>
              <Markdown
                text={scenario.briefing || scenario.summary}
                className="mt-3 text-[15px] leading-relaxed text-ink-2"
              />
            </section>

            <section>
              <h2 className="text-[11.5px] font-semibold tracking-[0.08em] text-muted uppercase">
                {t("Starting position")}
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {KPI_KEYS.map((k) => {
                  const v = scenario.kpis[k];
                  const color = `var(--kpi-${k})`;
                  const C = 2 * Math.PI * 26;
                  return (
                    <div
                      key={k}
                      className="flex flex-col items-center rounded-3xl border border-line bg-surface px-3 py-4"
                    >
                      <div className="relative h-[72px] w-[72px]">
                        <svg
                          viewBox="0 0 64 64"
                          className="h-full w-full -rotate-90"
                        >
                          <circle
                            cx="32"
                            cy="32"
                            r="26"
                            fill="none"
                            stroke="var(--subtle)"
                            strokeWidth="6"
                          />
                          <circle
                            cx="32"
                            cy="32"
                            r="26"
                            fill="none"
                            stroke={color}
                            strokeWidth="6"
                            strokeLinecap="round"
                            strokeDasharray={`${(C * v) / 100} ${C}`}
                          />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-[18px] font-semibold tabular-nums">
                          {v}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-1.5 text-[13px] font-medium">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: color }}
                        />
                        {t(k)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section>
              <h2 className="text-[11.5px] font-semibold tracking-[0.08em] text-muted uppercase">
                {t("What will be assessed")}
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div className="rounded-3xl border border-line bg-surface p-5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <GitBranch size={17} />
                  </span>
                  <div className="mt-3 text-[14px] leading-snug text-ink-2">
                    <Bold
                      text={t(
                        "Your **decisions** ({n}) and how they move production, quality, safety and morale.",
                        { n: nDecisions },
                      )}
                    />
                  </div>
                  <div className="mt-2 flex items-start gap-1.5 text-[12px] text-warn">
                    <AlertTriangle size={13} className="mt-px shrink-0" />{" "}
                    {t(
                      "A choice that breaks a safety-critical rule caps the score at 45.",
                    )}
                  </div>
                </div>
                {nQuestions > 0 && (
                  <div className="rounded-3xl border border-line bg-surface p-5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ai-soft text-ai">
                      <PenLine size={17} />
                    </span>
                    <div className="mt-3 text-[14px] leading-snug text-ink-2">
                      <Bold
                        text={t(
                          "Your **written answers** ({n}), checked against what a strong answer contains.",
                          { n: nQuestions },
                        )}
                      />
                    </div>
                  </div>
                )}
                <div className="rounded-3xl border border-line bg-surface p-5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ok-soft text-ok">
                    <ShieldCheck size={17} />
                  </span>
                  <div className="mt-3 text-[14px] leading-snug font-semibold">
                    {t("Trainer review")}
                  </div>
                  <div className="mt-1 text-[13px] text-ink-2">
                    {t("A trainer reviews every result before it counts.")}
                  </div>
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
  // Documents released later in the story stay locked until the run reaches their block (round 5 task 10).
  const allDocs = learnerDocs(scenario, agents, knowledge);
  const docs = allDocs.filter((d) => docReleased(scenario, run, d.id));
  const lockedDocs = allDocs.filter((d) => !docs.includes(d));
  const docById = (id: string) => docs.find((d) => d.id === id);
  // The stored copy picks up the AI assessor's marks after the run ends.
  const stored = allRuns.find((r) => r.id === run.id) ?? run;
  const result = done ? scoreRun(scenario, stored) : null;
  const verdict = result?.verdict ?? null;
  const grading = stored.assessment?.aiStatus === "running";
  // After the end: reflection, then questionnaires (if any are due and not skipped), then the result.
  const prompts = (scenario.reflection ?? DEFAULT_REFLECTION).filter((p) =>
    p.trim(),
  );
  const reflectionDue = done && prompts.length > 0 && !stored.reflection;
  const due =
    done && !reflectionDue && research && !stored.surveys?.skipped
      ? postSurveysDue(scenario, stored, allRuns)
      : null;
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
    const events: RunEvent[] = patch.post?.order
      ? [
          ...stored.events,
          {
            kind: "test_order",
            phase: "post",
            order: patch.post.order,
            at: now(),
          },
        ]
      : stored.events;
    updateRun(run.id, { surveys, events });
    runRef.current = { ...run, surveys, events };
    setRun(runRef.current);
  };

  // The virtual factory (virtual factory §3.1): a tab next to the feed, and full width during a factory step.
  const plant =
    !done && scenario.factory?.enabled
      ? runFactory(run, scenario, factoryVersions)
      : undefined;
  const plantNow = plant ? runFactoryView(plant, scenario, run) : undefined;
  const zoneHere = plant ? currentZone(plant, run) : "";
  // Story events that happen on the plant raise an alarm there (virtual factory §3.5).
  const plantAlerts: PlanAlert[] = plant
    ? [...new Set(run.events.flatMap((e) => (e.kind === "event" ? [e.eventId] : [])))].flatMap((id) => {
        const ev = scenario.events?.find((x) => x.id === id);
        const tg = ev?.factoryTarget;
        if (!ev || !tg || (!tg.zoneId && !tg.assetId)) return [];
        const where = tg.assetId
          ? plant.assets.find((a) => a.id === tg.assetId)?.label
          : plant.zones.find((z) => z.id === tg.zoneId)?.name;
        return [{ id: ev.id, zoneId: tg.zoneId, assetId: tg.assetId, label: t("Alarm: {what}", { what: where ? `${ev.title} (${where})` : ev.title }) }];
      })
    : [];
  const factoryStep =
    plant && current?.type === "factory" ? current : undefined;
  const stepNow = factoryStep && plant ? stepSummary(plant, run.events, factoryStep.id) : null;
  const stepKind = factoryStep?.data.step ?? "walk";
  const isHunt = !!factoryStep && stepKind === "hunt";
  const visits = factoryStep ? stepVisits(run.events, factoryStep.id) : null;
  const hazards =
    isHunt && plant && plantNow
      ? huntHazards(plant, factoryStep!.data, run.level ?? 1, plantNow.ctx)
      : [];
  const huntMarks = isHunt
    ? currentMarks(run.events, factoryStep!.id).map((m, i) => ({ ...m, n: i + 1 }))
    : [];
  const huntMax = isHunt ? maxMarks(factoryStep!.data, hazards.length) : 0;
  const stepStartedAt = (() => {
    if (!factoryStep) return 0;
    const e = run.events.find(
      (x) => x.kind === "factory_enter" && x.blockId === factoryStep.id,
    );
    return e ? Date.parse(e.at) : Date.now();
  })();
  const walkGate =
    factoryStep && !isHunt && visits ? walkReady(factoryStep.data, visits) : null;
  const zoneName = (id: string) => plant?.zones.find((z) => z.id === id)?.name ?? id;
  const walkBlocked =
    walkGate && !walkGate.ok
      ? "inspections" in walkGate
        ? t.n(walkGate.inspections, "Look at {n} more thing first.", "Look at {n} more things first.")
        : t("Visit these zones first: {zones}.", {
            zones: walkGate.zones.map(zoneName).join(", "),
          })
      : undefined;
  function placeMark(x: number, y: number, zoneId?: string) {
    const b = factoryStep!;
    const zone = zoneId ?? (plant && zoneAt(plant, x, y)?.id) ?? zoneHere;
    const moving = huntMoving ? huntMarks.find((m) => m.id === huntSel) : undefined;
    if (moving) {
      const { hazardType, likelihood, severity } = moving;
      push({ kind: "factory_mark", blockId: b.id, markId: moving.id, x, y, zoneId: zone, hazardType, likelihood, severity, at: now() });
      setHuntMoving(false);
      return;
    }
    if (huntMarks.length >= huntMax) {
      setHuntMsg(t("You have used all {n} marks. Remove one to place another.", { n: huntMax }));
      return;
    }
    const markId = `mk-${nanoid(6)}`;
    push({ kind: "factory_mark", blockId: b.id, markId, x, y, zoneId: zone, at: now() });
    setHuntSel(markId);
    setHuntMsg(undefined);
  }
  function changeMark(id: string, patch: Partial<Pick<(typeof huntMarks)[number], "hazardType" | "likelihood" | "severity">>) {
    const m = huntMarks.find((x) => x.id === id);
    if (!m || !factoryStep) return;
    const { x, y, zoneId, hazardType, likelihood, severity } = m;
    push({ kind: "factory_mark", blockId: factoryStep.id, markId: m.id, x, y, zoneId, hazardType, likelihood, severity, ...patch, at: now() });
  }
  function removeMark(id: string) {
    if (!factoryStep) return;
    push({ kind: "factory_unmark", blockId: factoryStep.id, markId: id, at: now() });
    if (huntSel === id) setHuntSel(undefined);
    setHuntMoving(false);
    setHuntMsg(undefined);
  }
  const showFactory = !!plantNow && view === "factory";
  const plantCast = scenario.cast.map((c) => {
    const a = agentOf(c.agentId);
    return {
      id: c.agentId,
      name: a?.name ?? c.agentId,
      title: a?.title,
      color: a?.color ?? "#64748b",
    };
  });
  const openView = (v: PlayView) => {
    if (v === "factory" && view !== "factory" && plant)
      push({ kind: "factory_enter", zoneId: zoneHere, at: now() });
    setView(v);
  };
  const railLast = lastStoryEvent(run.events);
  const railSpeaker = stream
    ? agentOf(stream.agentId)?.name
    : railLast?.kind === "agent"
      ? agentOf(railLast.agentId)?.name
      : undefined;

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col bg-bg">
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 sm:gap-3 sm:px-4">
          <Link
            href="/app/library"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle"
            aria-label={t("Leave")}
          >
            <ArrowLeft size={17} />
          </Link>
          <span className="truncate text-[14px] font-semibold">
            {scenario.title}
          </span>
          {(test || session.role !== "learner") && (
            <Badge tone="warn">{t("Play-test")}</Badge>
          )}
          {run.level && (
            <Badge tone="brand">
              {t("Level {level}", { level: run.level })}
            </Badge>
          )}
          {run.mode === "retention" && (
            <Badge tone="ai">{t("Retention run")}</Badge>
          )}
          <span className="ml-auto" />
          {!done && timeLeft(run) != null && (
            <span
              className={cn(
                "flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium",
                (timeLeft(run) ?? 9) <= 2
                  ? "bg-danger-soft text-danger"
                  : "bg-subtle text-ink-2",
              )}
            >
              <Timer size={13} /> {t("{n} min left", { n: timeLeft(run)! })}
            </span>
          )}
          <button
            onClick={() => setHelpOpen(true)}
            className="flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] text-ink-2 hover:bg-subtle"
            aria-label={t("Help")}
          >
            <CircleHelp size={16} />{" "}
            <span className="hidden sm:inline">{t("Help")}</span>
          </button>
          <div
            role="group"
            aria-label={t("Text size")}
            className="flex h-8 items-center rounded-lg border border-line"
          >
            <button
              onClick={() => setTextStep(textStep - 1)}
              disabled={textStep === 0}
              title={t("Smaller text")}
              className="h-full rounded-l-lg px-2 text-[12px] font-semibold text-ink-2 hover:bg-subtle disabled:opacity-40"
            >
              <span aria-hidden>A−</span>
              <span className="sr-only">{t("Smaller text")}</span>
            </button>
            <button
              onClick={() => setTextStep(textStep + 1)}
              disabled={textStep === TEXT_SIZES.length - 1}
              title={t("Larger text")}
              className="h-full rounded-r-lg border-l border-line px-2 text-[15px] font-semibold text-ink-2 hover:bg-subtle disabled:opacity-40"
            >
              <span aria-hidden>A+</span>
              <span className="sr-only">{t("Larger text")}</span>
            </button>
          </div>
          {!done && (
            <CaseDocsButton
              docs={docs}
              locked={lockedDocs}
              onOpen={openDocument}
            />
          )}
          <span className="hidden shrink-0 text-[12px] text-muted xl:inline">
            {t.n(
              run.events.filter((e) => e.kind === "decision").length,
              "{n} decision made",
              "{n} decisions made",
            )}
          </span>
          {panelOpen && (
            <button
              onClick={() => setPanelOpen(false)}
              aria-label={t("Hide plant status")}
              title={t("Hide plant status")}
              className="hidden h-8 w-8 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle lg:flex"
            >
              <PanelRightClose size={17} />
            </button>
          )}
        </div>

        {/* Phones, tablets and a folded side panel: a slim KPI strip at the top. */}
        <div
          className={cn(
            "flex shrink-0 items-center gap-3 border-b border-line bg-surface px-3 py-2",
            panelOpen && "lg:hidden",
          )}
        >
        <div className="mx-auto grid w-full max-w-3xl flex-1 grid-cols-4 gap-3">
          {KPI_KEYS.map((k) => (
            <div key={k} className="min-w-0">
              <div className="flex items-baseline justify-between gap-1 text-[11px]">
                <span className="truncate text-ink-2">{t(k)}</span>
                <span className="font-mono font-semibold">
                  {run.kpis[k]}
                  {delta?.[k] ? (
                    <span className={delta[k]! > 0 ? "text-ok" : "text-danger"}>
                      {" "}
                      {delta[k]! > 0 ? "+" : ""}
                      {delta[k]}
                    </span>
                  ) : null}
                </span>
              </div>
              <Progress
                value={run.kpis[k]}
                color={KPI_COLOR[k]}
                className="mt-1 h-1"
              />
            </div>
          ))}
        </div>
          <button
            onClick={() => setPanelOpen(true)}
            aria-label={t("Show plant status")}
            title={t("Show plant status")}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle lg:flex"
          >
            <PanelRightOpen size={17} />
          </button>
        </div>
        {plant && (
          <PlayTabs
            view={showFactory ? "factory" : "story"}
            onChange={openView}
            stepOpen={!!factoryStep}
            t={t}
          />
        )}
        {showFactory && plantNow && (
          <div
            id="play-panel-factory"
            role="tabpanel"
            aria-labelledby="play-tab-factory"
            className="flex min-h-0 flex-1"
          >
            {factoryStep && (
              <StoryRail
                last={railLast}
                speaker={railSpeaker}
                live={stream?.text}
                onBack={() => setView("story")}
                t={t}
              />
            )}
            <div className="flex min-w-0 flex-1 flex-col">
              {factoryStep && stepNow && (
                <FactoryStepBar
                  step={stepKind}
                  title={factoryStep.data.title}
                  task={factoryStep.data.text}
                  status={
                    isHunt ? (
                      <HuntStatus
                        key={factoryStep.id}
                        startedAt={stepStartedAt}
                        level={run.level ?? 1}
                        limitMin={factoryStep.data.timeLimitMin?.[run.level ?? 1]}
                        marks={huntMarks.length}
                        max={huntMax}
                        remainingHere={
                          (run.level ?? 1) === 1 ? remainingInZone(huntMarks, hazards, zoneHere) : 0
                        }
                        found={(run.level ?? 1) === 2 ? foundSoFar(huntMarks, hazards) : 0}
                        onTimeUp={() => finishHunt(factoryStep, undefined, true)}
                        t={t}
                      />
                    ) : (
                      <>
                        {t.n(stepNow.zones.length, "{n} zone visited", "{n} zones visited")} ·{" "}
                        {t.n(stepNow.inspected.length, "{n} thing looked at", "{n} things looked at")}
                        {factoryStep.data.timeBudgetSec ? (
                          <span
                            className={cn(
                              stepNow.seconds > factoryStep.data.timeBudgetSec && "font-semibold text-danger",
                            )}
                          >
                            {" · "}
                            {t("Walking time: {s} of {max} s", {
                              s: stepNow.seconds,
                              max: factoryStep.data.timeBudgetSec,
                            })}
                          </span>
                        ) : null}
                      </>
                    )
                  }
                  blocked={walkBlocked}
                  busy={busy}
                  onDone={() =>
                    isHunt
                      ? factoryStep.data.askControl
                        ? setControlFor(factoryStep)
                        : finishHunt(factoryStep)
                      : finishFactoryStep(factoryStep)
                  }
                  t={t}
                />
              )}
              <FactoryViewer
                factory={plantNow.factory}
                people={plantNow.people}
                cast={plantCast}
                zoneId={zoneHere}
                onMove={(z, seconds) =>
                  push(
                    {
                      kind: "factory_move",
                      from: zoneHere,
                      to: z.id,
                      seconds,
                      at: now(),
                    },
                    { factoryZone: z.id },
                  )
                }
                onInspect={(tg) => {
                  if (tg.kind === "asset")
                    push({
                      kind: "factory_inspect",
                      assetId: tg.id,
                      zoneId: zoneHere,
                      at: now(),
                    });
                }}
                onAsk={(agentId) => {
                  setTalkTo(agentId);
                  setTimeout(
                    () =>
                      document
                        .querySelector<HTMLElement>(
                          "[data-factory-chat] textarea, [data-factory-chat] input[type=text]",
                        )
                        ?.focus(),
                    0,
                  );
                }}
                knowledge={allDocs}
                docAccess={playDocAccess(scenario, run)}
                onOpenDoc={openDocument}
                allowedZones={factoryStep?.data.zones}
                alerts={plantAlerts}
                hunt={
                  isHunt
                    ? {
                        marks: huntMarks.map((m) => ({
                          id: m.id,
                          x: m.x,
                          y: m.y,
                          n: m.n,
                          tone: m.id === huntSel ? "selected" : "mark",
                          label: m.hazardType
                            ? t("Mark {n}: {kind}", { n: m.n, kind: t(HAZARD_LABEL[m.hazardType]) })
                            : t("Mark {n}", { n: m.n }),
                        })),
                        onPlace: (x, y) => placeMark(x, y),
                        onMarkAsset: (id) => {
                          const a = plant?.assets.find((x) => x.id === id);
                          if (!a) return;
                          const fp = assetFootprint(a);
                          placeMark(
                            Math.round((a.x + fp.w / 2) * 10) / 10,
                            Math.round((a.y + fp.h / 2) * 10) / 10,
                            a.zoneId,
                          );
                        },
                        onPickMark: (id) => {
                          setHuntSel(id);
                          setHuntMoving(false);
                        },
                      }
                    : undefined
                }
                side={
                  isHunt ? (
                    <HuntPanel
                      marks={huntMarks}
                      max={huntMax}
                      selected={huntSel}
                      moving={huntMoving}
                      askRisk={factoryStep?.data.askRisk}
                      onSelect={(id) => {
                        setHuntSel(id);
                        setHuntMoving(false);
                      }}
                      onChange={changeMark}
                      onMove={(id) => setHuntMoving(!!id)}
                      onRemove={removeMark}
                      message={huntMsg}
                      t={t}
                    />
                  ) : undefined
                }
                className="min-h-0 flex-1 p-3"
              />
              <div
                data-factory-chat
                className="shrink-0 border-t border-line bg-surface px-3 py-3"
              >
                <ChatBox
                  cast={scenario.cast.map((c) => ({
                    id: c.agentId,
                    name: agentOf(c.agentId)?.name ?? c.agentId,
                  }))}
                  talkTo={talkTo}
                  setTalkTo={setTalkTo}
                  input={input}
                  setInput={setInput}
                  onSend={() => {
                    if (!busy) ask();
                  }}
                  speech={speech}
                  placeholder={t("typeMessage")}
                  names={[session.name]}
                />
              </div>
            </div>
          </div>
        )}
        <div
          id="play-panel-story"
          ref={feedRef}
          onScroll={onFeedScroll}
          onWheel={learnerScrolled}
          onTouchMove={learnerScrolled}
          onKeyDown={learnerScrolled}
          className={cn(
            "relative min-h-0 flex-1 overflow-y-auto",
            showFactory && "hidden",
          )}
          tabIndex={0}
          role="region"
          aria-label={t("Scene")}
          data-feed
          style={{ fontSize: TEXT_SIZES[textStep] }}
        >
          {voice && speaking && agentOf(speaking.agentId) && (
            <div className="pointer-events-none sticky top-3 z-20 mx-auto max-w-2xl px-4 sm:px-6 2xl:max-w-3xl">
              <TalkingPortrait
                agent={agentOf(speaking.agentId)!}
                speaking={speaking}
                className="animate-rise"
              />
            </div>
          )}
          <div className="mx-auto max-w-[calc(min(72ch,680px)+3rem)] space-y-5 px-4 py-5 sm:px-6 sm:py-8">
            {run.events.map((e, i) => (
              <EventView
                key={i}
                e={e}
                agentOf={agentOf}
                t={t}
                flag={run.flags?.find((f) => f.event === i)}
                onFlag={
                  e.kind === "agent" && e.ai
                    ? (reason, note) => flagLine(i, e.agentId, reason, note)
                    : undefined
                }
                canOpen={(id) => !!docById(id)}
                castOf={(id) => scenario.cast.find((c) => c.agentId === id)}
                advisor={scenario.advisor?.name}
                onOpenDoc={(id) => {
                  const d = docById(id);
                  if (d) openDocument(d);
                }}
              />
            ))}
            {stream && (
              <div className="flex items-start gap-3" aria-live="polite">
                <Avatar agent={agentOf(stream.agentId)} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="text-[0.8125em] font-semibold text-ink">
                    {agentOf(stream.agentId)?.name}
                  </div>
                  <div
                    className="mt-1 inline-block rounded-2xl rounded-tl-md border border-l-4 border-line bg-surface px-4 py-2.5 leading-[1.6] text-ink"
                    style={{ borderLeftColor: agentOf(stream.agentId)?.color }}
                  >
                    {stream.text}
                    <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-ai/60" />
                  </div>
                </div>
              </div>
            )}
            {typing && (
              <div className="animate-rise flex items-center gap-3">
                <Avatar agent={agentOf(typing)} size={34} />
                <div className="rounded-2xl rounded-tl-md border border-line bg-surface px-4 py-3 text-muted">
                  <Typing />
                </div>
              </div>
            )}
            {factoryStep && !showFactory && (
              <FactoryWaitingCard onOpen={() => openView("factory")} t={t} />
            )}
            {!done && waiting?.type === "decision" && (
              <section
                aria-label={t("Your decision")}
                className="animate-rise rounded-2xl border border-line-strong/70 bg-surface p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[0.75em] font-semibold tracking-wide text-brand-strong uppercase">
                    {t("Your decision")}
                  </span>
                  <span className="ml-auto" />
                  {scenario.hintsAllowed !== false && (
                    <CoachBar
                      used={hintsUsed(run, waiting.id)}
                      max={Math.min(
                        hintsFor(scenario, waiting, agents, docs, t).length,
                        hintCap(supportOf(run)),
                      )}
                      onHint={() => coach(waiting)}
                    />
                  )}
                </div>
                {teamTurn(run) && (
                  <div className="mt-1.5 flex items-center gap-1.5 text-[0.8125em] font-medium text-brand-strong">
                    <Users size={14} />{" "}
                    {t("{name} makes this call. Talk it over first.", {
                      name: teamTurn(run)!,
                    })}
                  </div>
                )}
                <Markdown
                  text={
                    waiting.data.text ||
                    waiting.data.title ||
                    t("What do you do?")
                  }
                  className="mt-1.5 leading-[1.5] font-semibold text-ink"
                />
                <div className="mt-3 space-y-2">
                  {isHotspot(waiting.data.image, waiting.data.options) ? (
                    <HotspotPicker
                      image={waiting.data.image!}
                      options={waiting.data.options!}
                      onChoose={(o) => choose(waiting, o)}
                      disabled={busy}
                    />
                  ) : (
                    orderedOptions(waiting, run).map((o, i) => (
                      <button
                        key={o.id}
                        onClick={() => choose(waiting, o)}
                        className="group flex w-full items-start gap-3 rounded-xl border border-line bg-surface p-3.5 text-left transition hover:border-brand hover:shadow-sm"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-subtle text-[12px] font-semibold text-ink group-hover:bg-brand group-hover:text-white">
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span className="text-[0.9375em] leading-[1.5] text-ink">
                          {o.label}
                        </span>
                      </button>
                    ))
                  )}
                </div>
                {!isHotspot(waiting.data.image, waiting.data.options) &&
                  (waiting.data.options ?? []).length > 1 && (
                    <div className="mt-3">
                      {pendingIntent?.blockId === waiting.id ? (
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-line-strong/70 p-2.5 text-[0.875em]">
                          <span className="text-ink">
                            {t("Did you mean: “{label}”?", {
                              label: pendingIntent.option.label,
                            })}
                          </span>
                          <span className="ml-auto flex gap-1.5">
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => confirmIntent(waiting, true)}
                            >
                              {t("Yes, do that")}
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => confirmIntent(waiting, false)}
                            >
                              {t("No")}
                            </Button>
                          </span>
                        </div>
                      ) : ownOpen ? (
                        <div className="rounded-xl border border-dashed border-line-strong/70 p-2.5">
                          <label
                            htmlFor="free-text"
                            className="text-[0.8125em] text-ink-2"
                          >
                            {t("Or say in your own words what you would do:")}
                          </label>
                          <div className="mt-1 flex gap-2">
                            <input
                              id="free-text"
                              autoFocus
                              value={freeText}
                              onChange={(e) => setFreeText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") sayWhatYouDo(waiting);
                              }}
                              placeholder={t(
                                "e.g. stop the line and call the supplier",
                              )}
                              className="min-w-0 flex-1 rounded-lg border border-line-strong/70 px-2.5 py-1.5 text-[0.9375em] focus:border-brand focus:outline-none"
                            />
                            <Button
                              size="sm"
                              disabled={!freeText.trim() || freeBusy}
                              onClick={() => sayWhatYouDo(waiting)}
                              aria-label={t("Send my decision")}
                            >
                              {freeBusy ? <Typing /> : <ArrowRight size={14} />}
                            </Button>
                          </div>
                          <PiiWarning text={freeText} names={[session.name]} />
                          {freeMsg && (
                            <p className="mt-1.5 text-[12px] text-warn">
                              {freeMsg}
                            </p>
                          )}
                        </div>
                      ) : (
                        <button
                          onClick={() => setOwnOpen(true)}
                          className="inline-flex items-center gap-1.5 text-[0.875em] font-medium text-brand-strong underline-offset-2 hover:underline"
                        >
                          <PenLine size={14} /> {t("Type my own answer")}
                        </button>
                      )}
                    </div>
                  )}
              </section>
            )}

            {!done && waiting?.type === "question" && (
              <section className="animate-rise rounded-2xl border border-line-strong/70 bg-surface p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="answer-box"
                    className="font-semibold text-ink"
                  >
                    {agentOf(waiting.data.agentId)
                      ? t("Your answer to {name}", {
                          name: agentOf(waiting.data.agentId)!.name,
                        })
                      : t("Your answer")}
                  </label>
                  <span className="ml-auto" />
                  {scenario.hintsAllowed !== false && (
                    <CoachBar
                      used={hintsUsed(run, waiting.id)}
                      max={Math.min(
                        hintsFor(scenario, waiting, agents, docs, t).length,
                        hintCap(supportOf(run)),
                      )}
                      onHint={() => coach(waiting)}
                    />
                  )}
                </div>
                <p className="mt-0.5 text-[0.8125em] text-ink-2">
                  {t(
                    "Only what you submit here is marked. Your draft is saved as you type.",
                  )}
                </p>
                <textarea
                  id="answer-box"
                  value={draft}
                  onChange={(e) => editDraft(waiting.id, e.target.value)}
                  rows={3}
                  placeholder={t("Write your answer in your own words…")}
                  className="mt-2 w-full resize-y rounded-xl border border-line-strong/70 px-3 py-2.5 text-[1em] leading-[1.6] focus:border-brand focus:outline-none"
                />
                <PiiWarning text={draft} names={[session.name]} />
                <div className="mt-2 flex items-center gap-2">
                  <Button
                    variant="primary"
                    disabled={!draft.trim()}
                    onClick={() => setConfirmAnswer(true)}
                  >
                    <CheckCircle2 size={15} /> {t("Submit answer")}
                  </Button>
                  <span className="text-[12px] text-ink-2">
                    {t.n(wordCount(draft), "{n} word", "{n} words")}
                  </span>
                </div>
              </section>
            )}

            {!done && !waiting && canContinue && (
              <div className="flex justify-center py-1">
                <Button
                  variant="primary"
                  onClick={() => continueRef.current?.()}
                  autoFocus
                >
                  {t("continue")} <ArrowRight size={15} />
                </Button>
              </div>
            )}

            {!done && !waiting && !canContinue && !stream && !typing && (
              <div className="flex items-center justify-center gap-2 py-2 text-[13px] text-ink-2">
                <Typing /> {t("The scene is playing…")}
              </div>
            )}
            {reflectionDue && (
              <div className="animate-rise">
                <ReflectionStep prompts={prompts} onDone={saveReflection} />
              </div>
            )}
            {done && surveysDue && due && (
              <div className="animate-rise">
                <PostSurveys
                  due={due}
                  items={items}
                  seed={`${me}:${run.id}`}
                  onDone={saveSurveys}
                  onSkip={(p) => saveSurveys({ ...p, skipped: true })}
                />
              </div>
            )}
            {done && !reflectionDue && !surveysDue && (
              <div
                className="animate-rise rounded-2xl border border-line bg-surface p-6 text-center"
                aria-live="polite"
              >
                <div className="text-[12px] font-semibold uppercase tracking-wide text-muted">
                  {t("Simulation complete")}
                </div>
                {answersPending ? (
                  grading ? (
                    <p className="mt-4 flex items-center justify-center gap-1.5 text-[14px] text-ai">
                      <Typing /> {t("Checking your written answers…")}
                    </p>
                  ) : (
                    <p className="mx-auto mt-4 max-w-sm text-[14px] text-ink-2">
                      {t(
                        "Your written answers are waiting for your trainer. Your score appears once they're marked.",
                      )}
                    </p>
                  )
                ) : (
                  <>
                    <div className="mt-2 font-mono text-[44px] font-semibold">
                      {result?.score ?? stored.score}
                    </div>
                    <div
                      className={cn(
                        "font-medium",
                        `text-${gradeTone(verdict)}`,
                      )}
                    >
                      {verdict && t(verdict)}
                    </div>
                  </>
                )}
                {run.safetyGate && (
                  <p className="mx-auto mt-2 flex max-w-sm items-center justify-center gap-1.5 text-[13px] text-danger">
                    <AlertTriangle size={14} />{" "}
                    {t(
                      "A safety-critical rule was broken. Score capped at 45.",
                    )}
                  </p>
                )}
                <p className="mt-1 text-[12px] text-muted">
                  {t("Your trainer will confirm this score.")}
                </p>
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
          {unseen && (
            <div className="pointer-events-none sticky bottom-3 z-20 flex justify-center">
              <button
                onClick={toLatest}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-[13px] font-medium text-white shadow-lg"
              >
                {t("New message")} <ChevronDown size={15} />
              </button>
            </div>
          )}
        </div>

        {!done &&
          !showFactory &&
          (waiting?.type === "decision" || waiting?.type === "question") && (
            <div className="shrink-0 border-t border-line bg-surface">
              <div className="mx-auto max-w-[calc(min(72ch,680px)+3rem)] px-3 py-3 sm:px-6">
                <ChatBox
                  cast={scenario.cast.map((c) => ({
                    id: c.agentId,
                    name: agentOf(c.agentId)?.name ?? c.agentId,
                  }))}
                  talkTo={talkTo}
                  setTalkTo={setTalkTo}
                  input={input}
                  setInput={setInput}
                  onSend={ask}
                  speech={speech}
                  placeholder={t("typeMessage")}
                  names={[session.name]}
                />
              </div>
            </div>
          )}
      </div>

      <DocViewer doc={openDoc} onClose={() => setOpenDoc(null)} />
      <Modal
        open={!!controlFor}
        title={t("One more question")}
        onClose={() => setControlFor(null)}
        footer={
          <>
            <Button onClick={() => setControlFor(null)}>{t("Back to the factory")}</Button>
            <Button
              variant="primary"
              disabled={!controlText.trim()}
              onClick={() => controlFor && finishHunt(controlFor, controlText)}
            >
              {t("Submit answer")}
            </Button>
          </>
        }
      >
        <label htmlFor="hunt-control" className="block text-[14px] font-medium text-ink">
          {controlFor?.data.controlQuestion?.trim() || t(CONTROL_QUESTION)}
        </label>
        <textarea
          id="hunt-control"
          rows={5}
          value={controlText}
          onChange={(e) => setControlText(e.target.value)}
          className="mt-2 w-full rounded-xl border border-line-strong/70 bg-surface px-3 py-2 text-[14px]"
        />
      </Modal>
      <HelpPanel open={helpOpen} onClose={() => setHelpOpen(false)} />
      <Modal
        open={confirmAnswer && waiting?.type === "question"}
        title={t("Submit this as your answer?")}
        onClose={() => setConfirmAnswer(false)}
        footer={
          <>
            <Button onClick={() => setConfirmAnswer(false)}>
              {t("Keep editing")}
            </Button>
            <Button
              variant="primary"
              onClick={() => waiting?.type === "question" && answer(waiting)}
            >
              {t("Submit answer")}
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-ink-2">
          {t("You can't change it afterwards.")}
        </p>
        <blockquote className="mt-3 max-h-48 overflow-y-auto rounded-xl border border-line bg-subtle/50 px-3 py-2 text-[13.5px] whitespace-pre-wrap">
          {draft}
        </blockquote>
      </Modal>

      <aside
        className={cn(
          "hidden w-[300px] shrink-0 flex-col gap-6 overflow-y-auto border-l border-line bg-surface p-5",
          panelOpen && "lg:flex",
        )}
      >
        <section>
          <h3 className="text-[12px] font-semibold uppercase tracking-wide text-muted">
            {t("Plant status")}
          </h3>
          <div className="mt-3 space-y-3.5">
            {KPI_KEYS.map((k) => (
              <KpiMeter
                key={k}
                kpi={k}
                label={t(k)}
                value={run.kpis[k]}
                delta={delta?.[k]}
              />
            ))}
          </div>
        </section>
        {panelNow(scenario, run) && (
          <section>
            <h3 className="text-[12px] font-semibold uppercase tracking-wide text-muted">
              {panelNow(scenario, run)!.title}
            </h3>
            <div className="mt-2">
              <DataChart panel={panelNow(scenario, run)!} height={130} />
            </div>
          </section>
        )}
        <section>
          <h3 className="text-[12px] font-semibold uppercase tracking-wide text-muted">
            {t("In the room")}
          </h3>
          <div className="mt-3 space-y-1">
            {scenario.cast.map((c) => {
              const a = agentOf(c.agentId);
              if (!a) return null;
              return (
                <button
                  key={c.agentId}
                  onClick={() => setTalkTo(c.agentId)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl p-2 text-left",
                    talkTo === c.agentId ? "bg-subtle" : "hover:bg-subtle/60",
                  )}
                >
                  <span className="relative">
                    <Avatar agent={a} size={40} />
                    <span
                      className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-surface"
                      style={{
                        background:
                          moodOf(scenario, run ?? {}, c.agentId) < 35
                            ? "#059669"
                            : moodOf(scenario, run ?? {}, c.agentId) < 70
                              ? "#d97706"
                              : "#dc2626",
                      }}
                      title={t("Stress {n}/100", {
                        n: moodOf(scenario, run ?? {}, c.agentId),
                      })}
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-medium">
                      {a.name}
                    </span>
                    <span className="block truncate text-[12px] text-muted">
                      {a.title}
                    </span>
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
            className={cn(
              "flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-[13px]",
              voice
                ? "border-brand bg-brand-soft text-brand-strong"
                : "border-line text-ink-2",
            )}
          >
            {voice ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {voice ? t("Reading lines aloud") : t("Read lines aloud")}
          </button>
          <div className="flex items-center gap-2 px-1 text-[12px] text-muted">
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                aiMode === "offline" ? "bg-warn" : "bg-ok",
              )}
            />
            {aiMode === "offline"
              ? t("Scripted mode")
              : t("AI characters live")}
          </div>
        </section>
      </aside>
    </div>
  );
}

function ChatBox({
  cast,
  talkTo,
  setTalkTo,
  input,
  setInput,
  onSend,
  speech,
  placeholder,
  names,
}: {
  cast: { id: string; name: string }[];
  talkTo: string;
  setTalkTo: (id: string) => void;
  input: string;
  setInput: (v: string) => void;
  onSend: () => void;
  speech: ReturnType<typeof useSpeechInput>;
  placeholder: string;
  names: string[];
}) {
  const t = useT();
  const box = useRef<HTMLTextAreaElement>(null);
  // One row; grows only while the learner types a longer message.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "";
    el.style.overflowY = "hidden";
    if (!input) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
    if (el.scrollHeight > 160) el.style.overflowY = "auto";
  }, [input]);
  return (
    <div>
      <div className="flex items-end gap-2">
        <label className="flex h-11 shrink-0 items-center gap-1 rounded-xl border border-line bg-surface pl-2.5 text-[13px] text-ink-2">
          <span aria-hidden>{t("To:")}</span>
          <select
            id="talk-to"
            aria-label={t("Talk to")}
            value={talkTo}
            onChange={(e) => setTalkTo(e.target.value)}
            className="h-full max-w-[9rem] rounded-r-xl bg-transparent pr-1.5 font-medium text-ink focus:outline-none"
          >
            {cast.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <textarea
          ref={box}
          aria-label={t("Message to {name}", {
            name: cast.find((c) => c.id === talkTo)?.name ?? t("character"),
          })}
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
          className="block h-11 min-w-0 flex-1 resize-none overflow-hidden rounded-xl border border-line-strong/70 px-3 py-2.5 text-[15px] leading-[1.4] focus:border-brand focus:outline-none"
        />
        {speech.supported && (
          <button
            onClick={speech.listening ? speech.stop : speech.start}
            aria-label={speech.listening ? t("Stop listening") : t("Speak")}
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
              speech.listening
                ? "border-danger bg-danger-soft text-danger"
                : "border-line text-ink-2 hover:bg-subtle",
            )}
          >
            {speech.listening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
        )}
        <Button
          variant="primary"
          className="h-11 shrink-0"
          disabled={!input.trim()}
          onClick={onSend}
          aria-label={t("Send message")}
        >
          <Send size={15} />
        </Button>
      </div>
      <PiiWarning text={input} names={names} />
    </div>
  );
}

/** Warns while the learner types something that looks like personal data (PRD G05). */
function PiiWarning({ text, names }: { text: string; names: string[] }) {
  const t = useT();
  if (!text.trim() || !looksPersonal(text, names).length) return null;
  return (
    <p
      className="mt-1.5 flex items-start gap-1.5 text-[12px] text-warn"
      role="status"
    >
      <AlertTriangle size={13} className="mt-px shrink-0" />
      {t(
        "This looks like personal data. Leave out real names, contact details and ID numbers: they are removed before AI processing.",
      )}
    </p>
  );
}

/** Ask the Coach for a hint (PRD P09). Every hint used is recorded. */
function CoachBar({
  used,
  max,
  onHint,
}: {
  used: number;
  max: number;
  onHint: () => void;
}) {
  const t = useT();
  if (!max) return null;
  return (
    <div className="flex items-center justify-end gap-2 text-[12px] text-ink-2">
      {used > 0 && (
        <span>{t("Hints used: {n} of {max}", { n: used, max })}</span>
      )}
      <button
        onClick={onHint}
        disabled={used >= max}
        className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 font-medium text-ink-2 transition hover:border-amber-400 hover:text-ink disabled:opacity-50"
      >
        <Lightbulb size={13} className="text-amber-500" />{" "}
        {used >= max ? t("No more hints") : t("Ask the Coach")}
      </button>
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
  castOf,
  advisor,
}: {
  castOf: (agentId: string) => Scenario["cast"][number] | undefined;
  advisor?: string;
  e: RunEvent;
  agentOf: (
    id?: string,
  ) => ReturnType<typeof useStore.getState>["agents"][number] | undefined;
  t: T;
  flag?: RunFlag;
  onFlag?: (reason: FlagReason, note?: string) => void;
  canOpen: (docId: string) => boolean;
  onOpenDoc: (docId: string) => void;
}) {
  if (
    e.kind === "reveal" ||
    e.kind === "test_order" ||
    e.kind === "factory_enter" ||
    e.kind === "factory_move" ||
    e.kind === "factory_inspect" ||
    e.kind === "factory_mark" ||
    e.kind === "factory_unmark" ||
    e.kind === "factory_set"
  )
    return null;
  if (e.kind === "factory_step_done") return <FactorySummaryCard e={e} t={t} />;
  if (e.kind === "factory_hunt_done") return <HuntResultCard result={e.result} t={t} />;
  if (e.kind === "advice")
    return (
      <div className="animate-rise flex items-start gap-3 rounded-2xl border border-ai/30 bg-ai-soft/50 px-4 py-3">
        <Bot size={18} className="mt-0.5 shrink-0 text-ai" />
        <div>
          <div className="text-[11.5px] font-semibold tracking-wide text-ai uppercase">
            {advisor ?? t("AI Advisor")}
          </div>
          <div className="mt-0.5 leading-[1.6] text-ink">
            {t("My recommendation: “{label}”", { label: e.label })}
          </div>
          <div className="mt-0.5 text-[0.75em] text-ink-2">
            {t("The Advisor is an AI system in the story. It can be wrong.")}
          </div>
        </div>
      </div>
    );
  if (e.kind === "adapt")
    return (
      <div className="animate-rise mx-auto w-fit rounded-full border border-amber-300/70 bg-amber-50/70 px-3.5 py-1.5 text-[12.5px] font-medium text-ink-2 dark:bg-amber-400/10">
        {e.support === "full"
          ? t("The Coach steps in: up to three hints per step now.")
          : e.support === "partial"
            ? t("The Coach changes: one hint per step now.")
            : t("You're doing well: the Coach steps back.")}
      </div>
    );
  if (e.kind === "intent") {
    if (!e.confirmed) return null;
    return (
      <div className="animate-rise flex flex-col items-end">
        <div className="text-[0.8125em] text-ink-2">{t("You said")}</div>
        <div className="mt-1 max-w-[85%] rounded-2xl rounded-tr-md border border-brand/40 bg-brand-soft px-4 py-2 leading-[1.6] text-ink italic">
          “{e.text}”
        </div>
      </div>
    );
  }
  if (e.kind === "hint")
    return (
      <div className="animate-rise flex items-start gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/70 px-4 py-3 dark:bg-amber-400/10">
        <Lightbulb size={17} className="mt-0.5 shrink-0 text-amber-500" />
        <div>
          <div className="text-[11.5px] font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-300">
            {t("Coach · hint {n}", { n: e.level })}
          </div>
          <div className="mt-0.5 leading-[1.6] text-ink">{e.text}</div>
        </div>
      </div>
    );
  if (e.kind === "event")
    return (
      <div className="animate-rise overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex items-center gap-2 border-b border-line bg-subtle/60 px-4 py-2">
          <Zap size={14} className="text-warn" />
          <span className="text-[0.875em] font-semibold text-ink">{e.title}</span>
        </div>
        {(e.text ||
          e.audio ||
          (e.effects && KPI_KEYS.some((k) => e.effects?.[k]))) && (
          <div className="px-4 py-3">
            {e.text && (
              <Markdown text={e.text} className="leading-[1.6] text-ink" />
            )}
            {e.audio && <AudioClip src={e.audio} caption={e.caption} t={t} />}
            {e.effects && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {KPI_KEYS.filter((k) => e.effects?.[k]).map((k) => (
                  <span
                    key={k}
                    className={cn(
                      "rounded-md px-1.5 py-0.5 font-mono text-[11px]",
                      (e.effects?.[k] ?? 0) > 0
                        ? "bg-ok-soft text-ok"
                        : "bg-danger-soft text-danger",
                    )}
                  >
                    {t(k)} {(e.effects?.[k] ?? 0) > 0 ? "+" : ""}
                    {e.effects?.[k]}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  if (e.kind === "system" && e.text.startsWith(DIRECTOR_TAG))
    return (
      <div className="animate-rise mx-auto w-fit rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12.5px] font-medium text-ink-2">
        {e.text.slice(DIRECTOR_TAG.length)}
      </div>
    );
  if (e.kind === "doc_open")
    return (
      <div className="text-center text-[12px] text-muted">
        {t("You opened “{title}”", { title: e.title ?? t("a document") })}
      </div>
    );
  if (e.kind === "narration" && e.scene)
    return (
      <div className="animate-rise overflow-hidden rounded-2xl border border-line bg-surface">
        {e.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={e.image}
            alt=""
            className="h-40 w-full object-cover sm:h-52"
          />
        )}
        <div className="px-5 py-4">
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-brand">
            {t("Scene")}
          </div>
          <div className="mt-0.5 text-[1.125em] font-semibold tracking-tight text-ink">
            {e.scene}
          </div>
          {e.text && (
            <Markdown text={e.text} className="mt-1 leading-[1.6] text-ink" />
          )}
          {e.audio && <AudioClip src={e.audio} caption={e.caption} t={t} />}
          {e.video && <VideoEmbed url={e.video} className="mt-3" />}
        </div>
      </div>
    );
  if (e.kind === "narration")
    return (
      <div className="animate-rise px-1 leading-[1.6] text-ink">
        <Markdown text={e.text} />
        {e.audio && <AudioClip src={e.audio} caption={e.caption} t={t} />}
        {e.video && <VideoEmbed url={e.video} className="mt-3" />}
      </div>
    );
  if (e.kind === "agent") {
    const a = agentOf(e.agentId);
    return (
      <div className="animate-rise flex items-start gap-3">
        <Avatar agent={a} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.8125em]">
            <span className="font-bold text-ink">{a?.name ?? t("Unknown")}</span>
            <span className="text-ink-2">{a?.title}</span>
            {e.ai ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-ai-soft px-1.5 py-0.5 text-[10.5px] font-medium text-ai">
                {t("aiCharacter")}
              </span>
            ) : (
              <span
                className="rounded-full bg-subtle px-1.5 py-0.5 text-[10.5px] font-medium text-muted"
                title={
                  e.fallback
                    ? t(
                        "The AI didn't answer in time, so a prepared line was used.",
                      )
                    : undefined
                }
              >
                {t("Scripted line")}
              </span>
            )}
          </div>
          <div
            className="mt-1 inline-block max-w-full rounded-2xl rounded-tl-md border border-l-4 border-line bg-surface px-4 py-2.5 leading-[1.6] text-ink"
            style={{ borderLeftColor: a?.color }}
          >
            <Markdown text={e.text} />
          </div>
          {e.sources?.length ? (
            <SourceChips
              sources={e.sources}
              canOpen={canOpen}
              onOpen={onOpenDoc}
            />
          ) : null}
          {e.ai && a && (
            <WhyPanel e={e} agent={a} cast={castOf(e.agentId)} t={t} />
          )}
          {(onFlag || flag) && (
            <div>{<FlagLine flag={flag} onFlag={onFlag ?? (() => {})} />}</div>
          )}
        </div>
      </div>
    );
  }
  if (e.kind === "learner") {
    const to = agentOf(e.to);
    return (
      <div className="animate-rise flex flex-col items-end">
        <div className="text-[0.8125em] text-ink-2">
          {e.blockId
            ? to
              ? t("Your answer to {name}", { name: to.name })
              : t("Your answer")
            : to
              ? t("You → {name}", { name: to.name })
              : t("You")}
        </div>
        <div
          className={cn(
            "mt-1 max-w-[85%] rounded-2xl rounded-tr-md border px-4 py-2.5 leading-[1.6] whitespace-pre-wrap text-ink",
            e.blockId
              ? "border-brand/50 bg-brand-soft"
              : "border-brand/30 bg-brand-soft/70",
          )}
        >
          {e.text}
        </div>
      </div>
    );
  }
  if (e.kind === "feedback_shown")
    return (
      <div className="animate-rise ml-auto flex max-w-[85%] items-start gap-2.5 rounded-2xl border border-brand/25 bg-brand-soft/50 px-4 py-3">
        <Lightbulb size={16} className="mt-0.5 shrink-0 text-brand" />
        <div className="min-w-0">
          <div className="text-[0.75em] font-semibold tracking-wide text-brand-strong uppercase">
            {t("Feedback on your decision")}
          </div>
          <Markdown text={e.text} className="mt-0.5 leading-[1.6] text-ink" />
        </div>
      </div>
    );
  if (e.kind === "decision")
    return (
      <div className="animate-rise flex flex-col items-end">
        <div className="flex flex-wrap items-center justify-end gap-1.5 text-[0.8125em] text-ink-2">
          {e.by ? t("{name} decided", { name: e.by }) : t("You decided")}
          {KPI_KEYS.filter((k) => e.effects[k]).map((k) => (
            <span
              key={k}
              className={cn(
                "rounded-md px-1.5 py-0.5 font-mono text-[12px] font-medium",
                (e.effects[k] ?? 0) > 0
                  ? "bg-ok-soft text-ok"
                  : "bg-danger-soft text-danger",
              )}
            >
              {t(k)} {(e.effects[k] ?? 0) > 0 ? "+" : ""}
              {e.effects[k]}
            </span>
          ))}
        </div>
        <div
          className={cn(
            "mt-1 max-w-[85%] rounded-2xl rounded-tr-md border px-4 py-2.5 leading-[1.6] text-ink",
            e.safetyCritical
              ? "border-danger/50 bg-danger-soft"
              : "border-brand/50 bg-brand-soft",
          )}
        >
          {e.label}
        </div>
      </div>
    );
  return (
    <div className="text-center text-[12px] text-muted">
      {"text" in e ? e.text : ""}
    </div>
  );
}

/** An audio clip with its caption, always shown (PRD M07). */
function AudioClip({
  src,
  caption,
  t,
}: {
  src: string;
  caption?: string;
  t: T;
}) {
  return (
    <div className="mt-2 rounded-xl border border-line bg-subtle/50 p-2">
      <audio
        controls
        preload="none"
        src={src}
        className="h-8 w-full"
        aria-label={caption || t("Audio clip")}
      />
      {caption && (
        <p className="mt-1 px-1 text-[12.5px] text-ink-2 italic">{caption}</p>
      )}
    </div>
  );
}

/** "Why?" on a character's reply (PRD A12): why they say it, and the documents it rests on. */
function WhyPanel({
  e,
  agent,
  cast,
  t,
}: {
  e: Extract<RunEvent, { kind: "agent" }>;
  agent: Agent;
  cast?: Scenario["cast"][number];
  t: T;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-1">
      <button
        onClick={() => setOpen(!open)}
        className="text-[12px] font-medium text-ai hover:underline"
        aria-expanded={open}
      >
        {open ? t("Hide why") : t("Why?")}
      </button>
      {open && (
        <div className="animate-rise mt-1 max-w-[90%] rounded-xl border border-ai/25 bg-ai-soft/40 px-3 py-2 text-[12.5px] leading-relaxed text-ink-2">
          <p>
            {t("{name} speaks as {title}.", {
              name: agent.name,
              title: agent.title,
            })}
            {cast?.goal
              ? ` ${t("Their goal here: {goal}.", { goal: cast.goal.replace(/\.$/, "") })}`
              : ""}
          </p>
          {e.sources?.length ? (
            <>
              <p className="mt-1 font-medium">{t("Based on:")}</p>
              <ul className="mt-0.5 list-disc space-y-0.5 pl-4">
                {e.sources.map((src, i) => (
                  <li key={i}>
                    <b>{src.title}</b>: “{src.excerpt.slice(0, 160)}
                    {src.excerpt.length > 160 ? "…" : ""}”
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-1">
              {t(
                "This comes from the character's own experience, not from a document. Check it before you rely on it.",
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** Help button content (PRD P12): short help and a help assistant, separate from the cast. */
function HelpPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const topics = helpTopics(t);
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState<{ q: string; a: string }[]>([]);
  const ask = () => {
    if (!q.trim()) return;
    const hit = answerHelp(q, topics);
    setAsked((xs) => [
      ...xs,
      {
        q,
        a: hit
          ? hit.a
          : t(
              "I can only help with how the simulation works. For the situation itself, ask the characters or open the case documents.",
            ),
      },
    ]);
    setQ("");
  };
  return (
    <Modal open={open} title={t("Help")} onClose={onClose}>
      <div className="space-y-3">
        <div className="space-y-1.5">
          {topics.map((x) => (
            <details
              key={x.id}
              className="rounded-xl border border-line px-3 py-2"
            >
              <summary className="cursor-pointer text-[13.5px] font-medium">
                {x.q}
              </summary>
              <p className="mt-1.5 text-[13px] text-ink-2">{x.a}</p>
            </details>
          ))}
        </div>
        <div className="rounded-xl border border-line bg-subtle/40 p-3">
          <div className="flex items-center gap-1.5 text-[12.5px] font-semibold">
            <CircleHelp size={14} className="text-brand" />{" "}
            {t("Help assistant")}
          </div>
          <div className="mt-2 space-y-2" aria-live="polite">
            {asked.map((x, i) => (
              <div key={i} className="text-[13px]">
                <div className="text-right text-muted">{x.q}</div>
                <div className="mt-0.5 rounded-lg bg-surface px-2.5 py-1.5 text-ink-2">
                  {x.a}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && ask()}
              placeholder={t("Ask about how this works…")}
              aria-label={t("Question for the help assistant")}
              className="min-w-0 flex-1 rounded-lg border border-line px-2.5 py-1.5 text-[13px]"
            />
            <Button size="sm" onClick={ask} disabled={!q.trim()}>
              <Send size={14} />
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/** Render a translated phrase where **text** is bold (keeps word order free per language). */
function Bold({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\*\*(.+?)\*\*/)
        .map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
    </>
  );
}
