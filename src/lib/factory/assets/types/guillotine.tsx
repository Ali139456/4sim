import { defineAsset, runLabel, runStatus } from "../define";

// Paper guillotine: back housing with the blade, cutting table and a two-hand control.
export default defineAsset({
  type: "guillotine",
  name: "Guillotine",
  category: "Machines",
  size: { w: 2.2, h: 1.8 },
  height: 2,
  fields: [
    { key: "running", kind: "bool" },
    { key: "twoHand", kind: "enum", options: ["ok", "taped"] },
  ],
  examples: [{ running: true, twoHand: "taped" }, { running: true, twoHand: "ok" }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0, W, D * 0.35, 0, 1.9, pal.machineDark);
    k.box(0, D * 0.3, W, D * 0.7, 0, 0.9, pal.machine);
    k.box(0.15, D * 0.36, W - 0.3, 0.05, 0.95, 0.6, pal.steel);
    k.box(0.3, D * 0.45, W - 0.6, D * 0.35, 0.9, 0.08, pal.paper);
    k.dot([W * 0.2, D - 0.1, 0.92], 3.2, pal.danger);
    k.dot([W * 0.8, D - 0.1, 0.92], 3.2, pal.danger);
    if (s.twoHand === "taped") k.poly([[W * 0.8 - 0.12, D - 0.15, 0.92], [W * 0.8 + 0.12, D - 0.15, 0.92], [W * 0.8 + 0.12, D - 0.05, 0.92], [W * 0.8 - 0.12, D - 0.05, 0.92]], pal.safety, { stroke: pal.ink });
    k.dot([W - 0.15, D * 0.32, 1.6], 2.4, s.running ? pal.ok : pal.danger);
  },
  labels: (s) => [
    ...runLabel(s),
    { text: s.twoHand === "taped" ? "Two-hand control: the right button is taped down" : "Two-hand control: both buttons free" },
  ],
  status: runStatus,
});
