import { defineAsset } from "../define";

// Workbench with a vice and tools; the tools can be tidy (shadow board) or scattered.
export default defineAsset({
  type: "workbench",
  name: "Workbench",
  category: "Furniture",
  size: { w: 2, h: 0.8 },
  height: 1.6,
  fields: [{ key: "tools", kind: "enum", options: ["tidy", "scattered", "none"] }],
  examples: [{ tools: "scattered" }, { tools: "tidy" }],
  draw(k, s) {
    const { W, D, pal } = k;
    for (const [u, v] of [[0.05, 0.05], [W - 0.13, 0.05], [0.05, D - 0.13], [W - 0.13, D - 0.13]]) k.box(u, v, 0.08, 0.08, 0, 0.85, pal.machineDark);
    k.box(0, 0, W, D, 0.85, 0.06, pal.wood);
    k.box(0, 0, W, 0.05, 0.91, 0.7, s.tools === "tidy" ? pal.steel : pal.wood);
    k.box(W - 0.4, D - 0.3, 0.25, 0.22, 0.91, 0.14, pal.info);
    if (s.tools === "scattered") {
      k.line([0.3, 0.3, 0.92], [0.7, 0.5, 0.92], pal.danger, 3);
      k.line([0.9, 0.6, 0.92], [1.1, 0.25, 0.92], pal.rubber, 3);
      k.line([1.3, 0.4, 0.92], [1.5, 0.55, 0.92], pal.safety, 3);
    } else if (s.tools === "tidy") {
      for (let i = 0; i < 5; i++) k.line([0.25 + i * 0.3, 0.03, 1.15], [0.25 + i * 0.3, 0.03, 1.45], [pal.danger, pal.rubber, pal.safety, pal.info, pal.ok][i], 3);
    }
  },
  labels: (s) => [{ text: s.tools === "tidy" ? "Tools: on a shadow board" : s.tools === "scattered" ? "Tools: spread over the bench" : "Bench: empty" }],
});
