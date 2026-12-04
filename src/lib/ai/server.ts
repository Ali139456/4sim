import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";

// One place for every AI call (PRD NFR-18: provider abstraction). Swap the
// client here for Bedrock EU later without touching the rest of the app.

export const AI_MODEL = process.env.AI_MODEL || "claude-opus-5-5";

export function aiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

let client: Anthropic | null = null;
function getClient() {
  if (!client) client = new Anthropic();
  return client;
}

const LANG_NAME: Record<string, string> = {
  en: "English",
  fi: "Finnish",
  el: "Greek",
  it: "Italian",
  sr: "Serbian (Latin script)",
};

// ------------------------------------------------------------ agent reply
export interface AgentReplyInput {
  lang: string;
  agent: {
    name: string;
    title: string;
    background: string;
    traits: string[];
    speakingStyle: string;
    rules: string[];
    redLines: string[];
  };
  cast?: {
    roleInScenario: string;
    goal: string;
    mood: number;
    rules: string[];
    hidden: string;
  } | null;
  scenario: { title: string; briefing: string };
  others: { name: string; title: string }[];
  knowledge: { title: string; content: string }[];
  transcript: string[]; // already formatted "Name: text" lines, oldest first
  kpis: Record<string, number>;
  intent?: string; // the line the author wants (scripted beat)
  learnerMessage?: string; // free text the learner just said to this agent
}

function agentSystemPrompt(i: AgentReplyInput) {
  const a = i.agent;
  const c = i.cast;
  const knowledge = i.knowledge.length
    ? i.knowledge.map((k) => `### ${k.title}\n${k.content}`).join("\n\n")
    : "(no documents linked)";
  return `You are voicing one character in a workplace training simulation for manufacturing. A learner is practising decisions. Stay in character and keep every reply short.

# Your character
Name: ${a.name}
Job: ${a.title}
Background: ${a.background}
Personality: ${a.traits.join(", ") || "not specified"}
How you talk: ${a.speakingStyle || "naturally"}
Rules you always follow: ${a.rules.join(" | ") || "none"}
Never do or say: ${a.redLines.join(" | ") || "nothing specific"}

# In this simulation: "${i.scenario.title}"
Situation: ${i.scenario.briefing}
${c ? `Your role here: ${c.roleInScenario}
Your goal: ${c.goal}
Stress level right now: ${c.mood}/100 (0 calm, 100 very stressed)
Rules in this simulation: ${c.rules.join(" | ") || "none"}
Something you know but only reveal if asked well: ${c.hidden || "nothing"}` : ""}
Other people here: ${i.others.map((o) => `${o.name} (${o.title})`).join(", ") || "none"}

# Approved knowledge you can draw on
${knowledge}

# How to answer
- Reply in ${LANG_NAME[i.lang] ?? "English"}.
- Speak only as ${a.name}, in the first person, 1–3 sentences, like real speech on a factory floor.
- No stage directions, no quotation marks, no name prefix.
- Only state facts that are in the situation or the knowledge above. If you don't know, say so in character.
- You do not score the learner and you never mention being an AI, a simulation or a game.
- Never encourage anything unsafe beyond what your character would plausibly say; never give medical advice.`;
}

export async function agentReply(i: AgentReplyInput): Promise<string> {
  const instruction = i.learnerMessage
    ? `The learner (shift team leader) says to you: "${i.learnerMessage}"\nRespond as ${i.agent.name}.`
    : `Say your next line. What you want to get across: ${i.intent || "react to what just happened"}.`;

  const transcript = i.transcript.length ? i.transcript.slice(-14).join("\n") : "(nothing said yet)";
  const kpiLine = Object.entries(i.kpis)
    .map(([k, v]) => `${k} ${v}`)
    .join(", ");

  const response = await getClient().beta.messages.create({
    model: AI_MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low" },
    system: [{ type: "text", text: agentSystemPrompt(i), cache_control: { type: "ephemeral" } }],
    messages: [
      {
        role: "user",
        content: `Conversation so far:\n${transcript}\n\nCurrent plant indicators (0–100): ${kpiLine}\n\n${instruction}`,
      },
    ],
  });

  if (response.stop_reason === "refusal") return "Let's get back to the line.";
  const text = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join(" ")
    .trim();
  return text.replace(/^["“]|["”]$/g, "") || "…";
}

// ---------------------------------------------------------------- co-builder
const KpiEffects = z.object({
  production: z.number(),
  quality: z.number(),
  safety: z.number(),
  morale: z.number(),
});

