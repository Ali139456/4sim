"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FlaskConical, GraduationCap, PenTool, ShieldCheck } from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";
import { supabase, supabaseEnabled } from "@/lib/supabase/client";
import type { Role } from "@/lib/types";
import { Button, Field, IconTile, Input, cn } from "@/components/ui";
import { Cover } from "@/components/Cover";

const ROLES: { role: Role; name: string; email: string; title: string; text: string; icon: typeof PenTool; tone: string }[] = [
  { role: "educator", name: "Sanna Mäkinen", email: "educator@4sim.demo", title: "Educator", text: "Build simulations, cast characters, review results.", icon: PenTool, tone: "teal" },
  { role: "learner", name: "Elias Nieminen", email: "learner@4sim.demo", title: "Learner", text: "Play simulations and get a debrief.", icon: GraduationCap, tone: "blue" },
  { role: "researcher", name: "Dr. Maria Kostas", email: "researcher@4sim.demo", title: "Researcher", text: "See anonymised results and export data.", icon: FlaskConical, tone: "violet" },
  { role: "admin", name: "Platform Admin", email: "admin@4sim.demo", title: "Admin", text: "Everything, plus settings and demo reset.", icon: ShieldCheck, tone: "amber" },
];

export default function LoginPage() {
  const hydrated = useHydrated();
  const session = useStore((s) => s.session);
  const signIn = useStore((s) => s.signIn);
  const router = useRouter();
  const [role, setRole] = useState<Role>("educator");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && session) router.replace("/app");
  }, [hydrated, session, router]);

  function demoSignIn() {
    const r = ROLES.find((x) => x.role === role)!;
    signIn({ name: r.name, email: r.email, role: r.role });
    router.replace("/app");
  }

  async function emailSignIn(e: React.FormEvent) {
    e.preventDefault();
    const db = supabase();
    if (!db) return;
    setBusy(true);
    setError(null);
    try {
      const res =
        mode === "signin"
          ? await db.auth.signInWithPassword({ email, password })
          : await db.auth.signUp({ email, password, options: { data: { role, full_name: email.split("@")[0] } } });
      if (res.error) throw res.error;
      const user = res.data.user;
      if (!user) throw new Error("Check your email to confirm the account, then sign in.");
      const { data: profile } = await db.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle();
      signIn({
        name: profile?.full_name ?? email.split("@")[0],
        email,
        role: (profile?.role as Role) ?? role,
      });
      router.replace("/app");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-rail lg:block">
        <Cover art="hero" w={1800} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-br from-teal-500/20 via-transparent to-violet-600/30" />
        <div className="absolute inset-x-0 bottom-0 h-[65%] bg-gradient-to-t from-[#0a1022] via-[#0a1022]/70 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0a1022]/60 to-transparent" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-teal-500/30 blur-3xl" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 via-cyan-500 to-violet-600 text-sm font-bold shadow-lg shadow-cyan-500/40">4S</span>
            <span className="text-lg font-semibold">4SiM</span>
          </div>
          <div className="max-w-md">
            <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-[12px] font-medium uppercase tracking-wider text-teal-200 ring-1 ring-white/20 backdrop-blur">Erasmus+ · KA220-HED</p>
            <h1 className="mt-3 text-[38px] font-semibold leading-[1.1] tracking-tight">
              Practise the hard calls on the factory floor{" "}
              <span className="bg-gradient-to-r from-teal-300 via-cyan-300 to-fuchsia-300 bg-clip-text text-transparent">before they happen.</span>
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-white/70">
              Multi-character AI simulations for manufacturing leadership, safety and quality. Every character
              speaks for themselves. The rules decide the score.
            </p>
            <div className="mt-8 flex flex-wrap gap-2 text-[13px]">
              {["5 languages", "Rule-based scoring", "Trainer approved"].map((x) => (
                <span key={x} className="rounded-full bg-white/10 px-3 py-1.5 text-white/90 ring-1 ring-white/20 backdrop-blur">
                  {x}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="app-canvas flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[440px]">
          <h2 className="text-[30px] font-semibold tracking-tight">Welcome to <span className="bg-gradient-to-r from-teal-600 via-cyan-600 to-violet-600 bg-clip-text text-transparent">4SiM</span></h2>
          <p className="mt-1 text-sm text-muted">Choose how you use 4SiM today.</p>

          <div className="mt-6 grid grid-cols-2 gap-2.5">
            {ROLES.map((r) => {
              const Icon = r.icon;
              return (
                <button
                  key={r.role}
                  onClick={() => setRole(r.role)}
                  className={cn(
                    "rounded-xl border p-3.5 text-left transition-all",
                    role === r.role
                      ? "border-transparent bg-gradient-to-br from-teal-50 to-violet-50 shadow-lg shadow-cyan-900/10 ring-2 ring-cyan-500"
                      : "border-line bg-surface hover:border-line-strong hover:shadow-md",
                  )}
                >
                  <IconTile tone={r.tone} size={34}>
                    <Icon size={16} />
                  </IconTile>
                  <div className="mt-2 text-sm font-medium">{r.title}</div>
                  <div className="mt-0.5 text-[12px] leading-snug text-muted">{r.text}</div>
                </button>
              );
            })}
          </div>

          {supabaseEnabled ? (
            <form onSubmit={emailSignIn} className="mt-6 space-y-3.5">
              <Field label="Email">
                <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@university.fi" />
              </Field>
              <Field label="Password">
                <Input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
              {error && <p className="text-[13px] text-danger">{error}</p>}
              <Button variant="primary" size="lg" className="w-full" disabled={busy}>
                {mode === "signin" ? "Sign in" : `Create ${role} account`} <ArrowRight size={16} />
              </Button>
              <div className="flex items-center justify-between text-[13px]">
                <button type="button" className="text-brand hover:underline" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
                  {mode === "signin" ? "New here? Create an account" : "Have an account? Sign in"}
                </button>
                <button type="button" className="text-muted hover:text-ink" onClick={demoSignIn}>
                  Continue as demo
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-6 space-y-3">
              <Button variant="primary" size="lg" className="w-full" onClick={demoSignIn}>
                Continue as {ROLES.find((r) => r.role === role)?.title} <ArrowRight size={16} />
              </Button>
              <p className="text-center text-[12px] text-muted">
                Demo mode: data is saved in this browser. Add Supabase keys to enable email accounts.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
