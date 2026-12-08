// Virtual factory F3: plant view logic (walking time, paint order, fit and zoom, list order) and the
// rendered plan (no hotspot data, focusable items only in the current zone).
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { sampleFactory, SAMPLE_CAST } from "../factory/sample";
import { validateFactory } from "../factory/schema";
import { iso } from "../factory/iso";
import { fitView, listView, panBy, placeLabels, plantBounds, sceneOrder, walkSeconds, zoneAt, zoneView, zoomAt, ZOOM_MAX, ZOOM_MIN } from "../factory/plant";
import { PlantView, poseFor } from "../../components/factory/PlantView";
import { ListView } from "../../components/factory/ListView";
import { LIGHT } from "../factory/assets/palette";
import type { Factory } from "../factory/types";

const f = sampleFactory;
const zone = (id: string) => f.zones.find((z) => z.id === id)!;

describe("sample factory", () => {
  it("is a valid factory", () => {
    const r = validateFactory(f);
    expect(r.ok, r.ok ? "" : r.errors.join("\n")).toBe(true);
  });
});

describe("moving between zones (spec §3.2)", () => {
  it("walking time is the centre distance × 1.2 s per tile", () => {
    expect(walkSeconds(zone("z-machine"), zone("z-machine"))).toBe(0);
    expect(walkSeconds(undefined, zone("z-machine"))).toBe(0);
    // Machine room centre (5, 5.5) → corridor centre (11, 5.5): 6 tiles.
    expect(walkSeconds(zone("z-machine"), zone("z-corridor"))).toBeCloseTo(7.2, 5);
    expect(walkSeconds(zone("z-corridor"), zone("z-machine"))).toBe(walkSeconds(zone("z-machine"), zone("z-corridor")));
  });
  it("finds the zone under a point", () => {
    expect(zoneAt(f, 2, 2)?.id).toBe("z-machine");
    expect(zoneAt(f, 13, 8)?.id).toBe("z-break");
    expect(zoneAt(f, 40, 40)).toBeUndefined();
  });
});

describe("drawing order", () => {
  it("draws every asset and person once", () => {
    const s = sceneOrder(f);
    expect(s).toHaveLength(f.assets.length + f.people.length);
    expect(new Set(s.map((x) => x.id)).size).toBe(s.length);
  });
  it("draws nearer things after further ones", () => {
    const g: Factory = {
      ...f,
      assets: [
        { id: "front", type: "workbench", label: "Front", zoneId: "z-machine", x: 3.5, y: 4.5, state: {}, observation: "" },
        { id: "back", type: "workbench", label: "Back", zoneId: "z-machine", x: 3, y: 1.5, state: {}, observation: "" },
      ],
      people: [{ agentId: "p", zoneId: "z-machine", x: 4, y: 3.5, ppe: ["none"] }],
    };
    expect(sceneOrder(g).map((x) => x.id)).toEqual(["back", "person-p", "front"]);
  });
});

describe("pan and zoom", () => {
  const b = plantBounds(f);
  it("the plan bounds hold every floor corner", () => {
    for (const [x, y] of [[0, 0], [f.grid.w, 0], [0, f.grid.h], [f.grid.w, f.grid.h]]) {
      const [px, py] = iso(x, y);
      expect(px).toBeGreaterThanOrEqual(b.x);
      expect(px).toBeLessThanOrEqual(b.x + b.w);
      expect(py).toBeGreaterThanOrEqual(b.y);
      expect(py).toBeLessThanOrEqual(b.y + b.h);
    }
  });
  it("fit shows the whole plan inside the viewport", () => {
    for (const [vw, vh] of [[1366, 560], [800, 600], [1920, 900]]) {
      const v = fitView(b, vw, vh);
      expect(b.x * v.scale + v.tx).toBeGreaterThanOrEqual(-0.5);
      expect((b.x + b.w) * v.scale + v.tx).toBeLessThanOrEqual(vw + 0.5);
      expect(b.y * v.scale + v.ty).toBeGreaterThanOrEqual(-0.5);
      expect((b.y + b.h) * v.scale + v.ty).toBeLessThanOrEqual(vh + 0.5);
    }
  });
  it("zooming keeps the point under the cursor still and stays within limits", () => {
    const v = { scale: 1, tx: 100, ty: 50 };
    const z = zoomAt(v, 1.5, 400, 300);
    expect((400 - z.tx) / z.scale).toBeCloseTo((400 - v.tx) / v.scale, 9);
    expect((300 - z.ty) / z.scale).toBeCloseTo((300 - v.ty) / v.scale, 9);
    expect(zoomAt(v, 100, 0, 0).scale).toBe(ZOOM_MAX);
    expect(zoomAt(v, 0.001, 0, 0).scale).toBe(ZOOM_MIN);
    expect(panBy(v, 10, -5)).toEqual({ scale: 1, tx: 110, ty: 45 });
  });
  it("the first view centres the current zone", () => {
    const z = zone("z-compressor");
    const v = zoneView(z, 1000, 600);
    const [cx, cy] = iso(z.rect.x + z.rect.w / 2, z.rect.y + z.rect.h / 2);
    expect(Math.abs(cx * v.scale + v.tx - 500)).toBeLessThan(80);
    expect(Math.abs(cy * v.scale + v.ty - 300)).toBeLessThan(120);
  });
});

