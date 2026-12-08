// Asset registry (spec §4.2): AssetType → { render, inspectRender, stateLabels }. Unknown types use
// generic_box and never crash. A later illustrated or photo-based set can replace a renderer here
// without changing any factory data.

import type { ReactElement } from "react";
import type { Rot } from "../iso";
import { rotSize } from "../iso";
import { assetSvg, drawAsset } from "./kit";
import type { AssetSpec, State, StateLabel, Status } from "./define";
import { LIGHT, type Palette } from "./palette";
import { ASSET_SPECS } from "./types/index";

export interface RenderCtx {
  pal?: Palette;
  /** The asset's label (drawn on generic boxes). */
  label?: string;
}

export interface AssetRenderer {
  spec: AssetSpec;
  /** The iso drawing; origin = the north corner of the asset's plan footprint. */
  render(state: State, size?: { w: number; h: number }, rot?: Rot, ctx?: RenderCtx): ReactElement;
  /** A large standalone drawing for the inspect panel. */
  inspectRender(state: State, ctx?: RenderCtx & { size?: { w: number; h: number }; title?: string; className?: string }): ReactElement;
  /** Neutral, visible facts about the state (keys for t()). */
  stateLabels(state: State): StateLabel[];
  status(state: State): Status | undefined;
}

function renderer(spec: AssetSpec): AssetRenderer {
  const render: AssetRenderer["render"] = (state, size = spec.size, rot = 0, ctx = {}) =>
    drawAsset(size, rot, ctx.pal ?? LIGHT, (k) => spec.draw(k, state ?? {}, ctx.label ?? ""));
  return {
    spec,
    render,
    inspectRender: (state, ctx = {}) => {
      const size = ctx.size ?? spec.size;
      return assetSvg(render(state, size, 0, ctx), rotSize(size.w, size.h, 0), spec.height, { title: ctx.title, className: ctx.className });
    },
    stateLabels: (state) => spec.labels?.(state ?? {}) ?? [],
    status: (state) => spec.status?.(state ?? {}),
  };
}

const REGISTRY = new Map<string, AssetRenderer>(ASSET_SPECS.map((s) => [s.type, renderer(s)]));
export const GENERIC = REGISTRY.get("generic_box")!;

/** The renderer for a type; unknown types get the labelled generic box. */
export const assetRenderer = (type: string): AssetRenderer => REGISTRY.get(type) ?? GENERIC;

/** Every registered type, sorted by category then name (palette, gallery). */
export const registeredAssets = (): AssetRenderer[] =>
  [...REGISTRY.values()].sort((a, b) => a.spec.category.localeCompare(b.spec.category) || a.spec.name.localeCompare(b.spec.name));

export const hasDrawing = (type: string) => REGISTRY.has(type) && type !== "generic_box";
