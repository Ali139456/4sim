# Virtual factory: design note (Step 0)

**For:** `4SiM_CLAUDE_virtual_factory_spec.md` v1.0. **Date:** 8 December 2026. **Code base:** `main` at `28cacb1` (round 6 merged and live).

**Status:** waiting for the owner's approval. No feature code has been written.

## 1. Prerequisites (§0.3)
All three are met:
- **Round 6 task 0 (player layout)** is merged.
- **Round 6 task 1 (new seed, store v9)** is merged.
- **Tests:** 258 unit tests and 18 end-to-end tests pass, also against the live site.

## 2. Where things go

| Part | Place | Notes |
|---|---|---|
| Types and zod schema | `src/lib/factory/types.ts`, `src/lib/factory/schema.ts` | zod 3 is already a dependency. |
| Pure logic | `src/lib/factory/` | `iso.ts` (projection), `match.ts` (markers to hazards), `hunt.ts` (scoring), `conditions.ts`, `versions.ts`, `observe.ts` (`{state.x}` text). Later `engine/` (phase 2, run in a Web Worker). |
| Asset drawings | `src/lib/factory/assets/registry.ts`, `palette.ts`, `types/*.tsx` | One file per asset type; `generic_box` is the fallback. |
| Store slice | `src/lib/store.ts` | Adds `factories: Factory[]` (working copies) and `factoryVersions: Record<id, Record<version, Factory>>`. |
| Migration v9 → v10 | `src/lib/store.ts` | Adds the seed factories (`src/lib/demo/factories.json`). Nothing the user made is touched. |
| Reset demo data | `resetDemo` in `src/lib/store.ts` | Also resets factories and factory versions. |
| Scenario link | `Scenario.factory?: ScenarioFactoryLink` in `src/lib/types.ts` | Optional, so scenarios without a factory behave exactly as before. |
| Player | `src/components/factory/*` | `PlantView` (SVG), `ListView`, `InspectPanel`, `HuntTools`, `FactoryStep`, `Tour`. The player page (`src/app/app/play/[id]/page.tsx`, 2,900 lines) only gains a "Story / Factory" switch above the feed. The full-width step mode loads with `next/dynamic` on first use, so scenarios without a factory download none of this code (§10.2). |
| Factory steps | One new block type, `"factory"`, with `data.step`: `walk`, `hunt`, `measure`, `run` or `vsm` | The builder palette shows them as five separate blocks. One runner and inspector branch keeps `BlockType` and route analysis simple. |
| Builder | New route `/app/factories` (list) and `/app/factories/[id]` (editor), in the educator and admin navigation (`AppShell`) | In the scenario builder, the Details tab gets a "Factory" section: pick a factory, the pinned version, "newer version available", and start overrides. Ready checks extend `validateScenario` (`engine.ts`) and `scenarioIssues` (`routeAnalysis.ts`). |
| Decision effects | `DecisionOption.factorySet?: {assetId, state}[]` | See §4 for how the spec's `factory.flag` maps onto existing variables. |
| Check blocks | `ConditionSubject` gains `"factory"`, plus `data.factoryCheck` | Checks: `hazardsFound`, `criticalMissed`, `assetState`, and `lastRun.metric` (phase 2). Handled in `evaluateCondition`. |
| Events | `StoryEvent.factoryTarget?` and `factorySet?` | Applied in `applyStoryEvent`. |
| Indicators | New `IndicatorRule` kinds | `visited_zone`, `inspected_asset`, `found_hazard`; later `measured`, `ran_line`. Handled in `indicatorMet`. |
| Run log | `RunEvent` gains `factory_enter`, `factory_move`, `factory_inspect`, `factory_mark`, `factory_unmark`, `factory_hunt_done`, `factory_set` | Phase 2 adds `factory_measure`, `factory_run` and `factory_vsm_submit`. `Run` gains `factoryId`, `factoryVersion` and `factoryState` (current asset state). |
| Scoring | `scoreRun` in `engine.ts` | Factory step scores join the 40% part next to written answers (§8.1). They are rule-scored, so they never stay "pending". `shownScore` is unchanged. |
| Exports | `researchExport.ts` | New run-log kinds, new columns (hunt recall and precision, critical missed), xAPI verbs `experienced` and `answered` with factory extensions, and codebook rows. `exportXlsx.ts` gets the same columns. |
| Scenario export/import | `scenarioIo.ts` | `BUNDLE_VERSION` goes from 2 to 3. The bundle carries the pinned factory version. Version 1 and 2 files still import. An id clash imports as a copy, as scenarios do today. |
| Agent context | `agentPrompt.ts` | A location block of at most 600 characters, plus the "don't point out hazards" rule in `agentSystemPrompt`. Every provider (Gemini, Vertex) builds its prompt there, so the rule reaches all of them. |
| i18n | New phrase group `factory` in `src/lib/i18n-phrases` | Factory labels and texts are data and are translated later with the scenario translation feature (F22). |

## 3. Versioning (§2.4)
**How scenarios work today:**
- A published scenario has a `version`.
- Editing it keeps the published copy in `scenario.live`, so learners keep playing that copy. "Publish" raises `version` and clears `live`; "Discard" restores the published copy.
- Runs store `scenarioVersion`.

