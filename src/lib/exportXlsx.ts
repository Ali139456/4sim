import type { Agent, Run, Scenario } from "./types";
import { KPI_KEYS } from "./types";
import { blockById, scoreRun, shownScore } from "./engine";
import { researchId } from "./roles";
import { surveyColumns } from "./surveys";

const RATING: Record<string, string> = { met: "Met", partly: "Partly met", not: "Not met" };
const head = (value: string) => ({ value, fontWeight: "bold" as const, backgroundColor: "#E8E8FD" });
const date = (iso?: string) => (iso ? new Date(iso) : undefined);

/**
 * Download results as an Excel workbook: one row per run on "Results",
 * one row per open answer (with the trainer's mark) on "Answers",
 * one row per decision (with the trainer's comment) on "Decisions".
 */
export async function downloadRunsXlsx(
  runs: Run[],
  scenarios: Scenario[],
  agents: Agent[],
  who: (name: string) => string,
  file: string,
  research = false,
) {
  // Research exports carry a separate research ID, never the app's run ID.
  const rid = (r: Run) => (research ? researchId(r.id) : r.id);
  const idHead = research ? "Research ID" : "Run ID";
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const scen = (id: string) => scenarios.find((s) => s.id === id);

  const results = [
    [idHead, research ? "Participant" : "Learner", "Simulation", "Category", "Started", "Finished", "Outcome", "Calculated score", "Final score", "Grade", "Score changed because", "Safety gate", "Status", "Approved by", "Approved on", ...KPI_KEYS.map((k) => `End ${k}`), "Trainer feedback"].map(head),
    ...runs.map((r) => {
      const s = scen(r.scenarioId);
      // Same numbers as the debrief: approved runs keep their score, others follow the current rules.
      const live = s && r.status === "completed";
      const rule = r.scoreChange?.from ?? (live ? (r.review === "approved" ? r.score ?? 0 : scoreRun(s, r).score) : r.score ?? 0);
      return [
        rid(r),
        who(r.learner),
        s?.title ?? "Deleted simulation",
        s?.category ?? "",
        { value: date(r.startedAt), type: Date, format: "yyyy-mm-dd hh:mm" },
        { value: date(r.finishedAt), type: Date, format: "yyyy-mm-dd hh:mm" },
        r.outcome ?? "",
        rule,
        live ? shownScore(s, r) : r.score ?? rule,
        r.assessment?.grade ?? "",
        r.scoreChange?.reason ?? "",
        r.safetyGate ? "Yes" : "No",
        r.review === "approved" ? "Approved" : "Provisional",
        r.approvedBy ?? "",
        { value: date(r.approvedAt), type: Date, format: "yyyy-mm-dd" },
        ...KPI_KEYS.map((k) => r.kpis[k]),
        { value: r.trainerNote ?? "", wrap: true },
      ];
    }),
  ];

  const answers: unknown[][] = [[idHead, research ? "Participant" : "Learner", "Simulation", "Asked by", "Question", "Learner's answer", "Must mention", "AI mark", "AI score", "AI evidence", "Trainer mark", "Trainer comment"].map(head)];
  const decisions: unknown[][] = [[idHead, research ? "Participant" : "Learner", "Simulation", "Decision point", "Choice", "Safety-critical", "Trainer comment"].map(head)];
  for (const r of runs) {
    const s = scen(r.scenarioId);
    r.events.forEach((e, i) => {
      if (e.kind === "decision") {
        const b = s ? blockById(s, e.blockId) : undefined;
        decisions.push([rid(r), who(r.learner), s?.title ?? "", b?.data.title ?? "", e.label, e.safetyCritical ? "Yes" : "No", r.assessment?.decisions?.[String(i)] ?? ""]);
      }
      if (e.kind === "learner" && e.blockId && s) {
        const b = blockById(s, e.blockId);
        if (b?.type !== "question") return;
        const mark = r.assessment?.answers?.[String(i)];
        const by = agents.find((a) => a.id === b.data.agentId);
        const ai = r.assessment?.ai?.[String(i)];
        answers.push([
          rid(r),
          who(r.learner),
          s.title,
          by ? `${by.name} (${by.title})` : "",
          { value: b.data.text ?? "", wrap: true },
          { value: e.text, wrap: true },
          (b.data.mustMention ?? []).join(", "),
          ai ? RATING[ai.rating] : "",
          ai?.score ?? "",
          { value: ai?.evidence ?? "", wrap: true },
          mark?.rating ? RATING[mark.rating] : "",
          { value: mark?.comment ?? "", wrap: true },
        ]);
      }
    });
  }

  // Research questionnaires (PRD R10-R14): one row per run that has answers.
  const cols = Object.keys(surveyColumns({} as Run));
  const surveys: unknown[][] = [[idHead, research ? "Participant" : "Learner", "Simulation", ...cols].map(head)];
  for (const r of runs) if (r.surveys) surveys.push([rid(r), who(r.learner), scen(r.scenarioId)?.title ?? "", ...Object.values(surveyColumns(r))]);

  await writeXlsxFile(
    [
      { sheet: "Results", data: results as never, stickyRowsCount: 1, columns: [{ width: 12 }, { width: 22 }, { width: 34 }, { width: 14 }, { width: 17 }, { width: 17 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 18 }, { width: 30 }, { width: 8 }, { width: 12 }, { width: 18 }, { width: 12 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 50 }] },
      { sheet: "Answers", data: answers as never, stickyRowsCount: 1, columns: [{ width: 12 }, { width: 22 }, { width: 30 }, { width: 26 }, { width: 45 }, { width: 55 }, { width: 28 }, { width: 12 }, { width: 9 }, { width: 40 }, { width: 13 }, { width: 45 }] },
      { sheet: "Questionnaires", data: surveys as never, stickyRowsCount: 1, columns: [{ width: 12 }, { width: 22 }, { width: 30 }, ...cols.map(() => ({ width: 12 }))] },
      { sheet: "Decisions", data: decisions as never, stickyRowsCount: 1, columns: [{ width: 12 }, { width: 22 }, { width: 30 }, { width: 28 }, { width: 50 }, { width: 10 }, { width: 45 }] },
    ],
    {},
  ).toFile(file);
}
