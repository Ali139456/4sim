import { NextResponse } from "next/server";
import { aiErrorResponse } from "@/lib/ai/errors";
import { guard } from "@/lib/guard";
import { aiConfigured, coBuild, type CoBuildInput } from "@/lib/ai/server";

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
    return aiErrorResponse(err);
  }
}
