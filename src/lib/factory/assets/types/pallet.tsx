import { defineAsset } from "../define";

// Wooden pallet, empty or with a load.
export default defineAsset({
  type: "pallet",
  name: "Pallet",
  category: "Storage and handling",
  size: { w: 1.2, h: 0.8 },
  height: 1.2,
  fields: [{ key: "load", kind: "enum", options: ["none", "boxes", "paper"] }],
  examples: [{ load: "boxes" }, { load: "paper" }, { load: "none" }],
  draw(k, s) {
    const { W, D, pal } = k;
    for (const v of [0, D / 2 - 0.05, D - 0.1]) k.box(0, v, W, 0.1, 0, 0.1, pal.wood);
    k.box(0, 0, W, D, 0.1, 0.03, pal.wood);
    if (s.load === "boxes") {
      k.box(0.05, 0.05, W / 2 - 0.07, D - 0.1, 0.13, 0.5, "#C8A27A");
      k.box(W / 2 + 0.02, 0.05, W / 2 - 0.07, D - 0.1, 0.13, 0.5, "#C8A27A");
      k.box(0.2, 0.1, W - 0.4, D - 0.2, 0.63, 0.45, "#C8A27A");
    } else if (s.load === "paper") k.box(0.05, 0.05, W - 0.1, D - 0.1, 0.13, 0.9, pal.paper);
  },
  labels: (s) => [{ text: s.load === "none" || !s.load ? "Pallet: empty" : s.load === "paper" ? "Pallet: stack of paper" : "Pallet: cardboard boxes" }],
});
