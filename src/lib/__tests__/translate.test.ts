import { describe, expect, it } from "vitest";
import { applyTranslations, collectTexts, pickForLanguage } from "../translateScenario";
import { translate, makeT } from "../i18n-core";
import { scenario } from "./fixture";

describe("Translate scenario (T14)", () => {
  const s = scenario();
  const items = collectTexts(s);
  it("collects every learner-facing text with a stable id", () => {
    expect(items.find((x) => x.id === "title")?.text).toBe(s.title);
    expect(items.filter((x) => x.id.startsWith("t:")).length).toBeGreaterThanOrEqual((s.testItems ?? []).length * 3);
    expect(items.some((x) => x.id === "n:d1:o:o1")).toBe(true);
    expect(new Set(items.map((x) => x.id)).size).toBe(items.length);
  });
  it("builds a draft language copy and keeps structure, ids and effects", () => {
    const tr = Object.fromEntries(items.map((x) => [x.id, `FI ${x.text}`]));
    const copy = applyTranslations(s, tr, "fi");
    expect(copy.lang).toBe("fi");
    expect(copy.sourceId).toBe(s.id);
    expect(copy.status).toBe("draft");
    expect(copy.title).toBe(`FI ${s.title}`);
    expect(copy.edges).toEqual(s.edges);
    expect(copy.nodes.map((n) => n.id)).toEqual(s.nodes.map((n) => n.id));
    const d1 = copy.nodes.find((n) => n.id === "d1")!;
    expect(d1.data.options![0].label.startsWith("FI ")).toBe(true);
    expect(d1.data.options![0].effects).toEqual(s.nodes.find((n) => n.id === "d1")!.data.options![0].effects);
    expect(copy.testItems![0].correct).toBe(s.testItems![0].correct);
  });
  it("keeps the original text where a translation is missing", () => {
    expect(applyTranslations(s, {}, "it").title).toBe(s.title);
  });
  it("learners see their language's copy when it is published, else the original", () => {
    const fi = { ...s, ...applyTranslations(s, {}, "fi"), id: "sc-fi", status: "published" as const };
    const pub = [{ ...s, status: "published" as const }, fi];
    expect(pickForLanguage(pub, "fi").map((x) => x.id)).toEqual(["sc-fi"]);
    expect(pickForLanguage(pub, "it").map((x) => x.id)).toEqual([s.id]);
  });
});

describe("i18n phrases", () => {
  it("falls back to English and fills placeholders", () => {
    expect(translate("fi", "Translate scenario")).toBe("Käännä simulaatio");
    expect(translate("fi", "Some untranslated text")).toBe("Some untranslated text");
    expect(translate("it", "Translating {done} of {total} texts…", { done: 2, total: 9 })).toBe("Traduzione di 2 testi su 9…");
    const t = makeT("en");
    expect(t.n(1, "{n} learner", "{n} learners")).toBe("1 learner");
    expect(t.n(3, "{n} learner", "{n} learners")).toBe("3 learners");
  });
});
