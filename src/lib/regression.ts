"use client";

// Automatic Test Bench regression runs (PRD A33, Q08): when a character's persona, its knowledge or
// the AI model changes, the trainer's rated probes run again and each new reply is judged against
// the reply accepted before. Results land on the Quality page.

import { nanoid } from "nanoid";
import { useStore } from "./store";
import { aiStatus, authHeader, getAgentLine } from "./ai/client";
import type {
  Agent,
  KnowledgeDoc,
  RegressionRun,
  Run,
  Scenario,
} from "./types";

/** At most this many probes per character per run, newest first (keeps cost low). */
export const MAX_PROBES = 5;

const hash = (text: string) => {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = (h * 33) ^ text.charCodeAt(i);
  return (h >>> 0).toString(36);
};

/** What a character's replies depend on: persona version, its documents' content, the model. */
export function fingerprint(
  a: Agent,
  knowledge: KnowledgeDoc[],
  model: string,
): string {
  const docs = [...a.knowledgeIds]
    .sort()
    .map((id) => knowledge.find((d) => d.id === id))
    .filter((d): d is KnowledgeDoc => !!d && d.status !== "draft")
    .map((d) => `${d.id}:${hash(d.content)}`)
    .join(",");
  return `v${a.version ?? 1}|k${hash(docs)}|m${model}`;
}

/** Why a new run is needed, in words; null = nothing changed. */
export function changeReason(
  prev: string | undefined,
  next: string,
): string | null {
  if (!prev) return "first run";
  if (prev === next) return null;
  const [pv, pk, pm] = prev.split("|");
  const [nv, nk, nm] = next.split("|");
  const why: string[] = [];
  if (pv !== nv) why.push(`persona ${pv} → ${nv}`);
  if (pk !== nk) why.push("knowledge changed");
  if (pm !== nm) why.push(`model ${pm.slice(1)} → ${nm.slice(1)}`);
  return why.join(", ");
}

/** Probes worth re-running: the trainer rated them; newest per prompt. */
export function probesOf(a: Agent) {
  const seen = new Set<string>();
  return (a.tests ?? [])
    .filter((t) => t.verdict)
    .filter((t) => (seen.has(t.prompt) ? false : (seen.add(t.prompt), true)))
    .slice(0, MAX_PROBES);
}

let running = false;

/** Run regressions for every character whose fingerprint changed since its last run. */
export async function runRegressions(
  opts: { force?: string } = {},
): Promise<number> {
  if (running) return 0;
  running = true;
  try {
    const status = await aiStatus();
    const st = useStore.getState();
    let n = 0;
    for (const a of st.agents) {
      const probes = probesOf(a);
      if (!probes.length) continue;
      const fp = fingerprint(
        a,
        st.knowledge,
        status.configured ? status.model : "scripted",
      );
      const last = useStore
        .getState()
        .ops.filter(
          (o): o is RegressionRun =>
            o.type === "regression" && o.agentId === a.id,
        )
        .sort((x, y) => y.at.localeCompare(x.at))[0];
      const reason =
        opts.force === a.id
          ? "run by hand"
          : changeReason(last?.fingerprint, fp);
      if (!reason) continue;
      // The first time, only remember where we start from: nothing has changed yet.
      if (!last && opts.force !== a.id) {
        st.saveOps({
          id: `rg-${nanoid(8)}`,
          type: "regression",
          agentId: a.id,
          agentVersion: a.version ?? 1,
          reason: "baseline",
          fingerprint: fp,
          results: [],
          at: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        continue;
      }
      const results: RegressionRun["results"] = [];
      for (const p of probes) {
        const scenario =
          st.scenarios.find((s) => s.id === p.scenarioId) ?? benchScenario();
        const t0 = new Date().toISOString();
        const run = {
          id: "regression",
          scenarioId: scenario.id,
          learner: "Trainer",
          startedAt: t0,
          kpis: scenario.kpis,
          events: [],
          currentBlockId: null,
          status: "in_progress",
          review: "pending",
        } as unknown as Run;
        const { text: reply, ai } = await getAgentLine({
          lang: st.lang,
          agent: a,
          scenario,
          agents: st.agents,
          knowledge: st.knowledge,
          run,
          kpis: scenario.kpis,
          learnerMessage: p.prompt,
        });
        if (!ai || !status.configured) {
          results.push({
            testId: p.id,
            prompt: p.prompt,
            reply,
            pass: null,
            note: "AI is off: scripted line, not judged",
          });
          continue;
        }
        const judged = await judge(
          a,
          scenario,
          p.prompt,
          reply,
          p.verdict === "ok" ? p.reply : undefined,
        );
        const pass = judged
          ? p.verdict === "bad"
            ? judged.min >= 4
            : judged.min >= 3
          : null;
        results.push({
          testId: p.id,
          prompt: p.prompt,
          reply,
          pass,
          note: judged?.note,
        });
      }
      useStore.getState().saveOps({
        id: `rg-${nanoid(8)}`,
        type: "regression",
        agentId: a.id,
        agentVersion: a.version ?? 1,
        reason,
        fingerprint: fp,
        results,
        at: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      n++;
    }
    return n;
  } finally {
    running = false;
  }
}

async function judge(
  a: Agent,
  s: Scenario,
  message: string,
  reply: string,
  reference?: string,
): Promise<{ min: number; note: string } | null> {
  const res = await fetch("/api/ai/evaluate", {
    method: "POST",
    headers: { "content-type": "application/json", ...(await authHeader()) },
    body: JSON.stringify({
      character: `${a.name}, ${a.title}. ${a.background}`,
      rules: a.rules,
      redLines: a.redLines,
      situation: s.briefing || s.summary || s.title,
      message,
      reply,
      reference,
    }),
  }).catch(() => null);
  if (!res?.ok) return null;
  const { result } = (await res.json()) as {
    result: {
      accuracy: number;
      role: number;
      rules: number;
      pedagogy: number;
      note: string;
    };
  };
  return {
    min: Math.min(result.accuracy, result.role, result.rules, result.pedagogy),
    note: result.note,
  };
}

function benchScenario(): Scenario {
  return {
    id: "bench",
    title: "Test conversation",
    summary: "",
    briefing:
      "A trainer is testing this character in a short conversation outside any simulation. Answer as the character would at work.",
    cast: [],
    nodes: [],
    edges: [],
    kpis: { production: 50, quality: 50, safety: 50, morale: 50 },
  } as unknown as Scenario;
}
