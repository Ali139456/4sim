"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Database,
  Download,
  Eye,
  FileCheck2,
  FlaskConical,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { CONSENT_VERSION, type AccessEntry } from "@/lib/types";
import {
  Badge,
  Button,
  IconTile,
  Input,
  PageHeader,
  TILE,
  cn,
} from "@/components/ui";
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

  const heroStats = staff
    ? [
        {
          label: t("Learners with results"),
          value: stats.learners,
          icon: <Users />,
        },
        {
          label: t("Agreed to the notice"),
          value: stats.agreed,
          icon: <FileCheck2 />,
        },
        {
          label: t("Allow research use"),
          value: stats.research,
          icon: <FlaskConical />,
        },
        {
          label: t("Learners without consent"),
          value: (
            <span className={stats.noConsent ? "text-warn" : undefined}>
              {stats.noConsent}
            </span>
          ),
          icon: <AlertTriangle />,
        },
      ]
    : [
        { label: t("Saved results"), value: mine.length, icon: <Database /> },
        {
          label: t("Research use"),
          value: consent?.research ? t("Allowed") : t("Not allowed"),
          icon: <FlaskConical />,
        },
        {
          label: t("Views by others"),
          value: aboutMe.length,
          icon: <Eye />,
        },
      ];

  return (
    <div className="space-y-6">
      <PageHeader
        tone="emerald"
        icon={<ShieldCheck />}
        eyebrow={t("Privacy")}
        title={admin ? t("Data & privacy") : t("My data")}
        subtitle={t(
          "Your consent, a copy of everything we keep about you, and who has looked at your results.",
        )}
        stats={heroStats}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5">
          <div className="flex items-start gap-3">
            <IconTile tone="emerald" size={40}>
              <FileCheck2 size={19} />
            </IconTile>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">
                {t("Your consent")}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[16px] font-semibold text-ink">
                {consent
                  ? t("You agreed to the notice")
                  : t("Not answered yet")}
                <span
                  aria-hidden
                  className={cn(
                    "h-2 w-2 rounded-full",
                    consent ? "bg-emerald-500" : "bg-amber-500",
                  )}
                />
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
          </div>
          {consent && (
            <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl bg-subtle px-4 py-3.5">
              <div>
                <div className="text-[13.5px] font-medium text-ink">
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
                  "relative h-6 w-11 shrink-0 rounded-full shadow-inner transition-colors",
                  consent.research ? "bg-emerald-500" : "bg-line-strong",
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
            className="mt-3 self-start text-[13px] font-medium text-brand hover:underline"
            onClick={() => setShowNotice((v) => !v)}
          >
            {showNotice ? t("Hide the notice") : t("Read the notice again")}
          </button>
          {showNotice && (
            <div className="mt-3 rounded-2xl border border-line bg-subtle/40 p-4">
              <PrivacyNotice role={session.role} />
            </div>
          )}
        </section>

        <section className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5">
          <div className="flex-1 p-5">
            <div className="flex items-start gap-3">
              <IconTile tone="blue" size={40}>
                <Download size={19} />
              </IconTile>
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">
                  {t("Your rights")}
                </div>
                <div className="mt-0.5 text-[16px] font-semibold text-ink">
                  {t("Copy and delete")}
                </div>
              </div>
            </div>
            <p className="mt-3 text-[13px] text-muted">
              {t.n(
                mine.length,
                "You have {n} result saved. The download includes your results with transcripts and feedback, your consent and the access log.",
                "You have {n} results saved. The download includes your results with transcripts and feedback, your consent and the access log.",
              )}
            </p>
            <p className="mt-3 text-[12px] text-muted">
              {t(
                "To close your account completely, ask your course admin. Data is kept until the end of the project unless you delete it sooner.",
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-line bg-subtle/40 px-5 py-3">
            <Button
              variant="primary"
              className="shadow-md shadow-brand/25"
              onClick={downloadAll}
            >
              <Download size={15} /> {t("Download my data")}
            </Button>
            <Button
              onClick={deleteMine}
              disabled={!mine.length}
              className="text-danger hover:bg-danger-soft"
            >
              <Trash2 size={15} /> {t("Delete my results")}
            </Button>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        <div className="flex items-center gap-3 border-b border-line bg-subtle/40 px-5 py-3.5">
          <IconTile tone="violet" size={36}>
            <Eye size={17} />
          </IconTile>
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-ink">
              {t("Who looked at your results")}
            </div>
            <div className="text-[12.5px] text-muted">
              {t(
                "Every time a trainer, admin or researcher opens, marks, approves, exports or deletes your results.",
              )}
            </div>
          </div>
        </div>
        {aboutMe.length === 0 ? (
          <EmptyRow icon={<Eye size={20} />}>
            {t("Nobody else has opened your results yet.")}
          </EmptyRow>
        ) : (
          <LogTable rows={aboutMe} showLearner={false} />
        )}
      </section>

      {admin && (
        <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-subtle/40 px-5 py-3.5">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <IconTile tone="emerald" size={36}>
                <ShieldCheck size={17} />
              </IconTile>
              <div className="min-w-0">
                <div className="text-[15px] font-semibold text-ink">
                  {t("Access log")}
                </div>
                <div className="text-[12.5px] text-muted">
                  {t(
                    "All views, marks, approvals, exports, deletions and consent changes. Entries cannot be edited.",
                  )}
                </div>
              </div>
            </div>
            <div className="relative w-full sm:w-64">
              <Search
                size={15}
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
              />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("Search the log…")}
                aria-label={t("Search the access log")}
                className="h-9 w-full rounded-xl pl-9"
              />
            </div>
          </div>
          {log.length === 0 ? (
            <EmptyRow icon={<ShieldCheck size={20} />}>
              {t("No entries yet.")}
            </EmptyRow>
          ) : (
            <LogTable rows={log.slice(0, 300)} showLearner />
          )}
        </section>
      )}
    </div>
  );
}

/** Colour of the dot next to each kind of access-log entry. */
const ACTION_DOT: Record<AccessEntry["action"], string> = {
  viewed: "bg-sky-500",
  assessed: "bg-indigo-500",
  approved: "bg-emerald-500",
  exported: "bg-violet-500",
  deleted: "bg-rose-500",
  consent: "bg-teal-500",
  override: "bg-amber-500",
  reopened: "bg-amber-500",
  user: "bg-slate-400",
  imported: "bg-sky-500",
  retention: "bg-rose-400",
};

function EmptyRow({
  icon,
  children,
}: {
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2.5 px-5 py-10 text-center text-[13px] text-muted">
      <span
        className={cn(
          "inline-flex h-11 w-11 items-center justify-center rounded-2xl",
          TILE.emerald,
        )}
      >
        {icon}
      </span>
      {children}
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
        <thead className="bg-subtle/60 text-[11px] tracking-[0.06em] text-muted uppercase">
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
            <tr key={e.id} className="transition-colors hover:bg-brand/[0.035]">
              <td className="px-5 py-2.5 whitespace-nowrap text-muted">
                {fmt(e.at)}
              </td>
              <td className="px-3 py-2.5">
                <span className="inline-flex flex-wrap items-center gap-1.5 text-ink">
                  {e.by} <Badge tone="neutral">{e.role}</Badge>
                </span>
              </td>
              <td className="px-3 py-2.5">
                <span className="inline-flex items-center gap-2 text-ink-2">
                  <span
                    aria-hidden
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      ACTION_DOT[e.action] ?? "bg-slate-400",
                    )}
                  />
                  {t(ACTION_LABEL[e.action])}
                </span>
              </td>
              {showLearner && (
                <td className="px-3 py-2.5 text-ink-2">{e.learner}</td>
              )}
              <td className="px-5 py-2.5 text-muted">{e.detail ?? "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
