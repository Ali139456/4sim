import { describe, expect, it, vi } from "vitest";
import {
  agentBlockPrompt,
  agentSystemPrompt,
  agentUserPrompt,
  BEFORE_QUESTION_NOTE,
  INTENT_QUESTION_RULE,
  intentAsksQuestion,
  intentQuestion,
  LAST_LINE_NOTE,
  SECRET_INSTRUCTION,
  SECRET_RETRY_INSTRUCTION,
  withIntentQuestion,
  type AgentReplyInput,
} from "../ai/agentPrompt";
import { gateSecret } from "../ai/secrets";
import { DEMO_PACKS } from "../demoPacks";

const pack = DEMO_PACKS.find((p) => p.scenario.id === "sc-nh3-leak")!;
const castMember = pack.scenario.cast.find((c) => c.hidden?.trim())!;
const agent = pack.agents.find((a) => a.id === castMember.agentId)!;

const input = (over: Partial<AgentReplyInput> = {}): AgentReplyInput => ({
  lang: "en",
  agent: {
    name: agent.name,
    title: agent.title,
    background: agent.background,
    traits: agent.traits,
    speakingStyle: agent.speakingStyle,
    rules: agent.rules,
    redLines: agent.redLines,
  },
  cast: {
    roleInScenario: castMember.roleInScenario,
    goal: castMember.goal,
    mood: castMember.mood,
    rules: castMember.rules,
    hidden: castMember.hidden ?? "",
    revealWhen: castMember.revealWhen,
  },
  scenario: { title: pack.scenario.title, briefing: pack.scenario.briefing },
  others: [],
  knowledge: [],
  transcript: [],
  kpis: { safety: 70 },
  ...over,
});

describe("secret reveals are paraphrased (round 5 task 6)", () => {
  it("passes a revealed secret as background facts with the paraphrase instruction", async () => {
    // Mocked AI classifier: the learner's question meets the reveal condition.
    const classify = vi.fn(async () => true);
    const gate = await gateSecret(
      input().cast,
      "What do you know that you haven't told me?",
      "",
      classify,
    );
    expect(gate.reveal).toBe(true);
    const prompt = agentSystemPrompt(input(), {
      passages: [],
      secret: gate.secret,
    });
    expect(prompt).toContain(
      "in your own words, in character, at most 2 sentences",
    );
    // "Don't copy the wording" invited the model to break numbers up ("2>**0**19", round 6 task 2).
    expect(prompt).not.toContain("don't copy the wording");
    expect(prompt).toContain("no ** or > marks");
    expect(prompt).toContain(SECRET_INSTRUCTION);
    expect(prompt).not.toContain(SECRET_RETRY_INSTRUCTION);
    // Bullet facts, not the author's sentence (round 6 task 3).
    expect(prompt).toContain("Facts you may now share:\n- ");
    expect(prompt).toContain("- She regrets it\n");
    expect(prompt).not.toContain(castMember.hidden!.trim());
  });

  it("adds the stronger instruction on the one retry", () => {
    const prompt = agentSystemPrompt(input(), {
      passages: [],
      secret: castMember.hidden,
      secretRetry: true,
      secretDraft: "a \"copied\" first try",
    });
    expect(prompt).toContain(SECRET_RETRY_INSTRUCTION);
    expect(prompt).toContain(`Your first try (don't repeat it): "a 'copied' first try"`);
  });

  it("keeps the secret and the instruction out of the prompt without a reveal", async () => {
    const gate = await gateSecret(input().cast, "Hello", "", async () => false);
    const prompt = agentSystemPrompt(input(), {
      passages: [],
      secret: gate.secret,
    });
    expect(prompt).not.toContain(SECRET_INSTRUCTION);
    expect(prompt).not.toContain(castMember.hidden!.trim());
  });
});

