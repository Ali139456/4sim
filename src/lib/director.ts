// The Director (PRD A22, A41): decides who speaks next, keeps lines short, stops characters
// talking over each other and keeps the run inside the authored flow. Plain code, no AI.

import type { Agent, Run } from "./types";

export const DIRECTOR = {
  /** Most characters who answer one learner message. */
  maxResponders: 2,
  /** Most interjections (a character not addressed joining in) per learner message. */
  maxInterjections: 1,
  /** Chat messages at one decision before the Director nudges the learner to decide. */
  nudgeAfter: 4,
  /** Words per line. */
  maxWords: 60,
};

const EVERYONE = /\b(everyone|everybody|all of you|team|guys|folks|kaikki|kaikille|όλοι|όλους|tutti|svi|svima)\b/i;

const firstName = (a: Agent) => a.name.split(/\s+/)[0];
const mentions = (text: string, a: Agent) => {
  const n = firstName(a).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:@|\\b)${n}\\b`, "i").test(text);
};

/**
 * Who answers the learner's message, in order. The addressed character first; characters named
 * in the message (or "@Name") next; "everyone" brings in the one who spoke least recently.
 */
export function planTurn(message: string, talkTo: string, cast: Agent[], run?: Pick<Run, "events">): string[] {
  const named = cast.filter((a) => mentions(message, a)).map((a) => a.id);
  const order = [...new Set([...(named.length && !named.includes(talkTo) ? named : [talkTo, ...named])])].filter((id) => cast.some((a) => a.id === id));
  if (order.length < DIRECTOR.maxResponders && EVERYONE.test(message)) {
    const last = (id: string) => (run ? run.events.map((e) => (e.kind === "agent" ? e.agentId : "")).lastIndexOf(id) : -1);
    const others = cast.filter((a) => !order.includes(a.id)).sort((a, b) => last(a.id) - last(b.id));
    if (others[0]) order.push(others[0].id);
  }
  return order.slice(0, DIRECTOR.maxResponders);
}

/**
 * After a character spoke: does someone they named react? Only cast members who were not part of
 * this turn, and only one per learner message.
 */
export function interjector(reply: string, speakerId: string, cast: Agent[], alreadyInTurn: string[]): Agent | null {
  return cast.find((a) => a.id !== speakerId && !alreadyInTurn.includes(a.id) && mentions(reply, a)) ?? null;
}

/**
 * Where the story last moved: the first event of `blockId`, else the newest event tied to a block
 * (a decision block adds no event of its own while it waits).
 */
function since(run: Pick<Run, "events">, blockId: string | null | undefined): number {
  let from = blockId ? run.events.findIndex((e) => "blockId" in e && e.blockId === blockId) : -1;
  if (from < 0)
    for (let i = run.events.length - 1; i >= 0; i--) {
      const e = run.events[i];
      if ("blockId" in e && e.blockId) {
        from = i;
        break;
      }
    }
  return Math.max(0, from);
}

/** Learner chat messages sent since the story last moved. */
export function chatsAt(run: Pick<Run, "events">, blockId: string | null | undefined): number {
  return run.events.slice(since(run, blockId)).filter((e) => e.kind === "learner" && !e.blockId).length;
}

export const DIRECTOR_TAG = "[director] ";

/** Time to remind the learner that the team is waiting for their decision? Once per block. */
export function needsNudge(run: Pick<Run, "events">, blockId: string | null | undefined): boolean {
  if (chatsAt(run, blockId) < DIRECTOR.nudgeAfter) return false;
  return !run.events.slice(since(run, blockId)).some((e) => e.kind === "system" && e.text.startsWith(DIRECTOR_TAG));
}
