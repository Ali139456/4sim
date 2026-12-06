// A run's review history (run.audit) is stored as short English notes, e.g. "approved, score 85"
// or "accepted 2 AI marks". This turns the known forms into the UI language at display time
// (round 5, task 15); anything else is shown as stored.
import type { T } from "./i18n-core";

export function auditText(t: T, action: string): string {
  let m: RegExpExecArray | null;
  if ((m = /^approved, score (\d+)$/.exec(action)))
    return t("Approved, score {n}", { n: m[1] });
  if ((m = /^bulk approved, score (\d+)$/.exec(action)))
    return t("Bulk approved, score {n}", { n: m[1] });
  if ((m = /^score (\d+) → (\d+): ([\s\S]*)$/.exec(action)))
    return t("Score {from} → {to}: {reason}", {
      from: m[1],
      to: m[2],
      reason: m[3],
    });
  if ((m = /^score (\d+)$/.exec(action))) return t("Score {n}", { n: m[1] });
  if ((m = /^accepted (\d+) AI marks?$/.exec(action)))
    return t.n(Number(m[1]), "Accepted {n} AI mark", "Accepted {n} AI marks");
  if ((m = /^reopened: ([\s\S]*)$/.exec(action)))
    return t("Reopened: {reason}", { reason: m[1] });
  return action;
}
