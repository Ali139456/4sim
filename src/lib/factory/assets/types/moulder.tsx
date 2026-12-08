import { defineAsset, runLabel, runStatus } from "../define";

// Four-sided moulder: a long base with an infeed table, a hinged hood and spindle motors.
export default defineAsset({
  type: "moulder",
  name: "Moulder",
  category: "Machines",
  size: { w: 3.2, h: 1.4 },
  height: 1.8,
  fields: [
    { key: "running", kind: "bool" },
    { key: "hood", kind: "enum", options: ["closed", "open"] },
  ],
  examples: [{ running: true, hood: "closed" }, { running: false, hood: "open" }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0.1, W, D - 0.2, 0, 0.9, pal.machine);
    k.box(-0.6, 0.35, 0.6, D - 0.7, 0.8, 0.06, pal.steel);
    k.cyl("z", W * 0.85, D * 0.5, 0.9, 0.2, 0.35, pal.machineDark);
    if (s.hood === "open") {
      k.box(W * 0.12, 0.15, 0.06, 0.06, 0.9, 0.55, pal.machineDark);
      k.box(W * 0.12, 0.15, W * 0.58, D - 0.3, 1.45, 0.06, pal.safety);
      k.cyl("z", W * 0.3, D * 0.5, 0.9, 0.12, 0.2, pal.rubber);
      k.cyl("z", W * 0.5, D * 0.5, 0.9, 0.12, 0.2, pal.rubber);
    } else {
      k.box(W * 0.12, 0.15, W * 0.58, D - 0.3, 0.9, 0.5, pal.safety);
      k.cyl("z", W * 0.4, D * 0.5, 1.4, 0.13, 0.45, pal.steel);
    }
    k.dot([W * 0.95, D - 0.1, 0.75], 2.4, s.running ? pal.ok : pal.danger);
  },
  labels: (s) => [...runLabel(s), { text: s.hood === "open" ? "Hood: open" : "Hood: closed" }],
  status: runStatus,
});
