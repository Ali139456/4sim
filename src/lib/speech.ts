"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "./types";
import { SPEECH_LOCALE } from "./i18n";

// Browser Web Speech API. Works in Chrome and Edge; other browsers hide the mic button.
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult:
    | ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

function getRecognitionCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as
    (new () => Recognition) | null;
}

export function useSpeechInput(lang: Lang, onText: (text: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const cb = useRef(onText);
  cb.current = onText;

  useEffect(() => {
    setSupported(Boolean(getRecognitionCtor()));
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = SPEECH_LOCALE[lang];
    r.interimResults = false;
    r.continuous = false;
    r.onresult = (e) => {
      const text = Array.from(e.results)
        .map((res) => res[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (text) cb.current(text);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  }, [lang]);

  const stop = useCallback(() => {
    rec.current?.stop();
    setListening(false);
  }, []);

  return { supported, listening, start, stop };
}

export interface SpeechHooks {
  onStart?: () => void;
  /** A word starts: its position in the text (drives the talking character's lip-sync, PRD M03). */
  onWord?: (charIndex: number, charLength: number) => void;
  onEnd?: () => void;
  /** Voice tone for the character's emotion (PRD M04). */
  tone?: { rate: number; pitch: number };
}

export function speak(text: string, lang: Lang, hooks: SpeechHooks = {}) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = SPEECH_LOCALE[lang];
  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.startsWith(SPEECH_LOCALE[lang].slice(0, 2)));
  if (voice) u.voice = voice;
  if (hooks.tone) {
    u.rate = hooks.tone.rate;
    u.pitch = hooks.tone.pitch;
  }
  u.onstart = () => hooks.onStart?.();
  u.onboundary = (e) => {
    if (e.name && e.name !== "word") return;
    const len =
      e.charLength || (text.slice(e.charIndex).match(/^\S+/)?.[0].length ?? 1);
    hooks.onWord?.(e.charIndex, len);
  };
  u.onend = () => hooks.onEnd?.();
  u.onerror = () => hooks.onEnd?.();
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}
