// Core domain model for 4SiM.
//
// Hierarchy (the fix for the old beta, where agents sat above scenarios):
//   Scenario
//     ├─ cast[]      → which agents appear in THIS scenario, with a per-scenario persona layer
//     ├─ kpis        → starting values of Production / Quality / Safety / Morale
//     ├─ nodes[]     → blocks on the canvas (message, agent line, decision, question, condition, end)
//     └─ edges[]     → links between blocks
//   Agent            → reusable base character (identity, personality, rules, knowledge)
//   KnowledgeDoc     → uploaded documents (SOPs, ISO standards) linked to agents
//   Run              → one learner playing one scenario

import type { FactorySet, HazardType, Scale5, ScenarioFactoryLink } from "./factory/types";
import type { HuntResult } from "./factory/hunt";

export type Role = "learner" | "educator" | "researcher" | "admin";

export type KpiKey = "production" | "quality" | "safety" | "morale";
export type Kpis = Record<KpiKey, number>;
export type KpiDelta = Partial<Record<KpiKey, number>>;

export const KPI_KEYS: KpiKey[] = ["production", "quality", "safety", "morale"];

export type Lang = "en" | "fi" | "el" | "it" | "sr" | "pt";

export interface Agent {
  id: string;
  name: string;
  title: string; // job role, e.g. "Line Manager"
  color: string; // avatar colour
  photo?: string; // optional profile picture (small JPEG data URL)
  background: string;
  traits: string[];
  speakingStyle: string;
  rules: string[]; // standing behaviour rules, true in every scenario
  redLines: string[]; // things the agent must never say or do
  knowledgeIds: string[];
  /** Test Bench results: the trainer's probes and whether the reply was acceptable (PRD A10-A12). */
  tests?: AgentTest[];
  /** Persona version, raised on every saved change (PRD A16). */
  version?: number;
  /** Earlier versions, newest first, so a published simulation can keep the one it was tested with. */
  history?: AgentSnapshot[];
  /** Rules imported from a rule table (PRD A08), with where each came from. */
  ruleSources?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

/** A saved earlier version of an agent's persona card. */
export interface AgentSnapshot {
  version: number;
  at: string;
  by?: string;
  agent: Omit<Agent, "history" | "tests">;
}

export interface AgentTest {
  id: string;
  prompt: string;
  reply: string;
  ai: boolean;
  scenarioId?: string;
  verdict?: "ok" | "bad";
  note?: string;
  /** Agent version the probe ran against. */
  version?: number;
  by: string;
  at: string;
}

/** A learner or trainer flagged an AI line as a problem (PRD A13-A15). */
export type FlagReason =
  "wrong" | "character" | "unsafe" | "inappropriate" | "other";
export interface RunFlag {
  /** Index of the flagged event in `events`. */
  event: number;
  agentId: string;
  reason: FlagReason;
  note?: string;
  by: string;
  at: string;
  resolved?: { by: string; at: string; note?: string };
}

/** Per-scenario layer on top of an agent's base personality. */
export interface CastMember {
  agentId: string;
  roleInScenario: string; // e.g. "Pushes to restart the line"
  goal: string;
  mood: number; // 0 calm → 100 stressed
  rules: string[]; // "if … then …" rules that only apply in this scenario
  hidden: string; // what this character knows but won't say unless asked well
  /** When the hidden fact may be shared (checked by a small classifier before each reply). */
  revealWhen?: string;
  knowledgeIds: string[]; // extra documents for this scenario only
}

export type BlockType =
  | "start"
  | "message"
  | "agent"
  | "decision"
  | "question"
  | "condition"
  | "scene"
  | "factory"
  | "end";

/** A factory step (virtual factory §5): one block type with a step. */
export type FactoryStep = "walk" | "hunt" | "measure" | "run" | "vsm";

export interface DecisionOption {
  id: string; // also used as the source handle id on the canvas
  label: string;
  effects: KpiDelta;
  safetyCritical?: boolean; // choosing this breaks a safety-critical rule
  feedback?: string; // shown in the debrief
  /** Also change scenario variables when chosen (PRD S07). */
  sets?: VarChange[];
  /** Picture choice: where this option is on the decision's picture, in % of width/height; r = reach in %. */
  x?: number;
  y?: number;
  r?: number;
  /** Change characters' stress (agentId -> delta; + = more stressed) (PRD S09). */
  moods?: Record<string, number>;
  /** Kind of human error this option stands for, shown in the debrief (PRD S35). */
  errorType?: ErrorType;
  /** Change factory assets when chosen (virtual factory `factory.set`). */
  factorySet?: FactorySet[];
}

/** Error types used to tag wrong options (PRD S35): skill-based slip, wrong decision, missed cue, rule broken. */
export type ErrorType = "skill" | "decision" | "perceptual" | "violation";

/** A named number the author tracks through the story, e.g. "trust_jari" or "reported_incident" (0/1). */
export interface ScenarioVar {
  key: string;
  label: string;
  initial: number;
}
export interface VarChange {
  key: string;
  op: "set" | "add";
  value: number;
}
/** "hunt" and "asset" are factory conditions (virtual factory §5.6). */
export type ConditionSubject = "kpi" | "var" | "mood" | "chose" | "hunt" | "asset";
/** What a "hunt" condition checks: hazards found, critical hazards missed, or recall in %. */
export type HuntMetric = "found" | "criticalMissed" | "recall";

export interface BlockData {
  title?: string;
  /** Phase the block belongs to in the builder (e.g. "D3 Containment"); only for organising long scenarios. */
  phase?: string;
  text?: string; // narration, prompt or scripted line
  agentId?: string; // speaker for agent / question blocks
  intent?: string; // for AI-voiced agent lines: what the agent wants to say
  options?: DecisionOption[]; // decision blocks
  kpi?: KpiKey; // condition blocks
  /** What a condition block checks; missing = KPI. */
  subject?: ConditionSubject;
  varKey?: string; // subject "var"
  optionRef?: string; // subject "chose": the decision option id
  /** Subject "hunt": which number, and which hunt block (missing = the latest hunt). */
  huntMetric?: HuntMetric;
  huntBlock?: string;
  /** Subject "asset": the asset, the state key and the value to compare with (op "==" or "<" / ">="). */
  assetId?: string;
  stateKey?: string;
  stateValue?: string;
  op?: "<" | ">=" | "==";
  value?: number;
  image?: string; // scene blocks: background picture; decision blocks: picture to click (hotspots)
  video?: string; // narration and scene blocks: YouTube, Vimeo or .mp4 link
  outcome?: "success" | "partial" | "fail"; // end blocks
  rubric?: string; // question blocks: what a good answer contains
  competencyId?: string; // question blocks: the competency this answer shows
  mustMention?: string[]; // question blocks
  /** Hints the Coach gives on request, mildest first (PRD P09). Missing = generated hints. */
  hints?: string[];
  /** The Co-Builder added a fact that is not in the uploaded knowledge: what an expert must check (PRD B13). */
  needsCheck?: string;
  /** An expert confirmed the facts in this block. */
  checkedBy?: { by: string; at: string };
  /** Agent lines: how the character feels here; changes the portrait and the voice (PRD M04). Missing = from stress. */
  emotion?: Emotion;
  /** Narration and scene blocks: an audio clip with its caption (PRD M07). */
  audio?: string;
  audioCaption?: string;
  /** Factory blocks (virtual factory §5): which step. */
  step?: FactoryStep;
  /** Factory blocks: the zone the learner starts in (default: the first zone, or where they were). */
  startZone?: string;
  /** Factory blocks: zones the learner may enter in this step (empty = all). */
  zones?: string[];
  /** Factory walk (§5.1): when "I'm done here" unlocks. */
  walkRule?: "any" | "inspections" | "zones";
  /** Factory walk: things to look at first (walkRule "inspections"). */
  minInspections?: number;
  /** Factory walk: zones to visit first (walkRule "zones"). */
  requiredZones?: string[];
  /** Factory walk: simulated walking time budget in seconds. */
  timeBudgetSec?: number;
  /** Hazard hunt (§5.2): hotspots that count (empty = every hazard in the step's zones). */
  hotspotIds?: string[];
  /** Hazard hunt: most marks allowed (default: hazards + 3). */
  maxMarks?: number;
  /** Hazard hunt: score needed to pass (default 60). */
  passMark?: number;
  /** Hazard hunt: time limit in minutes per level. */
  timeLimitMin?: Partial<Record<1 | 2 | 3, number>>;
  /** Hazard hunt: ask likelihood × severity per mark. */
  askRisk?: boolean;
  /** Hazard hunt: ask for a control afterwards (assessed like an open answer). */
  askControl?: boolean;
  /** Hazard hunt: the control question (default text when empty). */
  controlQuestion?: string;
  [key: string]: unknown;
}

export type Emotion = "neutral" | "stressed" | "angry" | "tired" | "relieved";

export interface Block {
  id: string;
  type: BlockType;
  position: { x: number; y: number };
  data: BlockData;
}

export interface Link {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  label?: string;
}

/** A human or organisational factor from the project's factor database (PRD F01-F04). */
export interface Factor {
  id: string;
  code: string; // e.g. "S-06"
  name: string;
  group: "Individual" | "Social & organisational" | "Technology & process";
  description: string;
}

/** A competency with level descriptors used to judge open answers (PRD F05-F08). */
export interface CompetencyLevel {
  label: string; // e.g. "Not yet competent"
  descriptor: string; // what an answer at this level looks like
}
export interface Competency {
  id: string;
  code: string;
  name: string;
  description: string;
  /** Lowest to highest. */
  levels: CompetencyLevel[];
  factorCodes?: string[];
}

export type ScenarioStatus = "draft" | "published";
export type Category =
  "Safety" | "Health" | "Quality" | "Lean" | "Human factors" | "Ergonomics";
export type Art =
  "line" | "warehouse" | "cobot" | "mezzanine" | "lab" | "packing";

/** When a story event fires (PRD S11). */
export interface EventTrigger {
  kind: "minutes" | "kpi" | "var" | "mood" | "chose" | "decisions";
  kpi?: KpiKey;
  varKey?: string;
  agentId?: string;
  optionRef?: string;
  op?: "<" | ">=" | "==";
  value?: number;
}
/** Something that happens on its own: a phone call, an alarm, a delivery arriving (PRD S11). */
export interface StoryEvent {
  id: string;
  title: string;
  trigger: EventTrigger;
  /** Message shown to the learner. */
  text?: string;
  /** A character who says `line` when the event fires. */
  agentId?: string;
  line?: string;
  effects?: KpiDelta;
  sets?: VarChange[];
  moods?: Record<string, number>;
  /** A narration, character-line or scene block played when the event fires, before the story carries on. */
  insertBlockId?: string;
  /** Can fire again later (default: once per run). */
  repeat?: boolean;
  /** An audio clip played when the event fires, with its caption (PRD M07). */
  audio?: string;
  audioCaption?: string;
  /** Adds a point to the data panel (PRD M08): one value per series. */
  data?: { label: string; values: number[] };
  /** Only fires at these levels (PRD S12: an extra factor at higher levels). Missing = every level. */
  levels?: (1 | 2 | 3)[];
  /** Change factory assets when the event fires (virtual factory `factory.set`). */
  factorySet?: FactorySet[];
  /** Where the event happens on the plant (virtual factory §3.5): the zone pulses and an alarm beacon shows. */
  factoryTarget?: { zoneId?: string; assetId?: string };
}

/** Difficulty settings of one level (PRD S12, A42). */
export interface LevelSetting {
  level: 1 | 2 | 3;
  /** Minutes; the run ends at the next decision once time is up. Missing = no limit. */
  timeLimit?: number;
  /** How much the Coach helps: three hints, the first hint only, or none (PRD A42). */
  hints: HintMode;
  /** "Support removed": no Coach, no Advisor, no case documents hints (PRD AD04). */
  supportRemoved?: boolean;
}
export type HintMode = "full" | "partial" | "none";

/** Rule-based adaptation the educator can edit (PRD AD02, AD03). */
export interface AdaptRule {
  id: string;
  when: "safety_breach" | "kpi_below" | "hints_used" | "good_streak" | "slow" | "hunt_recall_below";
  kpi?: KpiKey;
  value?: number;
  then: "more_support" | "less_support" | "fire_event";
  eventId?: string;
}

/** A chart the learner sees during play, from an uploaded CSV; events can add points (PRD M08). */
export interface DataPanel {
  title: string;
  chart: "line" | "bar";
  labels: string[];
  series: { name: string; values: number[] }[];
}

/** An in-world AI Advisor whose advice is sometimes wrong (PRD A44). */
export interface AdvisorSetting {
  name: string;
  /** Share of decisions where the advice is wrong, 0-100. */
  wrongRate: number;
}

/** An observable behaviour, checked against what the learner did (PRD AS04). */
export type IndicatorRule =
  | { kind: "chose"; optionRef: string }
  | { kind: "avoided"; optionRef: string }
  | { kind: "asked"; agentId: string; beforeBlock?: string }
  | { kind: "opened"; docId: string; beforeBlock?: string }
  | { kind: "kpi_end"; kpi: KpiKey; op: "<" | ">="; value: number }
  | { kind: "no_safety_breach" }
  | { kind: "hints_max"; value: number }
  | { kind: "visited_zone"; zoneId: string; beforeBlock?: string }
  | { kind: "inspected_asset"; assetId: string; beforeBlock?: string }
  | { kind: "found_hazard"; hotspotId: string }
  | { kind: "no_critical_missed" };
export interface Indicator {
  id: string;
  label: string;
  competencyId?: string;
  rule: IndicatorRule;
}

export interface Scenario {
  id: string;
  /** Set on the shipped demo simulations (see demoPacks); older stored copies lack it. */
  demoRev?: number;
  title: string;
  summary: string;
  briefing: string;
  category: Category;
  art: Art;
  image?: string; // educator-uploaded cover photo (data URL or https URL)
  minutes: number;
  level: 1 | 2 | 3;
  status: ScenarioStatus;
  kpis: Kpis;
  cast: CastMember[];
  nodes: Block[];
  edges: Link[];
  /** Story variables used by decisions and checks (PRD S07-S08). */
  variables?: ScenarioVar[];
  factors: string[]; // "CODE Name" entries from the factor library
  /** Competencies this simulation trains (ids from the competency framework). */
  competencies?: string[];
  /** Multiple-choice knowledge test, asked before and after the simulation (PRD R10). */
  testItems?: TestItem[];
  /** Which research questionnaires to ask. Missing = defaults (see lib/surveys). */
  research?: {
    pre?: boolean;
    post?: boolean;
    sus?: boolean;
    tlx?: boolean;
    motivation?: boolean;
  };
  /** Narration pace: learner-controlled ("Continue" on long blocks, default) or auto (reading-time pause). */
  pacing?: "learner" | "auto";
  /** Extra knowledge documents linked to the whole scenario (besides the cast's). */
  documents?: string[];
  /** Case documents released during the story: docId -> the block from which learners can open it (round 5 task 10). Missing = from the start. */
  docRelease?: Record<string, string>;
  /** Reflection prompts shown after the last block, before the questionnaires. Missing = defaults. */
  reflection?: string[];
  /** How decision effects move KPIs near the limits. Missing = diminishing. */
  kpiCurve?: "linear" | "diminishing";
  /** Story events with triggers and effects (PRD S11). */
  events?: StoryEvent[];
  /** Behaviour indicators checked after the run (PRD AS04). */
  indicators?: Indicator[];
  /** Learners may ask the Coach for hints (PRD P09). Default on. */
  hintsAllowed?: boolean;
  /** Shuffle decision options per run (round 5, task 19). Default on; false = authored order. */
  shuffleOptions?: boolean;
  /** Agent versions this simulation was published (and tested) with (PRD A16). */
  agentVersions?: Record<string, number>;
  /** Levels 1-3 with their difficulty levers (PRD S12). Missing = one level as authored. */
  levels?: LevelSetting[];
  /** Adaptation rules applied during play (PRD AD02, AD03). */
  adaptRules?: AdaptRule[];
  /** Data panel shown during play (PRD M08). */
  dataPanel?: DataPanel;
  /** In-world AI Advisor (PRD A44). */
  advisor?: AdvisorSetting;
  /** Virtual factory this simulation uses (spec: virtual factory §2.2). Missing = no factory. */
  factory?: ScenarioFactoryLink;
  /** Content version: raised when a published scenario is edited; runs keep the version they played. */
  version?: number;
  /** While a new version of a published scenario is edited: the published copy learners still play. */
  live?: Omit<Scenario, "live">;
  /** Language of the scenario content, when it is a translated copy. */
  lang?: Lang;
  /** For translated copies: the scenario it was made from. */
  sourceId?: string;
  /** Translated copies: a native speaker checks the text before it is published (round 5 task 13). */
  translationReview?: { status: "needed" | "reviewed"; by?: string; at?: string };
  createdAt: string;
  updatedAt: string;
}

export interface TestItem {
  id: string;
  question: string;
  options: string[];
  /** Index of the correct option. */
  correct: number;
  /** One line shown in the debrief: why the correct answer is right. */
  explanation?: string;
}

/** Questionnaire answers stored on a run (PRD R10-R14). */
export interface RunSurveys {
  /** answers are original option indices; order = the shuffled order shown (order[q][shown] = original). */
  pre?: { answers: number[]; score: number; at: string; order?: number[][] };
  post?: { answers: number[]; score: number; at: string; order?: number[][] };
  sus?: { answers: number[]; score: number; at: string };
  tlx?: { scores: Record<string, number>; raw: number; at: string };
  motivation?: { answers: number[]; mean: number; at: string };
  /** The learner chose to skip the after-run questionnaires. */
  skipped?: boolean;
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  kind: KnowledgeKind;
  content: string;
  approved: boolean;
  /** Learners can open this document from "Case documents" during play. */
  learnerVisible?: boolean;
  /** Draft documents (e.g. created by the Co-Builder) wait for a trainer before characters use them. */
  status?: "draft" | "approved";
  createdAt: string;
}

export type KnowledgeKind =
  | "SOP"
  | "Standard"
  | "Incident report"
  | "Manual"
  | "Note"
  | "Case file"
  | "Data / records";
export const KNOWLEDGE_KINDS: KnowledgeKind[] = [
  "SOP",
  "Standard",
  "Incident report",
  "Manual",
  "Note",
  "Case file",
  "Data / records",
];

/** A passage from a knowledge document that a character's reply is based on. */
export interface SourceRef {
  docId: string;
  title: string;
  excerpt: string;
}

/** What happened behind one AI reply, for "Why did … say this?" (PRD 8.3, Q01). */
export interface AiTrace {
  id: string;
  at: string;
  model: string;
  /** Where the model ran, e.g. "europe-west4" or "global". */
  region: string;
  promptVersion: string;
  agentVersion?: number;
  ms: number;
  tokensIn?: number;
  tokensOut?: number;
  /** Estimated cost in US cents. */
  costCents?: number;
  /** Stress before the reply. */
  moodBefore?: number;
  /** Rules in force for this reply (standing and scenario rules). */
  rules?: string[];
  /** Knowledge passages the model was given. */
  chunks?: { title: string; excerpt: string }[];
  /** Personal data removed before the AI saw the text (PRD G05). */
  redacted?: number;
  /** Safety check on the reply (PRD Q02). */
  safety: "pass" | "trimmed" | "blocked";
  checks?: { name: string; ok: boolean; detail?: string }[];
  revealed?: boolean;
  streamed?: boolean;
  /** Automatic repairs made to the generated line: "markup", "secret-retry", "question" (round 6). */
  fixes?: string[];
}

export type RunEvent =
  | {
      kind: "narration";
      blockId: string;
      text: string;
      at: string;
      scene?: string;
      image?: string;
      video?: string;
      audio?: string;
      caption?: string;
    }
  | {
      kind: "agent";
      blockId?: string;
      agentId: string;
      text: string;
      at: string;
      ai: boolean;
      /** The AI failed and a scripted line was used instead. */
      fallback?: boolean;
      sources?: SourceRef[];
      trace?: AiTrace;
      /** The Director brought this character in (they were not addressed). */
      interjection?: boolean;
    }
  | { kind: "learner"; blockId?: string; text: string; to?: string; at: string }
  | {
      kind: "decision";
      blockId: string;
      optionId: string;
      label: string;
      effects: KpiDelta;
      safetyCritical?: boolean;
      /** Team mode: who made the call (PRD P16). */
      by?: string;
      at: string;
    }
  | { kind: "system"; text: string; at: string }
  /** The learner opened a case document. */
  | { kind: "doc_open"; docId: string; title?: string; at: string }
  /** A character was allowed to share its hidden knowledge. */
  | { kind: "reveal"; agentId: string; at: string }
  /** The learner asked the Coach for a hint (PRD P09). */
  | { kind: "hint"; blockId: string; level: number; text: string; at: string }
  /** A story event fired (PRD S11). */
  | {
      kind: "event";
      eventId: string;
      title: string;
      text?: string;
      effects?: KpiDelta;
      audio?: string;
      caption?: string;
      at: string;
    }
  /** The learner typed what they would do; it was matched to an option (PRD A25). */
  | {
      kind: "intent";
      blockId: string;
      text: string;
      optionId: string | null;
      confidence: number;
      confirmed: boolean;
      at: string;
    }
  /** The AI Advisor recommended an option; `right` says whether the advice was good (PRD A44). */
  | {
      kind: "advice";
      blockId: string;
      optionId: string;
      label: string;
      right: boolean;
      at: string;
    }
  /** Support changed during the run (PRD AD02). */
  | { kind: "adapt"; rule: string; support: HintMode; at: string }
  /** The chosen option's feedback was shown during play (round 5, task 18). */
  | {
      kind: "feedback_shown";
      blockId: string;
      optionId: string;
      text: string;
      at: string;
    }
  /** The order the options of a test were shown in (per learner shuffle). */
  | {
      kind: "test_order";
      phase: "pre" | "post";
      order: number[][];
      at: string;
    }
  /** The learner opened the factory, from the tab or a factory step (virtual factory §8). */
  | { kind: "factory_enter"; zoneId: string; blockId?: string; at: string }
  /** The learner moved to another zone; `seconds` is the simulated walking time (§3.2). */
  | { kind: "factory_move"; from: string; to: string; seconds: number; at: string }
  /** The learner looked at an asset (§3.3). */
  | { kind: "factory_inspect"; assetId: string; zoneId: string; at: string }
  /** Hazard hunt: a marker placed or changed (same `markId` = moved or edited) (§5.2). */
  | {
      kind: "factory_mark";
      blockId: string;
      markId: string;
      x: number;
      y: number;
      zoneId: string;
      hazardType?: HazardType;
      likelihood?: Scale5;
      severity?: Scale5;
      at: string;
    }
  | { kind: "factory_unmark"; blockId: string; markId: string; at: string }
  /** Hazard hunt finished: the rule-based result (§5.2). */
  | { kind: "factory_hunt_done"; blockId: string; result: HuntResult; timedOut?: boolean; at: string }
  /** A decision option or story event changed factory assets (virtual factory §8). */
  | { kind: "factory_set"; source: "option" | "event"; ref: string; sets: FactorySet[]; at: string }
  /** A factory step ended; posted to the feed as a summary card (§3.1, §5.1). Names are kept as shown. */
  | {
      kind: "factory_step_done";
      blockId: string;
      step: FactoryStep;
      zones: string[];
      inspected: string[];
      seconds: number;
      at: string;
    };

export interface Run {
  id: string;
  scenarioId: string;
  learner: string;
  startedAt: string;
  finishedAt?: string;
  kpis: Kpis;
  /** Story variables and characters' stress as they stand now (PRD S07-S09). */
  vars?: Record<string, number>;
  moods?: Record<string, number>;
  events: RunEvent[];
  currentBlockId: string | null;
  outcome?: "success" | "partial" | "fail";
  score?: number; // 0–100, rule-based
  safetyGate?: boolean; // true = a safety-critical choice was made
  status: "in_progress" | "completed";
  review: "pending" | "approved";
  surveys?: RunSurveys;
  flags?: RunFlag[];
  /** Unsent written answer at the current question (autosaved). */
  draft?: { blockId: string; text: string };
  /** Reflection answers given after the last block. */
  reflection?: { prompt: string; text: string; at: string }[];
  /** Retention check: the test items again some days after the run (T16). */
  retention?: {
    answers: number[];
    score: number;
    at: string;
    daysAfter: number;
  };
  /** Agent persona versions used in this run (PRD A16). */
  agentVersions?: Record<string, number>;
  /** The scenario version this run played. */
  scenarioVersion?: number;
  /** The zone the learner is standing in (virtual factory §3.2). */
  factoryZone?: string;
  /** The factory and its published version this run played (virtual factory §2.4). */
  factoryId?: string;
  factoryVersion?: number;
  /** Language the learner played in. */
  lang?: Lang;
  /** Level played (PRD S12). */
  level?: 1 | 2 | 3;
  /** Seed of the AI Advisor's wrong-advice selection for this run (older runs fall back to `id`). */
  advisorSeed?: string;
  /** Decision options as this run showed them: block id -> option ids in display order (round 5, task 19). */
  optionOrder?: Record<string, string[]>;
  /** A retention run 7-14 days after the last one, with support removed (PRD AD04). */
  mode?: "retention";
  /** Team mode: the learners playing together at one screen (PRD P16). */
  team?: string[];
  /** Supervisor transfer survey, only with the learner's consent (PRD AS10). */
  transfer?: TransferSurvey;
  /** Supervisor corrections of character replies (PRD A13), keyed by event index. */
  corrections?: Record<
    string,
    { text: string; by: string; at: string; docId?: string }
  >;
  /** Trainer review trail (who approved, when, and any score change with its reason). */
  approvedBy?: string;
  approvedAt?: string;
  scoreChange?: {
    from: number;
    to: number;
    reason: string;
    by: string;
    at: string;
  };
  trainerNote?: string;
  /** Trainer's marking: keyed by the event's index in `events`. */
  assessment?: {
    answers?: Record<
      string,
      {
        rating?: Rating;
        comment?: string;
        /** Required when the trainer's mark differs from the AI's. */ reason?: string;
        /** The trainer accepted the AI's mark as is (its numeric score is kept). */ acceptedAi?: boolean;
        by?: string;
        at?: string;
      }
    >;
    decisions?: Record<string, string>;
    grade?: Grade;
    /** AI assessor's suggestion per open answer (same keys as `answers`). The trainer's rating wins. */
    ai?: Record<string, AiMark>;
    /** "running" while the AI assessor works; "failed" or "off" when open answers wait for the trainer. */
    aiStatus?: "running" | "done" | "failed" | "off";
    /** Trainer's override of a hazard hunt score, per factory block, with the reason (virtual factory §8). */
    hunts?: Record<string, { score: number; reason: string; by?: string; at?: string }>;
  };
  /** Trail of trainer actions on this result (approve, reopen, score change, delete). */
  audit?: { at: string; by: string; action: string }[];
}

export interface TransferSurvey {
  consentAt: string;
  supervisor: string;
  requestedAt: string;
  /** 1-5 per question, filled in by the supervisor. */
  answers?: number[];
  comment?: string;
  by?: string;
  at?: string;
}

export interface AiMark {
  rating: Rating;
  score: number;
  /** Second, independent marking of the same answer (PRD E05). Flagged when the two differ by more than 20 points. */
  second?: number;
  disagree?: boolean;
  evidence: string;
  rationale: string;
  confidence: "low" | "medium" | "high";
  at: string;
}

export type Rating = "met" | "partly" | "not";
export type Grade = "Not yet competent" | "Developing" | "Competent" | "Strong";

/** One grading scale used everywhere (debrief, results, classes, learner home). Lower bounds, 0-100. */
export interface GradingConfig {
  developing: number;
  competent: number;
  strong: number;
  /** Default pass mark when an assignment doesn't set one. */
  passMark: number;
}
export const DEFAULT_GRADING: GradingConfig = {
  developing: 50,
  competent: 70,
  strong: 85,
  passMark: 70,
};

/** Version of the consent and privacy notice. Raise it when the notice changes: everyone is asked again. */
export const CONSENT_VERSION = 1;

/** A person's answer to the consent and privacy notice (PRD P01, G01, G11). */
export interface Consent {
  id: string; // "cs-" + email
  email: string;
  name: string;
  version: number;
  /** Agreed to use the platform (required). */
  service: boolean;
  /** Allows pseudonymised results to be used for research (optional, can be withdrawn). */
  research: boolean;
  /** Learner profile used to suggest a start level (PRD AD01). */
  profile?: LearnerProfile;
  at: string;
  updatedAt: string;
}

export interface LearnerProfile {
  experience: "new" | "some" | "experienced";
  /** Years in the job. */
  years?: number;
  jobRole?: string;
}

/** Who looked at or handled a learner's data (PRD G09, AM03). */
export interface AccessEntry {
  id: string;
  learner: string; // the learner's name, as on their runs
  runId?: string;
  by: string;
  role: Role;
  action:
    | "viewed"
    | "assessed"
    | "approved"
    | "exported"
    | "deleted"
    | "consent"
    | "override"
    | "reopened"
    | "user"
    | "imported"
    | "retention";
  detail?: string;
  at: string;
}

/** A class (group of learners) with simulations assigned to it (PRD E07-E09, L03). */
export interface ClassMember {
  name: string; // as on their results
  email: string;
}
export interface Assignment {
  id: string;
  scenarioId: string;
  /** Due date, YYYY-MM-DD (end of that day). */
  due?: string;
  note?: string;
  /** Minimum score to count as passed; the default pass mark in Settings when unset. */
  passScore?: number;
  /** Retention test: the same test items again this many days after finishing (default 21; 0 = off). */
  retentionDays?: number;
  assignedAt: string;
}
export interface SchoolClass {
  id: string;
  name: string;
  description?: string;
  owner: string;
  members: ClassMember[];
  assignments: Assignment[];
  createdAt: string;
  updatedAt: string;
}

/** A person an admin added or invited (T17). */
export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  invitedAt: string;
  updatedAt: string;
}

