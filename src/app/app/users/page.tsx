"use client";

import { useMemo, useState } from "react";
import { Search, Trash2, UserPlus } from "lucide-react";
import { Modal } from "@/components/Modal";
import { newUser, validateUser } from "@/lib/users";
import { fmtDate, plural } from "@/lib/format";
import { logRuns } from "@/lib/audit";
import { useStore } from "@/lib/store";
import { DEMO_ACCOUNTS, ROLE_META, isTestRun } from "@/lib/roles";
import { supabaseEnabled } from "@/lib/supabase/client";
import type { ManagedUser, Role } from "@/lib/types";
import { Button, Card, IconButton, Input, PageHeader, Segmented, Select, cn } from "@/components/ui";

type Row = { name: string; email: string; role: Role; source: string; runs: number; avg: number | null; last: string | null; active: boolean; managed?: ManagedUser };

export default function UsersPage() {
  const runs = useStore((s) => s.runs);
  const deleteRuns = useStore((s) => s.deleteRuns);
  const session = useStore((s) => s.session)!;
  const [q, setQ] = useState("");
  const [role, setRole] = useState<Role | "all">("all");
  const users = useStore((s) => s.users);
  const saveUser = useStore((s) => s.saveUser);
  const logAccess = useStore((s) => s.logAccess);
  const lang = useStore((s) => s.lang);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<{ name: string; email: string; role: Role }>({ name: "", email: "", role: "learner" });
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const log = (detail: string) => logAccess({ learner: "", by: session.name, role: session.role, action: "user", detail });

  const rows = useMemo<Row[]>(() => {
    const stats = (name: string) => {
      const rs = runs.filter((r) => r.learner === name && r.status === "completed");
      const last = rs.map((r) => r.startedAt).sort().pop() ?? null;
      return { runs: rs.length, avg: rs.length ? Math.round(rs.reduce((a, r) => a + (r.score ?? 0), 0) / rs.length) : null, last };
    };
    const demo: Row[] = DEMO_ACCOUNTS.map((d) => ({ name: d.name, email: d.email, role: d.role, source: "Demo account", active: true, ...stats(d.name) }));
    const known = new Set(demo.map((d) => d.name));
    if (!known.has(session.name)) {
      demo.push({ name: session.name, email: session.email, role: session.role, source: supabaseEnabled ? "Email account" : "This browser", active: true, ...stats(session.name) });
      known.add(session.name);
    }
    const others = [...new Set(runs.filter((r) => !isTestRun(r) && !known.has(r.learner)).map((r) => r.learner))].map<Row>((name) => ({
      name,
      email: "—",
      role: "learner",
      source: "Seen in results",
      active: true,
      ...stats(name),
    }));
    // The admin's own list wins: role and active state for known people, plus everyone added here (T17).
    const byEmail = (e: string) => users.find((u) => u.email.toLowerCase() === e.toLowerCase());
    const merged = [...demo, ...others].map((r) => {
      const m = r.email !== "—" ? byEmail(r.email) : undefined;
      return m ? { ...r, role: m.role, active: m.active, managed: m } : r;
    });
    const seen = new Set(merged.map((r) => r.email.toLowerCase()));
    const added = users
      .filter((u) => !seen.has(u.email.toLowerCase()))
      .map<Row>((u) => ({ name: u.name, email: u.email, role: u.role, source: `Invited ${fmtDate(u.invitedAt, lang)}`, active: u.active, managed: u, ...stats(u.name) }));
    return [...merged, ...added];
  }, [runs, session, users, lang]);

  const manage = (r: Row, patch: Partial<ManagedUser>, detail: string) => {
    const base = r.managed ?? newUser(r.name, r.email, r.role);
    saveUser({ ...base, ...patch, updatedAt: new Date().toISOString() });
    log(detail);
  };
  const addUser = () => {
    const errs = validateUser(form, users, rows.filter((r) => r.email !== "—"));
    setFormErrors(errs);
    if (errs.length) return;
    const u = newUser(form.name, form.email, form.role);
    saveUser(u);
    log(`Added ${u.name} (${u.email}) as ${ROLE_META[u.role].label}`);
    setAdding(false);
    setForm({ name: "", email: "", role: "learner" });
  };

  const list = rows.filter((r) => (role === "all" || r.role === role) && `${r.name} ${r.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin console"
        title="Users & roles"
        subtitle="Everyone who can sign in to this workspace, their role and their activity."
        actions={
          <Button variant="primary" onClick={() => (setFormErrors([]), setAdding(true))}>
            <UserPlus size={15} /> Add user
          </Button>
        }
      />
      <Modal
        open={adding}
        title="Add or invite a user"
        onClose={() => setAdding(false)}
        footer={
          <>
            <Button onClick={() => setAdding(false)}>Cancel</Button>
            <Button variant="primary" onClick={addUser}>
              Add user
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block text-[13px] font-medium">
            Name
            <Input className="mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
          </label>
          <label className="block text-[13px] font-medium">
            Email
            <Input className="mt-1" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="block text-[13px] font-medium">
            Role
            <Select className="mt-1" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              {(["learner", "educator", "researcher", "admin"] as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label}
                </option>
              ))}
            </Select>
          </label>
          {formErrors.length > 0 && (
            <ul role="alert" className="space-y-0.5 text-[12.5px] text-danger">
              {formErrors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
          <p className="text-[12px] text-muted">The person is added to this workspace. With email accounts on, they sign up with this email and get this role.</p>
        </div>
      </Modal>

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
        <table className="w-full min-w-[760px] text-[13px]">
          <thead className="border-b border-line bg-subtle text-left text-[12px] text-muted">
            <tr>
              <th className="px-5 py-2.5 font-medium">Person</th>
              <th className="px-3 py-2.5 font-medium">Role</th>
              <th className="px-3 py-2.5 font-medium">Account</th>
              <th className="px-3 py-2.5 text-right font-medium">Runs</th>
              <th className="px-3 py-2.5 text-right font-medium">Avg score</th>
              <th className="px-3 py-2.5 text-right font-medium">Last active</th>
              <th className="px-3 py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((r) => (
              <tr key={`${r.name}-${r.email}`} className={cn("hover:bg-subtle/60", !r.active && "opacity-60")}>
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
                  {r.email !== "—" && r.name !== session.name ? (
                    <Select
                      aria-label={`Role of ${r.name}`}
                      className="h-8 w-[130px] text-[12.5px]"
                      value={r.role}
                      onChange={(e) => {
                        const to = e.target.value as Role;
                        manage(r, { role: to }, `Changed ${r.name}'s role from ${ROLE_META[r.role].label} to ${ROLE_META[to].label}`);
                      }}
                    >
                      {(["learner", "educator", "researcher", "admin"] as Role[]).map((x) => (
                        <option key={x} value={x}>
                          {ROLE_META[x].label}
                        </option>
                      ))}
                    </Select>
                  ) : (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[12px] font-medium"
                    style={{ background: `color-mix(in srgb, ${ROLE_META[r.role].color} 14%, transparent)`, color: ROLE_META[r.role].color }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: ROLE_META[r.role].color }} />
                    {ROLE_META[r.role].label}
                  </span>
                  )}
                </td>
                <td className="px-3 py-3 text-muted">
                  {r.source}
                  {!r.active && <span className="ml-1.5 rounded bg-danger-soft px-1.5 py-0.5 text-[11px] font-medium text-danger">Deactivated</span>}
                </td>
                <td className="px-3 py-3 text-right font-mono">{r.runs}</td>
                <td className="px-3 py-3 text-right font-mono">{r.avg ?? "–"}</td>
                <td className="px-3 py-3 text-right font-mono text-[12px] text-muted">{r.last ? fmtDate(r.last, lang) : "—"}</td>
                <td className="px-3 py-3 text-right whitespace-nowrap">
                  {r.email !== "—" && r.name !== session.name && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        r.active
                          ? confirm(`Deactivate ${r.name}? They can't sign in until you reactivate them. Their results are kept.`) && manage(r, { active: false }, `Deactivated ${r.name}`)
                          : manage(r, { active: true }, `Reactivated ${r.name}`)
                      }
                    >
                      {r.active ? "Deactivate" : "Reactivate"}
                    </Button>
                  )}
                  {r.runs > 0 && (
                    <IconButton
                      label={`Delete ${r.name}'s results`}
                      className="h-8 w-8 text-muted hover:bg-danger-soft hover:text-danger"
                      onClick={() =>
                        confirm(`Delete all ${plural(r.runs, "result")} for ${r.name}? Use this when someone asks for their data to be removed. This cannot be undone.`) &&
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
        Every change here is written to the access log. Roles and deactivation apply at the next sign-in in this workspace; for email accounts the Supabase <span className="font-mono">profiles</span> table keeps the role set at sign-up.
      </p>
    </div>
  );
}
