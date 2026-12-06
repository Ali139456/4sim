import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { aiConfigured, evaluateReply, type EvalInput } from "@/lib/ai/server";
import { aiErrorResponse } from "@/lib/ai/errors";

export const maxDuration = 60;

/** Score a character reply on accuracy, role fidelity, rule adherence and pedagogical fit (PRD Q03, Q08). */
export async function POST(req: Request) {
  const refused = await guard(req, {
    name: "evaluate",
    perMinute: 30,
    maxBytes: 50_000,
  });
  if (refused) return refused;
  if (!aiConfigured())
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  let body: EvalInput;
  try {
    body = (await req.json()) as EvalInput;
    if (!body.reply) throw new Error("missing");
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  try {
    return NextResponse.json({
      result: await evaluateReply({
        ...body,
        rules: body.rules ?? [],
        redLines: body.redLines ?? [],
        situation: body.situation ?? "",
      }),
    });
  } catch (err) {
    return aiErrorResponse(err);
  }
}
