import { defineAsset, num } from "../define";

// Paper rolls lying on their side, stacked; wooden chocks at the bottom roll when used.
export default defineAsset({
  type: "paper_roll_stack",
  name: "Paper roll stack",
  category: "Storage and handling",
  size: { w: 1.0, h: 1.4 },
  height: 3.8,
  fields: [
    { key: "high", kind: "number" },
    { key: "chocks", kind: "bool" },
  ],
  examples: [{ high: 4, chocks: false }, { high: 2, chocks: true }],
  draw(k, s) {
    const { W, D, pal } = k;
    const n = Math.max(1, Math.min(5, Math.round(num(s.high, 2))));
    const r = 0.45;
    for (let i = 0; i < n; i++) k.cyl("v", W / 2, 0, i * 2 * r, r, D, pal.paper);
    if (s.chocks) {
      k.box(W / 2 - r - 0.18, 0.1, 0.18, D - 0.2, 0, 0.16, pal.wood);
      k.box(W / 2 + r, 0.1, 0.18, D - 0.2, 0, 0.16, pal.wood);
    }
  },
  labels: (s) => [
    { text: "Stack height: {n} rolls", vars: { n: Math.round(num(s.high, 2)) } },
    { text: s.chocks ? "Wedges under the bottom roll: yes" : "Wedges under the bottom roll: none" },
  ],
});
