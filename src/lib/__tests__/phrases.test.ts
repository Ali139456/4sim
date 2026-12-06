import { describe, expect, it } from "vitest";
import { PHRASE_GROUPS } from "../i18n-phrases";

const LANGS = ["fi", "el", "it", "sr", "pt"] as const;
const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");

describe("phrase tables (T14)", () => {
  it("every phrase has all five languages with the same placeholders", () => {
    // Checked on the merged table, which is what the app looks up.
    const merged = Object.fromEntries(
      LANGS.map((l) => [
        l,
        Object.assign({}, ...PHRASE_GROUPS.map((g) => g[l])) as Record<
          string,
          string
        >,
      ]),
    );
    const keys = new Set(LANGS.flatMap((l) => Object.keys(merged[l])));
    const bad: string[] = [];
    for (const k of keys)
      for (const l of LANGS) {
        const v = merged[l][k];
        if (!v) bad.push(`${l} missing: ${k}`);
        else if (vars(v) !== vars(k))
          bad.push(`${l} placeholders differ: ${k}`);
      }
    expect(bad).toEqual([]);
  });

  it("groups that share a key agree on its translation", () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const g of PHRASE_GROUPS)
      for (const l of LANGS)
        for (const [k, v] of Object.entries(g[l])) {
          const prev = seen.get(`${l}|${k}`);
          if (prev !== undefined && prev !== v)
            clashes.push(`${l}: "${k}" → "${prev}" vs "${v}"`);
          seen.set(`${l}|${k}`, v);
        }
    expect(clashes).toEqual([]);
  });
});
