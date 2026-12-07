"use client";

import { useEffect, useState } from "react";

/** Reading sizes for the simulation feed (round 6 task 0): A− / A+ steps, in px. */
export const TEXT_SIZES = [16, 18, 20] as const;

export const clampTextStep = (n: number) =>
  Math.max(0, Math.min(TEXT_SIZES.length - 1, Math.round(n) || 0));

export const textSizeKey = (user: string) =>
  `4sim-text-size:${user.toLowerCase()}`;

/** The learner's chosen feed text size, saved per user in this browser. */
export function useTextSize(user: string): [number, (step: number) => void] {
  const [step, setStep] = useState(0);
  useEffect(() => {
    try {
      setStep(clampTextStep(Number(localStorage.getItem(textSizeKey(user)))));
    } catch {
      /* storage blocked: keep the default */
    }
  }, [user]);
  const set = (n: number) => {
    const s = clampTextStep(n);
    setStep(s);
    try {
      localStorage.setItem(textSizeKey(user), String(s));
    } catch {
      /* not saved; still applies for this visit */
    }
  };
  return [step, set];
}
