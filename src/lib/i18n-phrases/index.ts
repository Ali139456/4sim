import { builder } from "./builder";
import { debrief } from "./debrief";
import { home } from "./home";
import { player } from "./player";
import { round5Results } from "./round5Results";
import { shared } from "./shared";
import { staffClasses } from "./staffClasses";
import { staffQuality } from "./staffQuality";
import { staffResults } from "./staffResults";
import type { PhraseGroup } from "./types";

export const PHRASE_GROUPS: PhraseGroup[] = [
  shared,
  home,
  player,
  debrief,
  builder,
  staffResults,
  staffClasses,
  staffQuality,
  round5Results,
];
