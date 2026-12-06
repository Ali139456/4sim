import { NextResponse } from "next/server";
import { AI_MODEL, AI_PROVIDER, aiConfigured, aiRegion } from "@/lib/ai/server";
import { euOnly, euRegion } from "@/lib/ai/vertex";

/** AI status for the app, the Settings page and the sub-processor list (PRD G06). */
export async function GET() {
  return NextResponse.json({
    configured: aiConfigured(),
    model: AI_MODEL,
    provider: AI_PROVIDER,
    region: aiRegion(),
    eu: AI_PROVIDER === "gemini" && euRegion(),
    euOnly: euOnly(),
    pricing: Boolean(Number(process.env.AI_PRICE_IN_PER_M) && Number(process.env.AI_PRICE_OUT_PER_M)),
  });
}