describe("agent intent keeps its question (round 5 task 20)", () => {
  const intent =
    "Point out that nobody has taken charge of the isolation valve. End with: Who owns that?";

  it("tells the character to end with the intent's question on agent blocks", () => {
    const prompt = agentUserPrompt(input({ intent }));
    expect(prompt).toContain(
      "If the intent asks you to ask the learner something, end your line with that question.",
    );
    expect(prompt).toContain(INTENT_QUESTION_RULE);
    expect(prompt).toContain(intent);
  });

  it("leaves replies to the learner and lines without an intent unchanged", () => {
    expect(
      agentUserPrompt(input({ intent, learnerMessage: "Who should do it?" })),
    ).not.toContain(INTENT_QUESTION_RULE);
    expect(agentUserPrompt(input())).not.toContain(INTENT_QUESTION_RULE);
  });
});

describe("Outi's question survives on Lean block a4 (round 6 task 4)", () => {
  const lean = DEMO_PACKS.find((p) => p.scenario.id === "sc-lean-smed")!;
  const a4 = lean.scenario.nodes.find((b) => b.id === "a4")!;
  const nextId = lean.scenario.edges.find((e) => e.source === "a4")!.target;
  const nextType = lean.scenario.nodes.find((b) => b.id === nextId)!.type;

  it("sends the intent with the question rule and no 'do not ask' note", () => {
    expect(nextType).toBe("question"); // a4 leads straight into q3
    expect(intentAsksQuestion(a4.data.intent)).toBe(true);
    const line = agentBlockPrompt(a4.data, nextType);
    expect(line.noQuestion).toBe(false);
    expect(line.intent).toBe(a4.data.intent);
    const prompt = agentUserPrompt(input({ intent: line.intent }));
    expect(prompt).toContain(
      "\nIf the intent asks you to ask the learner something, end your line with that question.",
    );
    expect(prompt).not.toMatch(/do not ask|Unless you are told/i);
  });

  it("appends the question when the mocked model drops it", () => {
    const reply =
      "Just so we are clear, the air gauge has to be calibrated and checked every morning, and the full CMM report still follows within the shift.";
    const r = withIntentQuestion(reply, a4.data.intent, a4.data.text);
    expect(r.added).toBe(true);
    expect(r.text).toBe(`${reply} Who owns that?`);
    // A reply that already asks, or no scripted line in the reply language: unchanged.
    const asks = "Who is taking the gauge?";
    expect(withIntentQuestion(asks, a4.data.intent, a4.data.text).added).toBe(
      false,
    );
    expect(withIntentQuestion(reply, a4.data.intent, undefined).added).toBe(
      false,
    );
  });

  it("takes a quoted or 'End with:' question from the intent", () => {
    expect(intentQuestion('Close by asking "Who owns that?" firmly.')).toBe(
      "Who owns that?",
    );
    expect(
      intentQuestion(
        "Point out that nobody has taken charge of the valve. End with: Who owns that?",
      ),
    ).toBe("Who owns that?");
  });

  it("keeps the 'do not ask' note for intents that ask nothing", () => {
    const elina = DEMO_PACKS.find(
      (p) => p.scenario.id === "sc-nh3-leak",
    )!.scenario.nodes.find((b) => b.id === "a4")!;
    expect(intentAsksQuestion(elina.data.intent)).toBe(false);
    expect(agentBlockPrompt(elina.data, "question")).toEqual({
      intent: elina.data.intent + BEFORE_QUESTION_NOTE,
      noQuestion: true,
    });
    expect(agentBlockPrompt(elina.data, "end").intent).toContain(
      LAST_LINE_NOTE,
    );
    expect(agentBlockPrompt(elina.data, "decision").noQuestion).toBe(false);
    expect(
      intentAsksQuestion(
        "Say you might help if someone asks what is in the tool store.",
      ),
    ).toBe(false);
    expect(
      intentAsksQuestion("React briefly. Do not ask what they think."),
    ).toBe(false);
  });
});
