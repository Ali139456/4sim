// Clean-up and checks on a character's generated line, after the model wrote it. Pure and
// provider-free, so the server applies exactly what the unit tests check.

const WORD = "[\\p{L}\\p{N}]";
/** `>` or `**` with a letter or digit on both sides, e.g. the "2>**0**19" seen in round 6. */
const INSIDE_WORD = new RegExp(`(?<=${WORD})(?:>|\\*\\*)+(?=${WORD})`, "gu");

/**
 * Remove quote and bold markers that ended up inside a word or number (round 6 task 2).
 * Normal `**bold words**` stay. Line-start `>` quote markers go too: the player's Markdown has no
 * block quotes, so they would show as a literal ">". An unpaired `**` left over would show as
 * literal stars, so then all `**` go. `fixed` says whether anything changed (for the log).
 */
export function cleanReplyMarkup(text: string): {
  text: string;
  fixed: boolean;
} {
  let out = text.replace(INSIDE_WORD, "");
  out = out.replace(/^[ \t]*>+[ \t]?/gm, "");
  if ((out.match(/\*\*/g)?.length ?? 0) % 2) out = out.replace(/\*\*/g, "");
  return { text: out, fixed: out !== text };
}
