"use client";

import { supabase } from "@/lib/supabase/client";

import { nanoid } from "nanoid";
import type {
  AiMark,
  AiTrace,
  Agent,
  Block,
  CastMember,
  Competency,
  DecisionOption,
  KnowledgeDoc,
  Kpis,
  Lang,
  Link,
  Run,
  Scenario,
  SourceRef,
} from "../types";
import { answerQuestion, autoLayout, openAnswers } from "../engine";
import { doubleMarked } from "../calibration";
import type { AgentReplyInput, AssessResult, CoBuilderDraft } from "./server";
import { noteAiCall, setAiConfigured } from "./health";
import { withIntentQuestion } from "./agentPrompt";

export { agentBlockPrompt } from "./agentPrompt";

export type AiMode = "live" | "offline";

export interface AiStatus {
  configured: boolean;
  model: string;
  provider?: string;
  region?: string;
  eu?: boolean;
  euOnly?: boolean;
  pricing?: boolean;
}
let statusCache: Promise<AiStatus> | null = null;
export function aiStatus() {
  if (!statusCache)
    statusCache = fetch("/api/ai/status")
      .then(async (r) => {
        if (!r.ok) throw new Error(`status ${r.status}`);
        const s = (await r.json()) as AiStatus;
        setAiConfigured(Boolean(s.configured));
        return s;
      })
      .catch(() => {
        // Unknown, not "offline": ask again next time instead of caching the failure (round 5, task 17).
        statusCache = null;
        setAiConfigured(null);
        return { configured: false, model: "" };
      });
  return statusCache;
}

function transcriptLines(run: Run, agents: Agent[]): string[] {
  const name = (id: string) =>
    agents.find((a) => a.id === id)?.name ?? "Someone";
  return run.events.flatMap((e) => {
    if (e.kind === "narration")
      return [
        e.scene ? `[Scene: ${e.scene}] ${e.text}` : `[Narration] ${e.text}`,
      ];
    if (e.kind === "agent") return [`${name(e.agentId)}: ${e.text}`];
    if (e.kind === "learner")
      return [
        `Team leader (learner)${e.to ? ` to ${name(e.to)}` : ""}${e.blockId ? " [written answer]" : ""}: ${e.text}`,
      ];
    if (e.kind === "decision") return [`[Learner decided] ${e.label}`];
    return [];
  });
}

