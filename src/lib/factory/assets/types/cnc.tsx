import { defineAsset, runLabel, runStatus } from "../define";

// CNC machining centre: enclosure with a window door, control pendant and signal tower.
export default defineAsset({
  type: "cnc",
  name: "CNC machining centre",
  category: "Machines",
  size: { w: 3, h: 2.2 },
  height: 2.6,
  fields: [
    { key: "running", kind: "bool" },
    { key: "door", kind: "enum", options: ["closed", "open"] },
    { key: "fixture", kind: "text" },
  ],
  examples: [{ running: true, door: "closed", fixture: "A" }, { running: false, door: "open", fixture: "none" }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0, W, D, 0, 2.1, pal.machine);
    k.poly([[W * 0.2, D, 0.75], [W * 0.62, D, 0.75], [W * 0.62, D, 1.75], [W * 0.2, D, 1.75]], s.door === "open" ? pal.rubber : pal.glass, { stroke: pal.stroke });
    k.box(W * 0.75, D, 0.32, 0.12, 0.9, 0.6, pal.machineDark);
    k.poly([[W * 0.75 + 0.05, D + 0.12, 1.25], [W * 0.75 + 0.27, D + 0.12, 1.25], [W * 0.75 + 0.27, D + 0.12, 1.45], [W * 0.75 + 0.05, D + 0.12, 1.45]], pal.glass);
    k.cyl("z", W - 0.2, 0.2, 2.1, 0.05, 0.5, pal.machineDark);
    k.dot([W - 0.2, 0.2, 2.5], 2.6, s.running ? pal.ok : pal.safety);
  },
  labels: (s) => [
    ...runLabel(s),
    { text: s.door === "open" ? "Door: open" : "Door: closed" },
    ...(typeof s.fixture === "string" ? [{ text: s.fixture === "none" ? "Table: no fixture" : "Fixture on the table: {name}", vars: { name: s.fixture } }] : []),
  ],
  status: runStatus,
});
