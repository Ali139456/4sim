import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";

/**
 * Shared storage for the demo accounts.
 *
 * Demo accounts sign in inside the browser, not through Supabase, so the database
 * refuses them. This route reads and writes `app_records` on their behalf with the
 * server-only Supabase secret key, so every browser sees the same simulations,
 * agents (photos included), documents and results.
 *
 * It only works while DEMO_MODE is on. With DEMO_MODE=off, real accounts sync
 * directly with Supabase under row-level security and this route refuses requests.
 */

export const maxDuration = 30;

const KINDS = new Set(["scenario", "agent", "knowledge", "run"]);
type Row = { kind: string; id: string; data: unknown };

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  // New "sb_secret_" keys go only in the apikey header; legacy service_role JWTs also go in Authorization.
  const headers: Record<string, string> = { apikey: key, "content-type": "application/json" };
  if (key.startsWith("eyJ")) headers.authorization = `Bearer ${key}`;
  return { url: `${url}/rest/v1/app_records`, headers };
}

function refuse(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

async function check(req: Request, maxBytes: number) {
  const refused = await guard(req, { name: "sync", perMinute: 240, maxBytes });
  if (refused) return { refused };
  if (process.env.DEMO_MODE === "off") return { refused: refuse(403, "sign_in_required") };
  const cfg = config();
  if (!cfg) return { refused: refuse(503, "sync_not_configured") };
  return { cfg };
}

export async function GET(req: Request) {
  const { refused, cfg } = await check(req, 1_000);
  if (refused) return refused;
  const rows: Row[] = [];
  // Page through in blocks of 1000 (the Supabase default row limit).
  for (let from = 0; ; from += 1000) {
    const res = await fetch(`${cfg.url}?select=kind,id,data&order=kind,id`, {
      headers: { ...cfg.headers, range: `${from}-${from + 999}` },
      cache: "no-store",
    });
    if (!res.ok) return refuse(502, "storage_unavailable");
    const page = (await res.json()) as Row[];
    rows.push(...page);
    if (page.length < 1000) break;
  }
  return NextResponse.json({ rows });
}

export async function POST(req: Request) {
  const { refused, cfg } = await check(req, 4_000_000);
  if (refused) return refused;
  let body: { upsert?: Row[]; remove?: { kind: string; id: string }[] };
  try {
    body = await req.json();
  } catch {
    return refuse(400, "bad_request");
  }
  const upsert = (body.upsert ?? []).filter((r) => KINDS.has(r.kind) && typeof r.id === "string" && r.id && r.data && typeof r.data === "object");
  const remove = (body.remove ?? []).filter((r) => KINDS.has(r.kind) && typeof r.id === "string" && r.id);

  if (upsert.length) {
    const res = await fetch(`${cfg.url}?on_conflict=kind,id`, {
      method: "POST",
      headers: { ...cfg.headers, prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(upsert.map(({ kind, id, data }) => ({ kind, id, data }))),
    });
    if (!res.ok) return refuse(502, "storage_unavailable");
  }
  for (const kind of KINDS) {
    const ids = remove.filter((r) => r.kind === kind).map((r) => `"${r.id.replace(/"/g, "")}"`);
    if (!ids.length) continue;
    const res = await fetch(`${cfg.url}?kind=eq.${kind}&id=in.(${encodeURIComponent(ids.join(","))})`, {
      method: "DELETE",
      headers: { ...cfg.headers, prefer: "return=minimal" },
    });
    if (!res.ok) return refuse(502, "storage_unavailable");
  }
  return NextResponse.json({ ok: true, saved: upsert.length, removed: remove.length });
}
