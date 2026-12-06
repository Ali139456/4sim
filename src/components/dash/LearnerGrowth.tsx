"use client";

// Learner growth on the home page (PRD AD01, AD04, AD05): a short profile that sets the suggested
// start level, retention runs 7-14 days after a run, and a skill estimate per competency.

import Link from "next/link";
import { useState } from "react";
import {
  Repeat,
  Sparkles,
  TrendingDown,
  TrendingUp,
  UserRound,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { retentionRunsDue, skillEstimates } from "@/lib/adapt";
import type { LearnerProfile } from "@/lib/types";
import { Badge, Button, Card, Progress } from "../ui";

export function RetentionRuns() {
  const t = useT();
  const session = useStore((s) => s.session)!;
  const runs = useStore((s) => s.runs);
  const scenarios = useStore((s) => s.scenarios);
  const due = retentionRunsDue(runs, session.name).filter((d) =>
    scenarios.some(
      (s) => s.id === d.scenarioId && (s.status === "published" || s.live),
    ),
  );
  if (!due.length) return null;
  return (
    <Card className="flex flex-wrap items-center gap-3 p-5">
      <Repeat size={20} className="text-ai" />
      <div className="min-w-0 flex-1">
        <h3 className="text-[14px] font-semibold">{t("Retention run")}</h3>
        <p className="text-[12.5px] text-muted">
          {t.n(
            due[0].days,
            "{n} day since “{title}”. Play it once more without support to see what stayed.",
            "{n} days since “{title}”. Play it once more without support to see what stayed.",
            {
              title:
                scenarios.find((s) => s.id === due[0].scenarioId)?.title ?? "",
            },
          )}
        </p>
      </div>
      <Link href={`/app/play/${due[0].scenarioId}?retention=1`}>
        <Button variant="primary" size="sm">
          {t("Start the retention run")}
        </Button>
      </Link>
    </Card>
  );
}

export function SkillEstimates() {
  const t = useT();
  const session = useStore((s) => s.session)!;
  const runs = useStore((s) => s.runs);
  const scenarios = useStore((s) => s.scenarios);
  const competencies = useStore((s) => s.competencies);
  const skills = skillEstimates(runs, scenarios, competencies, session.name, {
    confirmedOnly: true,
  });
  return (
    <Card className="p-5">
      <h3 className="flex items-center gap-1.5 text-[14px] font-semibold">
        <Sparkles size={15} className="text-ai" /> {t("My skills")}
      </h3>
      <p className="text-[12.5px] text-muted">
        {t(
          "Estimated from your marked answers and behaviour in the runs your trainer confirmed; recent runs count more.",
        )}
      </p>
      {skills.length ? (
        <ul className="mt-3 space-y-3">
          {skills.map((x) => (
            <li key={x.competency.id}>
              <div className="flex items-baseline justify-between gap-2 text-[13px]">
                <span className="truncate font-medium">
                  {x.competency.name}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <Badge
                    tone={
                      x.estimate >= 70
                        ? "ok"
                        : x.estimate >= 45
                          ? "warn"
                          : "danger"
                    }
                  >
                    {x.level}
                  </Badge>
                  <span className="font-mono">{x.estimate}</span>
                  {x.n > 1 && x.trend !== 0 && (
                    <span
                      className={x.trend > 0 ? "text-ok" : "text-danger"}
                      title={t("Change since your first evidence")}
                    >
                      {x.trend > 0 ? (
                        <TrendingUp size={13} />
                      ) : (
                        <TrendingDown size={13} />
                      )}
                    </span>
                  )}
                </span>
              </div>
              <Progress
                value={x.estimate}
                className="mt-1"
                color={
                  x.estimate >= 70
                    ? "var(--ok)"
                    : x.estimate >= 45
                      ? "var(--warn)"
                      : "var(--danger)"
                }
              />
              <div className="mt-0.5 text-[11px] text-muted">
                {t.n(
                  x.n,
                  "based on {n} piece of evidence",
                  "based on {n} pieces of evidence",
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-lg bg-subtle px-4 py-5 text-center text-[13px] text-muted">
          {t("Your skills appear here once your trainer confirms a run.")}
        </p>
      )}
    </Card>
  );
}

/** A short profile (PRD AD01); stored with the learner's consent record, which only they and staff see. */
export function ProfileCard() {
  const t = useT();
  const session = useStore((s) => s.session)!;
  const consent = useStore((s) =>
    s.consents.find(
      (c) => c.email.toLowerCase() === session.email.toLowerCase(),
    ),
  );
  const setConsent = useStore((s) => s.setConsent);
  const [p, setP] = useState<LearnerProfile>(
    consent?.profile ?? { experience: "some" },
  );
  const [saved, setSaved] = useState(false);
  if (!consent) return null;
  const save = () => {
    const { id, at, updatedAt, ...rest } = consent;
    void id;
    void at;
    void updatedAt;
    setConsent({ ...rest, profile: p });
    setSaved(true);
  };
  return (
    <Card className="p-5">
      <h3 className="flex items-center gap-1.5 text-[14px] font-semibold">
        <UserRound size={15} className="text-brand" /> {t("About you")}
      </h3>
      <p className="text-[12.5px] text-muted">
        {t(
          "Used only to suggest a start level. You can always choose another one.",
        )}
      </p>
      <div className="mt-3 space-y-2.5 text-[13px]">
        <label className="block">
          <span className="text-ink-2">
            {t("Experience in this kind of work")}
          </span>
          <select
            value={p.experience}
            onChange={(e) => {
              setSaved(false);
              setP({
                ...p,
                experience: e.target.value as LearnerProfile["experience"],
              });
            }}
            className="mt-1 h-9 w-full rounded-lg border border-line bg-surface px-2"
          >
            <option value="new">{t("New to it")}</option>
            <option value="some">{t("Some experience")}</option>
            <option value="experienced">{t("Experienced")}</option>
          </select>
        </label>
        <div className="grid grid-cols-[90px_1fr] gap-2">
          <label className="block">
            <span className="text-ink-2">{t("Years")}</span>
            <input
              type="number"
              min={0}
              max={50}
              value={p.years ?? ""}
              onChange={(e) => {
                setSaved(false);
                setP({
                  ...p,
                  years: e.target.value ? Number(e.target.value) : undefined,
                });
              }}
              className="mt-1 h-9 w-full rounded-lg border border-line px-2"
            />
          </label>
          <label className="block">
            <span className="text-ink-2">{t("Job role")}</span>
            <input
              value={p.jobRole ?? ""}
              onChange={(e) => {
                setSaved(false);
                setP({ ...p, jobRole: e.target.value || undefined });
              }}
              className="mt-1 h-9 w-full rounded-lg border border-line px-2"
            />
          </label>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={save}>
            {t("Save")}
          </Button>
          {saved && <span className="text-[12px] text-ok">{t("Saved")}</span>}
        </div>
      </div>
    </Card>
  );
}
