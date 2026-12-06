"use client";

import { use, useEffect, useState } from "react";
import { Award, Printer } from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { passed, scoreRun, verdictFor } from "@/lib/engine";
import { authHeader } from "@/lib/ai/client";
import { certCode, type CertPayload } from "@/lib/cert";

/**
 * Printable certificate (PRD AS09): only for an approved, passed result, for the learner or staff.
 * "Print / Save as PDF" makes the PDF; the code and link let anyone verify it at /verify.
 */
export default function CertificatePage({
  params,
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = use(params);
  const hydrated = useHydrated();
  const t = useT();
  const session = useStore((s) => s.session);
  const run = useStore((s) => s.runs.find((r) => r.id === runId));
  const scenario = useStore((s) =>
    s.scenarios.find((x) => x.id === run?.scenarioId),
  );
  const [signed, setSigned] = useState<{
    d: string;
    s: string;
    p: CertPayload;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const staff = session?.role === "educator" || session?.role === "admin";
  const mine = run && session && run.learner === session.name;
  const score =
    run && scenario
      ? run.scoreChange
        ? run.scoreChange.to
        : scoreRun(scenario, run).score
      : 0;
  const gate =
    run && scenario
      ? scoreRun(scenario, run).safetyGate && !run.scoreChange
      : false;
  const ok =
    !!run &&
    !!scenario &&
    run.review === "approved" &&
    passed(score) &&
    !gate &&
    (staff || mine);

  useEffect(() => {
    if (!ok || signed || !run || !scenario) return;
    const p: CertPayload = {
      id: run.id,
      name: run.learner,
      simulation: scenario.title,
      score,
      grade: run.assessment?.grade ?? verdictFor(score),
      ...(run.level ? { level: run.level } : {}),
      date: (run.approvedAt ?? run.finishedAt ?? run.startedAt).slice(0, 10),
      approvedBy: run.approvedBy ?? "",
    };
    (async () => {
      const res = await fetch("/api/cert", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(await authHeader()),
        },
        body: JSON.stringify(p),
      }).catch(() => null);
      if (!res?.ok)
        return setError(
          t("The certificate could not be signed. Try again later."),
        );
      const { d, s } = (await res.json()) as { d: string; s: string };
      setSigned({ d, s, p });
    })();
  }, [ok, signed, run, scenario, score, t]);

  if (!hydrated) return null;
  if (!ok)
    return (
      <p className="p-10 text-center text-muted">
        {t(
          "A certificate is available once your trainer has approved a passed result.",
        )}
      </p>
    );
  const link = signed
    ? `${location.origin}/verify?d=${signed.d}&s=${signed.s}`
    : "";
  return (
    <div className="min-h-screen bg-subtle/40 p-6 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[900px] justify-end print:hidden">
        <button
          onClick={() => window.print()}
          disabled={!signed}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-[14px] font-medium text-white disabled:opacity-50"
        >
          <Printer size={16} /> {t("Print / Save as PDF")}
        </button>
      </div>
      <article className="mx-auto aspect-[1.414] max-w-[900px] rounded-sm border-[10px] border-double border-brand/60 bg-white p-12 text-center text-neutral-900 shadow-xl print:shadow-none">
        <Award size={46} className="mx-auto text-amber-500" />
        <div className="mt-3 text-[13px] font-semibold tracking-[0.3em] text-neutral-500 uppercase">
          {t("Certificate of completion")}
        </div>
        <div className="mt-8 text-[14px] text-neutral-500">
          {t("This certifies that")}
        </div>
        <div className="mt-2 font-serif text-[40px] leading-tight">
          {run!.learner}
        </div>
        <div className="mt-6 text-[14px] text-neutral-500">
          {t("has completed the training simulation")}
        </div>
        <div className="mt-2 text-[24px] font-semibold">{scenario!.title}</div>
        <div className="mt-6 flex justify-center gap-10 text-[14px]">
          <div>
            <div className="text-neutral-500">{t("Score")}</div>
            <div className="text-[20px] font-semibold">{score}/100</div>
          </div>
          <div>
            <div className="text-neutral-500">{t("Grade")}</div>
            <div className="text-[20px] font-semibold">
              {t(
                signed?.p.grade ?? run!.assessment?.grade ?? verdictFor(score),
              )}
            </div>
          </div>
          {run!.level && (
            <div>
              <div className="text-neutral-500">{t("Level")}</div>
              <div className="text-[20px] font-semibold">{run!.level}</div>
            </div>
          )}
        </div>
        <div className="mt-8 text-[13px] text-neutral-600">
          {t("Approved by {name} on {date}", {
            name: run!.approvedBy ?? "—",
            date: new Date(
              run!.approvedAt ?? run!.finishedAt ?? run!.startedAt,
            ).toLocaleDateString(),
          })}
        </div>
        <div className="mt-8 border-t border-neutral-200 pt-4 text-[11.5px] text-neutral-500">
          {signed ? (
            <>
              {t("Verification code")}:{" "}
              <b className="font-mono text-neutral-800">{certCode(signed.s)}</b>
              <div className="mt-1 break-all">{link}</div>
            </>
          ) : error ? (
            <span className="text-red-600">{error}</span>
          ) : (
            t("Signing…")
          )}
        </div>
      </article>
    </div>
  );
}
