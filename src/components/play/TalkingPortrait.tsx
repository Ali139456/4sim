"use client";

// A talking character (PRD M03 a): a drawn face in the character's colour that blinks and moves
// its mouth with the text-to-speech voice, word by word. The caption is always shown.

import type { Agent, Emotion } from "@/lib/types";
import { cn } from "@/components/ui";

export interface Speaking {
  agentId: string;
  /** How the character feels: changes the brows, eyes and resting mouth (PRD M04). */
  emotion?: Emotion;
  /** Translated name of the emotion, for the caption. */
  emotionLabel?: string;
  text: string;
  /** Position of the word being spoken (-1 before the voice starts). */
  at: number;
  len: number;
}

/** Mouth shape for a word: open vowels open wide, rounded vowels make an "o", closed for m/b/p. */
function mouthFor(word: string): "closed" | "wide" | "round" | "mid" {
  const w = word.toLowerCase();
  if (!w) return "closed";
  if (/^[mbp]/.test(w) && w.length < 3) return "closed";
  if (/[ouωοу]/.test(w[1] ?? w[0])) return "round";
  if (/[aäáαа]/.test(w)) return "wide";
  return "mid";
}

const MOUTH: Record<ReturnType<typeof mouthFor>, string> = {
  closed: "M40 70 Q50 72 60 70",
  mid: "M40 69 Q50 78 60 69 Q50 73 40 69",
  wide: "M39 67 Q50 84 61 67 Q50 72 39 67",
  round: "M45 68 Q50 80 55 68 Q50 64 45 68",
};

/** Brows, eye height and resting mouth per emotion. */
const FACE: Record<
  Emotion,
  { brows: string; eyeRy: number; rest: string; tint?: string }
> = {
  neutral: {
    brows: "M35 44 Q40 42 45 44 M55 44 Q60 42 65 44",
    eyeRy: 3.4,
    rest: MOUTH.closed,
  },
  stressed: {
    brows: "M35 42 Q40 44 45 45 M55 45 Q60 44 65 42",
    eyeRy: 3.8,
    rest: "M41 71 Q50 69 59 71",
  },
  angry: {
    brows: "M34 41 L46 46 M54 46 L66 41",
    eyeRy: 2.6,
    rest: "M40 72 Q50 67 60 72",
    tint: "#ef4444",
  },
  tired: {
    brows: "M35 45 Q40 44 45 45 M55 45 Q60 44 65 45",
    eyeRy: 1.4,
    rest: "M42 71 Q50 72 58 71",
  },
  relieved: {
    brows: "M35 42 Q40 40 45 42 M55 42 Q60 40 65 42",
    eyeRy: 3.2,
    rest: "M40 68 Q50 76 60 68",
  },
};

export function TalkingPortrait({
  agent,
  speaking,
  className,
}: {
  agent: Agent;
  speaking: Speaking;
  className?: string;
}) {
  const word =
    speaking.at >= 0
      ? speaking.text.slice(speaking.at, speaking.at + speaking.len)
      : "";
  const shape = mouthFor(word);
  const face = FACE[speaking.emotion ?? "neutral"];
  const before = speaking.at >= 0 ? speaking.text.slice(0, speaking.at) : "";
  const after =
    speaking.at >= 0
      ? speaking.text.slice(speaking.at + speaking.len)
      : speaking.text;
  return (
    <div
      className={cn(
        "flex items-center gap-4 rounded-2xl border border-line bg-surface/95 p-3 shadow-lg backdrop-blur",
        className,
      )}
      role="status"
      aria-live="off"
    >
      <svg
        viewBox="0 0 100 100"
        width={76}
        height={76}
        aria-hidden
        className="shrink-0"
      >
        <defs>
          <radialGradient id={`face-${agent.id}`} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#fde7d6" />
            <stop offset="100%" stopColor="#f2c9a8" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill={agent.color} opacity="0.25" />
        <path d="M18 92 Q50 70 82 92 L82 100 L18 100 Z" fill={agent.color} />
        <ellipse
          cx="50"
          cy="52"
          rx="27"
          ry="31"
          fill={`url(#face-${agent.id})`}
        />
        {face.tint && (
          <ellipse
            cx="50"
            cy="60"
            rx="22"
            ry="14"
            fill={face.tint}
            opacity="0.12"
          />
        )}
        <path
          d="M23 46 Q26 18 50 19 Q74 18 77 46 Q70 30 50 31 Q30 30 23 46 Z"
          fill="#3b2f2a"
        />
        <g className="portrait-blink">
          <ellipse cx="40" cy="51" rx="3" ry={face.eyeRy} fill="#2a2320" />
          <ellipse cx="60" cy="51" rx="3" ry={face.eyeRy} fill="#2a2320" />
        </g>
        <path
          d={face.brows}
          stroke="#3b2f2a"
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          className="transition-all duration-300"
        />
        {speaking.emotion === "stressed" && (
          <path d="M71 40 q2 4 0 6 q-2 -2 0 -6" fill="#7dd3fc" />
        )}
        <path
          d={shape === "closed" ? face.rest : MOUTH[shape]}
          fill={shape === "closed" ? "none" : "#8a3b3b"}
          stroke="#8a3b3b"
          strokeWidth="1.8"
          strokeLinejoin="round"
          className="transition-all duration-75"
        />
      </svg>
      <div className="min-w-0 flex-1">
        <div
          className="text-[12px] font-semibold"
          style={{
            color: `color-mix(in srgb, ${agent.color} 70%, var(--ink))`,
          }}
        >
          {agent.name}
          {speaking.emotion && speaking.emotion !== "neutral" && (
            <span className="ml-1.5 font-normal text-muted">
              · {speaking.emotionLabel ?? speaking.emotion}
            </span>
          )}
        </div>
        <p className="mt-0.5 line-clamp-3 text-[13.5px] leading-snug text-ink-2">
          {before}
          {word && (
            <mark className="rounded bg-brand-soft px-0.5 text-ink">
              {word}
            </mark>
          )}
          {after}
        </p>
      </div>
    </div>
  );
}
