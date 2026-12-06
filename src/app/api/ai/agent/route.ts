import { NextResponse } from "next/server";
import { aiErrorResponse } from "@/lib/ai/errors";
import { guard } from "@/lib/guard";
import { agentReplyFull, aiConfigured, type AgentReplyInput } from "@/lib/ai/server";

export const maxDuration = 60;

export async function POST(req: Request) {
  const refused = await guard(req, { name: "agent", perMinute: 30, maxBytes: 300_000 });
  if (refused) return refused;
  if (!aiConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  try {
    const body = (await req.json()) as AgentReplyInput;
    const out = await agentReplyFull(body);
    return NextResponse.json(out);
  } catch (err) {
    return aiErrorResponse(err);
  }
}
