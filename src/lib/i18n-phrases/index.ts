import { builder } from "./builder";
import { debrief } from "./debrief";
import { home } from "./home";
import { player } from "./player";
import { shared } from "./shared";
import type { PhraseGroup } from "./types";

export const PHRASE_GROUPS: PhraseGroup[] = [shared, home, player, debrief, builder];
