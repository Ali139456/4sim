// Virtual factory F2: iso projection, paint order, asset registry, people and signs.
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fromIso, iso, rotPoint, rotSize, TILE_H, TILE_W } from "../factory/iso";
import { assetRenderer, GENERIC, hasDrawing, registeredAssets } from "../factory/assets/registry";
import { paintOrder } from "../factory/assets/kit";
import { DARK, LIGHT, shade } from "../factory/assets/palette";
import { PersonFigure } from "../factory/assets/person";
import { SignGlyph, SIGN_KINDS } from "../factory/assets/signs";
import { ASSET_TYPES, PPE_ITEMS } from "../factory/types";

const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);

describe("iso projection (spec §2.1)", () => {
  it("is 2:1 and invertible on the floor", () => {
    expect(TILE_W).toBe(2 * TILE_H);
    expect(iso(1, 0)).toEqual([TILE_W / 2, TILE_H / 2]);
    expect(iso(0, 1)).toEqual([-TILE_W / 2, TILE_H / 2]);
    expect(iso(3, 2, 0)[1]).toBeGreaterThan(iso(3, 2, 1)[1]);
    for (const [x, y] of [[0, 0], [4.5, 2], [30, 20], [12.3, 7.7]]) {
      const [px, py] = iso(x, y);
      const [bx, by] = fromIso(px, py);
      expect(bx).toBeCloseTo(x, 9);
      expect(by).toBeCloseTo(y, 9);
    }
  });
  it("turns footprints on the plan", () => {
    expect(rotSize(4, 1, 90)).toEqual({ w: 1, h: 4 });
    expect(rotSize(4, 1, 180)).toEqual({ w: 4, h: 1 });
    for (const rot of [0, 90, 180, 270] as const) {
      const sz = rotSize(4, 1, rot);
      for (const [u, v] of [[0, 0], [4, 0], [4, 1], [0, 1]]) {
        const [x, y] = rotPoint(u, v, 4, 1, rot);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(sz.w);
        expect(y).toBeLessThanOrEqual(sz.h);
      }
    }
  });
});

describe("paint order", () => {
  const b = (n: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ n, x0, x1, y0, y1, z0, z1 });
  it("draws a part on top of another after it, whatever the order of drawing calls", () => {
    const table = b(0, 0, 3, 0, 2, 0.85, 0.9);
    const panel = b(1, 0.2, 1.5, 0.5, 1.2, 0.9, 0.93);
    expect(paintOrder([panel, table]).map((s) => s.n)).toEqual([0, 1]);
    expect(paintOrder([table, panel]).map((s) => s.n)).toEqual([0, 1]);
  });
  it("draws the part further from the viewer first", () => {
    const back = b(0, 0, 1, 0, 1, 0, 2);
    const front = b(1, 1.5, 2.5, 0.2, 1, 0, 1);
    expect(paintOrder([front, back]).map((s) => s.n)).toEqual([0, 1]);
  });
});

describe("asset registry (spec §4.2)", () => {
  const all = registeredAssets();
  it("has a drawing for every listed asset type, at least 20 plus the fallback", () => {
    for (const t of ASSET_TYPES) expect(assetRenderer(t).spec.type).toBe(t);
    expect(all.filter((a) => a.spec.type !== "generic_box").length).toBeGreaterThanOrEqual(20);
  });
  it("draws every type in every example state, light and dark, and at every turn", () => {
    for (const a of all)
      for (const st of a.spec.examples)
        for (const pal of [LIGHT, DARK])
          for (const rot of [0, 90, 180, 270] as const) {
            const out = html(a.render(st, a.spec.size, rot, { pal, label: a.spec.name }));
            expect(out).toMatch(/<polygon/);
            expect(out).not.toMatch(/NaN|undefined/);
          }
  });
  it("is deterministic: the same state gives the same drawing", () => {
    for (const a of all) {
      const st = a.spec.examples[0];
      expect(html(a.render(st))).toBe(html(a.render(structuredClone(st))));
    }
  });
  it("state is visible: different example states give different drawings", () => {
    for (const a of all) {
      if (a.spec.examples.length < 2) continue;
      const [first, ...rest] = a.spec.examples.map((st) => html(a.render(st)));
      for (const other of rest) expect(other, a.spec.type).not.toBe(first);
    }
  });
  it("unknown types fall back to a labelled box and never crash", () => {
    const r = assetRenderer("laser_cutter");
    expect(r).toBe(GENERIC);
    expect(hasDrawing("laser_cutter")).toBe(false);
    expect(hasDrawing("planer")).toBe(true);
    expect(html(r.render({}, { w: 2, h: 1 }, 0, { label: "Laser cutter" }))).toMatch(/Laser cutter/);
    expect(() => html(assetRenderer("planer").render(undefined as never))).not.toThrow();
    expect(() => html(assetRenderer("planer").render({ running: "maybe", guard: 7 }))).not.toThrow();
  });
  it("state labels are neutral facts, never a verdict (spec §3.3)", () => {
    const verdict = /hazard|unsafe|danger|violation|risk|wrong|illegal|bypass/i;
    for (const a of all)
      for (const st of a.spec.examples)
        for (const l of a.stateLabels(st)) {
          expect(l.text, a.spec.type).not.toMatch(verdict);
          for (const m of l.text.match(/\{(\w+)\}/g) ?? []) expect(l.vars, `${a.spec.type}: ${l.text}`).toHaveProperty(m.slice(1, -1));
        }
  });
  it("the drawing markup carries no hazard words either", () => {
    for (const a of all) for (const st of a.spec.examples) expect(html(a.render(st))).not.toMatch(/hazard|distractor/i);
  });
  it("inspect view is a standalone, labelled svg", () => {
    const out = html(assetRenderer("dust_extractor").inspectRender({ dpKpa: 2.4 }, { title: "Dust extraction unit" }));
    expect(out).toMatch(/^<svg[^>]*viewBox="[-\d. ]+"[^>]*role="img"[^>]*aria-label="Dust extraction unit"/);
  });
  it("status lights: running, stopped and alarm", () => {
    expect(assetRenderer("planer").status({ running: true })).toBe("running");
    expect(assetRenderer("planer").status({ running: false })).toBe("stopped");
    expect(assetRenderer("dust_extractor").status({ running: true, alarm: true })).toBe("alarm");
    expect(assetRenderer("extinguisher").status({})).toBeUndefined();
  });
});

describe("people and signs", () => {
  it("draws a person with every PPE layer and pose", () => {
    const base = html(createElement(PersonFigure, { ppe: ["none"], color: "#0F766E", pal: LIGHT }));
    for (const p of PPE_ITEMS.filter((x) => x !== "none")) {
      const out = html(createElement(PersonFigure, { ppe: [p], color: "#0F766E", pal: LIGHT }));
      expect(out, p).not.toBe(base);
    }
    for (const pose of ["carry", "operate"] as const) expect(html(createElement(PersonFigure, { ppe: ["none"], color: "#0F766E", pal: LIGHT, pose }))).not.toBe(base);
  });
  it("draws every sign", () => {
    const seen = new Set(SIGN_KINDS.map((k) => html(createElement(SignGlyph, { kind: k }))));
    expect(seen.size).toBe(SIGN_KINDS.length);
  });
  it("palette shading stays flat colours", () => {
    expect(shade("#94A3B8", 0)).toBe("#94a3b8");
    expect(shade("#94A3B8", 1)).toBe("#000000");
    expect(shade("#94A3B8", -1)).toBe("#ffffff");
  });
});
