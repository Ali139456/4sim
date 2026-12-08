// People on the plan (spec §3.4): a flat standing figure in the character's colour with PPE layers.
// Origin = the point between the feet; the figure is about 1.75 m tall at 100% zoom.

import type { ReactElement } from "react";
import { Z_UNIT } from "../iso";
import type { Ppe } from "../types";
import { shade, type Palette } from "./palette";

export type Pose = "stand" | "carry" | "operate";

export const PPE_NAMES: Record<Ppe, string> = {
  hard_hat: "Hard hat",
  ear_muffs: "Ear muffs",
  ear_plugs: "Ear plugs",
  mask: "Dust mask",
  gloves: "Gloves",
  glasses: "Safety glasses",
  hi_vis: "High-visibility vest",
  none: "No protective equipment",
};

/** A person figure. `color` is the character's colour (shirt). */
export function PersonFigure({
  ppe,
  color,
  pal,
  pose = "stand",
}: {
  ppe: Ppe[];
  color: string;
  pal: Palette;
  pose?: Pose;
}): ReactElement {
  const H = 1.75 * Z_UNIT; // ≈ 60 px
  const u = H / 60;
  const has = (p: Ppe) => ppe.includes(p);
  const s = (n: number) => n * u;
  const stroke = { stroke: pal.stroke, strokeWidth: 1.2, strokeOpacity: 0.6 };
  const headY = -H + s(7);
  const armUp = pose === "carry" || pose === "operate";
  return (
    <g>
      <ellipse cx={0} cy={0} rx={s(9)} ry={s(3.5)} fill={pal.shadow} />
      {/* legs */}
      <rect x={s(-5)} y={-H + s(36)} width={s(4.4)} height={s(24)} rx={s(1.5)} fill={pal.rubber} {...stroke} />
      <rect x={s(0.6)} y={-H + s(36)} width={s(4.4)} height={s(24)} rx={s(1.5)} fill={pal.rubber} {...stroke} />
      {/* torso */}
      <rect x={s(-7)} y={-H + s(15)} width={s(14)} height={s(23)} rx={s(4)} fill={color} {...stroke} />
      {has("hi_vis") && (
        <g>
          <path d={`M${s(-7)} ${-H + s(17)} h${s(14)} v${s(18)} h${s(-14)} Z`} fill={pal.safety} opacity={0.92} />
          <rect x={s(-7)} y={-H + s(27)} width={s(14)} height={s(2)} fill={pal.steel} />
          <rect x={s(-7)} y={-H + s(31)} width={s(14)} height={s(2)} fill={pal.steel} />
        </g>
      )}
      {/* arms */}
      {armUp ? (
        <g>
          <rect x={s(-11)} y={-H + s(17)} width={s(4)} height={s(13)} rx={s(2)} fill={color} {...stroke} transform={`rotate(-25 ${s(-9)} ${-H + s(17)})`} />
          <rect x={s(7)} y={-H + s(17)} width={s(4)} height={s(13)} rx={s(2)} fill={color} {...stroke} transform={`rotate(25 ${s(9)} ${-H + s(17)})`} />
        </g>
      ) : (
        <g>
          <rect x={s(-11)} y={-H + s(16)} width={s(4)} height={s(19)} rx={s(2)} fill={color} {...stroke} />
          <rect x={s(7)} y={-H + s(16)} width={s(4)} height={s(19)} rx={s(2)} fill={color} {...stroke} />
        </g>
      )}
      {/* hands */}
      {(() => {
        const handY = armUp ? -H + s(29) : -H + s(36);
        const hx = armUp ? s(14) : s(9);
        const c = has("gloves") ? pal.info : pal.skin;
        return (
          <g>
            <circle cx={-hx} cy={handY} r={s(2.4)} fill={c} {...stroke} />
            <circle cx={hx} cy={handY} r={s(2.4)} fill={c} {...stroke} />
          </g>
        );
      })()}
      {pose === "carry" && (
        <rect x={s(-18)} y={-H + s(24)} width={s(36)} height={s(5)} fill={pal.wood} {...stroke} transform={`rotate(-8 0 ${-H + s(26)})`} />
      )}
      {/* head */}
      <circle cx={0} cy={headY} r={s(6.5)} fill={pal.skin} {...stroke} />
      {!has("hard_hat") && <path d={`M${s(-6.5)} ${headY - s(1)} C${s(-6)} ${headY - s(8)} ${s(6)} ${headY - s(8)} ${s(6.5)} ${headY - s(1)} Z`} fill={shade(pal.wood, 0.55)} />}
      {has("glasses") && <rect x={s(-5.5)} y={headY - s(1.6)} width={s(11)} height={s(2.6)} rx={s(1)} fill={pal.ink} opacity={0.8} />}
      {has("mask") && <path d={`M${s(-4.5)} ${headY + s(1)} h${s(9)} l${s(-1)} ${s(4)} h${s(-7)} Z`} fill={pal.white} {...stroke} />}
      {has("hard_hat") && (
        <g>
          <path d={`M${s(-7)} ${headY - s(2)} C${s(-7)} ${headY - s(11)} ${s(7)} ${headY - s(11)} ${s(7)} ${headY - s(2)} Z`} fill={pal.safety} {...stroke} />
          <rect x={s(-8.5)} y={headY - s(2.5)} width={s(17)} height={s(1.8)} rx={s(0.8)} fill={pal.safety} {...stroke} />
        </g>
      )}
      {has("ear_muffs") && (
        <g>
          <path d={`M${s(-6.8)} ${headY} C${s(-6.8)} ${headY - s(10)} ${s(6.8)} ${headY - s(10)} ${s(6.8)} ${headY}`} stroke={pal.danger} strokeWidth={s(1.6)} fill="none" />
          <rect x={s(-9)} y={headY - s(3)} width={s(4)} height={s(6.5)} rx={s(1.6)} fill={pal.danger} {...stroke} />
          <rect x={s(5)} y={headY - s(3)} width={s(4)} height={s(6.5)} rx={s(1.6)} fill={pal.danger} {...stroke} />
        </g>
      )}
      {has("ear_plugs") && !has("ear_muffs") && (
        <g>
          <circle cx={s(-6.6)} cy={headY + s(0.5)} r={s(1.4)} fill={pal.orange} />
          <circle cx={s(6.6)} cy={headY + s(0.5)} r={s(1.4)} fill={pal.orange} />
        </g>
      )}
    </g>
  );
}
