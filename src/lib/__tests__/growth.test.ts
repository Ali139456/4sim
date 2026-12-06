import { describe, expect, it } from "vitest";
import {
  advisorPick,
  adviceSummary,
  defaultLevels,
  emotionOf,
  hintCap,
  levelsOf,
  retentionRunsDue,
  startLevel,
  supportNow,
  unlockedLevel,
} from "../adapt";
import { canMove, moveBlock, renamePhase, storyOrder } from "../outline";
import { panelNow, parseDataCsv } from "../dataPanel";
import {
  agreement,
  calibrationStatus,
  doubleMarked,
  parseCalibrationCsv,
  summativeAllowed,
} from "../calibration";
import { answerHelp, helpTopics } from "../help";
import { changeReason, fingerprint } from "../regression";
import {
  evalAverages,
  monthlyReport,
  translationAccuracy,
} from "../qualityOps";
import { crc32, manifest, zip } from "../scorm";
import { certCode, decodeCert, encodeCert } from "../cert";
import { makeT } from "../i18n-core";
import type {
  Agent,
  Block,
  CalibrationSet,
  Evaluation,
  OpsRecord,
  Run,
  Scenario,
  SiteProfile,
} from "../types";
import { run, scenario } from "./fixture";

const block = (
  id: string,
  type: Block["type"],
  data: Partial<Block["data"]> = {},
): Block =>
  ({
    id,
    type,
    position: { x: 0, y: 0 },
    data: { title: id, ...data },
  }) as Block;
const edge = (source: string, target: string, sourceHandle?: string) => ({
  id: `${source}-${target}`,
  source,
  target,
  sourceHandle,
});

describe("levels and adaptation (S12, AD01-AD04)", () => {
  it("has one level by default and three when set up", () => {
    expect(levelsOf({})).toEqual([{ level: 1, hints: "full" }]);
    const l = defaultLevels(20);
    expect(l.map((x) => x.hints)).toEqual(["full", "partial", "none"]);
    expect(l[2].supportRemoved).toBe(true);
    expect([hintCap("full"), hintCap("partial"), hintCap("none")]).toEqual([
      3, 1, 0,
    ]);
  });

  it("suggests a start level from the profile and the pre-test", () => {
    expect(startLevel(undefined, undefined, 3).level).toBe(1);
    expect(startLevel({ experience: "experienced" }, undefined, 3).level).toBe(
      2,
    );
    expect(startLevel({ experience: "experienced" }, 90, 3).level).toBe(3);
    expect(startLevel({ experience: "experienced" }, 30, 3).level).toBe(1);
    expect(startLevel({ experience: "experienced" }, 90, 1).level).toBe(1);
  });

  it("unlocks the next level after a passed, approved run", () => {
    const s = { ...scenario(), levels: defaultLevels(20) };
    expect(unlockedLevel(s, [], "Ann")).toBe(1);
    const passed = run(s, [], {
      learner: "Ann",
      level: 1,
      score: 90,
      review: "approved",
    } as Partial<Run>);
    expect(unlockedLevel(s, [passed], "Ann", 70)).toBeGreaterThanOrEqual(2);
  });

  it("moves Coach support one step per rule and removes it on retention runs", () => {
    const s: Scenario = {
      ...scenario(),
      levels: defaultLevels(20),
      adaptRules: [
        {
          id: "a",
          when: "kpi_below",
          kpi: "safety",
          value: 50,
          then: "more_support",
        },
      ],
    };
    const r = run(s, [], { level: 2, kpis: { ...s.kpis, safety: 30 } });
    expect(supportNow(s, r).mode).toBe("full");
    expect(supportNow(s, { ...r, kpis: { ...r.kpis, safety: 80 } }).mode).toBe(
      "partial",
    );
    expect(supportNow(s, { ...r, mode: "retention" }).mode).toBe("none");
  });

  it("offers a retention run 7-14 days after the last run", () => {
    const s = scenario();
    const r = run(s, [], {
      learner: "Ann",
      finishedAt: "2026-12-01T10:00:00.000Z",
    });
    const day = (d: number) =>
      Date.parse("2026-12-01T10:00:00.000Z") + d * 86_400_000;
    expect(retentionRunsDue([r], "Ann", day(3))).toHaveLength(0);
    expect(retentionRunsDue([r], "Ann", day(9))[0].days).toBe(9);
    expect(
      retentionRunsDue(
        [
          r,
          {
            ...r,
            id: "x",
            mode: "retention",
            finishedAt: "2026-12-05T10:00:00.000Z",
          },
        ],
        "Ann",
        day(9),
      ),
    ).toHaveLength(0);
  });

  it("picks emotion from stress unless the author set one", () => {
    expect(emotionOf(10, "angry")).toBe("angry");
    expect(typeof emotionOf(90)).toBe("string");
  });
});