export interface Session {
  name: string;
  email: string;
  role: Role;
}

/** A picture, video, audio clip or document in the organisation's media library (PRD M10). */
export interface MediaItem {
  id: string;
  title: string;
  kind: "image" | "video" | "audio" | "document";
  /** https link or small data URL. */
  url: string;
  tags: string[];
  /** Who holds the rights, and the licence or permission. */
  rights: string;
  /** For recordings of real people: their consent is on file (required for people in video or audio). */
  consent: "not-needed" | "on-file" | "missing";
  by: string;
  createdAt: string;
  updatedAt: string;
}

/** Retention period per data type, in days; 0 = keep until deleted by hand (PRD G07). */
export interface RetentionRules {
  /** Finished runs of learners who did not allow research use. */
  runs: number;
  /** Research-consented runs (kept longer for analysis, pseudonymised). */
  researchRuns: number;
  /** Free-text chat lines (learner messages) inside runs. */
  chat: number;
  /** AI traces on character replies. */
  traces: number;
  /** Access log entries. */
  access: number;
  /** Unfinished runs nobody touched. */
  abandoned: number;
}
export const DEFAULT_RETENTION: RetentionRules = {
  runs: 730,
  researchRuns: 1825,
  chat: 365,
  traces: 183,
  access: 730,
  abandoned: 90,
};

