"use client";

// Asset gallery (virtual factory F2): every drawing in every example state, people with each PPE
// layer and the safety signs, in the light and dark palette. For authors and code review.

import { useState } from "react";
import { PageHeader, Segmented } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { registeredAssets, assetRenderer } from "@/lib/factory/assets/registry";
import { DARK, LIGHT } from "@/lib/factory/assets/palette";
import { PersonFigure, PPE_NAMES, type Pose } from "@/lib/factory/assets/person";
import { SignGlyph, SIGN_KINDS, SIGN_NAMES } from "@/lib/factory/assets/signs";
import { PPE_ITEMS, type Ppe } from "@/lib/factory/types";
import type { AssetCategory } from "@/lib/factory/assets/define";

export default function FactoryGalleryPage() {
  const t = useT();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const pal = theme === "dark" ? DARK : LIGHT;
  const assets = registeredAssets();
  const cats = [...new Set(assets.map((a) => a.spec.category))] as AssetCategory[];
  const bg = theme === "dark" ? "#27272A" : "#FAFAF9";

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <PageHeader
        title={t("Factory asset gallery")}
        subtitle={t("Every drawing in every example state. Drawings are made in code; no pictures are stored.")}
        actions={
          <Segmented
            value={theme}
            onChange={setTheme}
            items={[
              { value: "light", label: t("Light") },
              { value: "dark", label: t("Dark") },
            ]}
          />
        }
      />

      {cats.map((cat) => (
        <section key={cat} className="mt-8" aria-labelledby={`cat-${cat}`}>
          <h2 id={`cat-${cat}`} className="text-[15px] font-semibold text-ink">
            {t(cat)}
          </h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assets
              .filter((a) => a.spec.category === cat)
              .flatMap((a) =>
                a.spec.examples.map((state, i) => (
                  <figure key={`${a.spec.type}-${i}`} data-asset={a.spec.type} className="rounded-xl border border-line bg-surface p-3">
                    <div className="rounded-lg" style={{ background: bg }}>
                      {a.inspectRender(state, { pal, label: a.spec.name, title: a.spec.name, className: "h-44 w-full" })}
                    </div>
                    <figcaption className="mt-2 text-[13px] text-ink">
                      <span className="font-semibold">{t(a.spec.name)}</span>{" "}
                      <code className="text-[11.5px] text-muted">{a.spec.type}</code>
                      {a.status(state) && <span className="ml-1 text-[12px] text-muted">· {t(a.status(state)!)}</span>}
                      <ul className="mt-1 list-disc pl-4 text-[12.5px] text-muted">
                        {a.stateLabels(state).map((l) => (
                          <li key={l.text}>{t(l.text, l.vars)}</li>
                        ))}
                        {!a.stateLabels(state).length && <li>{t("No visible state")}</li>}
                      </ul>
                    </figcaption>
                  </figure>
                )),
              )}
            {cat === "Utilities" && (
              <figure data-asset="unknown" className="rounded-xl border border-line bg-surface p-3">
                <div className="rounded-lg" style={{ background: bg }}>
                  {assetRenderer("laser_cutter").inspectRender({}, { pal, label: "Laser cutter", title: "Laser cutter", className: "h-44 w-full" })}
                </div>
                <figcaption className="mt-2 text-[13px] text-ink">
                  <span className="font-semibold">{t("Unknown type")}</span> <code className="text-[11.5px] text-muted">laser_cutter</code>
                  <p className="text-[12.5px] text-muted">{t("Types without a drawing are shown as a labelled box.")}</p>
                </figcaption>
              </figure>
            )}
          </div>
        </section>
      ))}

      <section className="mt-10" aria-labelledby="people">
        <h2 id="people" className="text-[15px] font-semibold text-ink">
          {t("People and protective equipment")}
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {([...PPE_ITEMS.map((p) => ({ ppe: [p] as Ppe[], pose: "stand" as Pose, name: PPE_NAMES[p] })),
            { ppe: ["hard_hat", "ear_muffs", "glasses", "gloves", "hi_vis"] as Ppe[], pose: "stand" as Pose, name: "Full set" },
            { ppe: ["none"] as Ppe[], pose: "carry" as Pose, name: "Carrying a panel" },
            { ppe: ["gloves"] as Ppe[], pose: "operate" as Pose, name: "Operating a machine" },
          ]).map((p) => (
            <figure key={p.name} className="rounded-xl border border-line bg-surface p-3 text-center">
              <svg viewBox="-30 -72 60 80" className="mx-auto h-32 rounded-lg" style={{ background: bg }} role="img" aria-label={p.name}>
                <PersonFigure ppe={p.ppe} color="#0F766E" pal={pal} pose={p.pose} />
              </svg>
              <figcaption className="mt-2 text-[12.5px] text-ink">{t(p.name)}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="signs">
        <h2 id="signs" className="text-[15px] font-semibold text-ink">
          {t("Safety signs")}
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {SIGN_KINDS.map((k) => (
            <figure key={k} className="rounded-xl border border-line bg-surface p-3 text-center">
              <svg viewBox="-2 -2 28 28" className="mx-auto h-16 w-16" role="img" aria-label={SIGN_NAMES[k]}>
                <SignGlyph kind={k} />
              </svg>
              <figcaption className="mt-2 text-[12.5px] text-ink">{t(SIGN_NAMES[k])}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
