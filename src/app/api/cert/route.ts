import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { decodeCert, encodeCert, type CertPayload } from "@/lib/cert";

/**
 * Sign (POST) and verify (GET) certificates (PRD AS09). The key is server-only: CERT_SECRET, or a
 * key derived from another server secret. Without any server secret, signing is refused.
 */
function secret(): string | null {
  const s =
    process.env.CERT_SECRET ||
    process.env.DEMO_SESSION_SECRET ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.ANTHROPIC_API_KEY ||
    (process.env.NODE_ENV !== "production" ? "4sim-local-dev-only" : null);
  return s ? `cert:${s}` : null;
}

async function sign(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()!),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return Buffer.from(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)),
  ).toString("base64url");
}

export async function POST(req: Request) {
  const refused = await guard(req, {
    name: "cert",
    perMinute: 20,
    maxBytes: 4_000,
  });
  if (refused) return refused;
  if (!secret())
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  let p: CertPayload;
  try {
    p = (await req.json()) as CertPayload;
    if (!p.id || !p.name || !p.simulation || typeof p.score !== "number")
      throw new Error("bad");
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const clean: CertPayload = {
    id: String(p.id).slice(0, 60),
    name: String(p.name).slice(0, 120),
    simulation: String(p.simulation).slice(0, 200),
    score: Math.max(0, Math.min(100, Math.round(p.score))),
    grade: String(p.grade ?? "").slice(0, 40),
    ...(p.level ? { level: Number(p.level) } : {}),
    date: String(p.date).slice(0, 10),
    approvedBy: String(p.approvedBy ?? "").slice(0, 120),
  };
  const d = encodeCert(clean);
  return NextResponse.json({ d, s: await sign(d) });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const d = url.searchParams.get("d") ?? "";
  const s = url.searchParams.get("s") ?? "";
  const payload = decodeCert(d);
  if (!payload || !s || !secret()) return NextResponse.json({ valid: false });
  const expected = await sign(d);
  // Constant-time comparison.
  let diff = expected.length ^ s.length;
  for (let i = 0; i < Math.min(expected.length, s.length); i++)
    diff |= expected.charCodeAt(i) ^ s.charCodeAt(i);
  return NextResponse.json({
    valid: diff === 0,
    payload: diff === 0 ? payload : null,
  });
}
