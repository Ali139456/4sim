import type { Role, Run, Scenario } from "./types";
import { KPI_KEYS } from "./types";
import { surveyColumns } from "./surveys";

/** How each role is labelled and coloured across the app. */
export const ROLE_META: Record<Role, { label: string; color: string; view: string }> = {
  educator: { label: "Educator", color: "#5b5bf0", view: "Educator workspace" },
  learner: { label: "Learner", color: "#10b981", view: "Learner workspace" },
  researcher: { label: "Researcher", color: "#8b5cf6", view: "Research workspace" },
  admin: { label: "Admin", color: "#f59e0b", view: "Admin console" },
};

/** Built-in demo accounts. They sign in locally and never touch Supabase. */
export const DEMO_PASSWORD = "4sim-demo";
export const DEMO_ACCOUNTS: { role: Role; name: string; email: string; text: string }[] = [
  { role: "educator", name: "Sanna Mäkinen", email: "educator@4sim.demo", text: "Build, cast, review" },
  { role: "learner", name: "Elias Nieminen", email: "learner@4sim.demo", text: "Play and get a debrief" },
  { role: "researcher", name: "Dr. Maria Kostas", email: "researcher@4sim.demo", text: "Anonymised results, export" },
  { role: "admin", name: "Platform Admin", email: "admin@4sim.demo", text: "Users, platform, everything" },
];

/** Which roles may open which part of the app. Longest matching prefix wins. */
const ACCESS: { prefix: string; roles: Role[] }[] = [
  { prefix: "/app", roles: ["learner", "educator", "researcher", "admin"] },
  { prefix: "/app/library", roles: ["learner", "educator", "researcher", "admin"] },
  { prefix: "/app/play", roles: ["learner", "educator", "researcher", "admin"] },
  { prefix: "/app/results", roles: ["learner", "educator", "researcher", "admin"] },
  { prefix: "/app/settings", roles: ["learner", "educator", "researcher", "admin"] },
  { prefix: "/app/privacy", roles: ["learner", "educator", "researcher", "admin"] },
  { prefix: "/app/builder", roles: ["educator", "admin"] },
  { prefix: "/app/agents", roles: ["educator", "admin"] },
  { prefix: "/app/knowledge", roles: ["educator", "admin"] },
  { prefix: "/app/users", roles: ["admin"] },
  { prefix: "/app/classes", roles: ["educator", "admin"] },
  { prefix: "/app/quality", roles: ["educator", "admin"] },
  { prefix: "/app/frameworks", roles: ["educator", "researcher", "admin"] },
];

export function canAccess(role: Role, path: string) {
  const rule = ACCESS.filter((a) => path === a.prefix || path.startsWith(a.prefix + "/"))
    .sort((a, b) => b.prefix.length - a.prefix.length)[0];
  return rule ? rule.roles.includes(role) : true;
}

/** Test runs made by educators from the builder are not research data. */
export const isTestRun = (r: Run) => r.learner.endsWith("(test)");

/** Stable pseudonyms (P-001, P-002 …) in order of each learner's first run. */
export function pseudonyms(runs: Run[]) {
  const ids = new Map<string, string>();
  [...runs]
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .forEach((r) => {
      if (!ids.has(r.learner)) ids.set(r.learner, `P-${String(ids.size + 1).padStart(3, "0")}`);
    });
  return (name: string) => ids.get(name) ?? "P-???";
}

/**
 * A research ID for a run that is not its app ID, so a research export can't be
 * used to open the run page and see the learner's name.
 */
export function researchId(runId: string) {
  let h = 2166136261;
  for (const c of `4sim-research:${runId}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return `R-${h.toString(36).toUpperCase().padStart(7, "0")}`;
}

/** Download completed runs as CSV, learners pseudonymised. */
export function downloadRunsCsv(runs: Run[], scenarios: Scenario[], who: (name: string) => string) {
  const header = ["research_id", "participant", "scenario", "category", "started", "finished", "outcome", "score", "safety_gate", "review", ...KPI_KEYS.map((k) => `end_${k}`), "decisions", ...Object.keys(surveyColumns({} as Run))];
  const rows = runs.map((r) => {
    const s = scenarios.find((x) => x.id === r.scenarioId);
    const decisions = r.events.map((e) => (e.kind === "decision" ? e.label : "")).filter(Boolean).join(" | ");
    return [researchId(r.id), who(r.learner), s?.title ?? r.scenarioId, s?.category ?? "", r.startedAt, r.finishedAt ?? "", r.outcome ?? "", r.score ?? "", r.safetyGate ? 1 : 0, r.review, ...KPI_KEYS.map((k) => r.kpis[k]), decisions, ...Object.values(surveyColumns(r))];
  });
  const csv = [header, ...rows].map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `4sim-research-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Research data only includes learners who allowed research use (PRD G11). */
export function withResearchConsent(runs: Run[], consents: { name: string; service: boolean; research: boolean }[]) {
  const ok = new Set(consents.filter((c) => c.service && c.research).map((c) => c.name));
  return runs.filter((r) => ok.has(r.learner));
}
