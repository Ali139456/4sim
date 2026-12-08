import { defineAsset } from "../define";

// Waste bin with a lid; it may be open and hold oily rags.
export default defineAsset({
  type: "bin",
  name: "Waste bin",
  category: "Utilities",
  size: { w: 0.7, h: 0.6 },
  height: 1.1,
  fields: [
    { key: "lid", kind: "enum", options: ["closed", "open"] },
    { key: "contents", kind: "enum", options: ["empty", "paper", "rags"] },
  ],
  examples: [{ lid: "open", contents: "rags" }, { lid: "closed", contents: "paper" }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0, W, D, 0, 0.85, pal.machine);
    if (s.lid === "open") {
      if (s.contents === "rags") {
        k.poly([[0.1, 0.1, 0.86], [W - 0.15, 0.12, 0.88], [W - 0.1, D - 0.1, 0.9], [0.12, D - 0.12, 0.87]], "#7C6F5B");
        k.dot([W * 0.4, D * 0.5, 0.92], 2.5, "#A8A29E");
      }
      k.box(0, -0.05, W, 0.05, 0.85, 0.55, pal.machineDark);
    } else k.box(-0.02, -0.02, W + 0.04, D + 0.04, 0.85, 0.06, pal.machineDark);
  },
  labels: (s) => [
    { text: s.lid === "open" ? "Lid: open" : "Lid: closed" },
    ...(s.lid === "open" && s.contents === "rags" ? [{ text: "Inside: cloths wet with solvent, strong smell" }] : []),
  ],
});
