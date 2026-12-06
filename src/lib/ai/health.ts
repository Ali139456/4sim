// Is the AI working right now? (round 5, task 17). The "AI is offline" banner follows real calls,
// not only the configuration check: a successful reply hides it at once. Pure logic + a tiny store.

export interface AiHealth {
  /** From /api/ai/status: true/false, or null while unknown (not answered yet, or the check failed). */
  configured: boolean | null;
  /** Time of the last AI call that succeeded / failed (ms). */
  lastOk?: number;
  lastFail?: number;
}

export type AiBanner = "live" | "offline" | "unknown";

/**
 * What the player shows:
 * - "live" once an AI call succeeded (and none failed since), or the provider reports it is set up;
 * - "offline" when no key is set, or the last call failed;
 * - "unknown" while nothing is known yet: no banner either way.
 */
export function aiBanner(h: AiHealth): AiBanner {
  const ok = h.lastOk ?? -1;
  const fail = h.lastFail ?? -1;
  if (ok >= 0 && ok >= fail) return "live";
  if (fail > ok) return "offline";
  if (h.configured === false) return "offline";
  if (h.configured === true) return "live";
  return "unknown";
}

/** Record the outcome of an AI call (pure). */
export const noted = (h: AiHealth, ok: boolean, at = Date.now()): AiHealth =>
  ok ? { ...h, lastOk: at } : { ...h, lastFail: at };

// ------------------------------------------------------------------ a tiny shared store

let state: AiHealth = { configured: null };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const getAiHealth = () => state;
export function subscribeAiHealth(f: () => void) {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}
export function setAiConfigured(configured: boolean | null) {
  if (state.configured === configured) return;
  state = { ...state, configured };
  emit();
}
export function noteAiCall(ok: boolean) {
  state = noted(state, ok);
  emit();
}
/** For tests. */
export function resetAiHealth() {
  state = { configured: null };
  emit();
}