describe("list view (spec §10.1)", () => {
  const nameOf = (id: string) => SAMPLE_CAST.find((c) => c.id === id)?.name ?? id;
  it("lists every asset and person, alphabetically within each zone", () => {
    const l = listView(f, f.people, nameOf);
    expect(l.map((z) => z.zone.id)).toEqual(f.zones.map((z) => z.id));
    expect(l.flatMap((z) => z.assets)).toHaveLength(f.assets.length);
    const machine = l[0].assets.map((a) => a.label);
    expect(machine).toEqual([...machine].sort((a, b) => a.localeCompare(b)));
  });
  it("the order does not depend on hotspots", () => {
    const moved: Factory = { ...f, hotspots: [{ ...f.hotspots[0], assetId: "a-bench" }, { id: "x", zoneId: "z-machine", area: { x: 1, y: 1, r: 1 }, kind: "distractor", explanation: "" }] };
    const ids = (g: Factory) => listView(g, g.people, nameOf).flatMap((z) => z.assets.map((a) => a.id));
    expect(ids(moved)).toEqual(ids({ ...f, hotspots: [] }));
  });
});

describe("rendered plan", () => {
  const plan = renderToStaticMarkup(
    createElement(PlantView, { factory: f, people: f.people, cast: SAMPLE_CAST, zoneId: "z-machine", pal: LIGHT, onMove: () => {}, onInspect: () => {} }),
  );
  const list = renderToStaticMarkup(
    createElement(ListView, { factory: f, people: f.people, cast: SAMPLE_CAST, zoneId: "z-machine", onMove: () => {}, onInspect: () => {} }),
  );
  it("is an application with a label", () => {
    expect(plan).toMatch(/<svg[^>]*role="application"[^>]*aria-label="Factory plan: Sample machine room"/);
  });
  it("only items in the current zone can be focused and inspected", () => {
    const focusable = [...plan.matchAll(/data-(?:asset|person)-id="([^"]+)"[^>]*tabindex="0"/g)].map((m) => m[1]);
    const here = [...f.assets.filter((a) => a.zoneId === "z-machine").map((a) => a.id), ...f.people.filter((p) => p.zoneId === "z-machine").map((p) => p.agentId)];
    expect(focusable.sort()).toEqual(here.sort());
  });
  it("every item looks and behaves the same (anti-spoiler, spec §3.3)", () => {
    for (const html of [plan, list]) {
      expect(html).not.toMatch(/hazard|distractor|h-sample-noise|SAMPLE-EXPLANATION-TEXT|severity|likelihood/i);
    }
    const classes = new Set([...plan.matchAll(/data-asset-id="[^"]+" class="([^"]+)"/g)].map((m) => m[1]));
    expect([...classes]).toEqual(["fi"]);
  });
  it("status lights have colour, an icon and a text name", () => {
    expect(plan).toMatch(/data-status="running"/);
    expect(plan).toMatch(/aria-label="Planer P1, Running"/);
    expect(plan).toMatch(/aria-label="Panel saw S1, Stopped"/);
  });
});

describe("zone labels", () => {
  it("never overlap", () => {
    const ls = placeLabels([
      { x: 100, y: 100, w: 120, h: 26 },
      { x: 150, y: 105, w: 160, h: 26 },
      { x: 400, y: 100, w: 80, h: 26 },
      { x: 120, y: 112, w: 90, h: 26 },
    ]);
    for (let i = 0; i < ls.length; i++)
      for (let j = i + 1; j < ls.length; j++) {
        const [a, b] = [ls[i], ls[j]];
        const overlap = Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
        expect(overlap, `${i}/${j}`).toBe(false);
      }
    expect(ls[2].y).toBe(100);
    expect(ls[0].y).toBe(100);
  });
});

describe("poses", () => {
  it("guesses a pose from the activity", () => {
    expect(poseFor("lifting a panel alone")).toBe("carry");
    expect(poseFor("feeding the planer")).toBe("operate");
    expect(poseFor(undefined)).toBe("stand");
  });
});
