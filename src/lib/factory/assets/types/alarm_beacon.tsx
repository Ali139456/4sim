import { defineAsset } from "../define";

// Alarm beacon on a post: red when on.
export default defineAsset({
  type: "alarm_beacon",
  name: "Alarm beacon",
  category: "Safety equipment",
  size: { w: 0.3, h: 0.3 },
  height: 2.6,
  fields: [{ key: "on", kind: "bool" }],
  examples: [{ on: true }, { on: false }],
  draw(k, s) {
    const { pal } = k;
    k.box(0.11, 0.11, 0.08, 0.08, 0, 2.2, pal.machineDark);
    k.cyl("z", 0.15, 0.15, 2.2, 0.12, 0.25, s.on ? pal.danger : "#7F1D1D");
  },
  labels: (s) => [{ text: s.on ? "Beacon: flashing red" : "Beacon: off" }],
  status: (s) => (s.on ? "alarm" : undefined),
});
