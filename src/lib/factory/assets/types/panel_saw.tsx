import { defineAsset, runLabel, runStatus } from "../define";

// Sliding panel saw: a wide table, a saw blade, a blade guard on an overhead arm and a rip fence.
export default defineAsset({
  type: "panel_saw",
  name: "Panel saw",
  category: "Machines",
  size: { w: 3.5, h: 2.6 },
  height: 2.2,
  fields: [
    { key: "running", kind: "bool" },
    { key: "guard", kind: "enum", options: ["closed", "raised"] },
    { key: "panel", kind: "bool" },
  ],
  examples: [
    { running: true, guard: "closed", panel: true },
    { running: false, guard: "raised", panel: false },
  ],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(W * 0.3, D * 0.3, W * 0.4, D * 0.4, 0, 0.85, pal.machine);
    k.box(0, D * 0.22, W, D * 0.56, 0.85, 0.05, pal.steel);
    k.box(0, D * 0.22, W, 0.06, 0.9, 0.12, pal.machineDark);
    if (s.panel) k.box(0.25, D * 0.3, W * 0.45, D * 0.4, 0.9, 0.035, pal.wood);
    k.cyl("u", W * 0.62, D * 0.5, 0.72, 0.22, 0.02, pal.steel);
    const gz = s.guard === "raised" ? 1.45 : 1.06;
    k.box(W * 0.62 - 0.03, D * 0.5 - 0.03, 0.06, 0.06, gz + 0.12, 2.1 - gz - 0.12, pal.machineDark);
    k.box(W * 0.62 - 0.03, D * 0.5 - 0.03, 0.06, D * 0.5 + 0.03, 2.1, 0.06, pal.machineDark);
    k.box(W * 0.62 - 0.28, D * 0.5 - 0.08, 0.56, 0.16, gz, 0.12, pal.safety);
    k.dot([W * 0.68, D * 0.7, 0.6], 2.4, s.running ? pal.ok : pal.danger);
  },
  labels: (s) => [
    ...runLabel(s),
    { text: s.guard === "raised" ? "Blade guard: raised above the table" : "Blade guard: down, just above the panel" },
  ],
  status: runStatus,
});
