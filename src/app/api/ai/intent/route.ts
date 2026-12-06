import { NextResponse } from "next/server";
import { aiErrorResponse } from "@/lib/ai/errors";
import { guard } from "@/lib/guard";
import { aiConfigured, mapIntent, type IntentInput } from "@/lib/ai/server";

export const maxDuration = 30;

/** Map what the learner typed to one of the decision's options, with a confidence (PRD A25). */
export async function POST(req: Request) {
  const refused = await guard(req, { name: "intent", perMinute: 30, maxBytes: 50_000 });
  if (refused) return refused;
  if (!aiConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  let body: IntentInput & { redactNames?: string[] };
  try {
    body = await req.json();
    if (!body.text || !Array.isArray(body.options) || !body.options.length) throw new Error("missing");
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  try {
    return NextResponse.json(await mapIntent(body, body.redactNames ?? []));
  } catch (err) {
    return aiErrorResponse(err);
  }
}
