import type { Run, RunEvent, Scenario } from "./types";
import { KPI_KEYS } from "./types";
import { researchId } from "./roles";
import { MOTIVATION_ITEMS, SUS_ITEMS, TLX_SCALES, surveyColumns } from "./surveys";

/**
 * Research data exports (PRD R05-R09):
 * - run log: one row per event with timing, for process analysis
 * - JSON with a codebook that defines every variable
 * - xAPI 1.0.3 statements for a learning record store
 */

type Who = (name: string) => string;
export interface ExportOpts {
  who: Who;
  /** Research mode: research IDs instead of app IDs, names already pseudonymised by `who`. */
  research: boolean;
}

const runKey = (r: Run, o: ExportOpts) => (o.research ? researchId(r.id) : r.id);
const ms = (a: string, b: string) => Math.max(0, new Date(b).getTime() - new Date(a).getTime());
const stamp = () => new Date().toISOString().slice(0, 10);

function save(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const csv = (rows: (string | number)[][]) => rows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");

function eventFields(e: RunEvent) {
  return {
    kind: e.kind,
    block: "blockId" in e ? (e.blockId ?? "") : "",
    agent: e.kind === "agent" ? e.agentId : e.kind === "learner" ? (e.to ?? "") : "",
    ai_generated: e.kind === "agent" ? (e.ai ? 1 : 0) : "",
    option: e.kind === "decision" ? e.optionId : "",
    text: e.kind === "decision" ? e.label : e.text,
    safety_critical: e.kind === "decision" ? (e.safetyCritical ? 1 : 0) : "",
    ...Object.fromEntries(KPI_KEYS.map((k) => [`effect_${k}`, e.kind === "decision" ? (e.effects[k] ?? 0) : ""])),
  };
}

/** One row per event: who did what, when, and how long after the start and the previous event. */
export function runLogRows(runs: Run[], scenarios: Scenario[], o: ExportOpts) {
  const rows: Record<string, string | number>[] = [];
  for (const r of runs) {
    const s = scenarios.find((x) => x.id === r.scenarioId);
    let prev = r.startedAt;
    r.events.forEach((e, i) => {
      rows.push({
        run_id: runKey(r, o),
        participant: o.who(r.learner),
        scenario: s?.title ?? r.scenarioId,
        seq: i + 1,
        at: e.at,
        t_since_start_ms: ms(r.startedAt, e.at),
        t_since_prev_ms: ms(prev, e.at),
        ...eventFields(e),
      });
      prev = e.at;
    });
  }
  return rows;
}

export function downloadRunLogCsv(runs: Run[], scenarios: Scenario[], o: ExportOpts) {
  const rows = runLogRows(runs, scenarios, o);
  const header = rows.length ? Object.keys(rows[0]) : ["run_id"];
  save(`4sim-run-log-${stamp()}.csv`, csv([header, ...rows.map((r) => header.map((h) => r[h] ?? ""))]), "text/csv");
}

/** Every variable in the exports, with type and meaning. */
export function codebook() {
  const v = (name: string, type: string, description: string, values?: string) => ({ name, type, description, ...(values ? { values } : {}) });
  return {
    runs: [
      v("run_id", "string", "Run identifier. In research exports a one-way research code (R-…), not the app ID."),
      v("participant", "string", "Learner. In research exports a stable code (P-001 …); real names are never included."),
      v("scenario_id", "string", "Simulation identifier."),
      v("scenario", "string", "Simulation title."),
      v("category", "string", "Simulation category."),
      v("factors", "string", "Codes of the human/organisational factors the simulation addresses (factor library), separated by \"; \"."),
      v("started", "ISO 8601", "When the run started (UTC)."),
      v("finished", "ISO 8601", "When the run ended (UTC). Empty if unfinished."),
      v("duration_s", "integer", "Seconds from start to finish."),
      v("outcome", "enum", "Ending reached.", "success | partial | fail"),
      v("score", "integer 0-100", "Rule-based score from decisions and end KPIs, after any trainer change."),
      v("safety_gate", "0/1", "1 if the learner made a safety-critical choice."),
      v("review", "enum", "Trainer review status.", "pending | approved"),
      v("grade", "enum", "Trainer's overall grade.", "Not yet competent | Competent | Strong"),
      ...KPI_KEYS.map((k) => v(`end_${k}`, "integer 0-100", `${k[0].toUpperCase()}${k.slice(1)} KPI at the end of the run.`)),
      v("n_decisions", "integer", "Number of decisions made."),
      v("n_messages", "integer", "Number of messages the learner wrote to characters."),
      v("pre_test", "integer 0-100", "Knowledge test before the run, % correct."),
      v("post_test", "integer 0-100", "Same knowledge test after the run, % correct."),
      v("test_gain", "integer", "post_test minus pre_test."),
      v("sus", "number 0-100", "System Usability Scale score (Brooke 1996). Asked once per learner."),
      v("tlx_raw", "number 0-100", "Raw NASA-TLX: mean of the six workload scales."),
      ...TLX_SCALES.map((s) => v(`tlx_${s.key}`, "integer 0-100", `NASA-TLX ${s.label}: ${s.q} (0 = ${s.low}, 100 = ${s.high}).`)),
      v("motivation", "number 1-7", `Mean of ${MOTIVATION_ITEMS.length} motivation and self-efficacy items.`),
      v("survey_skipped", "0/1", "1 if the learner skipped the questionnaire."),
    ],
    events: [
      v("seq", "integer", "Order of the event in the run, from 1."),
      v("at", "ISO 8601", "Event time (UTC)."),
      v("t_since_start_ms", "integer", "Milliseconds since the run started."),
      v("t_since_prev_ms", "integer", "Milliseconds since the previous event (thinking/reading time)."),
      v("kind", "enum", "Event type.", "narration | agent | learner | decision | system"),
      v("block", "string", "Scenario step the event belongs to."),
      v("agent", "string", "Character who spoke (agent) or was addressed (learner)."),
      v("ai_generated", "0/1", "1 if the character's line was generated by the AI, 0 if scripted."),
      v("option", "string", "Chosen option (decision events)."),
      v("text", "string", "What was said, or the label of the chosen option."),
      v("safety_critical", "0/1", "1 if the chosen option was marked safety-critical."),
      ...KPI_KEYS.map((k) => v(`effect_${k}`, "integer", `Change to the ${k} KPI caused by the decision.`)),
    ],
    instruments: {
      sus: SUS_ITEMS,
      tlx: TLX_SCALES.map((s) => ({ key: s.key, label: s.label, question: s.q, low: s.low, high: s.high })),
      motivation: MOTIVATION_ITEMS,
    },
  };
}

function runRecord(r: Run, scenarios: Scenario[], o: ExportOpts) {
  const s = scenarios.find((x) => x.id === r.scenarioId);
  return {
    run_id: runKey(r, o),
    participant: o.who(r.learner),
    scenario_id: r.scenarioId,
    scenario: s?.title ?? r.scenarioId,
    category: s?.category ?? "",
    factors: (s?.factors ?? []).map((f) => f.split(" ")[0]).join("; "),
    started: r.startedAt,
    finished: r.finishedAt ?? "",
    duration_s: r.finishedAt ? Math.round(ms(r.startedAt, r.finishedAt) / 1000) : "",
    outcome: r.outcome ?? "",
    score: r.score ?? "",
    safety_gate: r.safetyGate ? 1 : 0,
    review: r.review,
    grade: r.assessment?.grade ?? "",
    ...Object.fromEntries(KPI_KEYS.map((k) => [`end_${k}`, r.kpis[k]])),
    n_decisions: r.events.filter((e) => e.kind === "decision").length,
    n_messages: r.events.filter((e) => e.kind === "learner").length,
    ...surveyColumns(r),
  };
}

export function downloadResearchJson(runs: Run[], scenarios: Scenario[], o: ExportOpts) {
  const log = runLogRows(runs, scenarios, o);
  const data = {
    dataset: "4SiM simulation runs",
    exportedAt: new Date().toISOString(),
    pseudonymised: o.research,
    counts: { runs: runs.length, events: log.length },
    codebook: codebook(),
    runs: runs.map((r) => ({
      ...runRecord(r, scenarios, o),
      surveys: r.surveys ?? null,
      events: log
        .filter((e) => e.run_id === runKey(r, o))
        .map((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !["run_id", "participant", "scenario"].includes(k)))),
    })),
  };
  save(`4sim-${o.research ? "research" : "results"}-${stamp()}.json`, JSON.stringify(data, null, 2), "application/json");
}

