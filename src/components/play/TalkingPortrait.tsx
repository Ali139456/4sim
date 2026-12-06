"use client";

// A talking character (PRD M03 a): a drawn face in the character's colour that blinks and moves
// its mouth with the text-to-speech voice, word by word. The caption is always shown.

import type { Agent } from "@/lib/types";
import { cn } from "@/components/ui";

export interface Speaking {
  agentId: string;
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

export function TalkingPortrait({ agent, speaking, className }: { agent: Agent; speaking: Speaking; className?: string }) {
  const word = speaking.at >= 0 ? speaking.text.slice(speaking.at, speaking.at + speaking.len) : "";
  const shape = mouthFor(word);
  const before = speaking.at >= 0 ? speaking.text.slice(0, speaking.at) : "";
  const after = speaking.at >= 0 ? speaking.text.slice(speaking.at + speaking.len) : speaking.text;
  return (
    <div className={cn("flex items-center gap-4 rounded-2xl border border-line bg-surface/95 p-3 shadow-lg backdrop-blur", className)} role="status" aria-live="off">
      <svg viewBox="0 0 100 100" width={76} height={76} aria-hidden className="shrink-0">
        <defs>
          <radialGradient id={`face-${agent.id}`} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#fde7d6" />
            <stop offset="100%" stopColor="#f2c9a8" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill={agent.color} opacity="0.25" />
        <path d="M18 92 Q50 70 82 92 L82 100 L18 100 Z" fill={agent.color} />
        <ellipse cx="50" cy="52" rx="27" ry="31" fill={`url(#face-${agent.id})`} />
        <path d="M23 46 Q26 18 50 19 Q74 18 77 46 Q70 30 50 31 Q30 30 23 46 Z" fill="#3b2f2a" />
        <g className="portrait-blink">
          <ellipse cx="40" cy="51" rx="3" ry="3.4" fill="#2a2320" />
          <ellipse cx="60" cy="51" rx="3" ry="3.4" fill="#2a2320" />
        </g>
        <path d="M35 44 Q40 42 45 44 M55 44 Q60 42 65 44" stroke="#3b2f2a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d={MOUTH[shape]} fill={shape === "closed" ? "none" : "#8a3b3b"} stroke="#8a3b3b" strokeWidth="1.8" strokeLinejoin="round" className="transition-all duration-75" />
      </svg>
      <div className="min-w-0 flex-1">
        <div className="text-[12px] font-semibold" style={{ color: `color-mix(in srgb, ${agent.color} 70%, var(--ink))` }}>
          {agent.name}
        </div>
        <p className="mt-0.5 line-clamp-3 text-[13.5px] leading-snug text-ink-2">
          {before}
          {word && <mark className="rounded bg-brand-soft px-0.5 text-ink">{word}</mark>}
          {after}
        </p>
      </div>
    </div>
  );
}
