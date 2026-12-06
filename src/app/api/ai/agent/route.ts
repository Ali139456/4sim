import { NextResponse } from "next/server";
import { aiErrorResponse } from "@/lib/ai/errors";
import { guard } from "@/lib/guard";
import { agentReplyFull, aiConfigured, type AgentReplyInput } from "@/lib/ai/server";

export const maxDuration = 60;

type Body = AgentReplyInput & { stream?: boolean; redactNames?: string[] };

/**
 * One character reply. With `stream: true` the answer is NDJSON: `{"type":"text","text":…}` for each
 * sentence that passed the safety check, then `{"type":"done",…}` with the final (checked) text,
 * sources and trace, or `{"type":"error"}` (PRD A26, Q02).
 */
export async function POST(req: Request) {
  const refused = await guard(req, { name: "agent", perMinute: 30, maxBytes: 300_000 });
  if (refused) return refused;
  if (!aiConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const { stream, redactNames, ...input } = body;
  const names = (redactNames ?? []).filter((n) => typeof n === "string").slice(0, 50);
  if (!stream) {
    try {
      return NextResponse.json(await agentReplyFull(input, { redactNames: names }));
    } catch (err) {
      return aiErrorResponse(err);
    }
  }
  const enc = new TextEncoder();
  const body$ = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (o: object) => controller.enqueue(enc.encode(`${JSON.stringify(o)}\n`));
      try {
        const out = await agentReplyFull(input, { redactNames: names, onText: (text) => send({ type: "text", text }) });
        send({ type: "done", ...out });
      } catch (err) {
        send({ type: "error", error: err instanceof Error ? err.message.slice(0, 200) : "failed" });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body$, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}
