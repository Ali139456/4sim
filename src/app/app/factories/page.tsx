"use client";

// Factories (virtual factory F9, spec §7.1): the list of factories with create from template,
// duplicate, delete (blocked while a published scenario uses it), publish version, export and import.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Copy, Download, Factory as FactoryIcon, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { Badge, Button, Card, Empty, Input, PageHeader } from "@/components/ui";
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

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <PageHeader
        title={t("Factories")}
        subtitle={t("Virtual factories that scenarios walk through. Edits stay a draft until you publish a version; scenarios keep the version they pinned.")}
        actions={
          <>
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
            <Button className="h-11" onClick={() => fileRef.current?.click()}>
              <Upload size={15} /> {t("Import factory")}
            </Button>
            <Button variant="primary" className="h-11" onClick={() => setCreating(true)} data-new-factory>
              <Plus size={15} /> {t("New factory")}
            </Button>
          </>
        }
      />
      {msg && (
        <p role="status" className={`mt-4 rounded-lg px-3 py-2 text-[13.5px] ${msg.tone === "ok" ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"}`}>
          {msg.text}
        </p>
      )}

      {!factories.length ? (
        <div className="mt-8">
          <Empty icon={<FactoryIcon size={22} />} title={t("No factories yet")} text={t("Start from a template: a machine room or a printing hall.")} />
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2" data-factory-list>
          {factories.map((f) => {
            const latest = latestVersion(versions, f.id);
            const draft = hasUnpublishedChanges(f, versions);
            const usedBy = scenarios.filter((s) => s.factory?.factoryId === f.id || s.live?.factory?.factoryId === f.id);
            const blocked = scenariosUsing(f.id, scenarios);
            const ready = isReady(readyChecks(f, { agentIds: agents.map((a) => a.id) }));
            return (
              <li key={f.id} data-factory-row={f.id}>
                <Card className="flex h-full flex-col gap-3 p-4">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-[16px] font-semibold text-ink">{f.name}</h2>
                      <p className="text-[13px] text-muted">
                        {t("{w} × {h} m", { w: f.grid.w, h: f.grid.h })} · {t.n(f.zones.length, "{n} zone", "{n} zones")} · {t.n(f.assets.length, "{n} asset", "{n} assets")} ·{" "}
                        {t.n(f.hotspots.filter((h) => h.kind === "hazard").length, "{n} hazard", "{n} hazards")}
                      </p>
                    </div>
                    {latest ? <Badge tone="ok">{t("Version {n}", { n: latest })}</Badge> : <Badge>{t("Not published")}</Badge>}
                  </div>
                  <p className="text-[13px] text-ink-2">
                    {draft && latest ? t("Draft changes since version {n}.", { n: latest }) + " " : ""}
                    {usedBy.length
                      ? t("Used by: {list}", { list: usedBy.map((s) => s.title).join(", ") })
                      : t("Not used by any scenario yet.")}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-2">
                    <Link href={`/app/factories/${f.id}`} className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-[13.5px] font-medium text-white hover:opacity-90" data-edit={f.id}>
                      <Pencil size={15} /> {t("Edit")}
                    </Link>
                    <Button
                      className="h-11"
                      disabled={!draft}
                      title={!ready ? t("Fix the problems in the Ready checks first.") : undefined}
                      onClick={() => {
                        if (!ready) return setMsg({ text: t("{name}: fix the problems in the Ready checks first.", { name: f.name }), tone: "warn" });
                        const v = publishFactory(f.id);
                        setMsg({ text: t("{name}: version {n} published.", { name: f.name, n: v }), tone: "ok" });
                      }}
                    >
                      {t("Publish version")}
                    </Button>
                    <Button className="h-11" aria-label={t("Duplicate {name}", { name: f.name })} title={t("Duplicate")} onClick={() => duplicateFactory(f.id)}>
                      <Copy size={15} />
                    </Button>
                    <Button className="h-11" aria-label={t("Export {name}", { name: f.name })} title={t("Export")} onClick={() => download(`${f.id}.json`, factoryFile(f))}>
                      <Download size={15} />
                    </Button>
                    <Button
                      className="h-11"
                      aria-label={t("Delete {name}", { name: f.name })}
                      title={blocked.length ? t("In use by a published scenario: {list}", { list: blocked.map((s) => s.title).join(", ") }) : t("Delete")}
                      disabled={blocked.length > 0}
                      onClick={() => setConfirmDelete(f)}
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                  {blocked.length > 0 && (
                    <p className="text-[12.5px] text-muted">{t("Can't be deleted while a published scenario uses it.")}</p>
                  )}
                </Card>
              </li>
            );
          })}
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
