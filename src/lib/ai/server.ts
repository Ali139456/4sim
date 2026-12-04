import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";

// One place for every AI call (PRD NFR-18: provider abstraction).
// GEMINI_API_KEY set -> Google Gemini. Otherwise ANTHROPIC_API_KEY -> Claude.

const GEMINI_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
export const AI_PROVIDER: "gemini" | "anthropic" = GEMINI_KEY ? "gemini" : "anthropic";
// Chat model (fast) and builder model (stronger). Override with AI_MODEL / AI_BUILD_MODEL.
export const AI_MODEL =
  process.env.AI_MODEL || (AI_PROVIDER === "gemini" ? "gemini-3.5-flash-lite" : "claude-opus-5-5");
const BUILD_MODEL =
  process.env.AI_BUILD_MODEL || (AI_PROVIDER === "gemini" ? process.env.AI_MODEL || "gemini-3.8-flash" : AI_MODEL);

export function aiConfigured() {
  return Boolean(GEMINI_KEY || process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

/** Provider error with an HTTP status, so routes can map 429 etc. */
export class AiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// ---------------------------------------------------------------- gemini
type GeminiOpts = {
  model: string;
  system: string;
  user: string;
  maxTokens: number;
  thinking: "MINIMAL" | "LOW" | "MEDIUM";
  jsonSchema?: object;
};

async function gemini(o: GeminiOpts): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(o.model)}:generateContent`;
  const generationConfig: Record<string, unknown> = { maxOutputTokens: o.maxTokens };
  // thinkingLevel only exists on Gemini 3+; older ids reject it.
  if (!/^gemini-[12]\./.test(o.model)) generationConfig.thinkingConfig = { thinkingLevel: o.thinking };
  // Strict schema decoding was very slow (~10 tokens/s) on large schemas, so by
  // default the schema goes in the prompt and zod validates. AI_STRICT_SCHEMA=on restores it.
  const strict = process.env.AI_STRICT_SCHEMA === "on";
  if (o.jsonSchema) {
    generationConfig.responseMimeType = "application/json";
    if (strict) generationConfig.responseJsonSchema = o.jsonSchema;
  }
  const userText =
    o.jsonSchema && !strict
      ? `${o.user}

Return only JSON that matches this JSON Schema exactly (every property required; use null where allowed):
${JSON.stringify(o.jsonSchema)}`
      : o.user;
  const body = (cfg: Record<string, unknown>, user: string) =>
    JSON.stringify({
      systemInstruction: { parts: [{ text: o.system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: cfg,
    });
  const send = (b: string) =>
    fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": GEMINI_KEY }, body: b });

  const t0 = Date.now();
  let res = await send(body(generationConfig, userText));
  // If the schema itself is refused, retry with the schema written into the prompt.
  if (res.status === 400 && o.jsonSchema && strict) {
    console.warn(`[ai] ${o.model} schema refused after ${Date.now() - t0}ms: ${(await res.clone().text()).slice(0, 200)}`);
    const rest = { ...generationConfig };
    delete rest.responseJsonSchema;
    res = await send(body(rest, `${o.user}

Return only JSON that matches this JSON Schema:
${JSON.stringify(o.jsonSchema)}`));
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new AiError(res.status, `Gemini ${res.status}: ${detail.slice(0, 300)}`);
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
    usageMetadata?: Record<string, number>;
  };
  console.log(`[ai] ${o.model} ${Date.now() - t0}ms usage=${JSON.stringify(data.usageMetadata ?? {})}`);
  if (data.promptFeedback?.blockReason) throw new AiError(422, `blocked: ${data.promptFeedback.blockReason}`);
  const c = data.candidates?.[0];
  const text = (c?.content?.parts ?? [])
    .filter((p) => !p.thought && p.text)
    .map((p) => p.text)
    .join("")
    .trim();
  if (!text) throw new AiError(502, `empty reply (${c?.finishReason ?? "no candidate"})`);
  return text;
}

/** JSON Schema from zod, without keys Gemini does not use. */
function geminiSchema(schema: z.ZodType): object {
  const strip = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(strip);
    if (v && typeof v === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(v)) {
        if (k === "$schema" || k === "additionalProperties") continue;
        out[k] = strip(val);
      }
      return out;
    }
    return v;
  };
  return strip(z.toJSONSchema(schema)) as object;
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

  const userText = `Conversation so far:
${transcript}

Current plant indicators (0–100): ${kpiLine}

${instruction}`;
  if (AI_PROVIDER === "gemini") {
    const out = await gemini({ model: AI_MODEL, system: agentSystemPrompt(i), user: userText, maxTokens: 2000, thinking: "MINIMAL" });
    return out.replace(/^["“]|["”]$/g, "") || "…";
  }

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

  if (AI_PROVIDER === "gemini") {
    const out = await gemini({
      model: BUILD_MODEL,
      system: COBUILDER_SYSTEM,
      user: parts.join("\n\n"),
      maxTokens: 32000,
      // Less thinking = faster drafts. Override with AI_BUILD_THINKING (MINIMAL, LOW, MEDIUM).
      thinking: (process.env.AI_BUILD_THINKING as GeminiOpts["thinking"]) || "LOW",
      jsonSchema: geminiSchema(DraftSchema),
    });
    return DraftSchema.parse(JSON.parse(out.replace(/^```(?:json)?\s*|\s*```$/g, "")));
  }

  const stream = getClient().beta.messages.stream({
    model: BUILD_MODEL,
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
