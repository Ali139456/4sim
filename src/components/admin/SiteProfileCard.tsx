"use client";

import { useState } from "react";
import { Building2, Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { calibrationStatus } from "@/lib/calibration";
import type { SiteProfile } from "@/lib/types";
import { Badge, Button } from "@/components/ui";

const EMPTY: SiteProfile = {
  id: "site-profile",
  type: "site",
  name: "",
  sector: "",
  size: "",
  digitalMaturity: 3,
  existingTraining: "",
  sponsor: false,
  updatedAt: "",
};
const SECTORS = [
  "Manufacturing",
  "Food and drink",
  "Chemicals and process",
  "Logistics",
  "Construction",
  "Energy and utilities",
  "Healthcare",
  "Other",
];

/** The site profile (PRD AM04): who the site is, used in reports, and its assessment policy. */
export function SiteProfileCard() {
  const ops = useStore((s) => s.ops);
  const saveOps = useStore((s) => s.saveOps);
  const saved = ops.find((o): o is SiteProfile => o.type === "site");
  const [p, setP] = useState<SiteProfile>(saved ?? EMPTY);
  const [done, setDone] = useState(false);
  const cal = calibrationStatus(ops);
  const set = (x: Partial<SiteProfile>) => {
    setDone(false);
    setP({ ...p, ...x });
  };
  const input =
    "mt-1 h-10 w-full rounded-xl border border-line bg-surface px-3 text-[13.5px]";
  return (
    <section
      id="site"
      className="scroll-mt-6 rounded-3xl border border-line bg-surface p-6 sm:p-7"
    >
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Building2 size={20} />
        </span>
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-tight">
            Site profile
          </h2>
          <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
            Who this site is. Used in reports and research exports, and sets the
            assessment policy.
          </p>
        </div>
      </div>
      <div className="mt-6 grid gap-4 text-[13px] sm:grid-cols-2">
        <label className="block">
          <span className="font-medium">Site name</span>
          <input
            value={p.name}
            onChange={(e) => set({ name: e.target.value })}
            className={input}
          />
        </label>
        <label className="block">
          <span className="font-medium">Sector</span>
          <select
            value={p.sector}
            onChange={(e) => set({ sector: e.target.value })}
            className={input}
          >
            <option value="">Choose…</option>
            {SECTORS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-medium">Employees</span>
          <select
            value={p.size}
            onChange={(e) =>
              set({ size: e.target.value as SiteProfile["size"] })
            }
            className={input}
          >
            <option value="">Choose…</option>
            {(["1-49", "50-249", "250-999", "1000+"] as const).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-medium">
            Digital maturity: {p.digitalMaturity} of 5
          </span>
          <input
            type="range"
            min={1}
            max={5}
            value={p.digitalMaturity}
            onChange={(e) =>
              set({
                digitalMaturity: Number(
                  e.target.value,
                ) as SiteProfile["digitalMaturity"],
              })
            }
            className="mt-3 w-full"
          />
          <span className="flex justify-between text-[11px] text-muted">
            <span>Paper-based</span>
            <span>Fully digital</span>
          </span>
        </label>
        <label className="block sm:col-span-2">
          <span className="font-medium">Existing training</span>
          <textarea
            value={p.existingTraining}
            onChange={(e) => set({ existingTraining: e.target.value })}
            rows={2}
            placeholder="E.g. classroom induction, on-the-job shadowing, e-learning modules"
            className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 text-[13.5px]"
          />
        </label>
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={p.sponsor}
            onChange={(e) => set({ sponsor: e.target.checked })}
          />
          <span>A manager sponsors the pilot at this site</span>
        </label>
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={!!p.requireCalibration}
            onChange={(e) =>
              set({ requireCalibration: e.target.checked || undefined })
            }
          />
          <span>
            AI marks count towards grades only after a passed calibration{" "}
            <Badge tone={cal.passed ? "ok" : "warn"}>
              {cal.set
                ? `${Math.round((cal.set.agreement ?? 0) * 100)}% agreement`
                : "not calibrated"}
            </Badge>
          </span>
        </label>
      </div>
      <div className="mt-5 flex items-center justify-end gap-2">
        {done && (
          <span className="flex items-center gap-1 text-[12.5px] text-ok">
            <Check size={14} /> Saved
          </span>
        )}
        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            saveOps({ ...p, updatedAt: new Date().toISOString() });
            setDone(true);
          }}
        >
          Save site profile
        </Button>
      </div>
    </section>
  );
}