const DraftSchema = z.object({
  reply: z.string().describe("Two or three sentences to the educator: what you built and what to check."),
  title: z.string(),
  summary: z.string(),
  briefing: z.string(),
  category: z.enum(["Safety", "Quality", "Lean", "Human factors", "Ergonomics"]),
  art: z.enum(["line", "warehouse", "cobot", "mezzanine", "lab", "packing"]),
  minutes: z.number(),
  kpis: KpiEffects,
  newAgents: z.array(
    z.object({
      ref: z.string().describe("Temporary id like new-1, used in cast and blocks"),
      name: z.string(),
      title: z.string(),
      background: z.string(),
      traits: z.array(z.string()),
      speakingStyle: z.string(),
    }),
  ),
  cast: z.array(
    z.object({
      agentId: z.string().describe("An existing agent id, or a ref from newAgents"),
      roleInScenario: z.string(),
      goal: z.string(),
      mood: z.number(),
      rules: z.array(z.string()),
      hidden: z.string(),
    }),
  ),
  blocks: z.array(
    z.object({
      id: z.string(),
      type: z.enum(["start", "message", "agent", "decision", "question", "condition", "end"]),
      title: z.string(),
      text: z.string(),
      agentId: z.string().nullable(),
      intent: z.string().nullable(),
      options: z
        .array(
          z.object({
            id: z.string(),
            label: z.string(),
            effects: KpiEffects,
            safetyCritical: z.boolean(),
            feedback: z.string(),
          }),
        )
        .nullable(),
      kpi: z.enum(["production", "quality", "safety", "morale"]).nullable(),
      op: z.enum(["<", ">="]).nullable(),
      value: z.number().nullable(),
      outcome: z.enum(["success", "partial", "fail"]).nullable(),
      rubric: z.string().nullable(),
    }),
  ),
  links: z.array(
    z.object({
      source: z.string(),
      target: z.string(),
      handle: z.string().nullable().describe("Option id for decisions, 'yes'/'no' for conditions, otherwise null"),
      label: z.string().nullable(),
    }),
  ),
});

export type CoBuilderDraft = z.infer<typeof DraftSchema>;

export interface CoBuildInput {
  instruction: string;
  documentText?: string;
  lang: string;
  agents: { id: string; name: string; title: string; traits: string[] }[];
  current?: unknown; // the scenario being edited, compact JSON
}

const COBUILDER_SYSTEM = `You design branching training simulations for manufacturing (Lean, safety, quality, human factors). An educator describes what they want; you return the complete simulation as JSON.

Building blocks:
- start: exactly one, first.
- message: narration shown to the learner (scene setting, what happens).
- agent: one character speaks. Set agentId and an "intent" (what they want to get across) plus a scripted "text" fallback line.
- decision: the learner chooses. 2–3 options, each with KPI effects between -30 and +15 and short feedback. Mark an option safetyCritical when it breaks a safety rule.
- question: the learner answers in free text to a character (agentId). Give a rubric describing a good answer.
- condition: branch on a KPI (kpi, op "<" or ">=", value) with links handled "yes" and "no".
- end: an outcome (success, partial or fail) with a closing text.

Rules:
- Several different characters must speak inside the simulation, and they react to each other. Cast 3–5 characters.
- Prefer existing agents (use their ids). Create newAgents only for roles that don't exist.
- Every non-end block has an outgoing link; every decision option has its own link (handle = option id).
- Block ids are short (b1, b2…). Option ids are unique across the whole simulation (o1, o2…).
- KPIs start between 55 and 80.
- Facts must be realistic for a European factory; follow the educator's document closely when one is given.
- Write all learner-facing text in the requested language.`;

export async function coBuild(i: CoBuildInput): Promise<CoBuilderDraft> {
  const agentList = i.agents.map((a) => `- ${a.id}: ${a.name}, ${a.title} (${a.traits.join(", ")})`).join("\n");
  const parts = [
    `Language for learner-facing text: ${LANG_NAME[i.lang] ?? "English"}`,
    `Existing agents:\n${agentList}`,
    i.current ? `Current simulation (revise it rather than starting over):\n${JSON.stringify(i.current)}` : "",
    i.documentText ? `Source document from the educator:\n"""\n${i.documentText.slice(0, 60000)}\n"""` : "",
    `Educator's request: ${i.instruction}`,
  ].filter(Boolean);

  const stream = getClient().beta.messages.stream({
    model: AI_MODEL,
    max_tokens: 32000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(DraftSchema) },
    system: COBUILDER_SYSTEM,
    messages: [{ role: "user", content: parts.join("\n\n") }],
  });
  const message = await stream.finalMessage();
  if (message.stop_reason === "refusal") throw new Error("The request was declined. Try rephrasing it.");
  const text = message.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  return DraftSchema.parse(JSON.parse(text));
}
