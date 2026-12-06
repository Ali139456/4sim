// Story events: what the learner sees when one fires (round 5, task 1). Pure functions, unit-tested.

import type { StoryEvent } from "./types";

/**
 * The message card shown to the learner: the "Message to the learner" text, or, for older data
 * where the message was typed into the character line with no speaker, that line.
 */
export const eventMessage = (
  ev: Pick<StoryEvent, "text" | "line" | "agentId">,
) =>
  ev.text?.trim() ? ev.text : !ev.agentId && ev.line?.trim() ? ev.line : "";

/** The line a character says when the event fires (only with a speaker). */
export const eventLine = (ev: Pick<StoryEvent, "line" | "agentId">) =>
  ev.agentId && ev.line?.trim() ? ev.line : "";

/** Something the learner notices when the event fires: a message, a character line, a block or a sound. */
export const eventHasMessage = (ev: StoryEvent) =>
  !!(eventMessage(ev) || eventLine(ev) || ev.insertBlockId || ev.audio);
