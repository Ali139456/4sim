"use client";

import { useEffect, useState } from "react";
import { Database, Globe, Medal, RotateCcw, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { LANGS, useT } from "@/lib/i18n";
import { aiStatus } from "@/lib/ai/client";
import { supabaseEnabled } from "@/lib/supabase/client";
import { useSyncStatus } from "@/lib/supabase/sync";
import { Badge, Button, Card, Input, PageHeader, cn } from "@/components/ui";
import { DEFAULT_GRADING, type GradingConfig } from "@/lib/types";

export default function SettingsPage() {
  const sync = useSyncStatus();
  const session = useStore((s) => s.session)!;
  const lang = useStore((s) => s.lang);
  const setLang = useStore((s) => s.setLang);
  const resetDemo = useStore((s) => s.resetDemo);
  const t = useT();
  const [ai, setAi] = useState<{ configured: boolean; model: string } | null>(null);
  useEffect(() => {
    aiStatus().then(setAi);
  }, []);

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader eyebrow="Workspace" title={t("settings")} subtitle="Language, AI connection and demo data." />
      <Card className="p-6">
        <h3 className="flex items-center gap-2 font-semibold">
          <Globe size={17} /> Language
        </h3>
        <p className="mt-1 text-[13px] text-muted">Interface language, AI character language and voice input/output.</p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => setLang(l.code)}
              aria-pressed={lang === l.code}
              className={cn("rounded-xl border p-3 text-left", lang === l.code ? "border-brand bg-brand-soft/60 ring-1 ring-brand" : "border-line hover:border-line-strong")}
            >
              <div className="text-[14px] font-medium">{l.native}</div>
              <div className="text-[12px] text-muted">{l.label}</div>
            </button>
          ))}
        </div>
      </Card>

      {(session.role === "admin" || session.role === "educator") && <GradingCard />}

      {session.role === "admin" && (
      <Card className="p-6">
        <h3 className="flex items-center gap-2 font-semibold">
          <Sparkles size={17} /> AI
        </h3>
        <div className="mt-3 flex items-center gap-2 text-[14px]">
          {ai === null ? "Checking…" : ai.configured ? <Badge tone="ok">Connected</Badge> : <Badge tone="warn">Not connected</Badge>}
          {ai?.configured && <span className="font-mono text-[13px] text-muted">{ai.model}</span>}
        </div>
        <p className="mt-2 text-[13px] text-muted">
          {ai?.configured
            ? "Characters are voiced live and the Co-Builder drafts tailored simulations."
            : "Set GEMINI_API_KEY on the server (.env.local or Vercel project settings) to voice characters live. Until then, scripted lines and template drafts are used."}
        </p>
      </Card>
      )}

      {session.role !== "admin" && (
        <Card className="p-6">
          <h3 className="flex items-center gap-2 font-semibold">
            <Sparkles size={17} /> About the AI
          </h3>
          <p className="mt-2 text-[13px] text-muted">
            The characters in simulations are AI, not real people. Decisions are scored by fixed rules, written answers are checked by AI, and a trainer
            confirms every result.
          </p>
        </Card>
      )}

      {(session.role === "admin" || session.role === "educator") && (
      <Card className="p-6">
        <h3 className="flex items-center gap-2 font-semibold">
          <Database size={17} /> Data
        </h3>
        <p className="mt-2 text-[13px] text-muted">
          {sync === "synced"
            ? "Connected to Supabase. Simulations, agents (with photos), documents and results are shared across devices."
            : sync === "checking"
              ? "Connecting to Supabase…"
              : sync === "error"
                ? "The last change could not be saved to Supabase yet. It will retry automatically."
                : supabaseEnabled
                  ? "Data is saved in this browser only. For demo accounts, add SUPABASE_SECRET_KEY to the Vercel project so everyone shares the same data."
                  : "Data is saved in this browser only. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to share data across users."}
        </p>
        {session.role === "admin" || session.role === "educator" ? (
          <Button
            className="mt-4"
            variant="danger"
            onClick={() => confirm("Reset ALL simulations, agents, documents and results to the demo content? Everything created since will be deleted. This cannot be undone.") && resetDemo()}
          >
            <RotateCcw size={15} /> Reset demo data
          </Button>
        ) : null}
      </Card>
      )}
    </div>
  );
}

/** One grading scale for the whole app: debrief, results, classes and the learner home (T4). */
function GradingCard() {
  const grading = useStore((s) => s.grading);
  const setGrading = useStore((s) => s.setGrading);
  const fields: { key: keyof GradingConfig; label: string }[] = [
    { key: "developing", label: "Developing from" },
    { key: "competent", label: "Competent from" },
    { key: "strong", label: "Strong from" },
    { key: "passMark", label: "Default pass mark" },
  ];
  const valid = grading.developing < grading.competent && grading.competent < grading.strong;
  return (
    <Card className="p-6">
      <h3 className="flex items-center gap-2 font-semibold">
        <Medal size={17} /> Grading
      </h3>
      <p className="mt-1 text-[13px] text-muted">
        Under {grading.developing}: Not yet competent · {grading.developing}–{grading.competent - 1}: Developing · {grading.competent}–{grading.strong - 1}: Competent · {grading.strong}+: Strong. A safety-critical
        breach is always Not yet competent. An assignment&apos;s own pass mark wins over the default.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {fields.map((f) => (
          <label key={f.key} className="text-[12.5px] text-ink-2">
            {f.label}
            <Input
              type="number"
              min={1}
              max={100}
              value={grading[f.key]}
              onChange={(e) => setGrading({ [f.key]: Math.max(1, Math.min(100, Number(e.target.value) || 0)) })}
              className="mt-1 h-9 font-mono"
            />
          </label>
        ))}
      </div>
      {!valid && <p className="mt-2 text-[12.5px] text-danger">Each band must start above the one before it.</p>}
      <button className="mt-3 text-[12.5px] text-brand hover:underline" onClick={() => setGrading(DEFAULT_GRADING)}>
        Reset to 50 / 70 / 85, pass 70
      </button>
    </Card>
  );
}