**Factories will use the spec's model instead:**
- `factories[]` holds the editable working copy.
- "Publish factory" raises `version` and saves a frozen copy in `factoryVersions[id][version]`.
- A scenario pins `factory.factoryVersion`. The player always loads the frozen copy, never the working copy, so editing a factory cannot change a live scenario.
- When a newer version exists, the builder shows "Newer factory version available: update?" and then re-runs the Ready checks.
- Runs store `factoryId`, `factoryVersion` and the asset state, so trainer review and research exports show exactly what the learner saw.
- Delete is blocked while a published scenario pins the factory.
- **To save space,** old versions that no scenario and no stored run uses are removed when a new one is published.

## 4. Store size (§2.5)
**Measured** on the live site (`educator@4sim.demo`, fresh demo, 8 Dec 2026): the store holds **199 KB** of JSON (about 400 KB as the browser counts it, UTF-16).

| Part | Size |
|---|---|
| Scenarios | 147 KB (each big demo is 26–42 KB) |
| Knowledge | 29 KB |
| Agents | 17 KB |
| Everything else | under 6 KB |

**Expected** with 6 factories (5 seeds and 1 made by an educator):
- One factory is about 20–35 KB (60–90 assets, zones, people and hotspots with texts).
- Working copies plus one frozen version each comes to about 6 × 2 × 30 KB = **≈ 360 KB**.
- Each run adds about 2–5 KB of factory events.
- **Total: about 0.6 MB, roughly 12% of the 5 MB budget.**

There are no images in the store, because the drawings are code. A unit test will fail if a seed factory grows past 60 KB.

## 5. Conflicts with the current code, and what I propose

1. **Hotspots "never sent to the client" (§3.3).** The app has no server for content: the whole scenario, hotspots included, already sits in the browser's store, just as decision feedback and test answers do today. **Proposal:** keep hazard data out of every rendered prop, attribute and accessibility label. Matching runs through a pure function the UI calls, and the anti-spoiler test checks the DOM and the accessibility tree. A learner who reads localStorage with developer tools could still find hazards. That is already true for every answer in the app, and it can only be closed by the shared database (out of scope).
2. **Sync (§0.4: no sync changes).** `/api/sync` syncs only scenarios, agents, knowledge and runs. Seed factories ship in code, so every browser has them. **Factories an educator makes stay in that browser** until sync is extended in a later database task. Scenario export/import carries the factory, so files still move between browsers.
3. **`factory.flag` and the spec's `flag` condition.** Scenarios already have story variables (`ScenarioVar`, `VarChange`) with checks. **Proposal:** a factory flag *is* a story variable. Decision options keep using `sets`, and the `flag` condition reads `run.vars`. This avoids a second flag system.
4. **Icons.** The spec names Tabler (`@tabler/icons-react`, MIT). The app already uses `lucide-react` (ISC licence, MIT-like and permissive), which has stopwatch, gauge, counter, file and warning icons. **Proposal:** use lucide and add no new package. I will record lucide in `public/factory/CREDITS.md` as an ISC exception to the "CC0, public domain or MIT" rule. Tell me if you prefer Tabler.
5. **Five new node types vs one.** **Proposal:** one `"factory"` block with a `step` field (see §2). The builder still shows five palette entries, so authors see no difference.
6. **"N hazards in this zone remain" (level 1).** Showing a count per zone gives a hint by design. It is the spec's own level 1 rule, so I keep it at level 1 only, and the anti-spoiler test runs at levels 2 and 3.
7. **Seed facts: the spec vs the scenarios** (the scenario wins, as the spec says):
   - **Kari.** The scenario says Kari *raised the alarm threshold* two months ago. It does not say he bypassed the alarm. Also, the filter was last changed 17 months ago (the interval is 12), and the alarm went off 14 times last month. Hazard 4 will be described this way.
   - **Tiina** is the occupational health nurse. She stands in the corridor as a visiting provider, which fits.
   - **No repair event in the Health scenario.** The spec has `d3` "Stop single-person lifting" set the lifter to working "after the repair event", but the scenario has only one event ("Overheard in the break room"). **Proposal:** `d3` option `o1` sets the lifter to `repair: "ordered"` (the 85 € seal from the noise document). A new event, firing three decisions later, sets `working: true`.
   - **Hazard 4 is a dust hazard,** filter `"new"` comes from `d4` option `o1` ("Find out from Kari…"), and the helical block comes from `d7` option `o1`.
   - **The Lean numbers match the documents:** 8 steps totalling 95 min, demand A 40 / B 30 / C 25 / D 20 / E 15 / F 10, and 75 h a week. The "2 quick-change plates in the tool store" are not in any Lean document or character secret yet. In F18 they will become an observation only, with no new fact given to any character.
8. **One small extra need.** The decision, event and run types must accept factory fields while older stored data stays valid. All new fields are optional, and the v10 migration only adds data.

## 6. Plan after approval
I will build phase 1, tasks **F1 → F10**, in order:
- one commit per task, with unit tests;
- the full test suite before each commit;
- a plain-language summary after each task.

I will stop at **Gate A** for a demo with you and the professor before starting phase 2 (F11–F18).
