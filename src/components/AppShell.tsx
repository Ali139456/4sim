"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  ChartSpline,
  ClipboardCheck,
  Network,
  ShieldQuestion,
  School,
  Gauge,
  GraduationCap,
  Lock,
  Table2,
  UserCog,
  ChevronRight,
  ChevronsUpDown,
  Globe,
  LayoutDashboard,
  LibraryBig,
  LogOut,
  Menu,
  X,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Images,
  Factory as FactoryIcon,
  Scale,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";
import { LANGS, useT } from "@/lib/i18n";
import { aiStatus } from "@/lib/ai/client";
import { SupabaseSync, useSyncStatus } from "@/lib/supabase/sync";
import { supabase, supabaseEnabled } from "@/lib/supabase/client";
import { useTheme } from "@/lib/theme";
import type { Category, Role } from "@/lib/types";
import { Button, Progress, cn } from "./ui";
import { ROLE_META, canAccess, isTestRun } from "@/lib/roles";
import { retentionDue } from "@/lib/retention";
import { runRegressions } from "@/lib/regression";
import { confirmDialog } from "./Dialogs";
import { ConsentGate, currentConsent } from "./ConsentGate";

type NavItem = { href: string; key: string; icon: typeof LayoutDashboard };

/** Each role gets its own menu, in the order that matches its job. */
const NAV: Record<Role, NavItem[]> = {
  learner: [
    { href: "/app", key: "home", icon: LayoutDashboard },
    { href: "/app/library", key: "Simulations", icon: LibraryBig },
    { href: "/app/results", key: "myTraining", icon: GraduationCap },
    { href: "/app/privacy", key: "My data", icon: ShieldCheck },
  ],
  educator: [
    { href: "/app", key: "home", icon: LayoutDashboard },
    { href: "/app/library", key: "library", icon: LibraryBig },
    { href: "/app/agents", key: "agents", icon: Users },
    { href: "/app/knowledge", key: "knowledge", icon: BookOpen },
    { href: "/app/media", key: "Media", icon: Images },
    { href: "/app/factories", key: "Factories", icon: FactoryIcon },
    { href: "/app/results", key: "Review results", icon: ClipboardCheck },
    { href: "/app/classes", key: "Classes", icon: School },
    { href: "/app/analytics", key: "Analytics", icon: ChartSpline },
    { href: "/app/quality", key: "AI quality", icon: ShieldQuestion },
    { href: "/app/frameworks", key: "Frameworks", icon: Network },
    { href: "/app/privacy", key: "My data", icon: ShieldCheck },
  ],
  researcher: [
    { href: "/app", key: "Analytics", icon: ChartSpline },
    { href: "/app/results", key: "Dataset", icon: Table2 },
    { href: "/app/frameworks", key: "Frameworks", icon: Network },
    { href: "/app/library", key: "Simulations", icon: LibraryBig },
    { href: "/app/privacy", key: "My data", icon: ShieldCheck },
  ],
  admin: [
    { href: "/app", key: "Overview", icon: Gauge },
    { href: "/app/users", key: "Users & roles", icon: UserCog },
    { href: "/app/library", key: "library", icon: LibraryBig },
    { href: "/app/agents", key: "agents", icon: Users },
    { href: "/app/knowledge", key: "knowledge", icon: BookOpen },
    { href: "/app/media", key: "Media", icon: Images },
    { href: "/app/factories", key: "Factories", icon: FactoryIcon },
    { href: "/app/results", key: "results", icon: BarChart3 },
    { href: "/app/classes", key: "Classes", icon: School },
    { href: "/app/analytics", key: "Analytics", icon: ChartSpline },
    { href: "/app/quality", key: "AI quality", icon: ShieldQuestion },
    { href: "/app/frameworks", key: "Frameworks", icon: Network },
    { href: "/app/privacy", key: "Data & privacy", icon: ShieldCheck },
    { href: "/app/compliance", key: "Compliance", icon: Scale },
  ],
};

export const CATEGORY_DOT: Record<Category, string> = {
  Safety: "#10b981",
  Health: "#14b8a6",
  Quality: "#8b5cf6",
  Lean: "#6366f1",
  "Human factors": "#f59e0b",
  Ergonomics: "#ec4899",
};

