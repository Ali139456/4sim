import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { withResearchConsent } from "@/lib/roles";
import {
  codebook,
  decisionShareRows,
  runLogRows,
  runRecords,
  xapiStatements,
} from "@/lib/researchExport";
import type { Competency, Consent, Run, Scenario } from "@/lib/types";

/**
 * Open research export API (PRD R08), for analysis tools and learning record stores.
 *
 *   GET /api/export?format=json|runs|events|xapi&since=2026-01-01
 *   Authorization: Bearer <EXPORT_API_TOKEN>
 *
 * Returns completed runs of learners who allowed research use, pseudonymised: research IDs
 * instead of run IDs and participant codes instead of names. Off until EXPORT_API_TOKEN is set.
 */

export const maxDuration = 60;

type Row = { kind: string; id: string; data: unknown };
const hits = new Map<string, number[]>();

function authorised(req: Request) {
  const want = process.env.EXPORT_API_TOKEN;
  if (!want || want.length < 16) return false;
  const got = (req.headers.get("authorization") ?? "").replace(
    /^Bearer\s+/i,
    "",
  );
  const a = Buffer.from(got);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function readAll(): Promise<Row[] | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  const headers: Record<string, string> = { apikey: key };
  if (key.startsWith("eyJ")) headers.authorization = `Bearer ${key}`;
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const res = await fetch(
      `${url}/rest/v1/app_records?select=kind,id,data&kind=in.(run,scenario,consent,competency)&order=kind,id`,
      {
        headers: { ...headers, range: `${from}-${from + 999}` },
        cache: "no-store",
      },
    );
    if (!res.ok) return null;
    const page = (await res.json()) as Row[];
    rows.push(...page);
    if (page.length < 1000) break;
  }
  return rows;
}

async function code(name: string) {
  const h = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`4sim:${name}`),
  );
  return `Participant ${Buffer.from(h).toString("hex").slice(0, 6).toUpperCase()}`;
}

export async function GET(req: Request) {
  // Called by outside tools, so no same-origin check: the token is the gate, with a small rate limit.
  const ip =
    (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 20)
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  hits.set(ip, [...recent, now]);
  if (!process.env.EXPORT_API_TOKEN)
    return NextResponse.json({ error: "export_api_off" }, { status: 503 });
  if (!authorised(req))
    return NextResponse.json(
      { error: "unauthorised" },
      { status: 401, headers: { "www-authenticate": "Bearer" } },
    );

  const rows = await readAll();
  if (!rows)
    return NextResponse.json({ error: "storage_unavailable" }, { status: 502 });
  const of = <T>(kind: string) =>
    rows.filter((r) => r.kind === kind).map((r) => r.data as T);
  const scenarios = of<Scenario>("scenario");
  const competencies = of<Competency>("competency");
  const params = new URL(req.url).searchParams;
  const since = params.get("since") ?? "";
  const runs = withResearchConsent(
    of<Run>("run"),
    of<Consent>("consent"),
  ).filter(
    (r) =>
      r.status === "completed" &&
      !/\(test\)$/.test(r.learner) &&
      (!since || (r.finishedAt ?? r.startedAt) >= since),
  );

  const codes = new Map<string, string>();
  for (const r of runs)
    if (!codes.has(r.learner)) codes.set(r.learner, await code(r.learner));
  const o = {
    who: (n: string) => codes.get(n) ?? "Participant",
    research: true,
    competencies,
  };
  const format = params.get("format") ?? "json";
  const meta = {
    dataset: "4SiM simulation runs",
    exportedAt: new Date().toISOString(),
    pseudonymised: true,
    since: since || null,
  };

  switch (format) {
    case "runs":
      return NextResponse.json({
        ...meta,
        runs: runRecords(runs, scenarios, o),
      });
    case "events":
      return NextResponse.json({
        ...meta,
        events: runLogRows(runs, scenarios, o),
      });
    case "xapi":
      return NextResponse.json(
        xapiStatements(runs, scenarios, o, new URL(req.url).origin),
      );
    case "json":
      return NextResponse.json({
        ...meta,
        counts: { runs: runs.length },
        decision_shares: decisionShareRows(runs, scenarios),
        codebook: codebook(),
        runs: runRecords(runs, scenarios, o),
      });
    default:
      return NextResponse.json(
        {
          error: "unknown_format",
          formats: ["json", "runs", "events", "xapi"],
        },
        { status: 400 },
      );
  }
}
