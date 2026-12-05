import { DEMO_ACCOUNTS } from "./roles";
import type { Role } from "./types";

/**
 * Server-checked sign-in for the shared demo accounts.
 *
 * Demo accounts don't exist in Supabase. When one signs in, /api/demo-login checks the
 * password on the server and sets a signed, HttpOnly cookie that holds the role.
 * The API routes read the role from that cookie, so a script can't call them without
 * signing in, and each demo role gets only what that role may do.
 *
 * Server only: never import this from client components.
 */

export const DEMO_COOKIE = "4sim_demo";
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD || "4sim-demo";
const MAX_AGE_S = 7 * 24 * 3600;

export interface DemoUser {
  name: string;
  email: string;
  role: Role;
}

// Any server-only secret will do for signing; DEMO_SESSION_SECRET is preferred.
function secret(): string | null {
  return (
    process.env.DEMO_SESSION_SECRET ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.ANTHROPIC_API_KEY ||
    null
  );
}

/** True when the demo cookie can be checked. Without any server secret (bare local dev) checks are skipped. */
export const demoSigningReady = () => secret() !== null;

const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer | Uint8Array) =>
  Buffer.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf)).toString("base64url");

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()!), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

export function findDemo(email: string) {
  return DEMO_ACCOUNTS.find((d) => d.email === email.trim().toLowerCase()) ?? null;
}

export async function makeDemoCookie(u: DemoUser): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify({ ...u, exp: Math.floor(Date.now() / 1000) + MAX_AGE_S })));
  const value = `${body}.${await hmac(body)}`;
  return `${DEMO_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_S}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
}

export function clearDemoCookie(): string {
  return `${DEMO_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

/** The signed-in demo user from the request cookie, or null. */
export async function demoUser(req: Request): Promise<DemoUser | null> {
  if (!secret()) return null;
  const raw = (req.headers.get("cookie") ?? "")
    .split(/;\s*/)
    .find((c) => c.startsWith(`${DEMO_COOKIE}=`))
    ?.slice(DEMO_COOKIE.length + 1);
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  const expected = await hmac(body);
  if (expected.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    const v = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as DemoUser & { exp: number };
    if (!v.exp || v.exp < Date.now() / 1000) return null;
    const known = findDemo(v.email);
    if (!known || known.role !== v.role) return null;
    return { name: known.name, email: known.email, role: known.role };
  } catch {
    return null;
  }
}
