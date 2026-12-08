import { defineAsset } from "../define";

// Control cabinet with a screen, buttons and a key switch (the key can be left in).
export default defineAsset({
  type: "control_panel",
  name: "Control panel",
  category: "Utilities",
  size: { w: 0.8, h: 0.4 },
  height: 1.9,
  fields: [
    { key: "screen", kind: "enum", options: ["normal", "alarm", "off"] },
    { key: "key", kind: "bool" },
  ],
  examples: [{ screen: "normal", key: true }, { screen: "alarm", key: false }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0, W, D, 0, 1.8, pal.machine);
    const scr = s.screen === "alarm" ? pal.danger : s.screen === "off" ? pal.rubber : pal.glass;
    k.poly([[0.12, D, 1.25], [W - 0.12, D, 1.25], [W - 0.12, D, 1.62], [0.12, D, 1.62]], scr, { stroke: pal.stroke });
    k.dot([0.2, D, 1.0], 2.6, pal.ok);
    k.dot([0.4, D, 1.0], 2.6, pal.danger);
    k.dot([0.6, D, 1.0], 2.6, pal.safety);
    if (s.key) {
      k.dot([0.4, D, 0.75], 2, "#CA8A04");
      k.line([0.4, D, 0.75], [0.48, D, 0.68], "#CA8A04", 2);
    }
  },
  labels: (s) => [
    { text: s.screen === "alarm" ? "Screen: alarm message" : s.screen === "off" ? "Screen: off" : "Screen: normal values" },
    { text: s.key ? "Key switch: key in the lock" : "Key switch: no key" },
  ],
  status: (s) => (s.screen === "alarm" ? "alarm" : undefined),
});
