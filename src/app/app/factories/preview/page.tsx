"use client";

// Factory preview (virtual factory F3–F5): walk a factory as a learner would, with the plan or the
// list, try story changes (variables and factory.set) and see the location context a character gets
// in chat. For authors; the factory editor (F9) and the player (F6) use the same viewer.

import { useMemo, useState } from "react";
import { PageHeader, Select } from "@/components/ui";
import { FactoryViewer, type PlantTarget } from "@/components/factory/FactoryViewer";
import { useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { SAMPLE_CAST, SAMPLE_STORY, sampleFactory } from "@/lib/factory/sample";
import { assetStates, currentPeople, locationContext, withStates } from "@/lib/factory/runtime";
import { DocViewer } from "@/components/play/CaseDocs";
import type { KnowledgeDoc } from "@/lib/types";

export default function FactoryPreviewPage() {
  const t = useT();
  const stored = useStore((s) => s.factories);
  const agents = useStore((s) => s.agents);
  const knowledge = useStore((s) => s.knowledge);
  const [doc, setDoc] = useState<KnowledgeDoc | null>(null);
  const all = useMemo(() => [sampleFactory, ...stored.filter((f) => f.id !== sampleFactory.id)], [stored]);
  const [id, setId] = useState(sampleFactory.id);
  const [story, setStory] = useState<string[]>([]);
  const [context, setContext] = useState("");
  const base = all.find((f) => f.id === id) ?? sampleFactory;
  // Apply the story changes the author ticked: story variables and factory.set.
  const { factory, people } = useMemo(() => {
    const steps = base.id === sampleFactory.id ? SAMPLE_STORY.filter((x) => story.includes(x.id)) : [];
    const states = assetStates(base);
    for (const st of steps) for (const set of st.set ?? []) if (states[set.assetId]) states[set.assetId] = { ...states[set.assetId], ...set.state };
    const vars = Object.assign({}, ...steps.map((x) => x.vars ?? {}));
    const f = withStates(base, states);
    return { factory: f, people: currentPeople(f, { state: (aid) => states[aid], vars }) };
  }, [base, story]);
  const [zoneId, setZoneId] = useState(factory.zones[0]?.id ?? "");
  const [log, setLog] = useState<string[]>([]);
  const [picked, setPicked] = useState<string>("");
  const cast = useMemo(
    () => [...SAMPLE_CAST, ...agents.map((a) => ({ id: a.id, name: a.name, title: a.title, color: a.color }))],
    [agents],
  );

  function describe(target: PlantTarget) {
    if (target.kind === "asset") return factory.assets.find((a) => a.id === target.id)?.label ?? target.id;
    return cast.find((c) => c.id === target.agentId)?.name ?? target.agentId;
  }

  return (
    <div className="mx-auto flex h-full max-w-7xl flex-col px-6 py-6">
      <PageHeader
        title={t("Factory preview")}
        subtitle={t("Walk through a factory as a learner would. Click a machine to look closer, or a person to talk to them (the chat comes next).")}
        actions={
          all.length > 1 ? (
            <Select
              aria-label={t("Factory")}
              value={id}
              onChange={(e) => {
                const f = all.find((x) => x.id === e.target.value)!;
                setId(f.id);
                setZoneId(f.zones[0]?.id ?? "");
                setLog([]);
                setPicked("");
                setContext("");
                setStory([]);
              }}
            >
              {all.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
          ) : undefined
        }
      />
      <div className="mt-4 grid min-h-0 flex-1 gap-4 lg:grid-cols-[1fr_260px]">
        <div className="h-[68vh] min-h-[420px]">
          <FactoryViewer
            key={factory.id}
            factory={factory}
            people={people}
            cast={cast}
            zoneId={zoneId}
            onMove={(z, s) => {
              setZoneId(z.id);
              setLog((l) => [t("Walked to {zone} ({s} s)", { zone: z.name, s }), ...l].slice(0, 8));
            }}
            onInspect={(target) => setPicked(describe(target))}
            onAsk={(agentId) => {
              setPicked(t("Talk to {name}", { name: describe({ kind: "person", agentId }) }));
              setContext(locationContext(factory, zoneId, agentId, people));
            }}
            knowledge={knowledge}
            onOpenDoc={setDoc}
          />
        </div>
        <aside className="space-y-3 text-[14px]">
          <div className="rounded-xl border border-line bg-surface p-3">
            <h2 className="text-[13px] font-semibold text-muted">{t("Chosen")}</h2>
            <p className="mt-1 text-ink" data-picked aria-live="polite">
              {picked || "—"}
            </p>
          </div>
          {context && (
            <div className="rounded-xl border border-line bg-surface p-3">
              <h2 className="text-[13px] font-semibold text-muted">{t("What the character is told")}</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-2" data-location-context>
                {context}
              </p>
            </div>
          )}
          {base.id === sampleFactory.id && (
            <fieldset className="rounded-xl border border-line bg-surface p-3">
              <legend className="px-1 text-[13px] font-semibold text-muted">{t("Try the story")}</legend>
              {SAMPLE_STORY.map((st) => (
                <label key={st.id} className="mt-1 flex min-h-11 cursor-pointer items-center gap-2 text-ink-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={story.includes(st.id)}
                    onChange={(e) => {
                      setStory((s) => (e.target.checked ? [...s, st.id] : s.filter((x) => x !== st.id)));
                      setContext("");
                    }}
                  />
                  {t(st.label)}
                </label>
              ))}
            </fieldset>
          )}
          <div className="rounded-xl border border-line bg-surface p-3">
            <h2 className="text-[13px] font-semibold text-muted">{t("Walking log")}</h2>
            <ul className="mt-1 space-y-1 text-ink-2" data-walk-log>
              {log.length ? log.map((l, i) => <li key={i}>{l}</li>) : <li>—</li>}
            </ul>
          </div>
        </aside>
      </div>
      <DocViewer doc={doc} onClose={() => setDoc(null)} />
    </div>
  );
}
