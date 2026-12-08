import { defineAsset, num } from "../define";

// Wall-mounted gas detector with a small display.
export default defineAsset({
  type: "sensor",
  name: "Gas detector",
  category: "Safety equipment",
  size: { w: 0.3, h: 0.15 },
  height: 2.4,
  fields: [
    { key: "delaySec", kind: "number" },
    { key: "alarm", kind: "bool" },
  ],
  examples: [{ delaySec: 120, alarm: false }, { delaySec: 0, alarm: true }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0, W, D, 1.9, 0.35, pal.safety);
    k.poly([[0.05, D, 2.05], [W - 0.05, D, 2.05], [W - 0.05, D, 2.17], [0.05, D, 2.17]], pal.ink);
    k.dot([W / 2, D, 1.97], 2.2, s.alarm ? pal.danger : pal.ok);
  },
  labels: (s) => [
    ...(s.delaySec !== undefined ? [{ text: "Display: alarm delay {s} s", vars: { s: num(s.delaySec) } }] : []),
    { text: s.alarm ? "Detector lamp: red" : "Detector lamp: green" },
  ],
  status: (s) => (s.alarm ? "alarm" : undefined),
});
