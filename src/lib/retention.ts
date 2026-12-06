// Retention rules, enforced automatically per data type (PRD G07, 9.3). Pure function: the store
// runs it once a day when staff sign in, and an admin can run it from Privacy & compliance.

import type { AccessEntry, Consent, RetentionRules, Run } from "./types";

const DAY = 86_400_000;
export const REMOVED_TEXT = "[removed after the retention period]";

const older = (iso: string | undefined, days: number, now: number) => days > 0 && !!iso && now - Date.parse(iso) > days * DAY;

/** When a run was last touched: its finish, else its newest event, else its start. */
export function lastActivity(r: Run): string {
  if (r.finishedAt) return r.finishedAt;
  for (let i = r.events.length - 1; i >= 0; i--) if (r.events[i].at) return r.events[i].at;
  return r.startedAt;
}

export function applyRetention(
  data: { runs: Run[]; access: AccessEntry[]; consents: Consent[] },
  rules: RetentionRules,
  now = Date.now(),
): { runs: Run[]; access: AccessEntry[]; chats: number; traces: number } {
  const research = new Set(data.consents.filter((c) => c.research).map((c) => c.name));
  let chats = 0;
  let traces = 0;
  const runs = data.runs
    .filter((r) => {
      if (r.status !== "completed") return !older(lastActivity(r), rules.abandoned, now);
      return !older(r.finishedAt ?? lastActivity(r), research.has(r.learner) ? rules.researchRuns : rules.runs, now);
    })
    .map((r) => {
      let changed = false;
      const events = r.events.map((e) => {
        if (e.kind === "learner" && !e.blockId && e.text !== REMOVED_TEXT && older(e.at, rules.chat, now)) {
          chats++;
          changed = true;
          return { ...e, text: REMOVED_TEXT };
        }
        if (e.kind === "agent" && e.trace && older(e.trace.at, rules.traces, now)) {
          traces++;
          changed = true;
          const { trace, ...rest } = e;
          void trace;
          return rest;
        }
        return e;
      });
      return changed ? { ...r, events } : r;
    });
  const access = data.access.filter((a) => !older(a.at, rules.access, now));
  return { runs, access, chats, traces };
}

/** Is a retention sweep due (more than a day since the last)? */
export const retentionDue = (ranAt: string | undefined, now = Date.now()) => !ranAt || now - Date.parse(ranAt) > DAY;
