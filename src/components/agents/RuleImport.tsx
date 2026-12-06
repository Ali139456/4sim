"use client";

import { useMemo, useRef, useState } from "react";
import { FileUp, Upload } from "lucide-react";
import type { Agent } from "@/lib/types";
import { parseRuleTable, rowsFor } from "@/lib/ruleTable";
import { Button } from "@/components/ui";
import { Modal } from "@/components/Modal";

const EXAMPLE = ["agent\tif\tthen\tsource", "Line Manager\tthe learner skips lockout\twarns them and refers to SOP 4.2\tWP3 table, row 12"].join("\n");

/** Import a behaviour-rule table (PRD A08) into this character's standing rules, keeping each rule's source. */
export function RuleImport({ agent, onImport }: { agent: Agent; onImport: (rules: string[], sources: Record<string, string>) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const parsed = useMemo(() => parseRuleTable(text), [text]);
  const mine = rowsFor(parsed.rows, agent);
  const fresh = mine.filter((r) => !agent.rules.includes(r.rule));

  function apply() {
    const sources = { ...(agent.ruleSources ?? {}) };
    for (const r of fresh) if (r.source) sources[r.rule] = r.source;
    onImport([...agent.rules, ...fresh.map((r) => r.rule)], sources);
    setText("");
    setOpen(false);
  }

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Upload size={14} /> Import rule table
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Import behaviour rules"
        wide
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" disabled={!fresh.length} onClick={apply}>
              Add {fresh.length} rule{fresh.length === 1 ? "" : "s"} to {agent.name}
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-ink-2">
          Paste the rule table from a spreadsheet, or load a CSV file. Columns: <b>agent</b>, <b>if</b>, <b>then</b>, <b>source</b> (a header row is optional). Rows for {agent.name} (by name
          or job title) and rows with no agent are added.
        </p>
        <div className="mt-3">
          <Button size="sm" onClick={() => fileRef.current?.click()}>
            <FileUp size={14} /> Load CSV file
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setText(await f.text());
              e.target.value = "";
            }}
          />
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          aria-label="Rule table"
          placeholder={EXAMPLE}
          className="mt-2 w-full rounded-xl border border-line-strong/70 px-3 py-2 font-mono text-[12px] focus:border-brand focus:outline-none"
        />
        {text.trim() && (
          <div className="mt-2 text-[12.5px]">
            <div className="text-muted">
              {parsed.rows.length} row{parsed.rows.length === 1 ? "" : "s"} read
              {parsed.skipped ? `, ${parsed.skipped} empty skipped` : ""} · {mine.length} for {agent.name}
              {mine.length !== fresh.length ? ` (${mine.length - fresh.length} already there)` : ""}
            </div>
            <ul className="mt-2 max-h-44 space-y-1 overflow-y-auto">
              {fresh.map((r, i) => (
                <li key={i} className="rounded-lg bg-subtle/60 px-2.5 py-1.5">
                  {r.rule}
                  {r.source && <span className="ml-1.5 text-[11.5px] text-muted">· {r.source}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>
    </>
  );
}
