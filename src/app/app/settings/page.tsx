"use client";

import { useEffect, useState } from "react";
import { Database, Globe, RotateCcw, Settings as SettingsIcon, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { LANGS, useT } from "@/lib/i18n";
import { aiStatus } from "@/lib/ai/client";
import { supabaseEnabled } from "@/lib/supabase/client";
import { Badge, Button, Card, PageHeader, cn } from "@/components/ui";

export default function SettingsPage() {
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
      <PageHeader tone="slate" eyebrow="Workspace" icon={<SettingsIcon size={24} />} title={t("settings")} subtitle="Language, AI connection and demo data." />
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
              className={cn("rounded-xl border p-3 text-left", lang === l.code ? "border-brand bg-brand-soft/60 ring-1 ring-brand" : "border-line hover:border-line-strong")}
            >
              <div className="text-[14px] font-medium">{l.native}</div>
              <div className="text-[12px] text-muted">{l.label}</div>
            </button>
          ))}
        </div>
      </Card>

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
            : "Set ANTHROPIC_API_KEY on the server (.env.local or Vercel project settings) to voice characters live. Until then, scripted lines and template drafts are used."}
        </p>
      </Card>

      <Card className="p-6">
        <h3 className="flex items-center gap-2 font-semibold">
          <Database size={17} /> Data
        </h3>
        <p className="mt-2 text-[13px] text-muted">
          {supabaseEnabled
            ? "Connected to Supabase. Simulations, agents, documents and results are shared across devices."
            : "Data is saved in this browser only. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to share data across users."}
        </p>
        {session.role === "admin" || session.role === "educator" ? (
          <Button
            className="mt-4"
            variant="danger"
            onClick={() => confirm("Reset all simulations, agents, documents and results to the demo content?") && resetDemo()}
          >
            <RotateCcw size={15} /> Reset demo data
          </Button>
        ) : null}
      </Card>
    </div>
  );
}
