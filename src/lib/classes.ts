import type { Assignment, ClassMember, Lang, Run, SchoolClass, Session } from "./types";
import { passed } from "./engine";
import { fmtDate, plural } from "./format";

/** End of the due day, local time. */
export const dueAt = (due: string) => new Date(`${due}T23:59:59`);

/** Whole days until the due day (0 = today, negative = overdue). */
export const daysLeft = (due: string) => Math.ceil((dueAt(due).getTime() - Date.now()) / 86_400_000) - 1;

export function dueLabel(due?: string, lang: Lang = "en") {
  if (!due) return "No due date";
  const days = daysLeft(due);
  const date = fmtDate(due, lang);
  if (days < 0) return `Was due ${date}`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due ${date} · ${plural(days, "day")}`;
}

export type AssignmentState = "passed" | "done" | "below" | "in_progress" | "overdue" | "open";
export const STATE_LABEL: Record<AssignmentState, string> = {
  passed: "Passed",
  done: "Done",
  below: "Below pass mark",
  in_progress: "In progress",
  overdue: "Overdue",
  open: "Not started",
};
export const STATE_TONE: Record<AssignmentState, "ok" | "warn" | "danger" | "brand" | "neutral"> = {
  passed: "ok",
  done: "ok",
  below: "warn",
  in_progress: "brand",
  overdue: "danger",
  open: "neutral",
};

/** Where one learner stands on one assignment. Only runs started after it was assigned count. */
export function assignmentStatus(a: Assignment, learner: string, runs: Run[]) {
  const mine = runs.filter((r) => r.learner === learner && r.scenarioId === a.scenarioId && r.startedAt >= a.assignedAt);
  const done = mine.filter((r) => r.status === "completed");
  const best = done.length ? done.reduce((x, r) => ((r.score ?? 0) > (x.score ?? 0) ? r : x)) : undefined;
  const late = !!a.due && Date.now() > dueAt(a.due).getTime();
  let state: AssignmentState;
  // Pass mark: the assignment's, else the one in Settings (T4).
  if (best) state = passed(best.score, a.passScore) ? "passed" : "below";
  else if (late) state = "overdue";
  else if (mine.length) state = "in_progress";
  else state = "open";
  const finishedLate = !!best && !!a.due && (best.finishedAt ?? best.startedAt) > dueAt(a.due).toISOString();
  return { state, best, attempts: done.length, finishedLate };
}

const isMember = (m: ClassMember, s: Pick<Session, "name" | "email">) => m.email.toLowerCase() === s.email.toLowerCase() || m.name === s.name;

/** The classes this person is a member of. */
export const classesOf = (classes: SchoolClass[], s: Pick<Session, "name" | "email">) => classes.filter((c) => c.members.some((m) => isMember(m, s)));

export const DEFAULT_RETENTION_DAYS = 21;

/** Days since a run finished. */
export const daysSince = (iso?: string) => (iso ? Math.floor((Date.now() - Date.parse(iso)) / 86_400_000) : 0);

/** Assignments whose retention check is due: finished, test items exist, N days passed, not done yet. */
export function retentionDue<T extends { a: Assignment; best?: Run }>(items: T[], hasItems: (scenarioId: string) => boolean): T[] {
  return items.filter((x) => {
    const days = x.a.retentionDays ?? DEFAULT_RETENTION_DAYS;
    return days > 0 && !!x.best && !x.best.retention && hasItems(x.a.scenarioId) && daysSince(x.best.finishedAt) >= days;
  });
}

/** Due-date reminders: due within 3 days and not finished, or overdue (T16). */
export function dueReminders<T extends { a: Assignment; state: AssignmentState }>(items: T[]): T[] {
  return items.filter((x) => x.a.due && x.state !== "passed" && daysLeft(x.a.due) <= 3);
}

/** Every assignment for this learner, soonest due first (no due date last). */
export function myAssignments(classes: SchoolClass[], s: Pick<Session, "name" | "email">, runs: Run[]) {
  return classesOf(classes, s)
    .flatMap((c) => c.assignments.map((a) => ({ cls: c, a, ...assignmentStatus(a, s.name, runs) })))
    .sort((x, y) => (x.a.due ?? "9999").localeCompare(y.a.due ?? "9999"));
}
