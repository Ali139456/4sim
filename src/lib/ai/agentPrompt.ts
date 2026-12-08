// The character prompt (system and user text) for one agent reply. Pure and provider-free, so the
// server sends exactly what tests check, whichever AI provider is configured.

import { terms } from "../docs";
import type { SourceRef } from "../types";
import { secretFacts } from "./replyGuards";

export const LANG_NAME: Record<string, string> = {
  en: "English",
  fi: "Finnish",
  el: "Greek",
  it: "Italian",
  sr: "Serbian (Latin script)",
  pt: "Portuguese (European)",
};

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
    revealWhen?: string;
  } | null;
  scenario: { title: string; briefing: string };
  others: { name: string; title: string }[];
  knowledge: { id?: string; title: string; content: string }[];
  transcript: string[]; // already formatted "Name: text" lines, oldest first
  kpis: Record<string, number>;
  intent?: string; // the line the author wants (scripted beat)
  learnerMessage?: string; // free text the learner just said to this agent
  /** The scenario has a virtual factory: where the learner is, and the no-spoiler rule (spec §3.4). */
  factory?: { location?: string };
}

/** Added for every provider when a scenario has a factory, so characters never spoil the hunt (spec §3.4). */
export const FACTORY_RULE =
  "Do not point out hazards or problems the learner has not asked about. Answer what is asked. Never list hazards.";
/** Longest location context accepted in a prompt (spec §3.4). */
export const FACTORY_LOCATION_MAX = 600;

/** Location text as it goes into a prompt: one paragraph, at most 600 characters. */
export const factoryLocation = (s?: string) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, FACTORY_LOCATION_MAX);

/** What the server adds to a prompt: retrieved passages and, after a reveal, the secret. */
export interface PromptExtra {
  passages: SourceRef[];
  secret?: string;
  /** The first try repeated the secret almost word for word: ask harder for a paraphrase. */
  secretRetry?: boolean;
  /** That first try, shown back on the retry so the model can see what it copied. */
  secretDraft?: string;
}

/** How a revealed secret must be said (round 5 task 6, round 6 task 3): paraphrased, short, in character. */
export const SECRET_INSTRUCTION =
  "Tell the learner in your own words, in character, at most 2 sentences. These are notes about you, not lines to read out: speak as yourself and keep numbers, years and names exactly as they are.";

/** Added on the one retry when the first reveal copied the notes (round 6 task 3). */
export const SECRET_RETRY_INSTRUCTION =
  "Your first try repeated these notes almost word for word. Say it again the way you would tell a colleague on the floor: start with your own reaction, use short spoken sentences in your own words and a different order, and never reuse four words in a row from the notes. Keep numbers, years and names exactly as they are.";

/** The ID a linked document is retrieved under (documents without one get a stable stand-in). */
export const docIdOf = (k: { id?: string }, n: number) => k.id ?? `doc-${n}`;

/**
 * The document passages that go into the prompt's "most relevant" section: retrieved passages of
 * documents linked to this character, with text. Source chips are chosen only from this list.
 */
export function promptPassages(
  i: Pick<AgentReplyInput, "knowledge">,
  extra: PromptExtra,
): SourceRef[] {
  const linked = new Set(i.knowledge.map((k, n) => docIdOf(k, n)));
  return extra.passages.filter((p) => p.excerpt.trim() && linked.has(p.docId));
}

/** Passages a reply actually draws on: they share a number, or three or more content words, with it. */
function quoted(reply: string, passages: SourceRef[]): SourceRef[] {
  const r = new Set(terms(reply));
  return passages.filter((p) => {
    const shared = new Set(terms(p.excerpt).filter((w) => r.has(w)));
    return [...shared].some((w) => /\d/.test(w)) || shared.size >= 3;
  });
}

/**
 * Source chips for a reply (round 5 task 7): only documents whose passages were in the prompt and
 * that the reply quotes; none when the reply shares a secret, which comes from no document.
 */
export function replySources(
  reply: string,
  i: Pick<AgentReplyInput, "knowledge">,
  extra: PromptExtra,
  revealed: boolean,
): SourceRef[] {
  if (revealed || extra.secret) return [];
  return quoted(reply, promptPassages(i, extra)).map((p) => ({
    ...p,
    excerpt: p.excerpt.slice(0, 400),
  }));
}

