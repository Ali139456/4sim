import type { Competency, Run, RunEvent, Scenario } from "./types";
import { KPI_KEYS } from "./types";
import { researchId } from "./roles";
import { answerPoints, competencyLevels, openAnswers, passed } from "./engine";
import { decisionShares } from "./analytics";
import {
  MOTIVATION_ITEMS,
  SUS_ITEMS,
  TLX_SCALES,
  surveyColumns,
} from "./surveys";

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
  /** Competency library, for competency levels in the exports. */
  competencies?: Competency[];
}

const runKey = (r: Run, o: ExportOpts) =>
  o.research ? researchId(r.id) : r.id;
const ms = (a: string, b: string) =>
  Math.max(0, new Date(b).getTime() - new Date(a).getTime());
const stamp = () => new Date().toISOString().slice(0, 10);

function save(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const csv = (rows: (string | number)[][]) =>
  rows
    .map((row) =>
      row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","),
    )
    .join("\n");

/** Event kind as exported: a learner message is a "chat" (to a character) or an "answer" (submitted at a question). */
export function exportKind(e: RunEvent): string {
  if (e.kind === "learner") return e.blockId ? "answer" : "chat";
  return e.kind;
}

function eventText(e: RunEvent): string {
  switch (e.kind) {
    case "decision":
      return e.label;
    case "doc_open":
      return e.title ?? e.docId;
    case "reveal":
      return "";
    case "test_order":
      return JSON.stringify(e.order);
    case "event":
      return e.text ?? e.title;
    case "intent":
      return e.text;
    case "advice":
      return e.label;
    case "adapt":
      return e.rule;
    case "factory_enter":
      return e.zoneId;
    case "factory_move":
      return `${e.from} -> ${e.to} (${e.seconds} s)`;
    case "factory_inspect":
      return e.assetId;
    case "factory_mark":
      return `${e.markId} @ ${e.x.toFixed(1)},${e.y.toFixed(1)}${e.hazardType ? ` ${e.hazardType}` : ""}`;
    case "factory_unmark":
      return e.markId;
    case "factory_hunt_done":
      return `score ${e.result.score}: ${e.result.hits.length}/${e.result.hazards} found, ${e.result.falseAlarms.length} false alarms`;
    case "factory_step_done":
      return `${e.step}: ${e.zones.length} zones, ${e.inspected.length} inspected, ${e.seconds} s`;
    case "factory_set":
      return e.sets.map((x) => `${x.assetId} ${JSON.stringify(x.state)}`).join("; ");
    default:
      return e.text;
  }
}

