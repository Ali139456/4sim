import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { AiError } from "./server";

/** Turn any AI failure into a JSON response with a plain-language message. */
export function aiErrorResponse(err: unknown) {
  const status =
    err instanceof AiError ? err.status : err instanceof Anthropic.APIError ? (err.status ?? 502) : 422;
  const detail = err instanceof Error ? err.message : String(err);
  console.warn(`[ai] request failed (${status}): ${detail.slice(0, 300)}`);
  if (status === 429)
    return NextResponse.json({ error: "rate_limited", message: "The AI is busy right now (usage limit reached). Wait a minute and try again." }, { status: 429 });
  if (status === 504)
    return NextResponse.json({ error: "timeout", message: "The AI took too long to answer. Try again, or ask for a smaller change." }, { status: 504 });
  if (status >= 500)
    return NextResponse.json({ error: "ai_unavailable", message: "The AI service is overloaded or unavailable at the moment. Try again in a minute." }, { status: 502 });
  if (err instanceof AiError && detail.startsWith("blocked"))
    return NextResponse.json({ error: "blocked", message: "The AI declined this request. Try rewording it." }, { status: 422 });
  return NextResponse.json({ error: "invalid_draft", message: "The AI's answer could not be used. Try again, or rephrase the request." }, { status: 422 });
}