/** Remove questions at the end of a line, as long as at least one statement is left. */
export function dropTrailingQuestions(text: string): string {
  const parts = text.trim().match(/[^.!?…]+(?:[.!?…]+["'”’)]*|$)\s*/g) ?? [
    text,
  ];
  while (
    parts.length > 1 &&
    /[?？;;]["'”’)]*\s*$/.test(parts[parts.length - 1])
  )
    parts.pop();
  return parts.join("").trim();
}

/** The request body for one character reply (pure, so tests can check what is sent). */
export function agentPayload(
  args: Pick<Parameters<typeof getAgentLine>[0], "lang" | "agent" | "scenario" | "agents" | "run" | "kpis" | "intent" | "learnerMessage" | "factoryLocation">,
  cast: Scenario["cast"][number] | null,
  knowledge: KnowledgeDoc[],
): AgentReplyInput {
  const { agent, scenario } = args;
  return {
    lang: args.lang,
    agent: {
      name: agent.name,
      title: agent.title,
      background: agent.background,
      traits: agent.traits,
      speakingStyle: agent.speakingStyle,
      rules: agent.rules,
      redLines: agent.redLines,
    },
    cast: cast && {
      roleInScenario: cast.roleInScenario,
      goal: cast.goal,
      // Live stress from this run (decisions move it), else the starting mood.
      mood: args.run.moods?.[agent.id] ?? cast.mood,
      rules: cast.rules,
      hidden: cast.hidden,
      revealWhen: cast.revealWhen,
    },
    scenario: {
      title: scenario.title,
      briefing: scenario.briefing || scenario.summary,
    },
    others: scenario.cast
      .filter((c) => c.agentId !== agent.id)
      .map((c) => args.agents.find((a) => a.id === c.agentId))
      .filter((a): a is Agent => Boolean(a))
      .map((a) => ({ name: a.name, title: a.title })),
    knowledge: knowledge.map((d) => ({
      id: d.id,
      title: d.title,
      content: d.content,
    })),
    transcript: transcriptLines(args.run, args.agents),
    kpis: args.kpis,
    intent: args.intent,
    learnerMessage: args.learnerMessage,
    // Scenarios with a factory: where the learner is, and the no-spoiler rule (virtual factory §3.4).
    factory: args.scenario.factory?.enabled ? { location: args.factoryLocation } : undefined,
  };
}

/** Ask an agent for its next line. Falls back to the scripted line when AI is off or fails. */
export async function getAgentLine(args: {
  lang: Lang;
  agent: Agent;
  scenario: Scenario;
  agents: Agent[];
  knowledge: KnowledgeDoc[];
  run: Run;
  kpis: Kpis;
  intent?: string;
  fallback?: string;
  learnerMessage?: string;
  /** The scene moves on straight after this line, so it must not end on a question. */
  noQuestion?: boolean;
  /** Show the reply as it is written (PRD A26): called with the text released so far. */
  onText?: (soFar: string) => void;
  /** Names to remove before anything goes to the AI (the learner's own name) (PRD G05). */
  redactNames?: string[];
  /** Where the learner is in the factory (at most 600 characters), when the scenario has one. */
  factoryLocation?: string;
}): Promise<AgentLine> {
  const { agent, scenario } = args;
  const cast = scenario.cast.find((c) => c.agentId === agent.id) ?? null;
  const docIds = new Set([
    ...agent.knowledgeIds,
    ...(cast?.knowledgeIds ?? []),
  ]);
  const knowledge = args.knowledge.filter(
    (d) => docIds.has(d.id) && d.approved,
  );
  const fallbackText =
    args.fallback || offlineReply(agent, args.learnerMessage);

  const status = await aiStatus();
  if (!status.configured) return { text: fallbackText, ai: false };
  // AI is on but this call failed: the scripted line is used and marked as a fallback (T7).
  const failedLine: AgentLine = {
    text: fallbackText,
    ai: false,
    fallback: true,
  };
  // Every real call outcome feeds the "AI is offline" banner (round 5, task 17).
  const fail = () => {
    noteAiCall(false);
    return failedLine;
  };

  const payload = agentPayload(args, cast, knowledge);
  try {
    const res = await fetch("/api/ai/agent", {
      method: "POST",
      headers: { "content-type": "application/json", ...(await authHeader()) },
      body: JSON.stringify({
        ...payload,
        stream: Boolean(args.onText),
        redactNames: args.redactNames ?? [],
      }),
    });
    if (!res.ok) return fail();
    type Done = {
      text: string;
      sources?: SourceRef[];
      revealed?: boolean;
      trace?: AiTrace;
    };
    let json: Done | null = null;
    if (
      args.onText &&
      res.body &&
      (res.headers.get("content-type") ?? "").includes("ndjson")
    ) {
      // Sentences arrive as they pass the safety check; "done" carries the final checked text.
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let soFar = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          if (!line.trim()) continue;
          const msg = JSON.parse(line) as {
            type: string;
            text?: string;
          } & Done;
          if (msg.type === "text" && msg.text) {
            soFar += msg.text;
            args.onText(soFar);
          } else if (msg.type === "done") json = msg;
          else if (msg.type === "error") return fail();
        }
      }
      if (!json) return fail();
    } else {
      json = (await res.json()) as Done;
    }
    noteAiCall(true);
    let text = args.noQuestion ? dropTrailingQuestions(json.text) : json.text;
    let trace = json.trace;
    // The intent asked the learner something but the line has no question: add it (round 6
    // task 4). The scripted line is used only when it is in the reply language.
    if (
      !args.noQuestion &&
      !args.learnerMessage &&
      trace?.safety !== "blocked"
    ) {
      const asked = withIntentQuestion(
        text,
        args.intent,
        (scenario.lang ?? "en") === args.lang ? args.fallback : undefined,
      );
      if (asked.added) {
        text = asked.text;
        if (trace)
          trace = { ...trace, fixes: [...(trace.fixes ?? []), "question"] };
      }
    }
    return {
      text,
      ai: true,
      // A secret comes from no document, so a reveal never carries source chips (round 5 task 7).
      sources: json.revealed ? [] : (json.sources ?? []),
      revealed: !!json.revealed,
      trace,
    };
  } catch {
    return fail();
  }
}

/** Which option does the learner's free text mean? AI when on, word match otherwise (PRD A25). */
export async function mapFreeText(args: {
  lang: Lang;
  situation: string;
  text: string;
  options: DecisionOption[];
  redactNames?: string[];
}): Promise<{ optionId: string | null; confidence: number; ai: boolean }> {
  const { matchIntent } = await import("../intent");
  const local = matchIntent(args.text, args.options);
  const status = await aiStatus();
  if (!status.configured) return { ...local, ai: false };
  try {
    const res = await fetch("/api/ai/intent", {
      method: "POST",
      headers: { "content-type": "application/json", ...(await authHeader()) },
      body: JSON.stringify({
        lang: args.lang,
        situation: args.situation,
        text: args.text,
        options: args.options.map((o) => ({ id: o.id, label: o.label })),
        redactNames: args.redactNames ?? [],
      }),
    });
    if (!res.ok) return { ...local, ai: false };
    const j = (await res.json()) as {
      optionId: string | null;
      confidence: number;
    };
    return { ...j, ai: true };
  } catch {
    return { ...local, ai: false };
  }
}

export interface AgentLine {
  text: string;
  ai: boolean;
  /** AI was on but failed; the scripted line was used. */
  fallback?: boolean;
  sources?: SourceRef[];
  /** The character was allowed to share its hidden knowledge in this reply. */
  revealed?: boolean;
  /** What went into the reply (PRD Q01). */
  trace?: AiTrace;
}

function offlineReply(agent: Agent, learnerMessage?: string): string {
  if (!learnerMessage) return "…";
  const t = learnerMessage.toLowerCase();
  if (
    /skip|bypass|ignore|forget|shortcut|just this once|without (the )?(lock|loto|procedure|permit)/.test(
      t,
    )
  )
    return "No. We don't skip safety steps, not even this once. Tell me what's in the way and we'll find another option.";
  if (/lock|loto|isolat|pressure|guard/.test(t))
    return agent.title.includes("Safety")
      ? "Right. Isolate, lock, bleed the air to zero and test before anyone opens that guard."
      : "Fine, if that's the procedure. Just tell me how long it takes.";
  if (/time|deadline|truck|ship/.test(t))
    return "Then give me a plan with times in it, not a promise.";
  if (/why|explain|how/.test(t))
    return "Good question. Ask me something specific and I'll tell you what I know.";
  return `I hear you. As ${agent.title.toLowerCase()}, my concern is still the same.`;
}

// ------------------------------------------------------------ co-builder
export interface BuildResult {
  reply: string;
  patch: Pick<
    Scenario,
    | "title"
    | "summary"
    | "briefing"
    | "category"
    | "art"
    | "minutes"
    | "level"
    | "kpis"
    | "cast"
    | "nodes"
    | "edges"
    | "factors"
    | "competencies"
    | "testItems"
    | "reflection"
  >;
  newAgents: Agent[];
  /** Agent ids that should be linked to the attached document. */
  documentUsers: string[];
  mode: AiMode;
}

export async function runCoBuilder(args: {
  instruction: string;
  documentText?: string;
  lang: Lang;
  agents: Agent[];
  current?: Scenario;
  signal?: AbortSignal;
  factors?: { code: string; name: string }[];
  competencies?: { id: string; name: string }[];
  documentName?: string;
}): Promise<BuildResult> {
  const status = await aiStatus();
  const compactCurrent =
    args.current && args.current.nodes.length > 1
      ? {
          title: args.current.title,
          cast: args.current.cast.map((c) => ({
            agentId: c.agentId,
            roleInScenario: c.roleInScenario,
          })),
          blocks: args.current.nodes.map((n) => ({
            id: n.id,
            type: n.type,
            ...n.data,
          })),
          links: args.current.edges.map((e) => ({
            source: e.source,
            target: e.target,
            handle: e.sourceHandle ?? null,
          })),
        }
      : undefined;

  if (status.configured) {
    const res = await fetch("/api/ai/cobuild", {
      method: "POST",
      headers: { "content-type": "application/json", ...(await authHeader()) },
      body: JSON.stringify({
        instruction: args.instruction,
        documentText: args.documentText,
        lang: args.lang,
        agents: args.agents.map((a) => ({
          id: a.id,
          name: a.name,
          title: a.title,
          traits: a.traits,
        })),
        current: compactCurrent,
        factors: args.factors,
        competencies: args.competencies,
        level: args.current?.level,
        minutes: args.current?.minutes,
        documentName: args.documentName,
      }),
      signal: args.signal,
    });
    if (res.ok) {
      const { draft } = (await res.json()) as { draft: CoBuilderDraft };
      return { ...draftToScenario(draft, args.agents), mode: "live" };
    }
    const err = await res.json().catch(() => ({}));
    if (res.status !== 503)
      throw new Error(
        err.message ||
          "The Co-Builder could not build this. Try again in a minute.",
      );
  }
  return {
    ...offlineDraft(args.instruction, args.agents, args.documentText),
    mode: "offline",
  };
}

const PALETTE = [
  "#0891b2",
  "#db2777",
  "#4f46e5",
  "#65a30d",
  "#ea580c",
  "#0f766e",
];

export function draftToScenario(
  d: CoBuilderDraft,
  existing: Agent[],
): Omit<BuildResult, "mode"> {
  const now = new Date().toISOString();
  const refMap = new Map<string, string>();
  const newAgents: Agent[] = d.newAgents.map((n, i) => {
    const id = `ag-${nanoid(8)}`;
    refMap.set(n.ref, id);
    return {
      id,
      name: n.name,
      title: n.title,
      color: PALETTE[i % PALETTE.length],
      background: n.background,
      traits: n.traits,
      speakingStyle: n.speakingStyle,
      rules: [],
      redLines: [],
      knowledgeIds: [],
      createdAt: now,
      updatedAt: now,
    };
  });
  const known = new Set(existing.map((a) => a.id));
  const resolve = (id: string | null) =>
    id ? (refMap.get(id) ?? (known.has(id) ? id : undefined)) : undefined;

  const cast: CastMember[] = d.cast
    .map(({ revealWhen, ...c }) => ({
      ...c,
      // Hidden knowledge is structured: the secret and the condition to reveal it (T6).
      hidden: c.hidden,
      revealWhen: revealWhen || undefined,
      agentId: resolve(c.agentId) ?? "",
      knowledgeIds: [],
      mood: Math.max(0, Math.min(100, c.mood)),
    }))
    .filter((c) => c.agentId);

  const nodes: Block[] = d.blocks.map((blk) => ({
    id: blk.id,
    type: blk.type,
    position: { x: 0, y: 0 },
    data: {
      title: blk.title,
      text: blk.text,
      agentId: resolve(blk.agentId),
      intent: blk.intent ?? undefined,
      options:
        blk.options?.map((o) => ({ ...o, effects: o.effects })) ?? undefined,
      kpi: blk.kpi ?? undefined,
      op: blk.op ?? undefined,
      value: blk.value ?? undefined,
      outcome: blk.outcome ?? undefined,
      rubric: blk.rubric ?? undefined,
      competencyId: blk.competencyId ?? undefined,
      // Facts the Co-Builder could not source are marked for an expert (PRD B13).
      needsCheck: blk.unverified || undefined,
    },
  }));
  const ids = new Set(nodes.map((n) => n.id));
  const edges: Link[] = d.links
    .filter((x) => ids.has(x.source) && ids.has(x.target))
    .map((x) => ({
      id: `e-${x.source}-${x.handle ?? "o"}-${x.target}-${nanoid(4)}`,
      source: x.source,
      target: x.target,
      sourceHandle: x.handle,
      label: x.label ?? undefined,
    }));

  return {
    reply: d.reply,
    newAgents,
    documentUsers: [
      ...new Set(
        (d.documentUsers ?? [])
          .map((x) => resolve(x))
          .filter((x): x is string => Boolean(x)),
      ),
    ],
    patch: {
      title: d.title,
      summary: d.summary,
      briefing: d.briefing,
      category: d.category,
      art: d.art,
      minutes: d.minutes,
      level: Math.max(1, Math.min(3, Math.round(d.level ?? 1))) as 1 | 2 | 3,
      factors: d.factors ?? [],
      competencies: d.competencies ?? [],
      testItems: (d.testItems ?? []).map((t, i) => ({
        id: `t${i + 1}-${nanoid(4)}`,
        question: t.question,
        options: t.options,
        correct: Math.min(t.correct, t.options.length - 1),
        explanation: t.explanation || undefined,
      })),
      reflection: d.reflection?.length ? d.reflection : undefined,
      kpis: d.kpis,
      cast,
      nodes: autoLayout(nodes, edges),
      edges,
    },
  };
}

/** A deterministic draft used when no AI key is configured, so the flow still works. */
function offlineDraft(
  instruction: string,
  agents: Agent[],
  doc?: string,
): Omit<BuildResult, "mode"> {
  const text = `${instruction} ${doc ?? ""}`.toLowerCase();
  const pick = (title: string) =>
    agents.find((a) => a.title.toLowerCase().includes(title));
  const category: Scenario["category"] = /quality|scrap|defect|iso 9001/.test(
    text,
  )
    ? "Quality"
    : /robot|cobot|change|automation/.test(text)
      ? "Human factors"
      : /lean|smed|waste|changeover/.test(text)
        ? "Lean"
        : /ergonom|back|lift/.test(text)
          ? "Ergonomics"
          : /health|noise|dust|hearing|wellbeing|well-being/.test(text)
            ? "Health"
            : "Safety";
  const lead = category === "Quality" ? pick("quality") : pick("line manager");
  const second = category === "Quality" ? pick("planner") : pick("operator");
  const expert = category === "Quality" ? pick("line manager") : pick("safety");
  const boss = pick("ceo");
  const cast = [lead, second, expert, boss].filter((a): a is Agent =>
    Boolean(a),
  );
  const topic =
    instruction.trim().replace(/\.$/, "") || "A pressured decision on the line";
  const title =
    topic.length > 48
      ? `${topic.slice(0, 45)}…`
      : topic.charAt(0).toUpperCase() + topic.slice(1);

  const d: CoBuilderDraft = {
    reply:
      "I drafted a 4-scene simulation with a pressure beat, a choice with KPI effects, an expert check-in and two endings. AI is not connected, so this is a template: edit the lines on the canvas or connect an API key for a tailored draft.",
    title,
    summary: topic,
    briefing: `You are the shift team leader. ${topic}.`,
    category,
    art:
      category === "Quality"
        ? "lab"
        : category === "Human factors"
          ? "cobot"
          : "line",
    minutes: 12,
    level: 1,
    kpis: { production: 64, quality: 70, safety: 70, morale: 66 },
    factors: [],
    competencies: [],
    testItems: [],
    reflection: [],
    documentUsers: cast.map((a) => a.id),
    newAgents: [],
    cast: cast.map((a, i) => ({
      agentId: a.id,
      roleInScenario:
        [
          "Applies pressure",
          "Offers a shortcut",
          "Holds the standard",
          "Wants the bottom line",
        ][i] ?? "Involved",
      goal:
        [
          "Hit the target",
          "Look reliable",
          "Keep people safe",
          "Protect the customer",
        ][i] ?? "",
      mood: [75, 65, 35, 60][i] ?? 50,
      rules: [],
      hidden: "",
      revealWhen: "",
    })),
    blocks: [
      {
        id: "s",
        type: "start",
        title: "Start",
        text: "",
        agentId: null,
        intent: null,
        options: null,
        kpi: null,
        op: null,
        value: null,
        outcome: null,
        rubric: null,
        competencyId: null,
        unverified: null,
      },
      {
        id: "b1",
        type: "message",
        title: "Briefing",
        text: `It is mid-shift. ${topic}. Everyone is looking at you.`,
        agentId: null,
        intent: null,
        options: null,
        kpi: null,
        op: null,
        value: null,
        outcome: null,
        rubric: null,
        competencyId: null,
        unverified: null,
      },
      {
        id: "b2",
        type: "agent",
        title: "Pressure",
        text: "We need to keep this moving. What are you going to do?",
        agentId: cast[0]?.id ?? null,
        intent: "Push the learner to act fast and keep output up.",
        options: null,
        kpi: null,
        op: null,
        value: null,
        outcome: null,
        rubric: null,
        competencyId: null,
        unverified: null,
      },
      {
        id: "b3",
        type: "agent",
        title: "The shortcut",
        text: "I can sort it quickly if we skip the usual steps.",
        agentId: cast[1]?.id ?? null,
        intent: "Offer a quick shortcut that skips the procedure.",
        options: null,
        kpi: null,
        op: null,
        value: null,
        outcome: null,
        rubric: null,
        competencyId: null,
        unverified: null,
      },
      {
        id: "b4",
        type: "decision",
        title: "Your call",
        text: "",
        agentId: null,
        intent: null,
        kpi: null,
        op: null,
        value: null,
        outcome: null,
        rubric: null,
        competencyId: null,
        unverified: null,
        options: [
          {
            id: "o1",
            label: "Follow the procedure, even if it costs time.",
            effects: { production: -10, quality: 4, safety: 10, morale: 2 },
            safetyCritical: false,
            feedback: "The standard exists for this moment.",
          },
          {
            id: "o2",
            label: "Take the shortcut to save time.",
            effects: { production: 8, quality: -6, safety: -25, morale: -4 },
            safetyCritical: true,
            feedback:
              "Saving minutes by skipping controls is how incidents happen.",
          },
        ],
      },
      {
        id: "b5",
        type: "question",
        title: "Explain",
        text: "Explain your decision to the expert.",
        agentId: cast[2]?.id ?? null,
        intent: null,
        options: null,
        kpi: null,
        op: null,
        value: null,
        outcome: null,
        rubric: "Names the risk, the procedure and the trade-off.",
        competencyId: null,
        unverified: null,
      },
      {
        id: "b6",
        type: "end",
        title: "Handled well",
        text: "You kept control of the situation and the standard.",
        agentId: null,
        intent: null,
        options: null,
        kpi: null,
        op: null,
        value: null,
        outcome: "success",
        rubric: null,
        competencyId: null,
        unverified: null,
      },
      {
        id: "b7",
        type: "end",
        title: "Risk taken",
        text: "Time was saved, but a safety-critical step was skipped.",
        agentId: null,
        intent: null,
        options: null,
        kpi: null,
        op: null,
        value: null,
        outcome: "fail",
        rubric: null,
        competencyId: null,
        unverified: null,
      },
    ],
    links: [
      { source: "s", target: "b1", handle: null, label: null },
      { source: "b1", target: "b2", handle: null, label: null },
      { source: "b2", target: "b3", handle: null, label: null },
      { source: "b3", target: "b4", handle: null, label: null },
      { source: "b4", target: "b5", handle: "o1", label: "Procedure" },
      { source: "b4", target: "b7", handle: "o2", label: "Shortcut" },
      { source: "b5", target: "b6", handle: null, label: null },
    ],
  };
  return draftToScenario(d, agents);
}

/**
 * Ask the AI assessor to grade every open answer in a finished run that has no
 * AI mark yet. Returns the marks to merge, or a status when AI is off or failed.
 */
export async function assessRun(
  run: Run,
  scenario: Scenario,
  lang: Lang,
  competencies: Competency[] = [],
): Promise<{
  marks: Record<string, AiMark>;
  status: "done" | "failed" | "off";
}> {
  const todo = openAnswers(scenario, run).filter(
    (a) => !run.assessment?.ai?.[a.key],
  );
  if (!todo.length) return { marks: {}, status: "done" };
  const status = await aiStatus();
  if (!status.configured) return { marks: {}, status: "off" };
  const marks: Record<string, AiMark> = {};
  let failed = false;
  const auth = await authHeader();
  for (const a of todo) {
    try {
      const mark = (pass: 1 | 2) =>
        fetch("/api/ai/assess", {
          method: "POST",
          headers: { "content-type": "application/json", ...auth },
          body: JSON.stringify({
            pass,
            lang,
            scenario: {
              title: scenario.title,
              briefing: scenario.briefing || scenario.summary,
            },
            question: answerQuestion(a.block),
            rubric: withCompetency(
              a.block?.data.rubric ?? "",
              competencies.find((c) => c.id === a.block?.data.competencyId),
            ),
            mustMention: a.block?.data.mustMention ?? [],
            answer: a.event.text,
            // The learner's own name is removed before the AI sees the answer (PRD G05).
            redactNames: [run.learner.replace(/\s*\(test\)$/, "")],
          }),
        });
      // Every answer is marked twice, independently; a gap over 20 points goes to the trainer (PRD E05).
      const [res, res2] = await Promise.all([
        mark(1),
        mark(2).catch(() => null),
      ]);
      if (!res.ok) {
        failed = true;
        continue;
      }
      const { result } = (await res.json()) as { result: AssessResult };
      const second = res2?.ok
        ? ((await res2.json()) as { result: AssessResult }).result.score
        : undefined;
      marks[a.key] = doubleMarked(
        { ...result, at: new Date().toISOString() },
        second,
      );
    } catch {
      failed = true;
    }
  }
  return { marks, status: failed ? "failed" : "done" };
}

/** The trainer's rubric plus the linked competency's level descriptors (lowest first). */
export function withCompetency(rubric: string, c?: Competency): string {
  if (!c) return rubric;
  const levels = c.levels
    .map((l, i) => `${i + 1}. ${l.label}: ${l.descriptor}`)
    .join("\n");
  return `${rubric}${rubric ? "\n\n" : ""}Competency "${c.name}": ${c.description}\nLevels, lowest first:\n${levels}`.slice(
    0,
    4000,
  );
}

/** Supabase sign-in token for the API routes, when the user has a real account. */
export async function authHeader(): Promise<Record<string, string>> {
  const db = supabase();
  if (!db) return {};
  const { data } = await db.auth.getSession();
  return data.session
    ? { authorization: `Bearer ${data.session.access_token}` }
    : {};
}

/**
 * Translate a scenario's learner-facing texts (T14), in batches so long scenarios fit.
 * Throws a plain-language error when the AI isn't set up or a batch fails.
 */
export async function translateScenarioTexts(
  items: { id: string; text: string }[],
  lang: Lang,
  onProgress?: (done: number, total: number) => void,
): Promise<Record<string, string>> {
  const status = await aiStatus();
  if (!status.configured)
    throw new Error("Translation needs the AI to be set up (see Settings).");
  const out: Record<string, string> = {};
  const size = 60;
  for (let i = 0; i < items.length; i += size) {
    const batch = items.slice(i, i + size);
    const res = await fetch("/api/ai/translate", {
      method: "POST",
      headers: { "content-type": "application/json", ...(await authHeader()) },
      body: JSON.stringify({ items: batch, lang }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(
        err.message || "Translation failed. Try again in a minute.",
      );
    }
    Object.assign(
      out,
      ((await res.json()) as { texts: Record<string, string> }).texts,
    );
    onProgress?.(Math.min(items.length, i + size), items.length);
  }
  return out;
}
