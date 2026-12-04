import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { guard } from "@/lib/guard";
import { AiError, aiConfigured, coBuild, type CoBuildInput } from "@/lib/ai/server";

export const maxDuration = 300;

export async function POST(req: Request) {
  const refused = await guard(req, { name: "cobuild", perMinute: 6, maxBytes: 1_000_000, staffOnly: true });
  if (refused) return refused;
  if (!aiConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  try {
    const body = (await req.json()) as CoBuildInput;
    const draft = await coBuild(body);
    return NextResponse.json({ draft });
  } catch (err) {
    if (err instanceof AiError)
      return NextResponse.json(
        { error: err.status === 429 ? "rate_limited" : "ai_error", detail: err.message },
        { status: err.status === 429 ? 429 : 502 },
      );
    if (err instanceof Anthropic.RateLimitError)
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    if (err instanceof Anthropic.APIError)
      return NextResponse.json({ error: "ai_error", detail: err.message }, { status: 502 });
    return NextResponse.json(
      { error: "invalid_draft", detail: err instanceof Error ? err.message : String(err) },
      { status: 422 },
    );
  }
}
