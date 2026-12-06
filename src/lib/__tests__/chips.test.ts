import { describe, expect, it } from "vitest";
import {
  agentSystemPrompt,
  docIdOf,
  promptPassages,
  replySources,
  type AgentReplyInput,
  type PromptExtra,
} from "../ai/agentPrompt";
import { retrieve } from "../docs";
import { DEMO_PACKS } from "../demoPacks";

// Mervi in the ammonia demo: her secret is in no document; ERP-03 is linked to her.
const pack = DEMO_PACKS.find((p) => p.scenario.id === "sc-nh3-leak")!;
const mervi = pack.scenario.cast.find((c) => c.agentId === "ag-mervi")!;
const linked = pack.knowledge.filter((k) => mervi.knowledgeIds!.includes(k.id));
const erp = pack.knowledge.find((k) => k.id === "kb-nh3-erp")!;
const other = pack.knowledge.find((k) => !mervi.knowledgeIds!.includes(k.id))!;

const input: Pick<AgentReplyInput, "knowledge"> = {
  knowledge: linked.map((k) => ({
    id: k.id,
    title: k.title,
    content: k.content,
  })),
};
const passagesFor = (query: string) =>
  retrieve(
    query,
    input.knowledge.map((k, n) => ({
      id: docIdOf(k, n),
      title: k.title,
      content: k.content,
      kind: "Note" as const,
      approved: true,
      createdAt: "",
    })),
    3,
  ).map(({ docId, title, excerpt }) => ({ docId, title, excerpt }));

describe("source chips match what was in the prompt (round 5 task 7)", () => {
  const question =
    "What does ERP-03 say about the assembly point and evacuation?";
  const extra: PromptExtra = { passages: passagesFor(question) };

  it("an answer quoting ERP-03 shows the ERP-03 chip", () => {
    const erpPassage = extra.passages.find((p) => p.docId === erp.id)!;
    expect(erpPassage).toBeTruthy();
    const reply = `Per ERP-03: ${erpPassage.excerpt.split(/\s+/).slice(0, 25).join(" ")}`;
    const chips = replySources(reply, input, extra, false);
    expect(chips.map((c) => c.docId)).toContain(erp.id);
  });

  it("a secret reveal shows no chip, even when its words overlap a document", () => {
    const reply = `${mervi.hidden} ${extra.passages[0].excerpt}`;
    // Without the reveal this reply would get a chip...
    expect(replySources(reply, input, extra, false).length).toBeGreaterThan(0);
    // ...with it, none.
    expect(replySources(reply, input, extra, true)).toEqual([]);
    expect(
      replySources(reply, input, { ...extra, secret: mervi.hidden }, false),
    ).toEqual([]);
  });

  it("only chips documents whose passages were in the prompt", () => {
    const stray = {
      docId: other.id,
      title: other.title,
      excerpt: other.content.slice(0, 300),
    };
    const withStray: PromptExtra = { passages: [...extra.passages, stray] };
    // A passage of a document not linked to the character never enters the prompt...
    const inPrompt = promptPassages(input, withStray);
    expect(inPrompt.map((p) => p.docId)).not.toContain(other.id);
    expect(agentSystemPrompt(fullInput(), withStray)).not.toContain(
      stray.excerpt,
    );
    // ...so a reply that happens to repeat it gets no chip for it.
    const chips = replySources(stray.excerpt, input, withStray, false);
    expect(chips.map((c) => c.docId)).not.toContain(other.id);
    // Every chip is one of the passages listed in the prompt.
    for (const c of replySources(
      extra.passages.map((p) => p.excerpt).join(" "),
      input,
      extra,
      false,
    ))
      expect(inPrompt.some((p) => p.docId === c.docId)).toBe(true);
  });
});

function fullInput(): AgentReplyInput {
  return {
    lang: "en",
    agent: {
      name: "Mervi",
      title: "Packing lead",
      background: "",
      traits: [],
      speakingStyle: "",
      rules: [],
      redLines: [],
    },
    cast: null,
    scenario: { title: pack.scenario.title, briefing: "" },
    others: [],
    knowledge: input.knowledge,
    transcript: [],
    kpis: {},
  };
}