/** Records of processing, DPIA register and breach log (PRD G09, G10). */
export interface ProcessingRecord {
  id: string;
  type: "ropa";
  purpose: string;
  data: string;
  subjects: string;
  lawfulBasis: string;
  recipients: string;
  retention: string;
  safeguards: string;
  updatedAt: string;
}
export interface DpiaEntry {
  id: string;
  type: "dpia";
  risk: string;
  likelihood: 1 | 2 | 3;
  impact: 1 | 2 | 3;
  mitigation: string;
  owner: string;
  status: "open" | "mitigated" | "accepted";
  reviewBy?: string;
  updatedAt: string;
}
export interface BreachEntry {
  id: string;
  type: "breach";
  title: string;
  /** When it was detected (the 72-hour clock starts here). */
  detectedAt: string;
  source: "automatic" | "reported";
  description: string;
  data: string;
  people: string;
  severity: "low" | "high";
  steps: Record<string, string | undefined>;
  controllerNotifiedAt?: string;
  authorityNotifiedAt?: string;
  subjectsNotifiedAt?: string;
  closedAt?: string;
  updatedAt: string;
}
export type ComplianceRecord = ProcessingRecord | DpiaEntry | BreachEntry;

/**
 * Organisation-level quality records (PRD AM04, AS06, Q03, Q08, L06), kept as one record kind ("ops").
 */
