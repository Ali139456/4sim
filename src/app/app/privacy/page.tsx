"use client";

import { useMemo, useState } from "react";
import { Download, Eye, FileCheck2, ShieldCheck, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { CONSENT_VERSION, type AccessEntry } from "@/lib/types";
import { Badge, Button, Card, Input, PageHeader, cn } from "@/components/ui";
import { PrivacyNotice, currentConsent } from "@/components/ConsentGate";
import { fmtDateTime } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { confirmDialog } from "@/components/Dialogs";

const ACTION_LABEL: Record<AccessEntry["action"], string> = {
  viewed: "Viewed a result",
  assessed: "Marked a result",
  approved: "Approved a result",
  exported: "Exported results",
  deleted: "Deleted results",
  consent: "Consent changed",
  override: "Changed an AI mark or score (with reason)",
  reopened: "Reopened a review (with reason)",
  user: "Changed a user account",
  imported: "Imported a simulation",
  retention: "Deleted by the retention rules",
};

const fmt = (iso: string) => fmtDateTime(iso);

function download(name: string, data: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** My data and privacy (PRD G02, G09, G11; admin view for AM03). */
export default function PrivacyPage() {
  const t = useT();
  const session = useStore((s) => s.session)!;
  const consents = useStore((s) => s.consents);
  const access = useStore((s) => s.access);
  const runs = useStore((s) => s.runs);
  const setConsent = useStore((s) => s.setConsent);
  const logAccess = useStore((s) => s.logAccess);
  const deleteRuns = useStore((s) => s.deleteRuns);
  const [showNotice, setShowNotice] = useState(false);
  const [q, setQ] = useState("");

  const consent = currentConsent(consents, session);
  const mine = runs.filter(
    (r) => r.learner === session.name || r.learner === `${session.name} (test)`,
  );
  const aboutMe = access.filter(
    (e) => e.learner === session.name && e.by !== session.name,
  );
  const admin = session.role === "admin";
  const staff = admin || session.role === "educator";

  async function toggleResearch() {
    if (!consent) return;
    const research = !consent.research;
    if (
      !research &&
      !(await confirmDialog({
        title: t("Withdraw research use?"),
        message: t(
          "Your results will no longer appear in research data or exports. Your training is not affected.",
        ),
        tone: "warn",
        confirmLabel: t("Withdraw"),
      }))
    )
      return;
    setConsent({
      email: session.email,
      name: session.name,
      version: CONSENT_VERSION,
      service: true,
      research,
    });
    logAccess({
      learner: session.name,
      by: session.name,
      role: session.role,
      action: "consent",
      detail: research ? "Research use allowed" : "Research use withdrawn",
    });
  }

  function downloadAll() {
    download(`4sim-my-data-${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      person: { name: session.name, email: session.email, role: session.role },
      consent,
      results: mine,
      accessLog: access.filter((e) => e.learner === session.name),
    });
  }

  async function deleteMine() {
    if (!mine.length) return;
    if (
      !(await confirmDialog({
        title: t.n(
          mine.length,
          "Delete your {n} result?",
          "Delete all {n} of your results?",
        ),
        message: t(
          "Transcripts and trainer feedback are deleted too. This cannot be undone. Download your data first if you want a copy.",
        ),
        tone: "danger",
        confirmLabel: t("Delete"),
      }))
    )
      return;
    deleteRuns(mine.map((r) => r.id));
    logAccess({
      learner: session.name,
      by: session.name,
      role: session.role,
      action: "deleted",
      detail: `${mine.length} own results`,
    });
  }

  const stats = useMemo(() => {
    const learners = new Set(
      runs.filter((r) => !r.learner.endsWith("(test)")).map((r) => r.learner),
    );
    const agreed = consents.filter(
      (c) => c.service && c.version >= CONSENT_VERSION,
    );
    return {
      learners: learners.size,
      agreed: agreed.length,
      research: agreed.filter((c) => c.research).length,
      noConsent: [...learners].filter((n) => !agreed.some((c) => c.name === n))
        .length,
    };
  }, [runs, consents]);

  const needle = q.trim().toLowerCase();
  const log = access.filter(
    (e) =>
      !needle ||
      `${e.learner} ${e.by} ${ACTION_LABEL[e.action]} ${e.detail ?? ""}`
        .toLowerCase()
        .includes(needle),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Privacy")}
        title={admin ? t("Data & privacy") : t("My data")}
        subtitle={t(
          "Your consent, a copy of everything we keep about you, and who has looked at your results.",
        )}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">
                {t("Your consent")}
              </div>
              <div className="mt-1 text-[16px] font-semibold">
                {consent
                  ? t("You agreed to the notice")
                  : t("Not answered yet")}
              </div>
              {consent && (
                <div className="mt-0.5 text-[12.5px] text-muted">
                  {t(
                    "Version {version} · first agreed {at} · last change {updated}",
                    {
                      version: consent.version,
                      at: fmt(consent.at),
                      updated: fmt(consent.updatedAt),
                    },
                  )}
                </div>
              )}
            </div>
            <FileCheck2 className="text-brand" size={22} />
          </div>
          {consent && (
            <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-line p-3.5">
              <div>
                <div className="text-[13.5px] font-medium">
                  {t("Research use of my results")}
                </div>
                <div className="text-[12.5px] text-muted">
                  {t(
                    "Under a code, never with your name. You can change this at any time.",
                  )}
                </div>
              </div>
              <button
                role="switch"
                aria-checked={consent.research}
                aria-label={t("Research use of my results")}
                onClick={toggleResearch}
                className={cn(
                  "relative h-6 w-11 shrink-0 rounded-full transition-colors",
                  consent.research ? "bg-brand" : "bg-line-strong",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
                    consent.research ? "left-[22px]" : "left-0.5",
                  )}
                />
              </button>
            </div>
          )}
          <button
            className="mt-3 text-[13px] text-brand hover:underline"
            onClick={() => setShowNotice((v) => !v)}
          >
            {showNotice ? t("Hide the notice") : t("Read the notice again")}
          </button>
          {showNotice && (
            <div className="mt-3">
              <PrivacyNotice role={session.role} />
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">
            {t("Your rights")}
          </div>
          <div className="mt-1 text-[16px] font-semibold">
            {t("Copy and delete")}
          </div>
          <p className="mt-1 text-[13px] text-muted">
            {t.n(
              mine.length,
              "You have {n} result saved. The download includes your results with transcripts and feedback, your consent and the access log.",
              "You have {n} results saved. The download includes your results with transcripts and feedback, your consent and the access log.",
            )}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="primary" onClick={downloadAll}>
              <Download size={15} /> {t("Download my data")}
            </Button>
            <Button
              onClick={deleteMine}
              disabled={!mine.length}
              className="text-danger"
            >
              <Trash2 size={15} /> {t("Delete my results")}
            </Button>
          </div>
          <p className="mt-3 text-[12px] text-muted">
            {t(
              "To close your account completely, ask your course admin. Data is kept until the end of the project unless you delete it sooner.",
            )}
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            <div className="text-[15px] font-semibold">
              {t("Who looked at your results")}
            </div>
            <div className="text-[12.5px] text-muted">
              {t(
                "Every time a trainer, admin or researcher opens, marks, approves, exports or deletes your results.",
              )}
            </div>
          </div>
          <Eye size={18} className="shrink-0 text-muted" />
        </div>
        {aboutMe.length === 0 ? (
          <div className="px-5 py-8 text-center text-[13px] text-muted">
            {t("Nobody else has opened your results yet.")}
          </div>
        ) : (
          <LogTable rows={aboutMe} showLearner={false} />
        )}
      </Card>

      {staff && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: t("Learners with results"), value: stats.learners },
            { label: t("Agreed to the notice"), value: stats.agreed },
            { label: t("Allow research use"), value: stats.research },
            {
              label: t("Learners without consent"),
              value: stats.noConsent,
            },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-line bg-surface px-4 py-3.5"
            >
              <div className="font-mono text-[24px] leading-none font-semibold">
                {s.value}
              </div>
              <div className="mt-1.5 text-[12px] text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {admin && (
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <div>
              <div className="flex items-center gap-2 text-[15px] font-semibold">
                <ShieldCheck size={16} /> {t("Access log")}
              </div>
              <div className="text-[12.5px] text-muted">
                {t(
                  "All views, marks, approvals, exports, deletions and consent changes. Entries cannot be edited.",
                )}
              </div>
            </div>
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("Search the log…")}
              aria-label={t("Search the access log")}
              className="h-9 w-full sm:w-64"
            />
          </div>
          {log.length === 0 ? (
            <div className="px-5 py-8 text-center text-[13px] text-muted">
              {t("No entries yet.")}
            </div>
          ) : (
            <LogTable rows={log.slice(0, 300)} showLearner />
          )}
        </Card>
      )}
    </div>
  );
}

function LogTable({
  rows,
  showLearner,
}: {
  rows: AccessEntry[];
  showLearner: boolean;
}) {
  const t = useT();
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-[13px]">
        <thead className="text-[11px] uppercase tracking-[0.06em] text-muted">
          <tr className="border-b border-line">
            <th className="px-5 py-2.5 font-semibold">{t("When")}</th>
            <th className="px-3 py-2.5 font-semibold">{t("Who")}</th>
            <th className="px-3 py-2.5 font-semibold">{t("What")}</th>
            {showLearner && (
              <th className="px-3 py-2.5 font-semibold">{t("About")}</th>
            )}
            <th className="px-5 py-2.5 font-semibold">{t("Details")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((e) => (
            <tr key={e.id}>
              <td className="px-5 py-2.5 whitespace-nowrap text-muted">
                {fmt(e.at)}
              </td>
              <td className="px-3 py-2.5">
                {e.by} <Badge tone="neutral">{e.role}</Badge>
              </td>
              <td className="px-3 py-2.5">{t(ACTION_LABEL[e.action])}</td>
              {showLearner && <td className="px-3 py-2.5">{e.learner}</td>}
              <td className="px-5 py-2.5 text-muted">{e.detail ?? "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
