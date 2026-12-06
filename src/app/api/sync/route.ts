import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { demoUser, type DemoUser } from "@/lib/demoSession";

/**
 * Shared storage for the demo accounts.
 *
 * Demo accounts sign in inside the browser, not through Supabase, so the database
 * refuses them. This route reads and writes `app_records` on their behalf with the
 * server-only Supabase secret key, so every browser sees the same simulations,
 * agents (photos included), documents and results.
 *
 * It only works while DEMO_MODE is on, and only for a signed-in demo account
 * (signed cookie from /api/demo-login). Each role gets what that role may see:
 * - learner: content, their own results and the classes they are in; may only save their own results.
 * - researcher: content plus results with names replaced by codes; no classes; read only.
 * - educator, admin: everything.
 * With DEMO_MODE=off, real accounts sync directly with Supabase under row-level
 * security and this route refuses requests.
 */

export const maxDuration = 30;

const CORE = new Set(["scenario", "agent", "knowledge", "run"]);
// Added by migrations 0004-0007; until they run, these fail quietly and stay in the browser.
const EXTRA = new Set([
  "consent",
  "access",
  "class",
  "factor",
  "competency",
  "media",
  "compliance",
  "ops",
]);
/** Staff-only records: the media library and the privacy & compliance registers. */
const STAFF_ONLY = new Set(["media", "compliance", "ops"]);
const KINDS = new Set([...CORE, ...EXTRA]);
type Row = { kind: string; id: string; data: unknown };

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  // New "sb_secret_" keys go only in the apikey header; legacy service_role JWTs also go in Authorization.
  const headers: Record<string, string> = {
    apikey: key,
    "content-type": "application/json",
  };
  if (key.startsWith("eyJ")) headers.authorization = `Bearer ${key}`;
  return { url: `${url}/rest/v1/app_records`, headers };
}

function refuse(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

async function check(req: Request, maxBytes: number) {
  const refused = await guard(req, { name: "sync", perMinute: 240, maxBytes });
  if (refused) return { refused };
  if (process.env.DEMO_MODE === "off")
    return { refused: refuse(403, "sign_in_required") };
  const user = await demoUser(req);
  if (!user) return { refused: refuse(401, "sign_in_required") };
  const cfg = config();
  if (!cfg) return { refused: refuse(503, "sync_not_configured") };
  return { cfg, user };
}

const staff = (u: DemoUser) => u.role === "educator" || u.role === "admin";
const learnerOf = (r: Row) => (r.data as { learner?: string } | null)?.learner;

async function code(name: string) {
  const h = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`4sim:${name}`),
  );
  return `Participant ${Buffer.from(h).toString("hex").slice(0, 6).toUpperCase()}`;
}

const nameOf = (r: Row) => (r.data as { name?: string } | null)?.name;
const emailOf = (r: Row) =>
  (r.data as { email?: string } | null)?.email?.toLowerCase();

/** A learner sees only the classes they are a member of. */
const inClass = (r: Row, u: DemoUser) =>
  (
    (r.data as { members?: { name?: string; email?: string }[] } | null)
      ?.members ?? []
  ).some(
    (m) =>
      m.email?.toLowerCase() === u.email.toLowerCase() || m.name === u.name,
  );

/** What this role may read. */
async function visible(rows: Row[], u: DemoUser): Promise<Row[]> {
  if (staff(u)) return rows;
  rows = rows.filter((r) => !STAFF_ONLY.has(r.kind));
  if (u.role === "learner")
    return rows.filter((r) =>
      r.kind === "run" || r.kind === "access"
        ? learnerOf(r) === u.name
        : r.kind === "consent"
          ? emailOf(r) === u.email
          : r.kind === "class"
            ? inClass(r, u)
            : true,
    );
  // Researchers: results and consents without names or emails; no access log.
  const out: Row[] = [];
  for (const r of rows) {
    if (r.kind === "access" || r.kind === "class") continue;
    if (r.kind === "run")
      out.push({
        ...r,
        data: {
          ...(r.data as object),
          learner: await code(learnerOf(r) ?? ""),
        },
      });
    else if (r.kind === "consent")
      out.push({
        ...r,
        id: await code(nameOf(r) ?? ""),
        data: {
          ...(r.data as object),
          id: "",
          email: "",
          name: await code(nameOf(r) ?? ""),
        },
      });
    else out.push(r);
  }
  return out;
}

