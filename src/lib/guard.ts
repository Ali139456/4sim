import { NextResponse } from "next/server";
import { demoSigningReady, demoUser } from "./demoSession";

/**
 * Protection for the paid API routes (/api/ai/*, /api/extract).
 *
 * - Only this site may call them (Origin must match the host).
 * - Request bodies are size-capped.
 * - Each visitor is rate-limited (per IP, per server instance).
 * - If a Supabase sign-in token is sent, it must be valid.
 * - A sign-in is always required: a Supabase token, or (while DEMO_MODE is on)
 *   the signed demo cookie set by /api/demo-login. `open` routes skip this.
 * - `staffOnly` routes need an educator or admin account.
 *
 * Returns a response to send back when the request is refused, or null to go ahead.
 */
export async function guard(
  req: Request,
  opts: { name: string; perMinute: number; maxBytes: number; staffOnly?: boolean; open?: boolean },
): Promise<NextResponse | null> {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return deny(403, "forbidden_origin");
  // Browsers leave Origin off same-origin GETs, but always send Sec-Fetch-Site (pages cannot set it).
  const sameSite = req.headers.get("sec-fetch-site") === "same-origin";
  if (!origin && !sameSite && process.env.NODE_ENV === "production") return deny(403, "forbidden_origin");

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > opts.maxBytes) return deny(413, "too_large");

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  if (!allow(`${opts.name}:${ip}`, opts.perMinute)) return deny(429, "rate_limited");

  if (opts.open) return null;
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const demo = process.env.DEMO_MODE !== "off";
  let role: string | undefined;
  if (token) {
    const user = await verify(token);
    if (!user) return deny(401, "invalid_session");
    role = user.role;
  } else if (demo) {
    // Bare local dev without any server secret: nothing to check the cookie with.
    if (!demoSigningReady()) return null;
    const d = await demoUser(req);
    if (!d) return deny(401, "sign_in_required");
    role = d.role;
  } else {
    return deny(401, "sign_in_required");
  }
  if (opts.staffOnly && !["educator", "admin"].includes(role ?? "")) return deny(403, "staff_only");
  return null;
}

function deny(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

// Sliding one-minute window per key. In-memory, so it is per serverless instance:
// a brake on abuse, not a hard quota. Set a spend limit in the Anthropic console too.
const hits = new Map<string, number[]>();
function allow(key: string, perMinute: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= perMinute) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}

async function verify(token: string): Promise<{ id: string; role?: string } | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const headers = { apikey: key, authorization: `Bearer ${token}` };
  try {
    const u = await fetch(`${url}/auth/v1/user`, { headers, cache: "no-store" });
    if (!u.ok) return null;
    const { id } = (await u.json()) as { id: string };
    const p = await fetch(`${url}/rest/v1/profiles?id=eq.${encodeURIComponent(id)}&select=role`, { headers, cache: "no-store" });
    const rows = p.ok ? ((await p.json()) as { role: string }[]) : [];
    return { id, role: rows[0]?.role };
  } catch {
    return null;
  }
}
