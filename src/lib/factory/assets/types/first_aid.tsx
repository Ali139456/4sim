import { defineAsset } from "../define";

// First aid cabinet on the wall.
export default defineAsset({
  type: "first_aid",
  name: "First aid kit",
  category: "Safety equipment",
  size: { w: 0.5, h: 0.2 },
  height: 1.7,
  fields: [{ key: "complete", kind: "bool" }],
  examples: [{ complete: true }, { complete: false }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0, W, D, 1.1, 0.5, pal.ok);
    k.poly([[W / 2 - 0.05, D, 1.25], [W / 2 + 0.05, D, 1.25], [W / 2 + 0.05, D, 1.45], [W / 2 - 0.05, D, 1.45]], pal.white);
    // Contents list on the side: ticked (green) or with gaps (white).
    k.dot([W, D * 0.5, 1.2], 2.4, s.complete === false ? pal.white : pal.ok);
    k.poly([[W / 2 - 0.12, D, 1.31], [W / 2 + 0.12, D, 1.31], [W / 2 + 0.12, D, 1.39], [W / 2 - 0.12, D, 1.39]], pal.white);
  },
  labels: (s) => [{ text: s.complete === false ? "Contents list: several items missing" : "Contents list: all items present, checked last week" }],
});
