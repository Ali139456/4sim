// Safety-sign pictograms in the spirit of ISO 7010 (shape and colour code), drawn here from simple
// shapes. They are our own drawings, not copies of the standard's artwork (see public/factory/CREDITS.md).

import type { ReactElement } from "react";

export const SIGN_KINDS = [
  "exit",
  "extinguisher",
  "first_aid",
  "eyewash",
  "ear_protection",
  "mask",
  "hard_hat",
  "warning",
  "forklift",
  "no_entry",
] as const;
export type SignKind = (typeof SIGN_KINDS)[number];

export const SIGN_NAMES: Record<SignKind, string> = {
  exit: "Emergency exit",
  extinguisher: "Fire extinguisher",
  first_aid: "First aid",
  eyewash: "Eye wash",
  ear_protection: "Wear hearing protection",
  mask: "Wear a mask",
  hard_hat: "Wear a hard hat",
  warning: "General warning",
  forklift: "Forklift traffic",
  no_entry: "No entry",
};

const GREEN = "#15803D";
const RED = "#DC2626";
const BLUE = "#1D4ED8";
const YELLOW = "#EAB308";
const W = "#FFFFFF";
const K = "#111827";

/** Head with a face, used by the "wear" signs (blue circle). */
const head = (extra: ReactElement) => (
  <g>
    <circle cx="12" cy="11" r="4.2" fill={W} />
    <path d="M6.5 21 C7 16.5 17 16.5 17.5 21 Z" fill={W} />
    {extra}
  </g>
);

/** The pictogram in a 24 × 24 box. */
export function SignGlyph({ kind }: { kind: SignKind }): ReactElement {
  switch (kind) {
    case "exit":
      return (
        <g>
          <rect width="24" height="24" rx="2" fill={GREEN} />
          <rect x="15" y="4" width="6" height="16" fill="none" stroke={W} strokeWidth="1.6" />
          <circle cx="9" cy="6" r="2" fill={W} />
          <path d="M9 8.5 L7 13 L10 14 L8 19 M7.5 11 L4 12 M9.5 10 L12.5 12" stroke={W} strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </g>
      );
    case "extinguisher":
      return (
        <g>
          <rect width="24" height="24" rx="2" fill={RED} />
          <rect x="9" y="8" width="6" height="12" rx="2" fill={W} />
          <path d="M11 8 V5.5 H14 M14 5.5 L17 7.5" stroke={W} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      );
    case "first_aid":
      return (
        <g>
          <rect width="24" height="24" rx="2" fill={GREEN} />
          <path d="M10 5 H14 V10 H19 V14 H14 V19 H10 V14 H5 V10 H10 Z" fill={W} />
        </g>
      );
    case "eyewash":
      return (
        <g>
          <rect width="24" height="24" rx="2" fill={GREEN} />
          <path d="M4 12 Q12 5 20 12 Q12 19 4 12 Z" fill={W} />
          <circle cx="12" cy="12" r="2.4" fill={GREEN} />
          <path d="M8 4 v2.5 M12 3 v2.5 M16 4 v2.5" stroke={W} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case "ear_protection":
      return (
        <g>
          <circle cx="12" cy="12" r="12" fill={BLUE} />
          {head(
            <g>
              <path d="M7.2 11 C7.2 5 16.8 5 16.8 11" stroke={W} strokeWidth="1.4" fill="none" />
              <rect x="5.6" y="9.5" width="2.6" height="4.5" rx="1" fill={W} stroke={BLUE} strokeWidth=".8" />
              <rect x="15.8" y="9.5" width="2.6" height="4.5" rx="1" fill={W} stroke={BLUE} strokeWidth=".8" />
            </g>,
          )}
        </g>
      );
    case "mask":
      return (
        <g>
          <circle cx="12" cy="12" r="12" fill={BLUE} />
          {head(<path d="M9 12 H15 L14 15 H10 Z" fill={BLUE} />)}
        </g>
      );
    case "hard_hat":
      return (
        <g>
          <circle cx="12" cy="12" r="12" fill={BLUE} />
          {head(<path d="M7 10 C7 4.5 17 4.5 17 10 H18.5 V11 H5.5 V10 Z" fill={W} stroke={BLUE} strokeWidth=".8" />)}
        </g>
      );
    case "warning":
      return (
        <g>
          <path d="M12 1.5 L23 22 H1 Z" fill={YELLOW} stroke={K} strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="11" y="8" width="2" height="8" fill={K} />
          <rect x="11" y="17.5" width="2" height="2" fill={K} />
        </g>
      );
    case "forklift":
      return (
        <g>
          <path d="M12 1.5 L23 22 H1 Z" fill={YELLOW} stroke={K} strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="7" y="13" width="7" height="4.5" fill={K} />
          <rect x="9" y="10" width="3.5" height="3" fill="none" stroke={K} strokeWidth="1.2" />
          <path d="M15 9 V18.5 H18.5" stroke={K} strokeWidth="1.2" fill="none" />
          <circle cx="8.5" cy="18.5" r="1.3" fill={K} />
          <circle cx="12.5" cy="18.5" r="1.3" fill={K} />
        </g>
      );
    case "no_entry":
      return (
        <g>
          <circle cx="12" cy="12" r="11" fill={W} stroke={RED} strokeWidth="2.6" />
          <path d="M4.5 4.5 L19.5 19.5" stroke={RED} strokeWidth="2.6" />
          <circle cx="12" cy="8" r="2" fill={K} />
          <path d="M12 10.5 V15 M10 19 L12 15 L14 19 M9.5 12.5 H14.5" stroke={K} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </g>
      );
  }
}

/** A sign at a screen point, `size` px wide, optionally dimmed (not lit). */
export function SignPlate({ kind, x, y, size, dim }: { kind: SignKind; x: number; y: number; size: number; dim?: boolean }) {
  const s = size / 24;
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${s})`} opacity={dim ? 0.55 : 1}>
      <rect x="-1" y="-1" width="26" height="26" rx="3" fill="#FFFFFF" stroke="#334155" strokeWidth={1.5 / s} />
      <SignGlyph kind={kind} />
    </g>
  );
}

export const isSignKind = (k: unknown): k is SignKind => typeof k === "string" && (SIGN_KINDS as readonly string[]).includes(k);
