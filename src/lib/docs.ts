// Knowledge documents in play: which ones a scenario uses, which a learner may open,
// and keyword retrieval of the passages a character's reply should be based on (T3, T7).

import type { Agent, KnowledgeDoc, Run, Scenario, SourceRef } from "./types";

/** Every document linked to the scenario: its own list, the cast's, and the cast agents' base documents. */
export function scenarioDocIds(s: Scenario, agents: Agent[]): string[] {
  const ids = new Set<string>(s.documents ?? []);
  for (const c of s.cast) {
    for (const k of c.knowledgeIds ?? []) ids.add(k);
    for (const k of agents.find((a) => a.id === c.agentId)?.knowledgeIds ?? []) ids.add(k);
  }
  return [...ids];
}

/** Documents a learner can open from "Case documents" in this scenario. */
export function learnerDocs(s: Scenario, agents: Agent[], knowledge: KnowledgeDoc[]): KnowledgeDoc[] {
  const ids = new Set(scenarioDocIds(s, agents));
  return knowledge.filter((d) => ids.has(d.id) && d.learnerVisible && d.approved);
}

const STOP = new Set(
  "the a an and or but of to in on at for with by from is are was were be been it this that these those what which who when where why how do does did can could would should will shall may might i you he she we they me my your our their his her its as if not no yes so than then there here have has had about into over any all some just please tell know".split(
    " ",
  ),
);

export function terms(text: string): string[] {
  return (text.toLowerCase().match(/[a-zà-ÿ0-9][a-zà-ÿ0-9\-./]*/g) ?? []).filter((w) => w.length > 1 && !STOP.has(w));
}

/** Split a document into passages (paragraphs or table blocks), merging very short ones. */
export function passages(content: string): string[] {
  const parts = content
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const p of parts) {
    if (out.length && out[out.length - 1].length < 160) out[out.length - 1] += `\n${p}`;
    else out.push(p);
  }
  // Long passages (e.g. a doc with no blank lines) are cut into line groups.
  return out.flatMap((p) => {
    if (p.length <= 900) return [p];
    const lines = p.split("\n");
    const chunks: string[] = [];
    let cur = "";
    for (const l of lines) {
      if (cur.length + l.length > 700 && cur) {
        chunks.push(cur);
        cur = "";
      }
      cur += (cur ? "\n" : "") + l;
    }
    if (cur) chunks.push(cur);
    return chunks;
  });
}

/**
 * Keyword retrieval: the passages that best match the question and recent conversation.
 * Scores term overlap (rarer terms weigh more), with a boost for numbers and codes like "week 40" or "4471-B".
 */
export function retrieve(query: string, docs: KnowledgeDoc[], k = 3): (SourceRef & { score: number })[] {
  const q = terms(query);
  if (!q.length) return [];
  const all = docs.flatMap((d) => passages(d.content).map((p) => ({ d, p, t: new Set(terms(p)) })));
  const df = new Map<string, number>();
  for (const x of all) for (const w of x.t) df.set(w, (df.get(w) ?? 0) + 1);
  const scored = all.map(({ d, p, t }) => {
    let score = 0;
    for (const w of new Set(q)) {
      if (!t.has(w)) continue;
      const idf = Math.log(1 + all.length / (df.get(w) ?? 1));
      score += idf * (/\d/.test(w) ? 1.6 : 1);
    }
    // Title words count a little too.
    for (const w of terms(d.title)) if (q.includes(w)) score += 0.4;
    return { docId: d.id, title: d.title, excerpt: p, score };
  });
  return scored
    .filter((x) => x.score > 0.9)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/** Share of the secret's words that also appear in a reply (used to check reveals are paraphrased). */
export function wordOverlap(secret: string, reply: string): number {
  const s = terms(secret);
  if (!s.length) return 0;
  const r = new Set(terms(reply));
  return s.filter((w) => r.has(w)).length / s.length;
}

/**
 * Is a case document open to the learner yet (round 5 task 10)? A document released at a block
 * opens once the run reaches that block; with no release block, or one that no longer exists, it is
 * open from the start. Everything is open once the run has ended.
 */
export function docReleased(
  s: Scenario,
  run: Pick<Run, "events" | "currentBlockId" | "status">,
  docId: string,
): boolean {
  const from = s.docRelease?.[docId];
  if (!from || !s.nodes.some((n) => n.id === from)) return true;
  if (run.status === "completed" || run.currentBlockId === from) return true;
  return run.events.some((e) => "blockId" in e && e.blockId === from);
}