/* ---------- xAPI 1.0.3 ---------- */

const VERB = {
  launched: "http://adlnet.gov/expapi/verbs/launched",
  responded: "http://adlnet.gov/expapi/verbs/responded",
  interacted: "http://adlnet.gov/expapi/verbs/interacted",
  completed: "http://adlnet.gov/expapi/verbs/completed",
  passed: "http://adlnet.gov/expapi/verbs/passed",
  failed: "http://adlnet.gov/expapi/verbs/failed",
} as const;

/** A stable UUID-shaped id from any string (xAPI needs UUIDs for statement ids and registrations). */
function uuidFrom(input: string) {
  const parts: string[] = [];
  for (let seed = 0; seed < 4; seed++) {
    let h = 2166136261 ^ seed;
    for (const c of input) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    parts.push(h.toString(16).padStart(8, "0"));
  }
  const hex = parts.join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${((parseInt(hex[16], 16) & 3) | 8).toString(16)}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const iso8601Duration = (msec: number) => `PT${Math.round(msec / 100) / 10}S`;

export function xapiStatements(runs: Run[], scenarios: Scenario[], o: ExportOpts, origin = typeof location !== "undefined" ? location.origin : "https://4sim.app") {
  const out: object[] = [];
  for (const r of runs) {
    const s = scenarios.find((x) => x.id === r.scenarioId);
    const actor = { objectType: "Agent", account: { homePage: origin, name: o.who(r.learner) } };
    const activity = {
      objectType: "Activity",
      id: `${origin}/activities/simulation/${r.scenarioId}`,
      definition: { name: { en: s?.title ?? r.scenarioId }, description: { en: s?.summary ?? "" }, type: "http://adlnet.gov/expapi/activities/simulation" },
    };
    const registration = uuidFrom(`reg:${runKey(r, o)}`);
    const context = { registration, platform: "4SiM", extensions: { [`${origin}/xapi/run-id`]: runKey(r, o) } };
    const stmt = (n: number, verb: keyof typeof VERB, timestamp: string, object: object = activity, extra: object = {}) =>
      out.push({ id: uuidFrom(`${runKey(r, o)}:${n}:${verb}`), actor, verb: { id: VERB[verb], display: { en: verb } }, object, timestamp, context, ...extra });

    stmt(0, "launched", r.startedAt);
    r.events.forEach((e, i) => {
      if (e.kind === "decision") {
        stmt(i + 1, "responded", e.at, {
          objectType: "Activity",
          id: `${activity.id}/step/${e.blockId}`,
          definition: { name: { en: `Decision at ${e.blockId}` }, type: "http://adlnet.gov/expapi/activities/cmi.interaction", interactionType: "choice" },
        }, {
          result: { response: e.optionId, extensions: { [`${origin}/xapi/option-label`]: e.label, [`${origin}/xapi/kpi-effects`]: e.effects, [`${origin}/xapi/safety-critical`]: !!e.safetyCritical } },
        });
      } else if (e.kind === "learner") {
        stmt(i + 1, "interacted", e.at, {
          objectType: "Activity",
          id: `${activity.id}/character/${e.to ?? "team"}`,
          definition: { name: { en: `Conversation with ${e.to ?? "the team"}` }, type: "http://adlnet.gov/expapi/activities/interaction" },
        }, { result: { response: e.text } });
      }
    });
    if (r.finishedAt) {
      const result = {
        completion: true,
        success: r.outcome === "success",
        duration: iso8601Duration(ms(r.startedAt, r.finishedAt)),
        ...(r.score !== undefined ? { score: { scaled: r.score / 100, raw: r.score, min: 0, max: 100 } } : {}),
        extensions: { [`${origin}/xapi/outcome`]: r.outcome ?? null, [`${origin}/xapi/end-kpis`]: r.kpis, [`${origin}/xapi/safety-gate`]: !!r.safetyGate },
      };
      stmt(r.events.length + 1, "completed", r.finishedAt, activity, { result });
      if (r.score !== undefined) stmt(r.events.length + 2, r.score >= 70 ? "passed" : "failed", r.finishedAt, activity, { result: { score: result.score, success: r.score >= 70 } });
    }
  }
  return out;
}

export function downloadXapi(runs: Run[], scenarios: Scenario[], o: ExportOpts) {
  save(`4sim-xapi-${stamp()}.json`, JSON.stringify(xapiStatements(runs, scenarios, o), null, 2), "application/json");
}
