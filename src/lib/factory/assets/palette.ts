// One palette for every factory drawing (spec §4.3), light and dark theme. Flat colours only: faces
// are shaded by mixing (light from the top-left); no gradients, no shadows except a 10% floor shadow.

export interface Palette {
  floor: string;
  floorLine: string;
  wall: string;
  machine: string;
  machineDark: string;
  steel: string;
  wood: string;
  paper: string;
  rubber: string;
  ink: string;
  white: string;
  glass: string;
  /** Safety yellow. */
  safety: string;
  danger: string;
  ok: string;
  info: string;
  orange: string;
  skin: string;
  shadow: string;
  stroke: string;
}

export const LIGHT: Palette = {
  floor: "#E7E5E4",
  floorLine: "#D6D3D1",
  wall: "#CBD5E1",
  machine: "#94A3B8",
  machineDark: "#64748B",
  steel: "#CBD5E1",
  wood: "#D6A86B",
  paper: "#F5F5F4",
  rubber: "#334155",
  ink: "#1E293B",
  white: "#FFFFFF",
  glass: "#BAE6FD",
  safety: "#EAB308",
  danger: "#DC2626",
  ok: "#16A34A",
  info: "#2563EB",
  orange: "#EA580C",
  skin: "#E8B996",
  shadow: "rgba(15,23,42,0.10)",
  stroke: "#334155",
};

export const DARK: Palette = {
  ...LIGHT,
  floor: "#3F3F46",
  floorLine: "#52525B",
  wall: "#475569",
  machine: "#94A3B8",
  machineDark: "#64748B",
  steel: "#A8B4C4",
  paper: "#E7E5E4",
  ink: "#0F172A",
  shadow: "rgba(0,0,0,0.25)",
  stroke: "#0F172A",
};

export const palette = (theme: "light" | "dark" = "light") => (theme === "dark" ? DARK : LIGHT);

/** Mix a #rrggbb colour towards black (amount > 0) or white (amount < 0). */
export function shade(hex: string, amount: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const target = amount > 0 ? 0 : 255;
  const a = Math.min(1, Math.abs(amount));
  const ch = (v: number) => Math.round(v + (target - v) * a);
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Face shades: top lightest, front-left middle, front-right darkest (light from the top-left). */
export const faces = (c: string) => ({ top: shade(c, -0.18), left: c, right: shade(c, 0.22) });

/** Stroke width at 100% zoom (spec §4.3). */
export const STROKE = 1.5;
