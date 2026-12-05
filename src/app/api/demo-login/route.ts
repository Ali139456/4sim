import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { DEMO_PASSWORD, clearDemoCookie, demoSigningReady, demoUser, findDemo, makeDemoCookie } from "@/lib/demoSession";

/**
 * Demo account sign-in, checked on the server.
 * POST {email, password} sets the signed demo cookie; GET says who is signed in; DELETE signs out.
 * Refused with DEMO_MODE=off.
 */

export async function POST(req: Request) {
  const refused = await guard(req, { name: "demo-login", perMinute: 20, maxBytes: 2000, open: true });
  if (refused) return refused;
  if (process.env.DEMO_MODE === "off") return NextResponse.json({ error: "demo_off" }, { status: 403 });
  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const d = findDemo(body.email ?? "");
  if (!d || body.password !== DEMO_PASSWORD) return NextResponse.json({ error: "wrong_password" }, { status: 401 });
  const user = { name: d.name, email: d.email, role: d.role };
  const res = NextResponse.json({ user });
  res.headers.append("set-cookie", await makeDemoCookie(user));
  return res;
}

export async function GET(req: Request) {
  // Without a server secret (bare local dev) the cookie isn't needed.
  if (!demoSigningReady()) return NextResponse.json({ user: null, required: false });
  const user = process.env.DEMO_MODE === "off" ? null : await demoUser(req);
  return NextResponse.json({ user }, { status: user ? 200 : 401 });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.headers.append("set-cookie", clearDemoCookie());
  return res;
}
