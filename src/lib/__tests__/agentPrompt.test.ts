import { describe, expect, it, vi } from "vitest";
import {
  agentSystemPrompt,
  SECRET_INSTRUCTION,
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
      "Say this in your own words, in character, in at most 2 sentences; don't copy the wording.",
    );
    expect(prompt).toContain(SECRET_INSTRUCTION);
    expect(prompt).toContain("Background facts you may now share");
    expect(prompt).toContain(castMember.hidden!.trim());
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
