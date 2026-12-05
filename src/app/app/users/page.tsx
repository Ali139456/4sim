"use client";

import { useMemo, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { logRuns } from "@/lib/audit";
import { useStore } from "@/lib/store";
import { DEMO_ACCOUNTS, ROLE_META, isTestRun } from "@/lib/roles";
import { supabaseEnabled } from "@/lib/supabase/client";
import type { Role } from "@/lib/types";
import { Card, IconButton, Input, PageHeader, Segmented } from "@/components/ui";

type Row = { name: string; email: string; role: Role; source: string; runs: number; avg: number | null; last: string | null };

export default function UsersPage() {
  const runs = useStore((s) => s.runs);
  const deleteRuns = useStore((s) => s.deleteRuns);
  const session = useStore((s) => s.session)!;
  const [q, setQ] = useState("");
  const [role, setRole] = useState<Role | "all">("all");

  const rows = useMemo<Row[]>(() => {
    const stats = (name: string) => {
      const rs = runs.filter((r) => r.learner === name && r.status === "completed");
      const last = rs.map((r) => r.startedAt).sort().pop() ?? null;
      return { runs: rs.length, avg: rs.length ? Math.round(rs.reduce((a, r) => a + (r.score ?? 0), 0) / rs.length) : null, last };
    };
    const demo: Row[] = DEMO_ACCOUNTS.map((d) => ({ name: d.name, email: d.email, role: d.role, source: "Demo account", ...stats(d.name) }));
    const known = new Set(demo.map((d) => d.name));
    if (!known.has(session.name)) {
      demo.push({ name: session.name, email: session.email, role: session.role, source: supabaseEnabled ? "Email account" : "This browser", ...stats(session.name) });
      known.add(session.name);
    }
    const others = [...new Set(runs.filter((r) => !isTestRun(r) && !known.has(r.learner)).map((r) => r.learner))].map<Row>((name) => ({
      name,
      email: "—",
      role: "learner",
      source: "Seen in results",
      ...stats(name),
    }));
    return [...demo, ...others];
  }, [runs, session]);

  const list = rows.filter((r) => (role === "all" || r.role === role) && `${r.name} ${r.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Admin console" title="Users & roles" subtitle="Everyone who can sign in to this workspace, their role and their activity." />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people…" className="h-9 pl-9" />
        </div>
        <Segmented
          value={role}
          onChange={setRole}
          items={[
            { value: "all", label: `All ${rows.length}` },
            ...(["learner", "educator", "researcher", "admin"] as Role[]).map((r) => ({ value: r, label: `${ROLE_META[r].label} ${rows.filter((x) => x.role === r).length}` })),
          ]}
        />
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-[13px]">
          <thead className="border-b border-line bg-subtle text-left text-[12px] text-muted">
            <tr>
              <th className="px-5 py-2.5 font-medium">Person</th>
              <th className="px-3 py-2.5 font-medium">Role</th>
              <th className="px-3 py-2.5 font-medium">Account</th>
              <th className="px-3 py-2.5 text-right font-medium">Runs</th>
              <th className="px-3 py-2.5 text-right font-medium">Avg score</th>
              <th className="px-3 py-2.5 text-right font-medium">Last active</th>
              <th className="w-12 px-3 py-2.5" aria-label="Actions" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((r) => (
              <tr key={r.name} className="hover:bg-subtle/60">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white" style={{ background: ROLE_META[r.role].color }}>
                      {r.name
                        .replace(/[^\p{L} ]/gu, "")
                        .split(" ")
                        .filter(Boolean)
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-medium">
                        {r.name}
                        {r.name === session.name && <span className="ml-1.5 text-[11.5px] text-muted">(you)</span>}
                      </div>
                      <div className="truncate font-mono text-[12px] text-muted">{r.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[12px] font-medium"
                    style={{ background: `color-mix(in srgb, ${ROLE_META[r.role].color} 14%, transparent)`, color: ROLE_META[r.role].color }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: ROLE_META[r.role].color }} />
                    {ROLE_META[r.role].label}
                  </span>
                </td>
                <td className="px-3 py-3 text-muted">{r.source}</td>
                <td className="px-3 py-3 text-right font-mono">{r.runs}</td>
                <td className="px-3 py-3 text-right font-mono">{r.avg ?? "–"}</td>
                <td className="px-3 py-3 text-right font-mono text-[12px] text-muted">{r.last ? new Date(r.last).toLocaleDateString() : "—"}</td>
                <td className="px-3 py-3 text-right">
                  {r.runs > 0 && (
                    <IconButton
                      label={`Delete ${r.name}'s results`}
                      className="h-8 w-8 text-muted hover:bg-danger-soft hover:text-danger"
                      onClick={() =>
                        confirm(`Delete all ${r.runs} results for ${r.name}? Use this when someone asks for their data to be removed. This cannot be undone.`) &&
                        (logRuns(runs.filter((x) => x.learner === r.name), "deleted", "Admin deleted all results"), deleteRuns(runs.filter((x) => x.learner === r.name).map((x) => x.id)))
                      }
                    >
                      <Trash2 size={15} />
                    </IconButton>
                  )}
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-muted">
                  Nobody matches.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      <p className="text-[12.5px] text-muted">
        Roles for email accounts are set when the account is created and stored in the Supabase <span className="font-mono">profiles</span> table.
      </p>
    </div>
  );
}
