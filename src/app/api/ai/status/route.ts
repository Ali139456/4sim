import { NextResponse } from "next/server";
import { AI_MODEL, aiConfigured } from "@/lib/ai/server";

export async function GET() {
  return NextResponse.json({ configured: aiConfigured(), model: AI_MODEL });
}
