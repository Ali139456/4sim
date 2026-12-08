"use client";

// Factories (virtual factory F9, spec §7.1): the list of factories with create from template,
// duplicate, delete (blocked while a published scenario uses it), publish version, export and import.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AlertTriangle, Boxes, CheckCircle2, Copy, Download, Factory as FactoryIcon, LayoutGrid, Lock, Pencil, Plus, Rocket, Ruler, Trash2, Upload } from "lucide-react";
import { Button, Empty, Input } from "@/components/ui";
import { FactoryThumb } from "@/components/factory/FactoryThumb";
import { Modal } from "@/components/Modal";
import { useT } from "@/lib/i18n";
import { useHydrated, useStore } from "@/lib/store";
import { TEMPLATES, factoryFile, templateFactory, unwrapFactoryFile, type TemplateId } from "@/lib/factory/editor";
import { isReady, readyChecks } from "@/lib/factory/ready";
import { validateFactory } from "@/lib/factory/schema";
import { hasUnpublishedChanges, latestVersion, scenariosUsing } from "@/lib/factory/versions";
import type { Factory } from "@/lib/factory/types";

function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function FactoriesPage() {
  const t = useT();
  const router = useRouter();
  const hydrated = useHydrated();
  const factories = useStore((s) => s.factories);
  const versions = useStore((s) => s.factoryVersions);
  const scenarios = useStore((s) => s.scenarios);
  const agents = useStore((s) => s.agents);
  const createFactory = useStore((s) => s.createFactory);
  const duplicateFactory = useStore((s) => s.duplicateFactory);
  const deleteFactory = useStore((s) => s.deleteFactory);
  const publishFactory = useStore((s) => s.publishFactory);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [template, setTemplate] = useState<TemplateId>("printing");
  const [msg, setMsg] = useState<{ text: string; tone: "ok" | "warn" } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Factory | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function create() {
    const f = createFactory(templateFactory(template, name || t(TEMPLATES.find((x) => x.id === template)!.name)));
    setCreating(false);
    setName("");
    router.push(`/app/factories/${f.id}`);
  }

  async function importFile(file: File) {
    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      return setMsg({ text: t("That file isn't valid JSON."), tone: "warn" });
    }
    const v = validateFactory(unwrapFactoryFile(data));
    if (!v.ok) return setMsg({ text: t("This file isn't a factory: {error}", { error: v.errors[0] }), tone: "warn" });
    const clash = factories.some((f) => f.id === v.factory.id);
    const rest: Partial<Factory> = Object.fromEntries(
      Object.entries(v.factory).filter(([k]) => !["id", "version", "createdAt", "updatedAt", "demoRev"].includes(k)),
    );
    const f = createFactory({ ...rest, ...(clash ? { name: t("{name} (copy)", { name: v.factory.name }) } : { id: v.factory.id }) });
    setMsg({ text: clash ? t("Imported as a copy: a factory with that id already exists.") : t("Factory imported as a draft."), tone: "ok" });
    router.push(`/app/factories/${f.id}`);
  }

  if (!hydrated) return <p className="p-6 text-muted">{t("Loading…")}</p>;

  const published = factories.filter((f) => latestVersion(versions, f.id) > 0).length;
  const inUse = scenarios.filter((s) => s.factory?.enabled && factories.some((f) => f.id === s.factory?.factoryId)).length;
  const hazardsTotal = factories.reduce((n, f) => n + f.hotspots.filter((h) => h.kind === "hazard").length, 0);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label={t("Factory file to import")}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void importFile(file);
          e.target.value = "";
        }}
      />
      <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-6 sm:p-8 dark:from-indigo-950/50 dark:via-zinc-900 dark:to-sky-950/30">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(circle_at_1px_1px,rgb(99_102_241/0.18)_1px,transparent_0)] [background-size:22px_22px] [mask-image:linear-gradient(to_left,black,transparent_70%)]"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[12.5px] font-medium text-brand shadow-sm ring-1 ring-brand/15 dark:bg-zinc-900/70">
              <FactoryIcon size={14} /> {t("Virtual factory")}
            </span>
            <h1 className="mt-3 text-[28px] font-semibold tracking-tight text-ink sm:text-[32px]">{t("Factories")}</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
              {t("Virtual factories that scenarios walk through. Edits stay a draft until you publish a version; scenarios keep the version they pinned.")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="h-11 bg-white/80 backdrop-blur dark:bg-zinc-900/70" onClick={() => fileRef.current?.click()}>
              <Upload size={15} /> {t("Import factory")}
            </Button>
            <Button variant="primary" className="h-11 shadow-md shadow-brand/25" onClick={() => setCreating(true)} data-new-factory>
              <Plus size={15} /> {t("New factory")}
            </Button>
          </div>
        </div>
        <dl className="relative mt-6 grid max-w-xl grid-cols-3 gap-3">
          {[
            { label: t("Factories"), value: factories.length },
            { label: t("Published"), value: published },
            { label: t("Used in simulations"), value: inUse },
          ].map((x) => (
            <div key={x.label} className="rounded-2xl bg-white/80 px-4 py-3 shadow-sm ring-1 ring-line backdrop-blur dark:bg-zinc-900/60">
              <dt className="text-[12.5px] text-muted">{x.label}</dt>
              <dd className="text-[22px] font-semibold tabular-nums text-ink">{x.value}</dd>
            </div>
          ))}
        </dl>
        <span className="sr-only">{t.n(hazardsTotal, "{n} hazard", "{n} hazards")}</span>
      </section>

      {msg && (
        <p role="status" className={`mt-4 rounded-xl px-4 py-2.5 text-[13.5px] ${msg.tone === "ok" ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"}`}>
          {msg.text}
        </p>
      )}

      {!factories.length ? (
        <div className="mt-8">
          <Empty icon={<FactoryIcon size={22} />} title={t("No factories yet")} text={t("Start from a template: a machine room or a printing hall.")} />
        </div>
      ) : (
        <ul className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3" data-factory-list>
          {factories.map((f) => {
            const latest = latestVersion(versions, f.id);
            const draft = hasUnpublishedChanges(f, versions);
            const usedBy = scenarios.filter((s) => s.factory?.factoryId === f.id || s.live?.factory?.factoryId === f.id);
            const blocked = scenariosUsing(f.id, scenarios);
            const checks = readyChecks(f, { agentIds: agents.map((a) => a.id) });
            const ready = isReady(checks);
            const problems = checks.filter((c) => c.level === "error").reduce((n, c) => n + c.problems.length, 0);
            const hazards = f.hotspots.filter((h) => h.kind === "hazard").length;
            const state = !latest ? "none" : draft ? "draft" : "live";
            return (
              <li key={f.id} data-factory-row={f.id} className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5">
                <Link href={`/app/factories/${f.id}`} className="relative block h-48 overflow-hidden bg-gradient-to-br from-slate-50 via-indigo-50/60 to-sky-50 dark:from-zinc-900 dark:via-indigo-950/40 dark:to-zinc-900" tabIndex={-1} aria-hidden>
                  <div className="absolute inset-0 opacity-70 [background-image:radial-gradient(circle_at_1px_1px,rgb(99_102_241/0.15)_1px,transparent_0)] [background-size:18px_18px]" />
                  <FactoryThumb factory={f} className="relative mx-auto h-full w-full p-3 transition duration-300 group-hover:scale-[1.04]" />
                </Link>
                <div className="pointer-events-none relative -mt-48 flex h-48 items-start justify-between p-3">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[12.5px] font-medium shadow-sm ring-1 ring-line backdrop-blur dark:bg-zinc-900/80"
                    data-version-state={state}
                  >
                    <span className={`h-2 w-2 rounded-full ${state === "live" ? "bg-emerald-500" : state === "draft" ? "bg-amber-500" : "bg-slate-400"}`} />
                    {state === "none" ? t("Not published") : t("Version {n}", { n: latest })}
                    {state === "draft" && <span className="text-amber-700 dark:text-amber-400">· {t("draft changes")}</span>}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] font-medium shadow-sm ring-1 backdrop-blur ${
                      ready ? "bg-emerald-50/90 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800" : "bg-amber-50/90 text-amber-800 ring-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-800"
                    }`}
                  >
                    {ready ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                    {ready ? t("Ready") : t.n(problems, "{n} problem", "{n} problems")}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-4 p-5">
                  <div>
                    <h2 className="truncate text-[17px] font-semibold tracking-tight text-ink">{f.name}</h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
                      <Ruler size={13} aria-hidden /> {t("{w} × {h} m", { w: f.grid.w, h: f.grid.h })}
                    </p>
                  </div>
                  <dl className="grid grid-cols-3 gap-2">
                    {[
                      { key: "zones", icon: <LayoutGrid size={14} />, value: f.zones.length, short: t("Zones"), label: t.n(f.zones.length, "{n} zone", "{n} zones"), tone: "text-indigo-500" },
                      { key: "assets", icon: <Boxes size={14} />, value: f.assets.length, short: t("Assets"), label: t.n(f.assets.length, "{n} asset", "{n} assets"), tone: "text-sky-500" },
                      { key: "hazards", icon: <AlertTriangle size={14} />, value: hazards, short: t("Hazards"), label: t.n(hazards, "{n} hazard", "{n} hazards"), tone: "text-amber-500" },
                    ].map((x) => (
                      <div key={x.key} className="rounded-2xl bg-subtle px-3 py-2.5" data-stat={x.key}>
                        <dt className={`flex items-center gap-1 ${x.tone}`} aria-hidden>
                          {x.icon}
                          <span className="text-[18px] font-semibold tabular-nums text-ink">{x.value}</span>
                        </dt>
                        <dd className="mt-0.5 truncate text-[12px] text-muted">
                          <span aria-hidden>{x.short}</span>
                          <span className="sr-only">{x.label}</span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <div className="min-h-[52px]">
                    <p className="text-[12px] font-medium tracking-wide text-muted uppercase">{t("Used in")}</p>
                    {usedBy.length ? (
                      <ul className="mt-1.5 flex flex-wrap gap-1.5">
                        {usedBy.map((s) => (
                          <li key={s.id}>
                            <Link
                              href={`/app/builder/${s.id}`}
                              title={s.title}
                              className="inline-flex max-w-[240px] items-center gap-1 truncate rounded-full border border-line bg-surface px-2.5 py-1 text-[12.5px] text-ink-2 hover:border-brand/50 hover:text-brand"
                            >
                              <span className="truncate">{s.title}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1.5 text-[13px] text-muted">{t("Not used by any scenario yet.")}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-line bg-subtle/40 px-4 py-3">
                  <Link
                    href={`/app/factories/${f.id}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-[13.5px] font-medium text-white shadow-sm shadow-brand/30 hover:opacity-90"
                    data-edit={f.id}
                  >
                    <Pencil size={14} /> {t("Edit")}
                  </Link>
                  {draft ? (
                    <Button
                      className="h-10 rounded-xl"
                      title={!ready ? t("Fix the problems in the Ready checks first.") : undefined}
                      onClick={() => {
                        if (!ready) return setMsg({ text: t("{name}: fix the problems in the Ready checks first.", { name: f.name }), tone: "warn" });
                        const v = publishFactory(f.id);
                        setMsg({ text: t("{name}: version {n} published.", { name: f.name, n: v }), tone: "ok" });
                      }}
                    >
                      <Rocket size={14} /> {t("Publish version")}
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap px-1 text-[12.5px] text-muted">
                      <CheckCircle2 size={13} className="text-emerald-500" /> {t("Up to date")}
                    </span>
                  )}
                  <span className="ml-auto inline-flex items-center gap-0.5">
                    <IconBtn label={t("Duplicate {name}", { name: f.name })} title={t("Duplicate")} onClick={() => duplicateFactory(f.id)}>
                      <Copy size={15} />
                    </IconBtn>
                    <IconBtn label={t("Export {name}", { name: f.name })} title={t("Export")} onClick={() => download(`${f.id}.json`, factoryFile(f))}>
                      <Download size={15} />
                    </IconBtn>
                    <IconBtn
                      label={t("Delete {name}", { name: f.name })}
                      title={blocked.length ? t("Can't be deleted while a published scenario uses it.") : t("Delete")}
                      disabled={blocked.length > 0}
                      danger
                      onClick={() => setConfirmDelete(f)}
                    >
                      {blocked.length ? <Lock size={15} /> : <Trash2 size={15} />}
                    </IconBtn>
                  </span>
                </div>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="flex h-full min-h-[320px] w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-line p-6 text-center text-muted transition hover:border-brand/50 hover:bg-brand-soft/30 hover:text-brand"
            >
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand">
                <Plus size={22} />
              </span>
              <span className="text-[15px] font-medium text-ink">{t("New factory")}</span>
              <span className="max-w-[240px] text-[13px]">{t("Start from a template: a machine room or a printing hall.")}</span>
            </button>
          </li>
        </ul>
      )}

      <Modal
        open={creating}
        title={t("New factory")}
        onClose={() => setCreating(false)}
        footer={
          <>
            <Button className="h-11" onClick={() => setCreating(false)}>
              {t("Cancel")}
            </Button>
            <Button variant="primary" className="h-11" onClick={create} data-create-factory>
              {t("Create")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block text-[13px] font-medium text-ink-2">
            {t("Name")}
            <Input className="mt-1 h-11" value={name} onChange={(e) => setName(e.target.value)} placeholder={t(TEMPLATES.find((x) => x.id === template)!.name)} />
          </label>
          <fieldset>
            <legend className="text-[13px] font-medium text-ink-2">{t("Start from")}</legend>
            <div className="mt-1 space-y-2">
              {TEMPLATES.map((tp) => (
                <label key={tp.id} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-line p-3 has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
                  <input type="radio" name="template" className="mt-1 h-4 w-4" checked={template === tp.id} onChange={() => setTemplate(tp.id)} />
                  <span>
                    <span className="block text-[14px] font-medium text-ink">{t(tp.name)}</span>
                    <span className="block text-[13px] text-muted">{t(tp.description)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </Modal>

      <Modal
        open={!!confirmDelete}
        title={t("Delete this factory?")}
        onClose={() => setConfirmDelete(null)}
        footer={
          <>
            <Button className="h-11" onClick={() => setConfirmDelete(null)}>
              {t("Cancel")}
            </Button>
            <Button
              variant="danger"
              className="h-11"
              onClick={() => {
                if (confirmDelete && !deleteFactory(confirmDelete.id)) setMsg({ text: t("Can't be deleted while a published scenario uses it."), tone: "warn" });
                setConfirmDelete(null);
              }}
            >
              {t("Delete")}
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-ink">
          {t("{name} and its published versions will be removed from this browser. This can't be undone.", { name: confirmDelete?.name ?? "" })}
        </p>
      </Modal>
    </div>
  );
}

/** A quiet square icon button for the card footer. */
function IconBtn({
  label,
  title,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  title: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`grid h-10 w-10 place-items-center rounded-xl text-ink-2 transition hover:bg-surface hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:shadow-none ${
        danger ? "hover:text-danger" : "hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
