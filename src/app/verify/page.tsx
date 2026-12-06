"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import type { CertPayload } from "@/lib/cert";

/** Public certificate check (PRD AS09): the server confirms the signature matches the content. */
export default function VerifyPage() {
  return (
    <Suspense>
      <Verify />
    </Suspense>
  );
}

function Verify() {
  const q = useSearchParams();
  const [state, setState] = useState<{
    valid: boolean;
    payload?: CertPayload | null;
  } | null>(null);
  useEffect(() => {
    const d = q.get("d");
    const s = q.get("s");
    if (!d || !s) return setState({ valid: false });
    fetch(`/api/cert?d=${encodeURIComponent(d)}&s=${encodeURIComponent(s)}`)
      .then((r) => r.json())
      .then(setState)
      .catch(() => setState({ valid: false }));
  }, [q]);
  return (
    <main className="mx-auto max-w-lg px-6 py-16">
      <h1 className="text-xl font-semibold">4SiM certificate check</h1>
      {!state ? (
        <p className="mt-4 text-muted">Checking…</p>
      ) : state.valid && state.payload ? (
        <div className="mt-6 rounded-2xl border border-ok/40 bg-ok-soft/40 p-5">
          <div className="flex items-center gap-2 font-semibold text-ok">
            <CheckCircle2 size={18} /> Valid certificate
          </div>
          <dl className="mt-3 grid grid-cols-[120px_1fr] gap-y-1.5 text-[14px]">
            <dt className="text-muted">Name</dt>
            <dd>{state.payload.name}</dd>
            <dt className="text-muted">Simulation</dt>
            <dd>{state.payload.simulation}</dd>
            <dt className="text-muted">Score</dt>
            <dd>
              {state.payload.score}/100 · {state.payload.grade}
            </dd>
            {state.payload.level ? (
              <>
                <dt className="text-muted">Level</dt>
                <dd>{state.payload.level}</dd>
              </>
            ) : null}
            <dt className="text-muted">Approved</dt>
            <dd>
              {state.payload.date}
              {state.payload.approvedBy
                ? ` by ${state.payload.approvedBy}`
                : ""}
            </dd>
          </dl>
        </div>
      ) : (
        <div className="mt-6 flex items-center gap-2 rounded-2xl border border-danger/40 bg-danger-soft/40 p-5 font-semibold text-danger">
          <XCircle size={18} /> Not a valid certificate: the details were
          changed or the link is incomplete.
        </div>
      )}
    </main>
  );
}
