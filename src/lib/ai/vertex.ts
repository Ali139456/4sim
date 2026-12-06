import "server-only";
import { createSign } from "node:crypto";

// Gemini through Google Cloud Vertex AI in an EU region (PRD G06, NFR-08).
//
// Set these in Vercel to switch every Gemini call to the EU endpoint:
//   AI_REGION=europe-west4                (any europe-* Vertex region)
//   GOOGLE_CLOUD_PROJECT=<project id>
//   GOOGLE_SERVICE_ACCOUNT_JSON=<the service account key JSON, or the same base64-encoded>
// AI_EU_ONLY=on refuses every AI call that would not run in the EU: the app then uses scripted lines.

const REGION = process.env.AI_REGION || "";
const PROJECT = process.env.GOOGLE_CLOUD_PROJECT || "";

interface ServiceAccount {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

function serviceAccount(): ServiceAccount | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON || "";
  if (!raw) return null;
  try {
    const json = raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf-8");
    const sa = JSON.parse(json) as ServiceAccount;
    return sa.client_email && sa.private_key ? sa : null;
  } catch {
    return null;
  }
}

export const vertexEnabled = () => Boolean(REGION && PROJECT && serviceAccount());
export const euRegion = () => vertexEnabled() && REGION.startsWith("europe-");
export const euOnly = () => process.env.AI_EU_ONLY === "on";
/** Where Gemini calls run: the Vertex region, or "global" for the Gemini Developer API. */
export const geminiRegion = () => (vertexEnabled() ? REGION : "global");

export function vertexUrl(model: string, stream: boolean): string {
  const verb = stream ? "streamGenerateContent?alt=sse" : "generateContent";
  return `https://${REGION}-aiplatform.googleapis.com/v1/projects/${encodeURIComponent(PROJECT)}/locations/${REGION}/publishers/google/models/${encodeURIComponent(model)}:${verb}`;
}

let cached: { token: string; until: number } | null = null;

/** OAuth access token for the service account (signed JWT exchanged at Google), cached for ~55 minutes. */
export async function vertexToken(): Promise<string> {
  if (cached && cached.until > Date.now() + 60_000) return cached.token;
  const sa = serviceAccount();
  if (!sa) throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON is missing or invalid");
  const tokenUri = sa.token_uri || "https://oauth2.googleapis.com/token";
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/cloud-platform",
    aud: tokenUri,
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key).toString("base64url");
  const res = await fetch(tokenUri, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
  });
  if (!res.ok) throw new Error(`Google token ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, until: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}
