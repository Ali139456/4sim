import { defineAsset } from "../define";

// Floor barrier rail in yellow and black.
export default defineAsset({
  type: "barrier",
  name: "Barrier",
  category: "Building",
  size: { w: 2, h: 0.1 },
  height: 1.1,
  examples: [{}],
  draw(k) {
    const { W, pal } = k;
    k.box(0, 0, 0.08, 0.08, 0, 1.0, pal.ink);
    k.box(W - 0.08, 0, 0.08, 0.08, 0, 1.0, pal.ink);
    k.box(0, 0, W, 0.08, 0.85, 0.12, pal.safety);
    k.box(0, 0, W, 0.08, 0.35, 0.12, pal.safety);
  },
});
