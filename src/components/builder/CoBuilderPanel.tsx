"use client";

import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Mic,
  MicOff,
  Paperclip,
  Send,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { authHeader, runCoBuilder } from "@/lib/ai/client";
import { useSpeechInput } from "@/lib/speech";
import type { Scenario } from "@/lib/types";
import { factorsInDraft, suggestImprovements } from "@/lib/coverage";
import {
  checkDraft,
  docTitleFrom,
  guessDocKind,
  matchCompetency,
  parseLevelMinutes,
  spreadCorrect,
} from "@/lib/cobuild";
import { Button, IconButton, Typing, cn } from "../ui";
import { plural } from "@/lib/format";
import { confirmDialog } from "@/components/Dialogs";

type Msg = { role: "user" | "ai"; text: string; meta?: string };

const SUGGESTIONS = [
  "A night-shift team leader must decide whether to restart a jammed press before the truck leaves.",
  "Scrap rate on the moulding line is climbing and the customer audit is tomorrow.",
  "A new cobot is installed and the experienced operators don't trust it.",
];

export function CoBuilderPanel({
  scenario,
  onClose,
}: {
  scenario: Scenario;
  onClose: () => void;
}) {
  const agents = useStore((s) => s.agents);
  const lang = useStore((s) => s.lang);
  const createAgent = useStore((s) => s.createAgent);
  const updateScenario = useStore((s) => s.updateScenario);
  const addDoc = useStore((s) => s.addDoc);
  const factorLib = useStore((s) => s.factors);
  const competencyLib = useStore((s) => s.competencies);
  const chatKey = `4sim-cobuilder-chat:${scenario.id}`;
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    // The conversation survives a page reload (kept per simulation in this browser).
    try {
      const saved = JSON.parse(localStorage.getItem(chatKey) ?? "null");
      if (Array.isArray(saved) && saved.length) return saved as Msg[];
    } catch {}
    return [
      {
        role: "ai",
        text:
          scenario.nodes.length > 1
            ? `I can see "${scenario.title}". Tell me what to change, for example "add a quality manager who disagrees with Jari" or "make the ending harsher".`
            : "Describe the situation you want learners to practise, or attach an SOP or incident report. I'll draft the characters, blocks and links. You check and edit everything before publishing.",
      },
    ];
  });
  useEffect(() => {
    try {
      localStorage.setItem(chatKey, JSON.stringify(msgs.slice(-40)));
    } catch {}
  }, [chatKey, msgs]);
  const [input, setInput] = useState("");
  const [doc, setDoc] = useState<{ name: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const speech = useSpeechInput(lang, (t) =>
    setInput((v) => (v ? `${v} ${t}` : t)),
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy]);
  useEffect(() => {
    if (!busy) return;
    setElapsed(0);
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  async function send(text = input) {
    const instruction = text.trim();
    if (!instruction && !doc) return;
    setMsgs((m) => [
      ...m,
      {
        role: "user",
        text: instruction || `Build a simulation from ${doc?.name}`,
        meta: doc ? `📎 ${doc.name}` : undefined,
      },
    ]);
    setInput("");
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await runCoBuilder({
        signal: ctrl.signal,
        instruction:
          instruction ||
          "Build a training simulation from the attached document.",
        documentText: doc?.text,
        lang,
        agents,
        current: scenario,
        factors: factorLib.map((f) => ({ code: f.code, name: f.name })),
        competencies: competencyLib.map((c) => ({ id: c.id, name: c.name })),
        documentName: doc?.name,
      });
      for (const a of res.newAgents) createAgent(a);
      const allAgents = [...agents, ...res.newAgents];
      const patch = { ...res.patch };
      // Level and length: what the request says, else the educator's choice in Details (T6).
      const asked = parseLevelMinutes(instruction);
      patch.level = asked.level ?? scenario.level ?? patch.level;
      patch.minutes =
        asked.minutes ??
        (scenario.nodes.length > 1 || scenario.minutes !== 15
          ? scenario.minutes
          : patch.minutes);
      // Frameworks: keep only known codes and ids; every question gets a competency.
      const compIds = new Set(competencyLib.map((c) => c.id));
      patch.competencies = (patch.competencies ?? []).filter((id) =>
        compIds.has(id),
      );
      const pool = competencyLib.filter((c) =>
        patch.competencies!.includes(c.id),
      );
      patch.nodes = patch.nodes.map((n) =>
        n.type === "question" &&
        !(n.data.competencyId && compIds.has(n.data.competencyId))
          ? {
              ...n,
              data: {
                ...n.data,
                competencyId: matchCompetency(
                  `${n.data.text ?? ""} ${n.data.rubric ?? ""}`,
                  pool.length ? pool : competencyLib,
                ),
              },
            }
          : n,
      );
      for (const n of patch.nodes)
        if (
          n.data.competencyId &&
          !patch.competencies.includes(n.data.competencyId)
        )
          patch.competencies.push(n.data.competencyId);
      patch.factors = (patch.factors ?? []).map((code) => {
        const f = factorLib.find(
          (x) => x.code === code || `${x.code} ${x.name}` === code,
        );
        return f ? `${f.code} ${f.name}` : code;
      });
      patch.testItems = spreadCorrect(patch.testItems ?? []);
      // An attached file becomes a draft knowledge document, linked to the people who'd know it.
      let docNote = "";
      if (doc) {
        const kd = addDoc({
          title: docTitleFrom(doc.name, doc.text),
          kind: guessDocKind(doc.name, doc.text),
          content: doc.text,
          approved: false,
          status: "draft",
          learnerVisible: false,
        });
        const users = res.documentUsers.length
          ? res.documentUsers
          : patch.cast.map((c) => c.agentId);
        patch.cast = patch.cast.map((c) =>
          users.includes(c.agentId)
            ? {
                ...c,
                knowledgeIds: [...new Set([...(c.knowledgeIds ?? []), kd.id])],
              }
            : c,
        );
        (patch as Partial<Scenario>).documents = [
          ...new Set([...(scenario.documents ?? []), kd.id]),
        ];
        const names = users
          .map((id) => allAgents.find((a) => a.id === id)?.name)
          .filter(Boolean);
        docNote = ` I added "${kd.title}" to the knowledge base as a draft (${kd.kind}) and linked it to ${names.join(", ") || "the scenario"}. Approve it in the Knowledge base so the characters can use it.`;
      }
      updateScenario(scenario.id, patch);
      const issues = checkDraft(
        { ...scenario, ...patch },
        allAgents,
        doc?.text ?? "",
      );
      const verdict = issues.length
        ? ` Before you publish, check: ${issues.slice(0, 6).join(" ")}${issues.length > 6 ? ` (+${issues.length - 6} more)` : ""}`
        : " Ready: every question has a rubric and a competency, everyone in the cast speaks, and there are test items.";
      const decisions = res.patch.nodes.filter(
        (n) => n.type === "decision",
      ).length;
      // What the draft trains and how to make it better (PRD B10).
      const merged = { ...scenario, ...patch } as Scenario;
      const trains = factorsInDraft(merged, factorLib);
      const ideas = suggestImprovements(merged);
      const review =
        (trains.length
          ? `

This simulation trains: ${trains.map((x) => `${x.factor.code} ${x.factor.name}${x.tagged ? "" : " (found in the text, not tagged yet)"}`).join("; ")}.`
          : "") +
        (ideas.length
          ? `

To improve it: ${ideas.map((x, i) => `${i + 1}. ${x}`).join(" ")}`
          : "");
      setMsgs((m) => [
        ...m,
        {
          role: "ai",
          text: res.reply + docNote + verdict + review,
          meta: `Level ${patch.level} · ${patch.minutes} min · ${plural(res.patch.nodes.length, "block")} · ${plural(decisions, "decision")} · ${plural((patch.testItems ?? []).length, "test item")} · ${plural(res.patch.cast.length, "character")}${
            res.newAgents.length ? ` (${res.newAgents.length} new)` : ""
          }${res.mode === "offline" ? " · template mode" : ""} · Undo in the top bar reverts this draft while this tab stays open`,
        },
      ]);
      setDoc(null);
    } catch (e) {
      const cancelled = e instanceof Error && e.name === "AbortError";
      setMsgs((m) => [
        ...m,
        {
          role: "ai",
          text: cancelled
            ? "Stopped. Nothing was changed."
            : e instanceof Error && !/fetch|network/i.test(e.message)
              ? e.message
              : "I couldn't reach the AI. Check your connection and try again.",
          meta: cancelled
            ? undefined
            : "Nothing was changed. Your request is still in the box below.",
        },
      ]);
      if (!cancelled) setInput(instruction);
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  async function onFile(f: File) {
    if (/\.(txt|md|csv|json)$/i.test(f.name) || f.type.startsWith("text/")) {
      setDoc({ name: f.name, text: (await f.text()).slice(0, 60_000) });
      return;
    }
    // PDF and Word files are read on the server (same as the Knowledge base upload).
    try {
      const body = new FormData();
      body.append("file", f);
      const res = await fetch("/api/extract", {
        method: "POST",
        body,
        headers: await authHeader(),
      });
      const out = await res.json();
      if (!res.ok || !out.text) throw new Error(out.error || "unreadable");
      setDoc({ name: f.name, text: String(out.text).slice(0, 60_000) });
    } catch {
      setMsgs((m) => [
        ...m,
        {
          role: "ai",
          text: "I couldn't read that file. Try a .txt, .md, .pdf or .docx file, or paste the text here.",
        },
      ]);
    }
  }

  return (
    <aside className="absolute inset-y-0 left-0 z-30 flex w-full flex-col border-r border-line bg-surface shadow-xl sm:w-[360px] md:static md:z-auto md:shrink-0 md:shadow-none">
      <div className="flex h-12 items-center justify-between border-b border-line px-4">
        <div className="flex items-center gap-2 text-[14px] font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-ai text-white">
            <Sparkles size={13} />
          </span>
          Co-Builder
        </div>
        <div className="flex items-center gap-1">
          {msgs.length > 1 && !busy && (
            <Button
              size="sm"
              variant="ghost"
              onClick={async () =>
                (await confirmDialog({
                  title: "Clear this conversation?",
                  message: "The simulation itself is not changed.",
                  tone: "warn",
                  confirmLabel: "Clear",
                })) && setMsgs((m) => m.slice(0, 1))
              }
            >
              Clear chat
            </Button>
          )}
          <IconButton label="Close Co-Builder" onClick={onClose}>
            <X size={17} />
          </IconButton>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.map((m, i) => (
          <div
            key={i}
            className={cn(
              "animate-rise flex",
              m.role === "user" && "justify-end",
            )}
          >
            <div
              className={cn(
                "max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed",
                m.role === "user"
                  ? "rounded-br-md bg-brand text-white"
                  : "rounded-bl-md bg-subtle text-ink",
              )}
            >
              {m.text}
              {m.meta && (
                <div
                  className={cn(
                    "mt-1.5 text-[11.5px]",
                    m.role === "user" ? "text-white/60" : "text-ai",
                  )}
                >
                  {m.meta}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="rounded-2xl bg-ai-soft px-3.5 py-2.5 text-[13px] text-ai">
            <div className="flex items-center gap-2">
              <Typing />
              <span className="flex-1">
                {elapsed < 8
                  ? "Reading your request…"
                  : elapsed < 25
                    ? "Writing the characters and their hidden knowledge…"
                    : elapsed < 50
                      ? "Building blocks, decisions and links…"
                      : elapsed < 90
                        ? "Checking and repairing the draft…"
                        : "Still working: the AI is busy, trying again…"}
              </span>
              <span className="font-mono text-[12px]">{elapsed}s</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[11.5px] text-ai/80">
              <span>Usually 30–60 seconds.</span>
              <button
                onClick={() => abortRef.current?.abort()}
                className="inline-flex items-center gap-1 rounded-md border border-ai/30 px-2 py-0.5 font-medium hover:bg-surface"
              >
                <Square size={10} /> Cancel
              </button>
            </div>
          </div>
        )}
        {msgs.length === 1 && scenario.nodes.length <= 1 && (
          <div className="space-y-2 pt-1">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="w-full rounded-xl border border-line p-3 text-left text-[13px] text-ink-2 hover:border-ai/50 hover:bg-ai-soft/50"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-line p-3">
        {doc && (
          <div className="mb-2 flex items-center gap-2 rounded-lg bg-subtle px-2.5 py-1.5 text-[12px]">
            <FileText size={14} className="text-muted" />
            <span className="flex-1 truncate">{doc.name}</span>
            <button onClick={() => setDoc(null)} aria-label="Remove file">
              <X size={14} />
            </button>
          </div>
        )}
        <div className="rounded-xl border border-line-strong/70 focus-within:border-ai">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (!busy) send();
              }
            }}
            rows={3}
            placeholder={
              speech.listening
                ? "Listening…"
                : "Describe a situation or ask for a change…"
            }
            className="block w-full resize-none rounded-t-xl bg-transparent px-3 pt-2.5 text-[13.5px] focus:outline-none"
          />
          <div className="flex items-center justify-between px-2 pb-2">
            <div className="flex items-center">
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.md,.csv,.json,text/*,.pdf,.docx"
                hidden
                onChange={(e) =>
                  e.target.files?.[0] && onFile(e.target.files[0])
                }
              />
              <IconButton
                label="Attach document"
                onClick={() => fileRef.current?.click()}
              >
                <Paperclip size={16} />
              </IconButton>
              {speech.supported && (
                <IconButton
                  label={speech.listening ? "Stop listening" : "Speak"}
                  onClick={speech.listening ? speech.stop : speech.start}
                  className={
                    speech.listening ? "bg-danger-soft text-danger" : ""
                  }
                >
                  {speech.listening ? <MicOff size={16} /> : <Mic size={16} />}
                </IconButton>
              )}
            </div>
            <Button
              size="sm"
              variant="ai"
              disabled={busy || (!input.trim() && !doc)}
              onClick={() => send()}
            >
              <Send size={14} /> Build
            </Button>
          </div>
        </div>
      </div>
    </aside>
  );
}
