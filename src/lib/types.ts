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

export type Role = "learner" | "educator" | "researcher" | "admin";

export type KpiKey = "production" | "quality" | "safety" | "morale";
export type Kpis = Record<KpiKey, number>;
export type KpiDelta = Partial<Record<KpiKey, number>>;

export const KPI_KEYS: KpiKey[] = ["production", "quality", "safety", "morale"];

export type Lang = "en" | "fi" | "el" | "it" | "sr";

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
  createdAt: string;
  updatedAt: string;
}

export interface AgentTest {
  id: string;
  prompt: string;
  reply: string;
  ai: boolean;
  scenarioId?: string;
  verdict?: "ok" | "bad";
  note?: string;
  by: string;
  at: string;
}

/** A learner or trainer flagged an AI line as a problem (PRD A13-A15). */
export type FlagReason = "wrong" | "character" | "unsafe" | "inappropriate" | "other";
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
  | "end";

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
}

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
export type ConditionSubject = "kpi" | "var" | "mood" | "chose";

export interface BlockData {
  title?: string;
  text?: string; // narration, prompt or scripted line
  agentId?: string; // speaker for agent / question blocks
  intent?: string; // for AI-voiced agent lines: what the agent wants to say
  options?: DecisionOption[]; // decision blocks
  kpi?: KpiKey; // condition blocks
  /** What a condition block checks; missing = KPI. */
  subject?: ConditionSubject;
  varKey?: string; // subject "var"
  optionRef?: string; // subject "chose": the decision option id
  op?: "<" | ">=" | "==";
  value?: number;
  image?: string; // scene blocks: background picture; decision blocks: picture to click (hotspots)
  video?: string; // narration and scene blocks: YouTube, Vimeo or .mp4 link
  outcome?: "success" | "partial" | "fail"; // end blocks
  rubric?: string; // question blocks: what a good answer contains
  competencyId?: string; // question blocks: the competency this answer shows
  mustMention?: string[]; // question blocks
  [key: string]: unknown;
}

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
export type Category = "Safety" | "Quality" | "Lean" | "Human factors" | "Ergonomics";
export type Art = "line" | "warehouse" | "cobot" | "mezzanine" | "lab" | "packing";

export interface Scenario {
  id: string;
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
  research?: { pre?: boolean; post?: boolean; sus?: boolean; tlx?: boolean; motivation?: boolean };
  createdAt: string;
  updatedAt: string;
}

export interface TestItem {
  id: string;
  question: string;
  options: string[];
  /** Index of the correct option. */
  correct: number;
}

/** Questionnaire answers stored on a run (PRD R10-R14). */
export interface RunSurveys {
  pre?: { answers: number[]; score: number; at: string };
  post?: { answers: number[]; score: number; at: string };
  sus?: { answers: number[]; score: number; at: string };
  tlx?: { scores: Record<string, number>; raw: number; at: string };
  motivation?: { answers: number[]; mean: number; at: string };
  /** The learner chose to skip the after-run questionnaires. */
  skipped?: boolean;
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  kind: "SOP" | "Standard" | "Incident report" | "Manual" | "Note";
  content: string;
  approved: boolean;
  createdAt: string;
}

export type RunEvent =
  | { kind: "narration"; blockId: string; text: string; at: string; scene?: string; image?: string; video?: string }
  | { kind: "agent"; blockId?: string; agentId: string; text: string; at: string; ai: boolean }
  | { kind: "learner"; blockId?: string; text: string; to?: string; at: string }
  | {
      kind: "decision";
      blockId: string;
      optionId: string;
      label: string;
      effects: KpiDelta;
      safetyCritical?: boolean;
      at: string;
    }
  | { kind: "system"; text: string; at: string };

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
  /** Trainer review trail (who approved, when, and any score change with its reason). */
  approvedBy?: string;
  approvedAt?: string;
  scoreChange?: { from: number; to: number; reason: string; by: string; at: string };
  trainerNote?: string;
  /** Trainer's marking: keyed by the event's index in `events`. */
  assessment?: {
    answers?: Record<string, { rating?: Rating; comment?: string }>;
    decisions?: Record<string, string>;
    grade?: Grade;
    /** AI assessor's suggestion per open answer (same keys as `answers`). The trainer's rating wins. */
    ai?: Record<string, AiMark>;
    /** "running" while the AI assessor works; "failed" or "off" when open answers wait for the trainer. */
    aiStatus?: "running" | "done" | "failed" | "off";
  };
  /** Trail of trainer actions on this result (approve, reopen, score change, delete). */
  audit?: { at: string; by: string; action: string }[];
}

export interface AiMark {
  rating: Rating;
  score: number;
  evidence: string;
  rationale: string;
  confidence: "low" | "medium" | "high";
  at: string;
}

export type Rating = "met" | "partly" | "not";
export type Grade = "Not yet competent" | "Competent" | "Strong";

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
  at: string;
  updatedAt: string;
}

/** Who looked at or handled a learner's data (PRD G09, AM03). */
export interface AccessEntry {
  id: string;
  learner: string; // the learner's name, as on their runs
  runId?: string;
  by: string;
  role: Role;
  action: "viewed" | "assessed" | "approved" | "exported" | "deleted" | "consent";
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
  /** Minimum score to count as passed; completion is enough when unset. */
  passScore?: number;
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

export interface Session {
  name: string;
  email: string;
  role: Role;
}