function eventFields(e: RunEvent) {
  return {
    kind: exportKind(e),
    block: "blockId" in e ? (e.blockId ?? "") : "",
    agent:
      e.kind === "agent" || e.kind === "reveal"
        ? e.agentId
        : e.kind === "learner"
          ? (e.to ?? "")
          : "",
    ai_generated: e.kind === "agent" ? (e.ai ? 1 : 0) : "",
    fallback: e.kind === "agent" ? (e.fallback ? 1 : 0) : "",
    doc_id: e.kind === "doc_open" ? e.docId : "",
    sources:
      e.kind === "agent" ? (e.sources ?? []).map((x) => x.docId).join(" ") : "",
    option:
      e.kind === "decision" || e.kind === "advice"
        ? e.optionId
        : e.kind === "intent"
          ? (e.optionId ?? "")
          : "",
    advice_right: e.kind === "advice" ? (e.right ? 1 : 0) : "",
    support: e.kind === "adapt" ? e.support : "",
    team_member: e.kind === "decision" ? (e.by ?? "") : "",
    hint_level: e.kind === "hint" ? e.level : "",
    confidence: e.kind === "intent" ? e.confidence : "",
    safety_check: e.kind === "agent" ? (e.trace?.safety ?? "") : "",
    text: eventText(e),
    safety_critical: e.kind === "decision" ? (e.safetyCritical ? 1 : 0) : "",
    zone_id:
      e.kind === "factory_enter" || e.kind === "factory_inspect" || e.kind === "factory_mark"
        ? e.zoneId
        : e.kind === "factory_move"
          ? e.to
          : "",
    asset_id: e.kind === "factory_inspect" ? e.assetId : e.kind === "factory_set" ? e.sets.map((x) => x.assetId).join(" ") : "",
    hazard_ids: e.kind === "factory_hunt_done" ? e.result.hits.map((h) => h.hotspotId).join(" ") : "",
    ...Object.fromEntries(
      KPI_KEYS.map((k) => [
        `effect_${k}`,
        e.kind === "decision" ? (e.effects[k] ?? 0) : "",
      ]),
    ),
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

/** One row per written answer: the text, the AI's mark and the trainer's mark with its reason (T19). */
export function answerRows(runs: Run[], scenarios: Scenario[], o: ExportOpts) {
  const rows: Record<string, string | number>[] = [];
  for (const r of runs) {
    const s = scenarios.find((x) => x.id === r.scenarioId);
    if (!s) continue;
    for (const a of openAnswers(s, r)) {
      const ai = r.assessment?.ai?.[a.key];
      const mark = r.assessment?.answers?.[a.key];
      const comp = (o.competencies ?? []).find(
        (c) => c.id === a.block?.data.competencyId,
      );
      rows.push({
        run_id: runKey(r, o),
        participant: o.who(r.learner),
        scenario: s.title,
        block: a.event.blockId ?? "",
        question: a.block?.data.title ?? "",
        competency: comp ? comp.code || comp.name : "",
        answer: a.event.text,
        words: a.event.text.trim().split(/\s+/).filter(Boolean).length,
        ai_mark: ai?.rating ?? "",
        ai_score: ai?.score ?? "",
        ai_confidence: ai?.confidence ?? "",
        trainer_mark: mark?.rating ?? "",
        trainer_reason: mark?.reason ?? "",
        trainer_comment: mark?.comment ?? "",
        accepted_ai: mark?.rating ? (mark.acceptedAi ? 1 : 0) : "",
        points: answerPoints(r, a.key)?.points ?? "",
      });
    }
  }
  return rows;
}

export function downloadAnswersCsv(
  runs: Run[],
  scenarios: Scenario[],
  o: ExportOpts,
) {
  const rows = answerRows(runs, scenarios, o);
  const header = rows.length ? Object.keys(rows[0]) : ["run_id"];
  save(
    `4sim-answers-${stamp()}.csv`,
    csv([header, ...rows.map((r) => header.map((h) => r[h] ?? ""))]),
    "text/csv",
  );
}

/** Per decision block: % of runs per option (T8). */
export function decisionShareRows(runs: Run[], scenarios: Scenario[]) {
  return decisionShares(runs, scenarios).flatMap((b) =>
    b.options.map((op) => ({
      scenario: b.scenario,
      block: b.blockId,
      decision: b.title,
      n_runs: b.n,
      option: op.label,
      count: op.count,
      pct: op.pct,
      safety_critical: op.safetyCritical ? 1 : 0,
    })),
  );
}

export function downloadDecisionSharesCsv(runs: Run[], scenarios: Scenario[]) {
  const rows = decisionShareRows(runs, scenarios);
  const header = rows.length ? Object.keys(rows[0]) : ["scenario"];
  save(
    `4sim-decision-shares-${stamp()}.csv`,
    csv([
      header,
      ...rows.map((r) =>
        header.map((h) => (r as Record<string, string | number>)[h] ?? ""),
      ),
    ]),
    "text/csv",
  );
}

export function downloadRunLogCsv(
  runs: Run[],
  scenarios: Scenario[],
  o: ExportOpts,
) {
  const rows = runLogRows(runs, scenarios, o);
  const header = rows.length ? Object.keys(rows[0]) : ["run_id"];
  save(
    `4sim-run-log-${stamp()}.csv`,
    csv([header, ...rows.map((r) => header.map((h) => r[h] ?? ""))]),
    "text/csv",
  );
}

/** Every variable in the exports, with type and meaning. */
export function codebook() {
  const v = (
    name: string,
    type: string,
    description: string,
    values?: string,
  ) => ({ name, type, description, ...(values ? { values } : {}) });
  return {
    runs: [
      v(
        "run_id",
        "string",
        "Run identifier. In research exports a one-way research code (R-…), not the app ID.",
      ),
      v(
        "participant",
        "string",
        "Learner. In research exports a stable code (P-001 …); real names are never included.",
      ),
      v("scenario_id", "string", "Simulation identifier."),
      v("scenario", "string", "Simulation title."),
      v("category", "string", "Simulation category."),
      v(
        "factors",
        "string",
        'Codes of the human/organisational factors the simulation addresses (factor library), separated by "; ".',
      ),
      v("started", "ISO 8601", "When the run started (UTC)."),
      v(
        "finished",
        "ISO 8601",
        "When the run ended (UTC). Empty if unfinished.",
      ),
      v("duration_s", "integer", "Seconds from start to finish."),
      v("outcome", "enum", "Ending reached.", "success | partial | fail"),
      v(
        "score",
        "integer 0-100",
        "Rule-based score from decisions and end KPIs, after any trainer change.",
      ),
      v(
        "safety_gate",
        "0/1",
        "1 if the learner made a safety-critical choice.",
      ),
      v("review", "enum", "Trainer review status.", "pending | approved"),
      v(
        "grade",
        "enum",
        "Trainer's overall grade.",
        "Not yet competent | Competent | Strong",
      ),
      ...KPI_KEYS.map((k) =>
        v(
          `end_${k}`,
          "integer 0-100",
          `${k[0].toUpperCase()}${k.slice(1)} KPI at the end of the run.`,
        ),
      ),
      v("n_decisions", "integer", "Number of decisions made."),
      v(
        "n_messages",
        "integer",
        "Number of chat messages the learner wrote to characters (not counting submitted answers).",
      ),
      v(
        "n_answers",
        "integer",
        "Number of written answers submitted at question blocks.",
      ),
      v(
        "n_doc_opens",
        "integer",
        "How often the learner opened a case document.",
      ),
      v(
        "n_reveals",
        "integer",
        "How often a character shared hidden knowledge because the learner asked the right thing.",
      ),
      v(
        "n_fallbacks",
        "integer",
        "Character lines where the AI failed and the scripted line was used instead.",
      ),
      v(
        "language",
        "string",
        "Language the learner played in.",
        "en | fi | el | it | sr | pt",
      ),
      v(
        "scenario_version",
        "integer",
        "Version of the simulation that was played.",
      ),
      v(
        "level",
        "integer 1-3",
        "Level played (fewer hints and less time at higher levels).",
      ),
      v(
        "retention_run",
        "0/1",
        "1 for a retention run 7-14 days after the last run, with support removed.",
      ),
      v(
        "team_size",
        "integer 1-4",
        "Learners playing together at one screen (team mode).",
      ),
      v(
        "competencies",
        "string",
        'Competency levels from the marked answers: CODE=level label (n answers), separated by "; ". "provisional" when not all marks are confirmed by the trainer.',
      ),
      v(
        "reflection",
        "string",
        'Reflection answers after the last block, as "prompt: answer", separated by " || ".',
      ),
      v(
        "pre_test",
        "integer 0-100",
        "Knowledge test before the run, % correct.",
      ),
      v(
        "post_test",
        "integer 0-100",
        "Same knowledge test after the run, % correct.",
      ),
      v("test_gain", "integer", "post_test minus pre_test."),
      v(
        "sus",
        "number 0-100",
        "System Usability Scale score (Brooke 1996). Asked once per learner.",
      ),
      v(
        "tlx_raw",
        "number 0-100",
        "Raw NASA-TLX: mean of the six workload scales.",
      ),
      ...TLX_SCALES.map((s) =>
        v(
          `tlx_${s.key}`,
          "integer 0-100",
          `NASA-TLX ${s.label}: ${s.q} (0 = ${s.low}, 100 = ${s.high}).`,
        ),
      ),
      v(
        "motivation",
        "number 1-7",
        `Mean of ${MOTIVATION_ITEMS.length} motivation and self-efficacy items.`,
      ),
      v("survey_skipped", "0/1", "1 if the learner skipped the questionnaire."),
      v("factory_id", "string", "Virtual factory the run used (empty if none)."),
      v("factory_version", "integer", "Published factory version the scenario pinned, so the plant can be reproduced."),
      v("factory_time_s", "integer", "Seconds spent in factory steps (walks and hunts)."),
      v("n_zone_moves", "integer", "Moves between factory zones."),
      v("n_inspections", "integer", "Things looked at closely in the factory."),
      v("n_hunts", "integer", "Hazard hunts finished (latest result per hunt counted)."),
      v("hunt_score", "number 0-100", "Mean rule-based hazard-hunt score."),
      v("hunt_recall", "number 0-1", "Mean share of the hunt's hazards that were found."),
      v("hunt_precision", "number 0-1", "Mean share of marks that were on a hazard."),
      v("hunt_hazards_found", "integer", "Hazards found over all hunts."),
      v("hunt_false_alarms", "integer", "Marks on no hazard over all hunts."),
      v("hunt_critical_missed", "string", 'Ids of critical hazards missed, separated by spaces.'),
    ],
    events: [
      v("seq", "integer", "Order of the event in the run, from 1."),
      v("at", "ISO 8601", "Event time (UTC)."),
      v("t_since_start_ms", "integer", "Milliseconds since the run started."),
      v(
        "t_since_prev_ms",
        "integer",
        "Milliseconds since the previous event (thinking/reading time).",
      ),
      v(
        "kind",
        "enum",
        'Event type. "answer" is a written answer submitted at a question; "chat" a free message to a character.',
        "narration | agent | chat | answer | decision | system | doc_open | reveal | test_order | hint | event | intent | advice | adapt | factory_enter | factory_move | factory_inspect | factory_mark | factory_unmark | factory_hunt_done | factory_step_done | factory_set",
      ),
      v("zone_id", "string", "Factory events: the zone entered, moved to, inspected in or marked in."),
      v("asset_id", "string", "Factory events: the asset looked at, or the assets a decision or event changed."),
      v("hazard_ids", "string", "Hazard hunt done: ids of the hazards found, separated by spaces."),
      v("block", "string", "Scenario step the event belongs to."),
      v(
        "agent",
        "string",
        "Character who spoke (agent) or was addressed (learner).",
      ),
      v(
        "ai_generated",
        "0/1",
        "1 if the character's line was generated by the AI, 0 if scripted.",
      ),
      v(
        "fallback",
        "0/1",
        "1 if the AI was configured but failed, so the scripted line was shown.",
      ),
      v("doc_id", "string", "Document the learner opened (doc_open events)."),
      v(
        "sources",
        "string",
        "Knowledge documents the character's reply drew on, separated by spaces.",
      ),
      v(
        "option",
        "string",
        "Chosen option (decision events); the option free text was matched to (intent events, empty = no match).",
      ),
      v(
        "hint_level",
        "integer 1-3",
        "Which Coach hint the learner asked for at this step (hint events).",
      ),
      v(
        "advice_right",
        "0/1",
        "Whether the AI Advisor's recommendation was the strong option (advice events).",
      ),
      v(
        "support",
        "enum",
        "Coach support after an adaptation rule changed it (adapt events).",
        "full | partial | none",
      ),
      v(
        "team_member",
        "string",
        "Team mode: the member who made the call (decision events).",
      ),
      v(
        "confidence",
        "number 0-1",
        "How sure the matcher was that the learner's own words meant this option (intent events).",
      ),
      v(
        "safety_check",
        "enum",
        "Result of the safety check on an AI reply before it was shown.",
        "pass | trimmed | blocked",
      ),
      v("text", "string", "What was said, or the label of the chosen option."),
      v(
        "safety_critical",
        "0/1",
        "1 if the chosen option was marked safety-critical.",
      ),
      ...KPI_KEYS.map((k) =>
        v(
          `effect_${k}`,
          "integer",
          `Change to the ${k} KPI caused by the decision.`,
        ),
      ),
    ],
    answers: [
      v("block", "string", "Question block the answer was submitted at."),
      v("question", "string", "Title of the question."),
      v("competency", "string", "Competency the question assesses."),
      v("answer", "string", "The learner's written answer."),
      v("words", "integer", "Words in the answer."),
      v(
        "ai_mark",
        "enum",
        "AI assessor's mark against the rubric.",
        "met | partly | not",
      ),
      v("ai_score", "integer 0-100", "AI assessor's numeric score."),
      v(
        "ai_confidence",
        "enum",
        "AI assessor's confidence.",
        "low | medium | high",
      ),
      v(
        "trainer_mark",
        "enum",
        "Trainer's mark. Empty if not marked yet.",
        "met | partly | not",
      ),
      v(
        "trainer_reason",
        "string",
        "Trainer's reason when their mark differs from the AI's.",
      ),
      v("trainer_comment", "string", "Trainer's feedback to the learner."),
      v("accepted_ai", "0/1", "1 if the trainer accepted the AI's mark as is."),
      v(
        "points",
        "integer 0-100",
        "Points counted in the score: trainer mark first, then the AI's.",
      ),
    ],
    decision_shares: [
      v("decision", "string", "Decision block title."),
      v(
        "n_runs",
        "integer",
        "Runs that made this decision (each run counted once).",
      ),
      v("option", "string", "Option label."),
      v("count", "integer", "Runs that chose this option."),
      v("pct", "integer 0-100", "count / n_runs, %."),
      v("safety_critical", "0/1", "1 if the option is marked safety-critical."),
    ],
    instruments: {
      sus: SUS_ITEMS,
      tlx: TLX_SCALES.map((s) => ({
        key: s.key,
        label: s.label,
        question: s.q,
        low: s.low,
        high: s.high,
      })),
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
    duration_s: r.finishedAt
      ? Math.round(ms(r.startedAt, r.finishedAt) / 1000)
      : "",
    outcome: r.outcome ?? "",
    score: r.score ?? "",
    safety_gate: r.safetyGate ? 1 : 0,
    review: r.review,
    grade: r.assessment?.grade ?? "",
    ...Object.fromEntries(KPI_KEYS.map((k) => [`end_${k}`, r.kpis[k]])),
    n_decisions: r.events.filter((e) => e.kind === "decision").length,
    n_messages: r.events.filter((e) => e.kind === "learner" && !e.blockId)
      .length,
    n_answers: s
      ? openAnswers(s, r).length
      : r.events.filter((e) => e.kind === "learner" && e.blockId).length,
    n_doc_opens: r.events.filter((e) => e.kind === "doc_open").length,
    n_reveals: r.events.filter((e) => e.kind === "reveal").length,
    n_fallbacks: r.events.filter((e) => e.kind === "agent" && e.fallback)
      .length,
    language: r.lang ?? s?.lang ?? "en",
    scenario_version: r.scenarioVersion ?? s?.version ?? 1,
    level: r.level ?? 1,
    retention_run: r.mode === "retention" ? 1 : 0,
    team_size: r.team?.length ?? 1,
    competencies: s
      ? competencyLevels(s, r, o.competencies ?? [])
          .map(
            (x) =>
              `${x.c.code || x.c.name}=${x.c.levels[x.level]?.label ?? x.level} (${x.n})${x.provisional ? " provisional" : ""}`,
          )
          .join("; ")
      : "",
    reflection: (r.reflection ?? [])
      .map((x) => `${x.prompt}: ${x.text}`)
      .join(" || "),
    ...factoryColumns(r),
    ...surveyColumns(r),
  };
}

/** Factory columns of a run (virtual factory §8): pinned factory, time and moves, and the hunts. */
export function factoryColumns(r: Run) {
  const hunts = new Map<string, Extract<Run["events"][number], { kind: "factory_hunt_done" }>["result"]>();
  for (const e of r.events) if (e.kind === "factory_hunt_done") hunts.set(e.blockId, e.result);
  const hs = [...hunts.values()];
  const mean = (f: (h: (typeof hs)[number]) => number) =>
    hs.length ? Math.round((hs.reduce((a, h) => a + f(h), 0) / hs.length) * 100) / 100 : "";
  const steps = r.events.filter((e) => e.kind === "factory_step_done");
  return {
    factory_id: r.factoryId ?? "",
    factory_version: r.factoryVersion ?? "",
    factory_time_s: steps.length ? steps.reduce((a, e) => a + (e.kind === "factory_step_done" ? e.seconds : 0), 0) : "",
    n_zone_moves: r.events.filter((e) => e.kind === "factory_move").length,
    n_inspections: r.events.filter((e) => e.kind === "factory_inspect").length,
    n_hunts: hs.length,
    hunt_score: mean((h) => h.score),
    hunt_recall: mean((h) => h.recall),
    hunt_precision: mean((h) => h.precision),
    hunt_hazards_found: hs.length ? hs.reduce((a, h) => a + h.hits.length, 0) : "",
    hunt_false_alarms: hs.length ? hs.reduce((a, h) => a + h.falseAlarms.length, 0) : "",
    hunt_critical_missed: hs.flatMap((h) => h.criticalMissed).join(" "),
  };
}

/** Run-level rows for a set of runs. */
export const runRecords = (runs: Run[], scenarios: Scenario[], o: ExportOpts) =>
  runs.map((r) => runRecord(r, scenarios, o));

export function downloadResearchJson(
  runs: Run[],
  scenarios: Scenario[],
  o: ExportOpts,
) {
  const log = runLogRows(runs, scenarios, o);
  const data = {
    dataset: "4SiM simulation runs",
    exportedAt: new Date().toISOString(),
    pseudonymised: o.research,
    counts: { runs: runs.length, events: log.length },
    decision_shares: decisionShareRows(runs, scenarios),
    codebook: codebook(),
    runs: runs.map((r) => ({
      ...runRecord(r, scenarios, o),
      surveys: r.surveys ?? null,
      reflection: r.reflection ?? [],
      answers: answerRows([r], scenarios, o).map((a) =>
        Object.fromEntries(
          Object.entries(a).filter(
            ([k]) => !["run_id", "participant", "scenario"].includes(k),
          ),
        ),
      ),
      events: log
        .filter((e) => e.run_id === runKey(r, o))
        .map((e) =>
          Object.fromEntries(
            Object.entries(e).filter(
              ([k]) => !["run_id", "participant", "scenario"].includes(k),
            ),
          ),
        ),
    })),
  };
  save(
    `4sim-${o.research ? "research" : "results"}-${stamp()}.json`,
    JSON.stringify(data, null, 2),
    "application/json",
  );
}

/* ---------- xAPI 1.0.3 ---------- */

const VERB = {
  launched: "http://adlnet.gov/expapi/verbs/launched",
  responded: "http://adlnet.gov/expapi/verbs/responded",
  interacted: "http://adlnet.gov/expapi/verbs/interacted",
  experienced: "http://adlnet.gov/expapi/verbs/experienced",
  answered: "http://adlnet.gov/expapi/verbs/answered",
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

export function xapiStatements(
  runs: Run[],
  scenarios: Scenario[],
  o: ExportOpts,
  origin = typeof location !== "undefined"
    ? location.origin
    : "https://4sim.app",
) {
  const out: object[] = [];
  for (const r of runs) {
    const s = scenarios.find((x) => x.id === r.scenarioId);
    const actor = {
      objectType: "Agent",
      account: { homePage: origin, name: o.who(r.learner) },
    };
    const activity = {
      objectType: "Activity",
      id: `${origin}/activities/simulation/${r.scenarioId}`,
      definition: {
        name: { en: s?.title ?? r.scenarioId },
        description: { en: s?.summary ?? "" },
        type: "http://adlnet.gov/expapi/activities/simulation",
      },
    };
    const registration = uuidFrom(`reg:${runKey(r, o)}`);
    const context = {
      registration,
      platform: "4SiM",
      extensions: {
        [`${origin}/xapi/run-id`]: runKey(r, o),
        ...(r.factoryId
          ? { [`${origin}/xapi/factory-id`]: r.factoryId, [`${origin}/xapi/factory-version`]: r.factoryVersion ?? null }
          : {}),
      },
    };
    const factoryObj = (kind: string, id: string, name: string) => ({
      objectType: "Activity",
      id: `${activity.id}/factory/${kind}/${id}`,
      definition: { name: { en: name }, type: "http://adlnet.gov/expapi/activities/interaction" },
    });
    const stmt = (
      n: number,
      verb: keyof typeof VERB,
      timestamp: string,
      object: object = activity,
      extra: object = {},
    ) =>
      out.push({
        id: uuidFrom(`${runKey(r, o)}:${n}:${verb}`),
        actor,
        verb: { id: VERB[verb], display: { en: verb } },
        object,
        timestamp,
        context,
        ...extra,
      });

    stmt(0, "launched", r.startedAt);
    r.events.forEach((e, i) => {
      if (e.kind === "decision") {
        stmt(
          i + 1,
          "responded",
          e.at,
          {
            objectType: "Activity",
            id: `${activity.id}/step/${e.blockId}`,
            definition: {
              name: { en: `Decision at ${e.blockId}` },
              type: "http://adlnet.gov/expapi/activities/cmi.interaction",
              interactionType: "choice",
            },
          },
          {
            result: {
              response: e.optionId,
              extensions: {
                [`${origin}/xapi/option-label`]: e.label,
                [`${origin}/xapi/kpi-effects`]: e.effects,
                [`${origin}/xapi/safety-critical`]: !!e.safetyCritical,
              },
            },
          },
        );
      } else if (e.kind === "learner") {
        stmt(
          i + 1,
          "interacted",
          e.at,
          {
            objectType: "Activity",
            id: `${activity.id}/character/${e.to ?? "team"}`,
            definition: {
              name: { en: `Conversation with ${e.to ?? "the team"}` },
              type: "http://adlnet.gov/expapi/activities/interaction",
            },
          },
          { result: { response: e.text } },
        );
      } else if (e.kind === "factory_enter" || e.kind === "factory_move") {
        const zoneId = e.kind === "factory_enter" ? e.zoneId : e.to;
        stmt(i + 1, "experienced", e.at, factoryObj("zone", zoneId, `Factory zone ${zoneId}`), {
          result: { extensions: { [`${origin}/xapi/zone-id`]: zoneId } },
        });
      } else if (e.kind === "factory_inspect") {
        stmt(i + 1, "interacted", e.at, factoryObj("asset", e.assetId, `Factory asset ${e.assetId}`), {
          result: { extensions: { [`${origin}/xapi/asset-id`]: e.assetId, [`${origin}/xapi/zone-id`]: e.zoneId } },
        });
      } else if (e.kind === "factory_hunt_done") {
        const h = e.result;
        stmt(i + 1, "answered", e.at, factoryObj("hunt", e.blockId, `Hazard hunt ${e.blockId}`), {
          result: {
            score: { scaled: h.score / 100, raw: h.score, min: 0, max: 100 },
            success: h.passed,
            extensions: {
              [`${origin}/xapi/hazard-hits`]: h.hits.map((x) => ({ hazardId: x.hotspotId, markId: x.markId, typeOk: x.typeOk })),
              [`${origin}/xapi/hazard-missed`]: h.misses,
              [`${origin}/xapi/false-alarms`]: h.falseAlarms.length,
              [`${origin}/xapi/recall`]: h.recall,
              [`${origin}/xapi/precision`]: h.precision,
              [`${origin}/xapi/critical-missed`]: h.criticalMissed,
            },
          },
        });
      }
    });
    if (r.finishedAt) {
      const result = {
        completion: true,
        success: r.outcome === "success",
        duration: iso8601Duration(ms(r.startedAt, r.finishedAt)),
        ...(r.score !== undefined
          ? { score: { scaled: r.score / 100, raw: r.score, min: 0, max: 100 } }
          : {}),
        extensions: {
          [`${origin}/xapi/outcome`]: r.outcome ?? null,
          [`${origin}/xapi/end-kpis`]: r.kpis,
          [`${origin}/xapi/safety-gate`]: !!r.safetyGate,
        },
      };
      stmt(r.events.length + 1, "completed", r.finishedAt, activity, {
        result,
      });
      if (r.score !== undefined)
        stmt(
          r.events.length + 2,
          passed(r.score) ? "passed" : "failed",
          r.finishedAt,
          activity,
          { result: { score: result.score, success: passed(r.score) } },
        );
    }
  }
  return out;
}

export function downloadXapi(
  runs: Run[],
  scenarios: Scenario[],
  o: ExportOpts,
) {
  save(
    `4sim-xapi-${stamp()}.json`,
    JSON.stringify(xapiStatements(runs, scenarios, o), null, 2),
    "application/json",
  );
}
