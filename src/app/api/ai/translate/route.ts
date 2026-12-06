import { NextResponse } from "next/server";
import { aiErrorResponse } from "@/lib/ai/errors";
import { guard } from "@/lib/guard";
import { aiConfigured, translateTexts } from "@/lib/ai/server";

export const maxDuration = 300;

/** Translate a batch of scenario texts (T14). Staff only. */
export async function POST(req: Request) {
  const refused = await guard(req, { name: "translate", perMinute: 20, maxBytes: 400_000, staffOnly: true });
  if (refused) return refused;
  if (!aiConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  try {
    const body = (await req.json()) as { items: { id: string; text: string }[]; lang: string };
    if (!Array.isArray(body.items) || !body.items.length || body.items.length > 120) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    return NextResponse.json({ texts: await translateTexts(body.items, body.lang) });
  } catch (err) {
    return aiErrorResponse(err);
  }
}