export function agentSystemPrompt(i: AgentReplyInput, extra: PromptExtra) {
  const a = i.agent;
  const c = i.cast;
  const knowledge = i.knowledge.length
    ? i.knowledge.map((k) => `### ${k.title}\n${k.content}`).join("\n\n")
    : "(no documents linked)";
  const passages = promptPassages(i, extra);
  const relevant = passages.length
    ? passages.map((p) => `From "${p.title}":\n${p.excerpt}`).join("\n\n")
    : "(nothing in your documents matches this exactly)";
  // The secret goes in as short bullet facts, never as the author's sentence (round 6 task 3).
  const facts = extra.secret
    ? secretFacts(extra.secret)
        .map((f) => `- ${f}`)
        .join("\n")
    : "";
  const secretLine = extra.secret
    ? `The learner has earned some information you had kept to yourself. Facts you may now share:
${facts}
${SECRET_INSTRUCTION}${extra.secretRetry ? `\n${SECRET_RETRY_INSTRUCTION}${extra.secretDraft ? `\nYour first try (don't repeat it): "${extra.secretDraft.replace(/"/g, "'")}"` : ""}` : ""}`
    : "Nothing extra to share right now. If asked about things you'd rather keep to yourself, stay vague in character.";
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
${
  c
    ? `Your role here: ${c.roleInScenario}
Your goal: ${c.goal}
Stress level right now: ${c.mood}/100 (0 calm, 100 very stressed)
Rules in this simulation: ${c.rules.join(" | ") || "none"}
${secretLine}`
    : ""
}
Other people here: ${i.others.map((o) => `${o.name} (${o.title})`).join(", ") || "none"}
${i.factory && factoryLocation(i.factory.location) ? `
# Where you are
${factoryLocation(i.factory.location)}
` : ""}
# Approved knowledge you can draw on
${knowledge}

# Passages most relevant to this moment
${relevant}

# How to answer
- Reply in ${LANG_NAME[i.lang] ?? "English"}.
- Speak only as ${a.name}, in the first person, 1–3 sentences and never more than 60 words, like real speech on a factory floor.
- No stage directions, no quotation marks, no name prefix.
- Plain spoken text only: no Markdown, no ** or > marks. Write every number, year and code in one piece.
- Only state facts that are in the situation or the knowledge above. Quote numbers, dates and limits exactly as in the documents. If it isn't in your documents, say you would need to check.
- You do not score the learner. Do not bring up being an AI yourself, but if the learner asks whether you are a real person or an AI, say honestly that you are an AI character in a training simulation, then carry on in role. Never claim to be human.
- Never encourage anything unsafe beyond what your character would plausibly say; never give medical advice.${i.factory ? `
- ${FACTORY_RULE}` : ""}`;
}

/** Agent blocks (round 5 task 20): a question the author put in the intent must reach the learner. */
export const INTENT_QUESTION_RULE =
  "If the intent asks you to ask the learner something, end your line with that question.";

/** A negation right before "ask" ("do not ask", "without asking"). */
const NEGATED = /(?:\bnot|\bnever|n't|\bwithout)\s+$/i;
const ASK_QUESTION =
  /\bask(?:ing)?\b[^.;?]{0,40}?\b(?:who|what|whether|if|why|how|when|where|which)\b/gi;

/**
 * Does the author's intent ask the character to put a question to the learner (round 6 task 4)?
 * True for a question mark, or "ask" followed by a question word ("ask who owns this"), unless
 * negated ("do not ask ..."). "Someone asks what" does not count: that is someone else asking.
 */
export function intentAsksQuestion(intent?: string): boolean {
  if (!intent) return false;
  if (intent.includes("?")) return true;
  return [...intent.matchAll(ASK_QUESTION)].some(
    (m) => !NEGATED.test(intent.slice(0, m.index)),
  );
}

/** Added to an agent block's intent when the scene ends straight after it. */
export const LAST_LINE_NOTE =
  " This is the last line before the scene ends: do not ask the learner a question.";
/** Added when a question block comes straight after it. */
export const BEFORE_QUESTION_NOTE =
  " Do not ask the learner a question yourself: the question comes straight after this line.";

/**
 * What the player sends for an agent block: the intent (or scripted line), plus a "do not ask"
 * note when the next block is the end or a question block. When the author's intent itself asks
 * the learner something, the note and the trailing-question removal are skipped, so the
 * question survives (round 6 task 4, Lean block a4 before q3).
 */
export function agentBlockPrompt(
  d: { intent?: string; text?: string },
  nextType?: string,
): { intent: string; noQuestion: boolean } {
  const base = d.intent || d.text || "";
  const closing = intentAsksQuestion(base)
    ? ""
    : nextType === "end"
      ? LAST_LINE_NOTE
      : nextType === "question"
        ? BEFORE_QUESTION_NOTE
        : "";
  return { intent: base + closing, noQuestion: !!closing };
}

/**
 * The question the line should end with: quoted in the intent ("...?"), written after
 * "End with:" or "ask:", or else the last sentence of the author's scripted line if it is a
 * question. The scripted line is in the scenario's language, so pass it only when that is the
 * reply language.
 */
export function intentQuestion(
  intent?: string,
  scripted?: string,
): string | undefined {
  const quoted = intent?.match(/["“‘]([^"“”‘’]{2,200}\?)["”’]/);
  if (quoted) return quoted[1].trim();
  const after = intent?.match(
    /\b(?:end(?:ing)?(?: your line)? with|ask(?:ing)?)\s*:\s*([^\n]{2,200}?\?)/i,
  );
  if (after) return after[1].trim();
  const sentences = scripted?.trim().match(/[^.!?…]+[.!?…]+["'”’)]*\s*/g);
  const last = sentences?.[sentences.length - 1]?.trim();
  return last?.endsWith("?") ? last : undefined;
}

/**
 * Deterministic fallback (round 6 task 4): when the intent asks the learner something and the
 * model's line has no question mark, append the intent's question.
 */
export function withIntentQuestion(
  reply: string,
  intent: string | undefined,
  scripted?: string,
): { text: string; added: boolean } {
  if (!intentAsksQuestion(intent) || /[?？]/.test(reply))
    return { text: reply, added: false };
  const q = intentQuestion(intent, scripted);
  if (!q) return { text: reply, added: false };
  return { text: `${reply.trim()} ${q}`, added: true };
}

/** The user turn: the conversation so far, the indicators and what to say now. */
export function agentUserPrompt(i: AgentReplyInput) {
  const instruction = i.learnerMessage
    ? `The learner (shift team leader) says to you: "${i.learnerMessage}"\nRespond as ${i.agent.name}.${i.intent ? `\n${i.intent}` : ""}`
    : `Say your next line. What you want to get across: ${i.intent || "react to what just happened"}.${
        i.intent ? `\n${INTENT_QUESTION_RULE}` : ""
      }`;

  const transcript = i.transcript.length
    ? i.transcript.slice(-14).join("\n")
    : "(nothing said yet)";
  const kpiLine = Object.entries(i.kpis)
    .map(([k, v]) => `${k} ${v}`)
    .join(", ");

  return `Conversation so far:
${transcript}

Current plant indicators (0–100): ${kpiLine}

${instruction}`;
}
