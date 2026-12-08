import { defineAsset, runLabel, runStatus } from "../define";

// Sheet-fed printing press: four printing units in a row, a feeder and a delivery. Each unit has a
// hinged guard on the operator side; the guard of unit 2 can be open and held with a cable tie.
export default defineAsset({
  type: "printing_press",
  name: "Printing press",
  category: "Machines",
  size: { w: 6, h: 2 },
  height: 2.4,
  fields: [
    { key: "running", kind: "bool" },
    { key: "guard", kind: "enum", options: ["closed", "open"] },
    { key: "tied", kind: "bool" },
  ],
  examples: [
    { running: true, guard: "open", tied: true },
    { running: true, guard: "closed", tied: false },
  ],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0.4, 0.9, D - 0.8, 0, 1.3, pal.machineDark);
    k.box(0.1, 0.5, 0.7, D - 1.0, 1.3, 0.25, pal.paper);
    const uw = (W - 1.8) / 4;
    for (let i = 0; i < 4; i++) {
      const u = 0.9 + i * uw;
      k.box(u + 0.05, 0.15, uw - 0.1, D - 0.3, 0, 1.9, pal.machine);
      k.dot([u + uw / 2, D * 0.5, 1.9], 3, [pal.info, pal.danger, pal.safety, pal.ink][i]);
      const open = i === 1 && s.guard === "open";
      if (open) {
        k.box(u + 0.1, D - 0.15, 0.05, 0.7, 0.5, 0.9, pal.safety);
        if (s.tied) k.dot([u + 0.12, D + 0.25, 1.2], 2.2, pal.ink);
      } else k.box(u + 0.1, D - 0.15, uw - 0.2, 0.05, 0.5, 0.9, pal.safety);
    }
    k.box(W - 0.9, 0.3, 0.9, D - 0.6, 0, 1.1, pal.machineDark);
    k.box(W - 0.8, 0.4, 0.7, D - 0.8, 1.1, 0.12, pal.paper);
    k.dot([W - 0.5, D - 0.3, 0.9], 2.4, s.running ? pal.ok : pal.danger);
  },
  labels: (s) => [
    ...runLabel(s),
    { text: s.guard === "open" ? "Guard of unit 2: open" : "Guards on all units: closed" },
    ...(s.tied ? [{ text: "A cable tie holds the guard of unit 2 to the frame" }] : []),
  ],
  status: runStatus,
});
