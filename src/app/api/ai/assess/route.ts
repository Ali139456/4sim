import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { aiConfigured, assessAnswer, type AssessInput } from "@/lib/ai/server";
import { aiErrorResponse } from "@/lib/ai/errors";
import { redact } from "@/lib/pii";

export const maxDuration = 60;

export async function POST(req: Request) {
  const refused = await guard(req, { name: "assess", perMinute: 30, maxBytes: 100_000 });
  if (refused) return refused;
  if (!aiConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  let body: AssessInput & { redactNames?: string[] };
  try {
    body = (await req.json()) as AssessInput & { redactNames?: string[] };
    if (!body.answer || !body.question) throw new Error("missing");
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  try {
    // Personal data is removed before the answer goes to the AI (PRD G05).
    const { redactNames, ...input } = body;
    return NextResponse.json({ result: await assessAnswer({ ...input, answer: redact(input.answer, redactNames ?? []).text }) });
  } catch (err) {
    return aiErrorResponse(err);
  }
}
