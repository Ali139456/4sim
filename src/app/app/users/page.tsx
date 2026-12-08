"use client";

import { Pager, usePaged } from "@/components/Pager";
import { useMemo, useState } from "react";
import {
  BarChart3,
  FlaskConical,
  GraduationCap,
  KeyRound,
  Mail,
  Presentation,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import { newUser, validateUser } from "@/lib/users";
import { fmtDate, plural } from "@/lib/format";
import { logRuns } from "@/lib/audit";
import { useStore } from "@/lib/store";
import { DEMO_ACCOUNTS, ROLE_META, isTestRun } from "@/lib/roles";
import { supabaseEnabled } from "@/lib/supabase/client";
import type { ManagedUser, Role } from "@/lib/types";
import {
  Button,
  Card,
  IconButton,
  Input,
  PageHeader,
  Segmented,
  Select,
  cn,
} from "@/components/ui";
import { confirmDialog } from "@/components/Dialogs";

const ROLES: Role[] = ["learner", "educator", "researcher", "admin"];
const ROLE_ICON: Record<Role, LucideIcon> = {
  learner: GraduationCap,
  educator: Presentation,
  researcher: FlaskConical,
  admin: ShieldCheck,
};
const initials = (name: string) =>
  name
    .replace(/[^\p{L} ]/gu, "")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

type Row = {
  name: string;
  email: string;
  role: Role;
  source: string;
  runs: number;
  avg: number | null;
  last: string | null;
  active: boolean;
  managed?: ManagedUser;
};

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
  const [form, setForm] = useState<{ name: string; email: string; role: Role }>(
    { name: "", email: "", role: "learner" },
  );
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const log = (detail: string) =>
    logAccess({
      learner: "",
      by: session.name,
      role: session.role,
      action: "user",
      detail,
    });

  const rows = useMemo<Row[]>(() => {
    const stats = (name: string) => {
      const rs = runs.filter(
        (r) => r.learner === name && r.status === "completed",
      );
      const last =
        rs
          .map((r) => r.startedAt)
          .sort()
          .pop() ?? null;
      return {
        runs: rs.length,
        avg: rs.length
          ? Math.round(rs.reduce((a, r) => a + (r.score ?? 0), 0) / rs.length)
          : null,
        last,
      };
    };
    const demo: Row[] = DEMO_ACCOUNTS.map((d) => ({
      name: d.name,
      email: d.email,
      role: d.role,
      source: "Demo account",
      active: true,
      ...stats(d.name),
    }));
    const known = new Set(demo.map((d) => d.name));
    if (!known.has(session.name)) {
      demo.push({
        name: session.name,
        email: session.email,
        role: session.role,
        source: supabaseEnabled ? "Email account" : "This browser",
        active: true,
        ...stats(session.name),
      });
      known.add(session.name);
    }
    const others = [
      ...new Set(
        runs
          .filter((r) => !isTestRun(r) && !known.has(r.learner))
          .map((r) => r.learner),
      ),
    ].map<Row>((name) => ({
      name,
      email: "—",
      role: "learner",
      source: "Seen in results",
      active: true,
      ...stats(name),
    }));
    // The admin's own list wins: role and active state for known people, plus everyone added here (T17).
    const byEmail = (e: string) =>
      users.find((u) => u.email.toLowerCase() === e.toLowerCase());
    const merged = [...demo, ...others].map((r) => {
      const m = r.email !== "—" ? byEmail(r.email) : undefined;
      return m ? { ...r, role: m.role, active: m.active, managed: m } : r;
    });
    const seen = new Set(merged.map((r) => r.email.toLowerCase()));
    const added = users
      .filter((u) => !seen.has(u.email.toLowerCase()))
      .map<Row>((u) => ({
        name: u.name,
        email: u.email,
        role: u.role,
        source: `Invited ${fmtDate(u.invitedAt, lang)}`,
        active: u.active,
        managed: u,
        ...stats(u.name),
      }));
    return [...merged, ...added];
  }, [runs, session, users, lang]);

  const manage = (r: Row, patch: Partial<ManagedUser>, detail: string) => {
    const base = r.managed ?? newUser(r.name, r.email, r.role);
    saveUser({ ...base, ...patch, updatedAt: new Date().toISOString() });
    log(detail);
  };
  const addUser = () => {
    const errs = validateUser(
      form,
      users,
      rows.filter((r) => r.email !== "—"),
    );
    setFormErrors(errs);
    if (errs.length) return;
    const u = newUser(form.name, form.email, form.role);
    saveUser(u);
    log(`Added ${u.name} (${u.email}) as ${ROLE_META[u.role].label}`);
    setAdding(false);
    setForm({ name: "", email: "", role: "learner" });
  };

  const activeCount = rows.filter((r) => r.active).length;
  const invitedCount = rows.filter((r) =>
    r.source.startsWith("Invited"),
  ).length;
  const list = rows.filter(
    (r) =>
      (role === "all" || r.role === role) &&
      `${r.name} ${r.email}`.toLowerCase().includes(q.toLowerCase()),
  );
  const paged = usePaged(list, 10, `${role}|${q}`);

  return (
    <div className="space-y-6">
      <PageHeader
        tone="rose"
        icon={<Users />}
        eyebrow="Admin console"
        title="Users & roles"
        subtitle="Everyone who can sign in to this workspace, their role and their activity."
        stats={[
          { label: "People", value: rows.length, icon: <Users /> },
          { label: "Active", value: activeCount, icon: <UserCheck /> },
          {
            label: "Staff",
            value: rows.filter((r) => r.role !== "learner").length,
            icon: <ShieldCheck />,
          },
          { label: "Invited", value: invitedCount, icon: <Mail /> },
        ]}
        actions={
          <Button
            variant="primary"
            className="h-11 shadow-md shadow-brand/25"
            onClick={() => (setFormErrors([]), setAdding(true))}
          >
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
            <Input
              className="mt-1"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              autoFocus
            />
          </label>
          <label className="block text-[13px] font-medium">
            Email
            <Input
              className="mt-1"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label className="block text-[13px] font-medium">
            Role
            <Select
              className="mt-1"
              value={form.role}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value as Role })
              }
            >
              {ROLES.map((r) => (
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
          <p className="text-[12px] text-muted">
            The person is added to this workspace. With email accounts on, they
            sign up with this email and get this role.
          </p>
        </div>
      </Modal>

      {/* Role overview: also the filter */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {ROLES.map((x) => {
          const Icon = ROLE_ICON[x];
          const n = rows.filter((r) => r.role === x).length;
          const on = role === x;
          const color = ROLE_META[x].color;
          return (
            <button
              key={x}
              onClick={() => setRole(on ? "all" : x)}
              aria-pressed={on}
              className={cn(
                "group relative overflow-hidden rounded-3xl border bg-surface p-4 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-xl sm:p-5",
                on ? "shadow-md" : "border-line",
              )}
              style={
                on
                  ? {
                      borderColor: color,
                      boxShadow: `0 0 0 3px color-mix(in srgb, ${color} 18%, transparent)`,
                    }
                  : undefined
              }
            >
              <div className="relative flex items-start justify-between">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-2xl"
                  style={{
                    background: `color-mix(in srgb, ${color} 14%, transparent)`,
                    color,
                  }}
                >
                  <Icon size={17} />
                </span>
                {on && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                    style={{
                      background: `color-mix(in srgb, ${color} 14%, transparent)`,
                      color,
                    }}
                  >
                    Filtered
                  </span>
                )}
              </div>
              <div className="relative mt-3 text-[26px] leading-none font-semibold tracking-tight">
                {n}
              </div>
              <div className="relative mt-1 text-[13px] text-muted">
                {n === 1 ? ROLE_META[x].label : `${ROLE_META[x].label}s`}
              </div>
            </button>
          );
        })}
      </div>

      <Card className="overflow-hidden rounded-3xl">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-line bg-subtle/40 px-4 py-3.5 sm:px-5">
          <div className="relative w-full min-w-0 flex-1 sm:w-auto sm:max-w-sm sm:min-w-[220px]">
            <Search
              size={15}
              className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
            />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search people…"
              aria-label="Search people"
              className="h-10 rounded-xl bg-surface pl-10"
            />
            {q && (
              <button
                onClick={() => setQ("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-muted hover:bg-subtle hover:text-ink"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <div className="flex max-w-full overflow-x-auto">
            <Segmented
              value={role}
              onChange={setRole}
              items={[
                { value: "all", label: `All ${rows.length}` },
                ...ROLES.map((r) => ({
                  value: r,
                  label: `${ROLE_META[r].label} ${rows.filter((x) => x.role === r).length}`,
                })),
              ]}
            />
          </div>
          <div className="ml-auto flex items-center gap-3 text-[12.5px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-ok" /> {activeCount}{" "}
              active
            </span>
            {rows.length - activeCount > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-line-strong" />{" "}
                {rows.length - activeCount} deactivated
              </span>
            )}
          </div>
        </div>

        <div className="max-h-[75vh] overflow-auto">
          <table className="w-full min-w-[820px] text-[13px]">
            <thead className="sticky top-0 z-10 bg-surface/95 text-left text-[11.5px] font-semibold tracking-[0.06em] text-muted uppercase backdrop-blur">
              <tr className="border-b border-line">
                <th className="px-5 py-3 font-semibold">Person</th>
                <th className="px-3 py-3 font-semibold">Role</th>
                <th className="px-3 py-3 font-semibold">Account</th>
                <th className="px-3 py-3 font-semibold">Activity</th>
                <th className="px-3 py-3 font-semibold">Last active</th>
                <th className="px-5 py-3 text-right font-semibold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {paged.items.map((r) => {
                const color = ROLE_META[r.role].color;
                const me = r.name === session.name;
                const editable = r.email !== "—" && !me;
                return (
                  <tr
                    key={`${r.name}-${r.email}`}
                    className={cn(
                      "group transition-colors hover:bg-subtle/50",
                      !r.active && "opacity-60",
                    )}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="relative shrink-0">
                          <span
                            className="flex h-10 w-10 items-center justify-center rounded-full text-[12.5px] font-semibold text-white shadow-sm ring-2 ring-surface"
                            style={{
                              background: ROLE_META[r.role].solid,
                            }}
                          >
                            {initials(r.name)}
                          </span>
                          <span
                            title={r.active ? "Active" : "Deactivated"}
                            className={cn(
                              "absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full ring-2 ring-surface",
                              r.active ? "bg-ok" : "bg-line-strong",
                            )}
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 truncate font-semibold">
                            {r.name}
                            {me && (
                              <span className="rounded-full bg-brand-soft px-1.5 py-px text-[10.5px] font-semibold text-brand">
                                You
                              </span>
                            )}
                          </div>
                          <div className="truncate text-[12.5px] text-muted">
                            {r.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      {editable ? (
                        <Select
                          aria-label={`Role of ${r.name}`}
                          className="h-9 w-[150px] rounded-full! border-transparent pl-3.5 text-[12.5px] font-semibold"
                          style={{
                            background: `var(--select-arrow) no-repeat right 0.4rem center / 1.35rem, color-mix(in srgb, ${color} 13%, transparent)`,
                            color,
                          }}
                          value={r.role}
                          onChange={(e) => {
                            const to = e.target.value as Role;
                            manage(
                              r,
                              { role: to },
                              `Changed ${r.name}'s role from ${ROLE_META[r.role].label} to ${ROLE_META[to].label}`,
                            );
                          }}
                        >
                          {ROLES.map((x) => (
                            <option key={x} value={x}>
                              {ROLE_META[x].label}
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <span
                          className="inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[12.5px] font-semibold"
                          style={{
                            background: `color-mix(in srgb, ${color} 13%, transparent)`,
                            color,
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ background: color }}
                          />
                          {ROLE_META[r.role].label}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle/60 px-2 py-1 text-[12px] text-ink-2">
                        {r.source.startsWith("Invited") ? (
                          <Mail size={13} />
                        ) : r.source === "Seen in results" ? (
                          <BarChart3 size={13} />
                        ) : (
                          <KeyRound size={13} />
                        )}
                        {r.source}
                      </span>
                      {!r.active && (
                        <span className="ml-1.5 rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-semibold text-danger">
                          Deactivated
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      {r.runs > 0 ? (
                        <div className="w-[150px]">
                          <div className="flex items-baseline justify-between text-[12px]">
                            <span className="text-muted">
                              {plural(r.runs, "run")}
                            </span>
                            <span className="font-semibold tabular-nums">
                              {r.avg ?? "–"}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle">
                            <div
                              className={cn(
                                "h-full rounded-full",
                                (r.avg ?? 0) >= 70 ? "bg-ok" : "bg-warn",
                              )}
                              style={{ width: `${Math.max(4, r.avg ?? 0)}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-[12.5px] text-muted">
                          No runs yet
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-[12.5px] text-muted tabular-nums">
                      {r.last ? fmtDate(r.last, lang) : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {editable && (
                          <Button
                            size="sm"
                            className={cn(
                              "rounded-full",
                              r.active
                                ? "text-ink-2 hover:border-danger/40 hover:bg-danger-soft hover:text-danger"
                                : "border-ok/40 text-ok hover:bg-ok-soft",
                            )}
                            onClick={async () =>
                              r.active
                                ? (await confirmDialog({
                                    title: `Deactivate ${r.name}?`,
                                    message:
                                      "They can't sign in until you reactivate them. Their results are kept.",
                                    tone: "warn",
                                    confirmLabel: "Deactivate",
                                  })) &&
                                  manage(
                                    r,
                                    { active: false },
                                    `Deactivated ${r.name}`,
                                  )
                                : manage(
                                    r,
                                    { active: true },
                                    `Reactivated ${r.name}`,
                                  )
                            }
                          >
                            {r.active ? (
                              <UserX size={14} />
                            ) : (
                              <UserCheck size={14} />
                            )}
                            {r.active ? "Deactivate" : "Reactivate"}
                          </Button>
                        )}
                        {r.runs > 0 && (
                          <IconButton
                            label={`Delete ${r.name}'s results`}
                            className="h-8 w-8 rounded-full text-muted hover:bg-danger-soft hover:text-danger"
                            onClick={async () =>
                              (await confirmDialog({
                                title: `Delete all ${plural(r.runs, "result")} for ${r.name}?`,
                                message:
                                  "Use this when someone asks for their data to be removed. This cannot be undone.",
                                tone: "danger",
                                confirmLabel: "Delete",
                              })) &&
                              (logRuns(
                                runs.filter((x) => x.learner === r.name),
                                "deleted",
                                "Admin deleted all results",
                              ),
                              deleteRuns(
                                runs
                                  .filter((x) => x.learner === r.name)
                                  .map((x) => x.id),
                              ))
                            }
                          >
                            <Trash2 size={15} />
                          </IconButton>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {list.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-subtle text-muted">
                      <Search size={18} />
                    </div>
                    <div className="mt-3 font-semibold">Nobody matches</div>
                    <div className="mt-1 text-[12.5px] text-muted">
                      Try another name or clear the role filter.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      <Pager {...paged} onPage={paged.setPage} className="" />

      <div className="flex items-start gap-3 rounded-3xl border border-line bg-subtle/50 p-4 text-[12.5px] leading-relaxed text-muted sm:p-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-rose-500/12 text-rose-600 dark:text-rose-400">
          <ShieldCheck size={16} />
        </span>
        <p>
          <span className="font-semibold text-ink-2">
            Every change here is written to the access log.
          </span>{" "}
          Roles and deactivation apply at the next sign-in in this workspace;
          for email accounts the Supabase{" "}
          <span className="font-mono">profiles</span> table keeps the role set
          at sign-up.
        </p>
      </div>
    </div>
  );
}