export interface SiteProfile {
  id: "site-profile";
  type: "site";
  name: string;
  sector: string;
  size: "1-49" | "50-249" | "250-999" | "1000+" | "";
  digitalMaturity: 1 | 2 | 3 | 4 | 5;
  existingTraining: string;
  sponsor: boolean;
  /** AI marks count towards grades only after a passed calibration (PRD AS06). */
  requireCalibration?: boolean;
  updatedAt: string;
}
export interface CalibrationItem {
  question: string;
  rubric: string;
  answer: string;
  /** Expert score 0-100. */
  expert: number;
  /** Assessor score 0-100, once run. */
  ai?: number;
}
export interface CalibrationSet {
  id: string;
  type: "calibration";
  title: string;
  items: CalibrationItem[];
  ranAt?: string;
  /** Share of items within 20 points of the expert, 0-1. */
  agreement?: number;
  /** Mean absolute difference in points. */
  mae?: number;
  by: string;
  updatedAt: string;
}
export interface Evaluation {
  id: string;
  type: "evaluation";
  runId: string;
  event: number;
  agentId: string;
  reply: string;
  /** 1-5 each (PRD Q03). */
  scores: { accuracy: number; role: number; rules: number; pedagogy: number };
  note?: string;
  by: string;
  ai: boolean;
  at: string;
  updatedAt: string;
}
export interface RegressionRun {
  id: string;
  type: "regression";
  agentId: string;
  agentVersion: number;
  /** What changed: persona, knowledge, model. */
  reason: string;
  fingerprint: string;
  results: {
    testId: string;
    prompt: string;
    reply: string;
    pass: boolean | null;
    note?: string;
  }[];
  at: string;
  updatedAt: string;
}
export interface TranslationSample {
  id: string;
  type: "translation";
  scenarioId: string;
  lang: Lang;
  items: { source: string; text: string; ok?: boolean }[];
  by: string;
  updatedAt: string;
}
export type OpsRecord =
  SiteProfile | CalibrationSet | Evaluation | RegressionRun | TranslationSample;

/** Summative use of AI marks waits for a passed calibration (PRD AS06). */
export const CALIBRATION_TARGET = 0.8;
/** Translation accuracy target (PRD L06). */
export const TRANSLATION_TARGET = 0.9;
