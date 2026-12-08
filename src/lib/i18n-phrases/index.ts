import { builder } from "./builder";
import { debrief } from "./debrief";
import { home } from "./home";
import { paging } from "./paging";
import { player } from "./player";
import { round5Player } from "./round5Player";
import { round5Results } from "./round5Results";
import { round5Builder } from "./round5Builder";
import { round6Player } from "./round6Player";
import { round6Scoring } from "./round6Scoring";
import { factory } from "./factory";
import { factoryEditor } from "./factoryEditor";
import { shared } from "./shared";
import { staffClasses } from "./staffClasses";
import { staffQuality } from "./staffQuality";
import { staffResults } from "./staffResults";
import { restyleA } from "./restyleA";
import { restyleB } from "./restyleB";
import { restyleC } from "./restyleC";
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
  paging,
  round5Player,
  round5Results,
  round5Builder,
  round6Player,
  round6Scoring,
  factory,
  factoryEditor,
  restyleA,
  restyleB,
  restyleC,
];
