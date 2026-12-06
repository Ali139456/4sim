"use client";

import { signInOverride } from "@/lib/users";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, FlaskConical, GraduationCap, Moon, PenTool, ShieldCheck, Sun } from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";
import { supabase, supabaseEnabled } from "@/lib/supabase/client";
import { useTheme } from "@/lib/theme";
import type { Role } from "@/lib/types";
import { Button, Field, IconTile, Input, PasswordInput, cn } from "@/components/ui";
import { Cover } from "@/components/Cover";

/** Built-in demo accounts. They sign in locally and never touch Supabase. */
const DEMO_PASSWORD = "4sim-demo";
const DEMO: { role: Role; name: string; email: string; title: string; text: string; icon: typeof PenTool; tone: string }[] = [
  { role: "educator", name: "Sanna Mäkinen", email: "educator@4sim.demo", title: "Educator", text: "Build, cast, review", icon: PenTool, tone: "blue" },
  { role: "learner", name: "Elias Nieminen", email: "learner@4sim.demo", title: "Learner", text: "Play and get a debrief", icon: GraduationCap, tone: "emerald" },
  { role: "researcher", name: "Dr. Maria Kostas", email: "researcher@4sim.demo", title: "Researcher", text: "Anonymised results, export", icon: FlaskConical, tone: "violet" },
  { role: "admin", name: "Platform Admin", email: "admin@4sim.demo", title: "Admin", text: "Everything plus settings", icon: ShieldCheck, tone: "amber" },
];

// Set NEXT_PUBLIC_DEMO_MODE=off in production to remove the shared demo logins.
const DEMO_ON = process.env.NEXT_PUBLIC_DEMO_MODE !== "off";

export default function LoginPage() {
  const hydrated = useHydrated();
  const session = useStore((s) => s.session);
  const signIn = useStore((s) => s.signIn);
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (hydrated && session) router.replace("/app");
  }, [hydrated, session, router]);

  function fill(r: (typeof DEMO)[number]) {
    setEmail(r.email);
    setPassword(DEMO_PASSWORD);
    setMode("signin");
    setError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const demo = DEMO.find((d) => d.email === email.trim().toLowerCase());
    if (demo && mode === "signin" && DEMO_ON) {
      if (password !== DEMO_PASSWORD) return setError("Wrong password for the demo account.");
      // The server checks the demo sign-in and sets a signed cookie for the API routes.
      const res = await fetch("/api/demo-login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: demo.email, password }),
      }).catch(() => null);
      if (!res?.ok) return setError(res?.status === 401 ? "Wrong password for the demo account." : "Couldn't sign in. Try again.");
      const o = signInOverride(useStore.getState().users, demo.email);
      if (o.blocked) return setError("This account has been deactivated. Ask your administrator.");
      signIn({ name: demo.name, email: demo.email, role: o.role ?? demo.role });
      router.replace("/app");
      return;
    }
    const db = supabase();
    if (!supabaseEnabled || !db) return setError("Use one of the demo accounts below.");
    setBusy(true);
    try {
      const res =
        mode === "signin"
          ? await db.auth.signInWithPassword({ email, password })
          : await db.auth.signUp({ email, password, options: { data: { full_name: email.split("@")[0] } } });
      if (res.error) throw res.error;
      const user = res.data.user;
      if (!user) throw new Error("Check your email to confirm the account, then sign in.");
      const { data: profile } = await db.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle();
      const o = signInOverride(useStore.getState().users, email);
      if (o.blocked) throw new Error("This account has been deactivated. Ask your administrator.");
      signIn({ name: profile?.full_name ?? o.name ?? email.split("@")[0], email, role: o.role ?? (profile?.role as Role) ?? "learner" });
      router.replace("/app");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh bg-bg text-ink lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden lg:block">
        <Cover art="hero" w={1800} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-[#0b0b0e]/55" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#5b5bf0] text-[13px] font-bold">4S</span>
            <span className="text-lg font-semibold">4SiM</span>
          </div>
          <div className="max-w-md">
            <p className="font-mono text-[12px] text-white/70">Erasmus+ · KA220-HED · University of Oulu</p>
            <h1 className="mt-3 text-[38px] font-semibold leading-[1.1] tracking-tight">
              Practise the hard calls on the factory floor <span className="text-[#a5a5ff]">before they happen.</span>
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-white/75">
              Multi-character AI simulations for manufacturing leadership, safety and quality. Every character speaks for themselves. The rules decide the score.
            </p>
            <div className="mt-8 flex flex-wrap gap-2 text-[12.5px]">
              {["5 languages", "Rule-based scoring", "Trainer approved"].map((x) => (
                <span key={x} className="rounded-md border border-white/20 bg-black/30 px-2.5 py-1 font-mono text-white/90">
                  {x}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="page-glow relative flex items-center justify-center px-5 py-12 sm:px-6">
        <button
          onClick={toggle}
          aria-label="Toggle theme"
          className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-2 hover:text-ink"
        >
          {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
        </button>
        <div className="w-full max-w-[440px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-[13px] font-bold text-white">4S</span>
            <span className="text-lg font-semibold">4SiM</span>
          </div>
          <h2 className="text-[26px] font-semibold tracking-tight">{mode === "signin" ? "Sign in to 4SiM" : "Create an account"}</h2>
          <p className="mt-1 text-[14px] text-muted">{DEMO_ON ? "Pick a demo account below, or use your own email." : "Use your university email."}</p>

          <form onSubmit={submit} className="mt-6 space-y-3.5">
            <Field label="Email">
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@university.fi" autoComplete="username" />
            </Field>
            <Field label="Password">
              <PasswordInput required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </Field>
            {mode === "signup" && (
              <p className="rounded-lg bg-subtle px-3 py-2 text-[12.5px] text-muted">New accounts start as learners. An admin gives educator, researcher or admin access.</p>
            )}
            {error && <p className="text-[13px] text-danger">{error}</p>}
            <Button variant="primary" size="lg" className="w-full" disabled={busy}>
              {mode === "signin" ? "Sign in" : "Create account"} <ArrowRight size={16} />
            </Button>
            {supabaseEnabled && (
              <button type="button" className="text-[13px] text-brand hover:underline" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
                {mode === "signin" ? "New here? Create an account" : "Have an account? Sign in"}
              </button>
            )}
          </form>

          {DEMO_ON && (
          <div className="mt-7 rounded-xl border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span className="text-[13px] font-medium">Demo accounts</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(DEMO_PASSWORD);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="flex items-center gap-1.5 rounded-md border border-line bg-subtle px-2 py-0.5 font-mono text-[11.5px] text-ink-2 hover:text-ink"
                title="Copy password"
              >
                password: {DEMO_PASSWORD}
                {copied ? <Check size={12} className="text-ok" /> : <Copy size={12} />}
              </button>
            </div>
            <div className="divide-y divide-line">
              {DEMO.map((d) => {
                const Icon = d.icon;
                const active = email === d.email;
                return (
                  <button
                    key={d.role}
                    type="button"
                    onClick={() => fill(d)}
                    className={cn("flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-subtle", active && "bg-brand-soft/60")}
                  >
                    <IconTile tone={d.tone} size={30}>
                      <Icon size={15} />
                    </IconTile>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-medium">
                        {d.title} <span className="font-normal text-muted">· {d.text}</span>
                      </span>
                      <span className="block font-mono text-[12px] text-muted">{d.email}</span>
                    </span>
                    {active ? <Check size={15} className="text-brand" /> : <ArrowRight size={14} className="text-muted" />}
                  </button>
                );
              })}
            </div>
          </div>
          )}
        </div>
      </section>
    </div>
  );
}