export function AppShell({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const session = useStore((s) => s.session);
  const signOut = useStore((s) => s.signOut);
  const consents = useStore((s) => s.consents);
  const syncStatus = useSyncStatus();
  const lang = useStore((s) => s.lang);
  const setLang = useStore((s) => s.setLang);
  const scenarios = useStore((s) => s.scenarios);
  const agents = useStore((s) => s.agents);
  const knowledge = useStore((s) => s.knowledge);
  const runs = useStore((s) => s.runs);
  const t = useT();
  const path = usePathname();
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const [ai, setAi] = useState<{ configured: boolean; model: string } | null>(
    null,
  );
  const [q, setQ] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  // Focus mode: during a simulation the app navigation hides behind the menu button (round 6 task 0).
  const focus = path.startsWith("/app/play/");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (hydrated && !session) router.replace("/");
  }, [hydrated, session, router]);

  useEffect(() => {
    aiStatus().then(setAi);
  }, []);

  // Retention rules are enforced automatically (PRD G07): once a day, when staff are signed in,
  // after the shared data has had a moment to load.
  const staffRole = session?.role === "admin" || session?.role === "educator";
  const staffName = session?.name;
  useEffect(() => {
    if (!hydrated || !staffRole || !staffName) return;
    const tm = setTimeout(() => {
      const st = useStore.getState();
      if (retentionDue(st.retentionRanAt)) st.runRetention(staffName);
    }, 8000);
    return () => clearTimeout(tm);
  }, [hydrated, staffRole, staffName]);

  // Test Bench probes re-run when a character, its knowledge or the model changed (PRD A33, Q08):
  // checked shortly after sign-in and every 10 minutes while staff work.
  useEffect(() => {
    if (!hydrated || !staffRole) return;
    const go = () => void runRegressions().catch(() => {});
    const tm = setTimeout(go, 20_000);
    const iv = setInterval(go, 600_000);
    return () => {
      clearTimeout(tm);
      clearInterval(iv);
    };
  }, [hydrated, staffRole]);

  // Demo sessions need the server's signed cookie. Older sessions without one sign in again.
  const demoEmail = session?.email.endsWith("@4sim.demo")
    ? session.email
    : null;
  useEffect(() => {
    if (!demoEmail) return;
    fetch("/api/demo-login", { cache: "no-store" })
      .then((r) => {
        if (r.status === 401) {
          signOut();
          router.replace("/");
        }
      })
      .catch(() => {});
  }, [demoEmail, signOut, router]);

  async function doSignOut(ask = true) {
    const ok =
      !ask ||
      (await confirmDialog({
        title: t("Sign out?"),
        message: t("Your progress is saved. You can sign in again any time."),
        icon: "signout",
        tone: "info",
        confirmLabel: t("signOut"),
      }));
    if (!ok) return;
    if (supabaseEnabled) await supabase()?.auth.signOut();
    await fetch("/api/demo-login", { method: "DELETE" }).catch(() => {});
    signOut();
    router.replace("/");
  }

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!hydrated || !session) {
    return (
      <div className="flex h-dvh items-center justify-center bg-bg text-sm text-muted">
        {t("Loading…")}
      </div>
    );
  }

  // First sign-in (or a new notice version): consent and AI disclosure before anything else.
  if (!currentConsent(consents, session)) {
    return (
      <>
        <SupabaseSync />
        {syncStatus === "checking" ? (
          <div className="flex h-dvh items-center justify-center bg-bg text-sm text-muted">
            {t("Loading…")}
          </div>
        ) : (
          <ConsentGate onDecline={() => doSignOut(false)} />
        )}
      </>
    );
  }

  const staff = session.role === "educator" || session.role === "admin";
  const items = NAV[session.role];
  const meta = ROLE_META[session.role];
  const allowed = canAccess(session.role, path);
  const fullBleed =
    path.startsWith("/app/builder") || path.startsWith("/app/play");
  const published = scenarios.filter((s) => s.status === "published");
  const pending = runs.filter(
    (r) => r.status === "completed" && r.review === "pending",
  ).length;
  const counts: Record<string, number | undefined> = {
    "/app/library": staff ? scenarios.length : published.length,
    "/app/agents": agents.length,
    "/app/knowledge": knowledge.length,
    "/app/results":
      session.role === "learner"
        ? runs.filter(
            (r) => r.status === "completed" && r.learner === session.name,
          ).length
        : session.role === "researcher"
          ? runs.filter((r) => r.status === "completed" && !isTestRun(r)).length
          : undefined,
  };
  const current = [
    ...items,
    { href: "/app/users", key: "Users & roles" },
    { href: "/app/settings", key: "settings" },
  ]
    .filter((n) =>
      n.href === "/app" ? path === "/app" : path.startsWith(n.href),
    )
    .pop();
  const crumb = path.startsWith("/app/builder")
    ? t("builder")
    : path.startsWith("/app/play")
      ? t("Simulation")
      : current
        ? t(current.key)
        : "";
  const initials = session.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

  return (
    <div className="flex h-dvh overflow-hidden bg-bg text-ink">
      <SupabaseSync />
      {/* Mobile: the sidebar is a drawer behind the menu button. */}
      <div
        onClick={() => setMenuOpen(false)}
        className={cn(
          "fixed inset-0 z-40 bg-black/40 transition-opacity",
          !focus && "lg:hidden",
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        aria-hidden
      />
      <aside
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setMenuOpen(false);
        }}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[272px] max-w-[85vw] flex-col border-r border-line bg-rail shadow-xl transition-transform duration-200",
          !focus &&
            "lg:static lg:z-auto lg:w-[244px] lg:max-w-none lg:translate-x-0 lg:shadow-none",
          menuOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <button
          onClick={() => setMenuOpen(false)}
          aria-label={t("Close menu")}
          className={cn(
            "absolute top-3.5 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-rail-2 hover:text-ink",
            !focus && "lg:hidden",
          )}
        >
          <X size={17} />
        </button>
        <Link
          href="/app"
          className={cn(
            "m-2 mr-11 flex items-center gap-2.5 rounded-lg px-2.5 py-2 hover:bg-rail-2",
            !focus && "lg:mr-2",
          )}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-[12px] font-bold text-white">
            4S
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-[14px] font-semibold">4SiM</span>
            <span className="flex items-center gap-1.5 truncate text-[11.5px] text-muted">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ background: meta.color }}
              />
              {t(meta.view)}
            </span>
          </span>
          <ChevronsUpDown
            size={14}
            className={cn("hidden text-muted", !focus && "lg:block")}
          />
        </Link>

        <nav className="mt-2 space-y-0.5 px-2">
          {items.map((n) => {
            const active =
              n.href === "/app" ? path === "/app" : path.startsWith(n.href);
            const Icon = n.icon;
            const count = counts[n.href];
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13.5px] transition-colors",
                  active
                    ? "bg-surface font-medium text-ink shadow-sm ring-1 ring-line"
                    : "text-rail-ink hover:bg-rail-2 hover:text-ink",
                )}
              >
                <Icon
                  size={16}
                  strokeWidth={1.8}
                  className={active ? "text-brand" : "text-muted"}
                />
                <span className="flex-1">{t(n.key)}</span>
                {n.href === "/app/results" && pending > 0 && staff ? (
                  <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10.5px] font-semibold text-white">
                    {pending}
                  </span>
                ) : count !== undefined ? (
                  <span className="font-mono text-[11px] text-muted">
                    {count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {staff && (
          <div className="mt-5 px-2">
            <div className="px-2.5 pb-1.5 text-[11.5px] font-medium text-muted">
              {t("Create")}
            </div>
            <Link
              href="/app/library?new=1"
              className="flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13.5px] text-rail-ink hover:bg-rail-2 hover:text-ink"
            >
              <Sparkles size={16} strokeWidth={1.8} className="text-ai" />
              {t("newSimulation")}
            </Link>
          </div>
        )}

        <div className="mt-5 min-h-0 flex-1 overflow-y-auto px-2">
          <div className="px-2.5 pb-1.5 text-[11.5px] font-medium text-muted">
            {t("Published simulations")}
          </div>
          {published.slice(0, 5).map((s) => (
            <Link
              key={s.id}
              href={staff ? `/app/builder/${s.id}` : `/app/play/${s.id}`}
              className="flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] text-rail-ink hover:bg-rail-2 hover:text-ink"
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ background: CATEGORY_DOT[s.category] }}
              />
              <span className="truncate">{s.title}</span>
            </Link>
          ))}
          {published.length === 0 && (
            <p className="px-2.5 text-[12px] text-muted">
              {t("Nothing published yet.")}
            </p>
          )}
        </div>

        {staff && (
          <div className="m-2 rounded-lg border border-line bg-surface p-3">
            <div className="flex items-center justify-between text-[12.5px] font-medium">
              {t("Simulations published")}
              <span className="font-mono text-[11.5px] text-brand">
                {scenarios.length
                  ? Math.round((published.length / scenarios.length) * 100)
                  : 0}
                %
              </span>
            </div>
            <Progress
              value={
                scenarios.length
                  ? (published.length / scenarios.length) * 100
                  : 0
              }
              className="mt-2"
            />
            <div className="mt-2 space-y-1 text-[11.5px] text-muted">
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    ai?.configured ? "bg-emerald-500" : "bg-amber-500",
                  )}
                />
                {ai === null
                  ? t("Checking AI…")
                  : ai.configured
                    ? t("AI characters live")
                    : t("AI offline · scripted mode")}
              </div>
              <SyncLabel />
            </div>
          </div>
        )}
        <div className="px-2 pb-2">
          <Link
            href="/app/settings"
            className={cn(
              "flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13.5px] hover:bg-rail-2 hover:text-ink",
              path.startsWith("/app/settings")
                ? "bg-surface font-medium text-ink ring-1 ring-line"
                : "text-rail-ink",
            )}
          >
            <Settings size={16} strokeWidth={1.8} className="text-muted" />
            {t("settings")}
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-bg px-3 sm:gap-3 sm:px-5">
          <button
            onClick={() => setMenuOpen(true)}
            aria-label={t("Open menu")}
            className={cn(
              "-ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle hover:text-ink",
              !focus && "lg:hidden",
            )}
          >
            <Menu size={18} />
          </button>
          <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <span className="hidden text-muted sm:inline">4SiM</span>
            <ChevronRight size={13} className="hidden text-muted sm:block" />
            <span className="truncate font-medium">{crumb}</span>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              router.push(`/app/library?q=${encodeURIComponent(q)}`);
            }}
            className="ml-4 hidden h-8 w-[300px] items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-[13px] md:flex"
          >
            <Search size={14} className="text-muted" />
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("Search simulations…")}
              className="min-w-0 flex-1 bg-transparent placeholder:text-muted focus:outline-none"
            />
            <kbd className="rounded border border-line bg-subtle px-1.5 font-mono text-[10.5px] text-muted">
              Ctrl K
            </kbd>
          </form>

          <div className="ml-auto flex items-center gap-1.5">
            <label className="flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2 text-[12.5px] text-ink-2">
              <Globe size={14} className="hidden text-muted sm:block" />
              <span className="sr-only">{t("Language")}</span>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as typeof lang)}
                className="bg-transparent pr-0.5 focus:outline-none"
              >
                {LANGS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native}
                  </option>
                ))}
              </select>
            </label>
            <button
              onClick={toggle}
              aria-label={
                theme === "dark"
                  ? t("Switch to light theme")
                  : t("Switch to dark theme")
              }
              title={theme === "dark" ? t("Light theme") : t("Dark theme")}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-2 hover:text-ink"
            >
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <div className="ml-0.5 flex items-center gap-1.5 border-l border-line pl-2 sm:ml-1.5 sm:gap-2.5 sm:pl-3">
              <span
                className="relative hidden h-8 w-8 items-center sm:flex justify-center rounded-full text-[11.5px] font-semibold text-white"
                style={{ background: meta.solid }}
              >
                {initials}
                <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-bg" />
              </span>
              <span className="hidden leading-tight lg:block">
                <span className="block text-[13px] font-medium">
                  {session.name}
                </span>
                <span
                  className="block text-[11px] font-medium"
                  style={{ color: meta.color }}
                >
                  {t(meta.label)}
                </span>
              </span>
              <button
                onClick={() => doSignOut()}
                aria-label={t("signOut")}
                title={t("signOut")}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-subtle hover:text-ink"
              >
                <LogOut size={15} />
              </button>
            </div>
          </div>
        </header>
        <main
          className={cn(
            "min-h-0 flex-1",
            fullBleed ? "overflow-hidden" : "page-glow overflow-y-auto",
          )}
        >
          {!allowed ? (
            <div className="mx-auto flex max-w-md flex-col items-center px-8 py-24 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-subtle text-muted">
                <Lock size={20} />
              </span>
              <h1 className="mt-4 text-[18px] font-semibold">
                {t("Not available for the {role} role", {
                  role: t(meta.label).toLowerCase(),
                })}
              </h1>
              <p className="mt-1 text-[13.5px] text-muted">
                {t(
                  "This part of 4SiM belongs to another role. Your own workspace is one click away.",
                )}
              </p>
              <Link href="/app" className="mt-5">
                <Button variant="primary">{t("Back to my workspace")}</Button>
              </Link>
            </div>
          ) : fullBleed ? (
            children
          ) : (
            <div className="mx-auto max-w-[1240px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8 2xl:max-w-[1480px] min-[2200px]:max-w-[1760px]">
              {children}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

const SYNC_LABEL = {
  checking: { dot: "bg-zinc-400", text: "Connecting to Supabase…" },
  synced: { dot: "bg-emerald-500", text: "Synced with Supabase" },
  local: { dot: "bg-zinc-400", text: "Saved in this browser only" },
  error: { dot: "bg-amber-500", text: "Not saved yet · retrying" },
} as const;

function SyncLabel() {
  const t = useT();
  const s = SYNC_LABEL[useSyncStatus()];
  return (
    <div className="flex items-center gap-1.5">
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
      {t(s.text)}
    </div>
  );
}
