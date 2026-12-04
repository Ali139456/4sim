"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  Boxes,
  Globe,
  LayoutDashboard,
  LibraryBig,
  LogOut,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";
import { LANGS, useT } from "@/lib/i18n";
import { aiStatus } from "@/lib/ai/client";
import { SupabaseSync } from "@/lib/supabase/sync";
import { supabase, supabaseEnabled } from "@/lib/supabase/client";
import type { Role } from "@/lib/types";
import { cn } from "./ui";

const NAV: { href: string; key: string; icon: typeof LayoutDashboard; roles: Role[]; tint: string }[] = [
  { href: "/app", key: "home", icon: LayoutDashboard, roles: ["learner", "educator", "researcher", "admin"], tint: "bg-teal-600" },
  { href: "/app/library", key: "library", icon: LibraryBig, roles: ["learner", "educator", "researcher", "admin"], tint: "bg-blue-600" },
  { href: "/app/agents", key: "agents", icon: Users, roles: ["educator", "admin"], tint: "bg-violet-600" },
  { href: "/app/knowledge", key: "knowledge", icon: BookOpen, roles: ["educator", "admin"], tint: "bg-orange-500" },
  { href: "/app/results", key: "results", icon: BarChart3, roles: ["learner", "educator", "researcher", "admin"], tint: "bg-emerald-600" },
  { href: "/app/settings", key: "settings", icon: Settings, roles: ["learner", "educator", "researcher", "admin"], tint: "bg-slate-600" },
];

const ROLE_LABEL: Record<Role, string> = {
  learner: "Learner",
  educator: "Educator",
  researcher: "Researcher",
  admin: "Admin",
};

export function AppShell({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const session = useStore((s) => s.session);
  const signOut = useStore((s) => s.signOut);
  const lang = useStore((s) => s.lang);
  const setLang = useStore((s) => s.setLang);
  const t = useT();
  const path = usePathname();
  const router = useRouter();
  const [ai, setAi] = useState<{ configured: boolean; model: string } | null>(null);

  useEffect(() => {
    if (hydrated && !session) router.replace("/");
  }, [hydrated, session, router]);

  useEffect(() => {
    aiStatus().then(setAi);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  if (!hydrated || !session) {
    return <div className="flex h-dvh items-center justify-center text-sm text-muted">Loading…</div>;
  }

  const items = NAV.filter((n) => n.roles.includes(session.role));
  const fullBleed = path.startsWith("/app/builder") || path.startsWith("/app/play");

  return (
    <div className="flex h-dvh overflow-hidden">
      <SupabaseSync />
      <aside className="relative flex w-[240px] shrink-0 flex-col bg-rail text-rail-ink">
        <Link href="/app" className="relative flex items-center gap-2.5 px-5 pt-5 pb-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-[13px] font-bold text-white">4S</span>
          <span className="leading-tight">
            <span className="block text-[15px] font-semibold text-white">4SiM</span>
            <span className="block text-[11px] text-rail-ink/60">Simulation training</span>
          </span>
        </Link>
        <nav className="relative flex-1 space-y-1 px-3">
          {items.map((n) => {
            const active = n.href === "/app" ? path === "/app" : path.startsWith(n.href);
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-xl px-2 text-[13.5px] transition-all",
                  active ? "bg-rail-2 font-medium text-white" : "hover:bg-rail-2/60 hover:text-white",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-lg text-white transition-opacity",
                    n.tint,
                    active ? "opacity-100" : "opacity-75",
                  )}
                >
                  <Icon size={15} strokeWidth={2} />
                </span>
                {t(n.key)}
              </Link>
            );
          })}
          {(session.role === "educator" || session.role === "admin") && (
            <div className="pt-5">
              <div className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-rail-ink/50">Create</div>
              <Link
                href="/app/library?new=1"
                className="flex h-10 items-center gap-3 rounded-xl px-2 text-[13.5px] hover:bg-rail-2/60 hover:text-white"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 text-white">
                  <Sparkles size={15} strokeWidth={2} />
                </span>
                {t("newSimulation")}
              </Link>
            </div>
          )}
        </nav>
        <div className="m-3 rounded-xl bg-rail-2 p-3">
          <div className="flex items-center gap-2 text-[12px]">
            <span className={cn("h-2 w-2 rounded-full", ai?.configured ? "bg-[#34d399]" : "bg-[#fbbf24]")} />
            {ai === null ? "Checking AI…" : ai.configured ? "AI characters live" : "AI offline · scripted mode"}
          </div>
          <div className="mt-1 flex items-center gap-2 text-[12px] text-rail-ink/60">
            <Boxes size={13} />
            {supabaseEnabled ? "Synced with Supabase" : "Saved in this browser"}
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col bg-bg">
        <header className="flex h-14 shrink-0 items-center justify-end gap-3 border-b border-line bg-surface px-5">
          <label className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 text-[13px] text-ink-2">
            <Globe size={15} className="text-brand" />
            <span className="sr-only">Language</span>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as typeof lang)}
              className="h-8 bg-transparent pr-1 focus:outline-none"
            >
              {LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-center gap-2.5 pl-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-[12px] font-semibold text-white">
              {session.name
                .split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("")}
            </span>
            <span className="hidden leading-tight sm:block">
              <span className="block text-[13px] font-medium">{session.name}</span>
              <span className="block text-[11px] text-muted">{ROLE_LABEL[session.role]}</span>
            </span>
          </div>
          <button
            onClick={async () => {
              if (supabaseEnabled) await supabase()?.auth.signOut();
              signOut();
              router.replace("/");
            }}
            className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] text-ink-2 hover:bg-subtle"
          >
            <LogOut size={15} />
            {t("signOut")}
          </button>
        </header>
        <main className={cn("min-h-0 flex-1", fullBleed ? "overflow-hidden" : "overflow-y-auto")}>
          {fullBleed ? children : <div className="mx-auto max-w-[1240px] px-8 py-8">{children}</div>}
        </main>
      </div>
    </div>
  );
}