describe("AI Advisor (A44)", () => {
  const b = block("d1", "decision", {
    options: [
      {
        id: "bad",
        label: "Keep running",
        effects: { safety: -10 },
        safetyCritical: true,
      },
      { id: "good", label: "Stop the line", effects: { safety: 10 } },
    ],
  } as unknown as Partial<Block["data"]>);

  it("is always right at 0% and always wrong at 100%", () => {
    expect(
      advisorPick({ advisor: { name: "A", wrongRate: 0 } }, b, "r1"),
    ).toMatchObject({ optionId: "good", right: true });
    expect(
      advisorPick({ advisor: { name: "A", wrongRate: 100 } }, b, "r1"),
    ).toMatchObject({ optionId: "bad", right: false });
    expect(advisorPick({}, b, "r1")).toBeNull();
  });

  it("is stable for the same run", () => {
    const s = { advisor: { name: "A", wrongRate: 50 } };
    expect(advisorPick(s, b, "run-42")).toEqual(advisorPick(s, b, "run-42"));
  });

  it("counts good calls: followed right advice, rejected wrong advice", () => {
    const at = "2026-12-01T10:00:00.000Z";
    const r = {
      events: [
        {
          kind: "advice",
          blockId: "d1",
          optionId: "bad",
          label: "Keep running",
          right: false,
          at,
        },
        {
          kind: "decision",
          blockId: "d1",
          optionId: "good",
          label: "Stop the line",
          at,
        },
      ],
    } as unknown as Run;
    expect(adviceSummary(r)).toMatchObject({ calibrated: 1, total: 1 });
  });
});

describe("outline (B35)", () => {
  const s = {
    nodes: [
      block("s", "start"),
      block("a", "message", { phase: "Morning" }),
      block("b", "message", { phase: "Morning" }),
      block("e", "end"),
    ],
    edges: [edge("s", "a"), edge("a", "b"), edge("b", "e")],
  } as unknown as Scenario;

  it("lists blocks in story order", () => {
    expect(storyOrder(s).map((x) => x.block.id)).toEqual(["s", "a", "b", "e"]);
  });

  it("moves a block in a straight run and rewires the links", () => {
    expect(canMove(s, "b", "up")).toBe(true);
    expect(canMove(s, "a", "up")).toBe(false);
    const m = moveBlock(s, "b", "up");
    expect(storyOrder(m).map((x) => x.block.id)).toEqual(["s", "b", "a", "e"]);
    expect(
      storyOrder(moveBlock(m, "b", "down")).map((x) => x.block.id),
    ).toEqual(["s", "a", "b", "e"]);
  });

  it("renames a phase everywhere", () => {
    expect(
      renamePhase(s, "Morning", "Shift start").nodes.filter(
        (n) => n.data.phase === "Shift start",
      ),
    ).toHaveLength(2);
  });
});

describe("data panel (M08)", () => {
  it("parses a CSV with labels and series, decimal commas included", () => {
    const p = parseDataCsv("hour;scrap;temp\n1;2,5;80\n2;3;82\n", "Line 3")!;
    expect(p.labels).toEqual(["1", "2"]);
    expect(p.series.map((x) => x.name)).toEqual(["scrap", "temp"]);
    expect(p.series[0].values).toEqual([2.5, 3]);
    expect(parseDataCsv("only a header")).toBeNull();
  });

  it("adds the points of fired events", () => {
    const dataPanel = parseDataCsv("h,scrap\n1,2\n2,3")!;
    const s = {
      dataPanel,
      events: [{ id: "ev1", data: { label: "3", values: [9] } }],
    } as unknown as Scenario;
    const p = panelNow(s, {
      events: [{ kind: "event", eventId: "ev1", at: "x" }],
    } as unknown as Run)!;
    expect(p.labels.at(-1)).toBe("3");
    expect(p.series[0].values.at(-1)).toBe(9);
  });
});

describe("double marking and calibration (E05, AS06)", () => {
  it("flags marks more than 20 points apart", () => {
    const first = {
      score: 80,
      rating: "good",
      feedback: "",
      met: [],
      missed: [],
      confidence: "high",
      at: "x",
    } as never;
    expect(doubleMarked(first, 75).disagree).toBe(false);
    expect(doubleMarked(first, 50)).toMatchObject({
      disagree: true,
      confidence: "low",
    });
  });

  it("parses expert marks and computes agreement", () => {
    const items = parseCalibrationCsv(
      'question,rubric,answer,score\nQ,R,"Stop, then check",80\nQ,R,Keep going,20\n',
    );
    expect(items).toHaveLength(2);
    expect(items[0].answer).toBe("Stop, then check");
    expect(agreement(items)).toBeNull();
    expect(
      agreement([
        { ...items[0], ai: 70 },
        { ...items[1], ai: 60 },
      ]),
    ).toMatchObject({ agreement: 0.5, mae: 25, n: 2 });
  });

  it("only blocks summative AI marks when the site asks for calibration", () => {
    const site: SiteProfile = {
      id: "site-profile",
      type: "site",
      name: "",
      sector: "",
      size: "",
      digitalMaturity: 3,
      existingTraining: "",
      sponsor: false,
      requireCalibration: true,
      updatedAt: "",
    };
    const cal: CalibrationSet = {
      id: "c",
      type: "calibration",
      title: "t",
      items: [],
      ranAt: "2026-12-01",
      agreement: 0.85,
      by: "T",
      updatedAt: "",
    };
    expect(summativeAllowed([])).toBe(true);
    expect(summativeAllowed([site])).toBe(false);
    expect(summativeAllowed([site, cal])).toBe(true);
    expect(calibrationStatus([site, { ...cal, agreement: 0.6 }]).passed).toBe(
      false,
    );
  });
});