export async function GET(req: Request) {
  const { refused, cfg, user } = await check(req, 1_000);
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
  return NextResponse.json({ rows: await visible(rows, user) });
}

export async function POST(req: Request) {
  const { refused, cfg, user } = await check(req, 4_000_000);
  if (refused) return refused;
  let body: { upsert?: Row[]; remove?: { kind: string; id: string }[] };
  try {
    body = await req.json();
  } catch {
    return refuse(400, "bad_request");
  }
  let upsert = (body.upsert ?? []).filter(
    (r) =>
      KINDS.has(r.kind) &&
      typeof r.id === "string" &&
      r.id &&
      r.data &&
      typeof r.data === "object",
  );
  let remove = (body.remove ?? []).filter(
    (r) => KINDS.has(r.kind) && typeof r.id === "string" && r.id,
  );
  const asked = upsert.length + remove.length;

  if (user.role === "researcher") {
    // Researchers only add their own access-log entries (exports).
    upsert = upsert.filter(
      (r) =>
        r.kind === "access" && (r.data as { by?: string }).by === user.name,
    );
    remove = [];
  } else if (user.role === "learner") {
    const ownConsent = (r: Row) =>
      r.kind === "consent" &&
      emailOf(r) === user.email &&
      r.id === `cs-${user.email}`;
    // Learners save only their own results, and never take over someone else's.
    const ids = [
      ...new Set(
        [...upsert, ...remove].filter((r) => r.kind === "run").map((r) => r.id),
      ),
    ];
    const owner = new Map<string, string | undefined>();
    if (ids.length) {
      const q = ids.map((id) => `"${id.replace(/"/g, "")}"`).join(",");
      const res = await fetch(
        `${cfg.url}?kind=eq.run&id=in.(${encodeURIComponent(q)})&select=id,data`,
        { headers: cfg.headers, cache: "no-store" },
      );
      if (!res.ok) return refuse(502, "storage_unavailable");
      for (const r of (await res.json()) as {
        id: string;
        data: { learner?: string };
      }[])
        owner.set(r.id, r.data?.learner);
    }
    const mine = (id: string) => !owner.has(id) || owner.get(id) === user.name;
    upsert = upsert.filter(
      (r) =>
        ownConsent(r) ||
        (r.kind === "run" && learnerOf(r) === user.name && mine(r.id)),
    );
    remove = remove.filter(
      (r) =>
        r.kind === "run" && owner.has(r.id) && owner.get(r.id) === user.name,
    );
  }

  for (const group of [
    upsert.filter((r) => CORE.has(r.kind)),
    upsert.filter((r) => EXTRA.has(r.kind)),
  ]) {
    if (!group.length) continue;
    const res = await fetch(`${cfg.url}?on_conflict=kind,id`, {
      method: "POST",
      headers: {
        ...cfg.headers,
        prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify(
        group.map(({ kind, id, data }) => ({ kind, id, data })),
      ),
    });
    if (!res.ok && CORE.has(group[0].kind))
      return refuse(502, "storage_unavailable");
  }
  for (const kind of KINDS) {
    const ids = remove
      .filter((r) => r.kind === kind)
      .map((r) => `"${r.id.replace(/"/g, "")}"`);
    if (!ids.length) continue;
    const res = await fetch(
      `${cfg.url}?kind=eq.${kind}&id=in.(${encodeURIComponent(ids.join(","))})`,
      {
        method: "DELETE",
        headers: { ...cfg.headers, prefer: "return=minimal" },
      },
    );
    if (!res.ok && CORE.has(kind)) return refuse(502, "storage_unavailable");
  }
  // Changes this role may not make are skipped, not failed, so the browser doesn't retry them forever.
  return NextResponse.json({
    ok: true,
    saved: upsert.length,
    removed: remove.length,
    skipped: asked - upsert.length - remove.length,
  });
}
