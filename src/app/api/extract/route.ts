import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";

export const runtime = "nodejs";

const MAX_BYTES = 4 * 1024 * 1024; // Vercel caps request bodies at 4.5 MB
const MAX_CHARS = 100_000;

/** Pull plain text out of an uploaded PDF, Word or text file for the knowledge base. */
export async function POST(req: Request) {
  const refused = await guard(req, { name: "extract", perMinute: 10, maxBytes: 4.5 * 1024 * 1024, staffOnly: true });
  if (refused) return refused;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file was sent." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "That file is over 4 MB. Split it or paste the text instead." }, { status: 413 });

  const name = file.name.toLowerCase();
  const buf = new Uint8Array(await file.arrayBuffer());
  try {
    let text = "";
    let pages: number | undefined;
    if (name.endsWith(".pdf") || file.type === "application/pdf") {
      const { extractText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(buf);
      const out = await extractText(pdf, { mergePages: true });
      text = Array.isArray(out.text) ? out.text.join("\n\n") : out.text;
      pages = out.totalPages;
    } else if (name.endsWith(".docx")) {
      const mammoth = await import("mammoth");
      const out = await mammoth.extractRawText({ buffer: Buffer.from(buf) });
      text = out.value;
    } else if (/\.(txt|md|csv|json)$/.test(name) || file.type.startsWith("text/")) {
      text = new TextDecoder().decode(buf);
    } else {
      return NextResponse.json({ error: "Use a PDF, Word (.docx), or text file (.txt, .md, .csv)." }, { status: 415 });
    }
    text = text.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (!text) return NextResponse.json({ error: "No text found. Scanned PDFs (images) can't be read; paste the text instead." }, { status: 422 });
    return NextResponse.json({ text: text.slice(0, MAX_CHARS), truncated: text.length > MAX_CHARS, pages, chars: text.length });
  } catch {
    return NextResponse.json({ error: "This file could not be read. Try saving it again as PDF or .docx, or paste the text." }, { status: 422 });
  }
}