describe("help assistant (P16)", () => {
  const topics = helpTopics(makeT("en"));
  it("answers questions about the simulation", () => {
    expect(answerHelp("how do I get a hint?", topics)?.q).toMatch(/hint/i);
    expect(answerHelp("where are the documents", topics)?.q).toMatch(
      /documents/i,
    );
    expect(answerHelp("what is the capital of France", topics)).toBeNull();
  });
});

describe("regression fingerprint (A33, Q08)", () => {
  const a = { id: "ag", version: 2, knowledgeIds: ["k1"] } as unknown as Agent;
  const k = [
    { id: "k1", content: "Torque 40 Nm", status: "approved" },
  ] as never;
  it("changes with persona, knowledge or model, and says why", () => {
    const fp = fingerprint(a, k, "gemini-x");
    expect(fingerprint(a, k, "gemini-x")).toBe(fp);
    expect(changeReason(fp, fp)).toBeNull();
    expect(changeReason(undefined, fp)).toBe("first run");
    expect(
      changeReason(fp, fingerprint({ ...a, version: 3 }, k, "gemini-x")),
    ).toMatch(/persona/);
    expect(
      changeReason(
        fp,
        fingerprint(
          a,
          [{ id: "k1", content: "Torque 45 Nm", status: "approved" }] as never,
          "gemini-x",
        ),
      ),
    ).toMatch(/knowledge/);
    expect(changeReason(fp, fingerprint(a, k, "gemini-y"))).toMatch(/model/);
  });
});

describe("quality operations (Q03, Q09, L06)", () => {
  it("averages evaluations per dimension and character", () => {
    const e = (agentId: string, n: number): Evaluation => ({
      id: agentId + n,
      type: "evaluation",
      runId: "r",
      event: n,
      agentId,
      reply: "",
      scores: { accuracy: n, role: n, rules: n, pedagogy: n },
      by: "T",
      ai: false,
      at: "2026-12-01",
      updatedAt: "",
    });
    const avg = evalAverages([e("a", 4), e("a", 5), e("b", 2)]);
    expect(avg.n).toBe(3);
    expect(avg.all.accuracy).toBe(3.7);
    expect(avg.byAgent.find((x) => x.agentId === "a")?.role).toBe(4.5);
  });

  it("scores translation samples", () => {
    expect(translationAccuracy([{ source: "a", text: "b" }])).toBeNull();
    expect(
      translationAccuracy([
        { source: "a", text: "b", ok: true },
        { source: "c", text: "d", ok: false },
        { source: "e", text: "f" },
      ]),
    ).toBe(0.5);
  });

  it("builds the monthly report from the month's runs", () => {
    const s = scenario();
    const r = run(s, [], { startedAt: "2026-11-03T10:00:00.000Z" });
    const ops: OpsRecord[] = [];
    const rows = monthlyReport(
      "2026-11",
      [r, run(s, [], { startedAt: "2026-10-03T10:00:00.000Z" })],
      ops,
      [],
    );
    expect(rows.find((x) => x.measure === "Runs started")?.value).toBe("1");
    expect(
      rows.find((x) => x.measure === "AI marker agreement with experts")?.value,
    ).toBe("not calibrated");
  });
});

describe("SCORM 1.2 package (W05)", () => {
  it("computes CRC-32 like zip tools do", () => {
    expect(crc32(new TextEncoder().encode("123456789")).toString(16)).toBe(
      "cbf43926",
    );
  });

  it("writes a zip with the manifest", () => {
    const s = { ...scenario(), title: "Brackets & bolts" };
    const z = zip([{ name: "imsmanifest.xml", data: manifest(s) }]);
    expect([...z.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);
    const end = z.length - 22;
    expect([...z.slice(end, end + 4)]).toEqual([0x50, 0x4b, 0x05, 0x06]);
    expect(manifest(s)).toContain("Brackets &amp; bolts");
    expect(manifest(s)).toContain("<schemaversion>1.2</schemaversion>");
  });
});

describe("certificates (AS09)", () => {
  it("round-trips the payload and formats a short code", () => {
    const p = {
      id: "run-1",
      name: "Ann",
      simulation: "8D",
      score: 82,
      grade: "Competent",
      date: "2026-12-06",
      approvedBy: "T",
    };
    expect(decodeCert(encodeCert(p))).toEqual(p);
    expect(decodeCert("not-a-cert")).toBeNull();
    expect(certCode("ab-cdEFgh_ijklmnop")).toBe("ABCD-EFGH-IJKL");
  });
});
