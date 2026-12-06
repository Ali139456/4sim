"use client";

import { useState } from "react";
import { Bot, Database, FileCheck2, ShieldCheck, UserCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { CONSENT_VERSION, type Consent, type Session } from "@/lib/types";
import { Button, cn } from "@/components/ui";
import { useT } from "@/lib/i18n";

/** The person's current consent, if they have answered the current notice. */
export function currentConsent(consents: Consent[], session: Session | null) {
  if (!session) return null;
  const c = consents.find((x) => x.email.toLowerCase() === session.email.toLowerCase());
  return c && c.version >= CONSENT_VERSION && c.service ? c : null;
}

/** Plain-language notice. Shown at first sign-in and on the My data page. */
export function PrivacyNotice({ role }: { role: Session["role"] }) {
  const t = useT();
  const items = [
    {
      icon: Bot,
      title: "You talk to AI characters",
      text: "The people in each simulation are AI characters, not real people. They can be wrong. They never decide your result.",
    },
    {
      icon: FileCheck2,
      title: "How your work is marked",
      text: "Decisions are scored by fixed rules. Written answers get a suggested mark from an AI assessor, which your trainer checks and can change. Your trainer approves the final result.",
    },
    {
      icon: Database,
      title: "What we keep",
      text: "Your name, email, the choices you make, your written answers, the chat with characters, times and scores. Text you type is sent to the AI provider to create replies and suggested marks; it is not used to train their models on the paid service.",
    },
    {
      icon: UserCheck,
      title: "Who can see it",
      text: "You, and the trainers and admins of your course. Researchers only see results under a code, never your name, and only if you allow research use below. Every time someone opens, marks, exports or deletes your results, it is logged and you can see it on My data.",
    },
    {
      icon: ShieldCheck,
      title: "Your rights",
      text: "You can download your data, delete your results and withdraw research use at any time on the My data page. Withdrawing does not affect your training.",
    },
  ];
  return (
    <div className="space-y-3">
      {items
        .filter((i) => role === "learner" || i.title !== "How your work is marked")
        .map((i) => (
          <div key={i.title} className="flex gap-3 rounded-xl border border-line bg-surface p-3.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <i.icon size={16} />
            </span>
            <span>
              <span className="block text-[13.5px] font-semibold">{t(i.title)}</span>
              <span className="mt-0.5 block text-[13px] leading-relaxed text-muted">{t(i.text)}</span>
            </span>
          </div>
        ))}
    </div>
  );
}

/**
 * First sign-in: notice, AI disclosure and consent (PRD P01, G01, G11).
 * Nobody gets into the app without agreeing to the notice; research use is optional.
 */
export function ConsentGate({ onDecline }: { onDecline: () => void }) {
  const t = useT();
  const session = useStore((s) => s.session)!;
  const setConsent = useStore((s) => s.setConsent);
  const logAccess = useStore((s) => s.logAccess);
  const [service, setService] = useState(false);
  const [research, setResearch] = useState(false);

  function agree() {
    setConsent({ email: session.email, name: session.name, version: CONSENT_VERSION, service: true, research });
    logAccess({ learner: session.name, by: session.name, role: session.role, action: "consent", detail: research ? "Agreed; research use allowed" : "Agreed; no research use" });
  }

  return (
    <div className="min-h-screen bg-bg px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-[680px]">
        <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-brand">{t("Before you start")}</div>
        <h1 className="mt-1.5 text-[26px] font-semibold tracking-tight">{t("Welcome to 4SiM, {name}", { name: session.name.split(" ")[0] })}</h1>
        <p className="mt-1.5 text-[14px] text-muted">{t("Please read how 4SiM works and what happens with your data. It takes about a minute.")}</p>

        <div className="mt-6">
          <PrivacyNotice role={session.role} />
        </div>

        <div className="mt-6 space-y-2.5 rounded-2xl border border-line bg-surface p-4">
          <Check checked={service} onChange={setService} required>
            {t("I have read this notice and agree to use 4SiM as described.")}
          </Check>
          <Check checked={research} onChange={setResearch}>
            {t("My results may be used, under a code and without my name, for the 4SiM research project (Erasmus+). Optional, and I can withdraw at any time.")}
          </Check>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button variant="primary" disabled={!service} onClick={agree}>
            {t("Agree and continue")}
          </Button>
          <Button onClick={onDecline}>{t("Decline and sign out")}</Button>
          <span className="text-[12px] text-muted">{t("Notice version {v}", { v: CONSENT_VERSION })}</span>
        </div>
      </div>
    </div>
  );
}

function Check({ checked, onChange, required, children }: { checked: boolean; onChange: (v: boolean) => void; required?: boolean; children: React.ReactNode }) {
  const t = useT();
  return (
    <label className={cn("flex cursor-pointer gap-3 rounded-xl p-2.5 text-[13.5px] leading-relaxed transition-colors hover:bg-subtle", checked && "bg-subtle")}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand)]" />
      <span>
        {children}
        {required && <span className="ml-1 text-[12px] font-medium text-danger">{t("Required")}</span>}
      </span>
    </label>
  );
}
