// Privacy & compliance (PRD G09, G10): the platform's own records of processing, the breach
// procedure with its 72-hour clock, and automatic detection of events that may be a breach.

import type { AccessEntry, BreachEntry, ComplianceRecord, ProcessingRecord, Run } from "./types";

export const HOURS_72 = 72 * 3_600_000;

/** Steps of the breach procedure, in order. Each is ticked with a note in the breach record. */
export const BREACH_STEPS = [
  { id: "contain", label: "Contain: stop the leak (revoke access, pull the export, rotate keys)" },
  { id: "assess", label: "Assess: what data, how many people, how likely is harm" },
  { id: "controller", label: "Tell the data controller (the institution) without delay" },
  { id: "authority", label: "Controller notifies the supervisory authority within 72 hours, unless unlikely to cause harm" },
  { id: "subjects", label: "Tell the people affected if the risk to them is high" },
  { id: "document", label: "Document the facts, effects and actions taken, even if not reported" },
] as const;

/** Time left until the 72-hour deadline (negative once passed). */
export const timeLeft = (b: Pick<BreachEntry, "detectedAt">, now = Date.now()) => Date.parse(b.detectedAt) + HOURS_72 - now;

export function fmtLeft(ms: number): string {
  const late = ms < 0;
  const m = Math.round(Math.abs(ms) / 60_000);
  const h = Math.floor(m / 60);
  const s = h >= 1 ? `${h} h ${m % 60} min` : `${m} min`;
  return late ? `${s} overdue` : `${s} left`;
}

export interface BreachAlert {
  /** Stable key, so an alert turned into a breach record is not raised again. */
  key: string;
  at: string;
  title: string;
  detail: string;
  severity: "low" | "high";
}

/** How many exports by one person in 24 hours count as unusual. */
export const EXPORT_BURST = 5;

/**
 * Events that may be a personal-data breach, found automatically:
 * an AI reply blocked because it contained personal data, and bursts of exports by one person.
 */
export function breachAlerts(runs: Run[], access: AccessEntry[], records: ComplianceRecord[]): BreachAlert[] {
  const known = new Set(records.filter((r): r is BreachEntry => r.type === "breach").map((b) => b.steps.alertKey));
  const out: BreachAlert[] = [];
  for (const r of runs)
    r.events.forEach((e, i) => {
      if (e.kind !== "agent" || !e.trace) return;
      const pii = e.trace.checks?.find((c) => c.name === "Personal data" && !c.ok);
      if (!pii) return;
      out.push({
        key: `pii:${r.id}:${i}`,
        at: e.trace.at,
        title: "An AI reply contained personal data",
        detail: `${pii.detail ?? "personal data"} in a reply in run ${r.id.slice(0, 8)}. The reply was ${e.trace.safety === "blocked" ? "blocked" : "trimmed"} before the learner saw it.`,
        severity: "low",
      });
    });
  const exports = access.filter((a) => a.action === "exported").sort((a, b) => a.at.localeCompare(b.at));
  const byPerson = new Map<string, AccessEntry[]>();
  for (const e of exports) byPerson.set(e.by, [...(byPerson.get(e.by) ?? []), e]);
  for (const [by, list] of byPerson)
    for (let i = 0; i + EXPORT_BURST - 1 < list.length; i++) {
      const first = list[i];
      const last = list[i + EXPORT_BURST - 1];
      if (Date.parse(last.at) - Date.parse(first.at) <= 86_400_000) {
        out.push({
          key: `exports:${by}:${first.at.slice(0, 10)}`,
          at: last.at,
          title: "Unusual number of exports",
          detail: `${by} exported data ${EXPORT_BURST} or more times within 24 hours.`,
          severity: "high",
        });
        break;
      }
    }
  return out.filter((a) => !known.has(a.key)).sort((a, b) => b.at.localeCompare(a.at));
}

/** The processing this platform actually does, as a starting point for the RoPA (PRD G09). */
export function defaultRopa(at: string, ai: { provider?: string; region?: string }): ProcessingRecord[] {
  const r = (id: string, p: Omit<ProcessingRecord, "id" | "type" | "updatedAt">): ProcessingRecord => ({ id, type: "ropa", updatedAt: at, ...p });
  const aiWhere = `${ai.provider ?? "AI provider"}${ai.region ? ` (${ai.region})` : ""}`;
  return [
    r("ropa-accounts", {
      purpose: "User accounts and roles: sign-in, access control",
      data: "Name, email, role, class membership",
      subjects: "Learners, educators, researchers, admins",
      lawfulBasis: "Public task / legitimate interest of the institution (Art. 6(1)(e)/(f))",
      recipients: "Supabase (database, sign-in), Vercel (hosting)",
      retention: "Until the account is closed",
      safeguards: "Row-level security per role, TLS, access log",
    }),
    r("ropa-runs", {
      purpose: "Running simulations and giving feedback",
      data: "Decisions, chat and written answers, scores, reflections",
      subjects: "Learners",
      lawfulBasis: "Public task (education) (Art. 6(1)(e))",
      recipients: "Educators of the learner's classes",
      retention: "Results: retention rule \"runs\"; chat: rule \"chat\"",
      safeguards: "Learners see and delete their own data; every staff access is logged",
    }),
    r("ropa-ai", {
      purpose: "AI characters, Co-Builder and assessment of written answers",
      data: "Learner messages and answers with personal data removed, scenario content",
      subjects: "Learners, educators",
      lawfulBasis: "Public task (education) (Art. 6(1)(e))",
      recipients: aiWhere,
      retention: "Not kept by the AI provider (zero-retention terms); traces: rule \"traces\"",
      safeguards: "Names, emails, phone and ID numbers redacted before sending; safety check on every reply",
    }),
    r("ropa-research", {
      purpose: "Research on learning (pseudonymised)",
      data: "Pseudonymised results, questionnaires",
      subjects: "Learners who agreed to research use",
      lawfulBasis: "Consent (Art. 6(1)(a)); research safeguards (Art. 89)",
      recipients: "Project researchers",
      retention: "Retention rule \"research runs\"",
      safeguards: "Pseudonyms, no names in exports, groups under 5 hidden",
    }),
  ];
}
