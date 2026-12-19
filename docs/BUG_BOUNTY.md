# Snake for the Modern Gamer — Bug & Optimization Bounty

> Running repository audit ledger.  
> **IDs are stable**: do not renumber when items are fixed or new items are found.  
> Resolved items are archived at the bottom as one-line summaries; full audit evidence for them lives in git history.  
> Prioritization favors **player-facing product regressions, major FPS/runtime scaling problems, save reliability, and deterministic simulation** over cleanup.

## Priority Legend

- **P0 — Fix first:** Major player-facing regression, save/data-loss risk, or severe simulation inconsistency.
- **P1 — High:** Large FPS/runtime win, long-run degradation, determinism problem, or important system inconsistency.
- **P2 — Medium:** Noticeable bug/performance issue with narrower scope or requiring a targeted repro.
- **P3 — Cleanup:** Legacy/dead paths, misleading architecture, small memory leaks, docs, and migration debt.

## Confidence Legend

- **Confirmed:** Root cause visible directly in code.
- **High confidence:** Architecture strongly supports the bug; targeted repro should be added.
- **Repro needed:** Plausible bug from the code path; verify with an automated/in-game repro before changing behavior.
- **Cleanup:** Not currently a player-facing defect, but worth removing to reduce future bugs.

---

# Open Items

| Order |  ID | Priority | Why                                                                      |
| ----: | --: | -------: | ------------------------------------------------------------------------ |
|     1 | #14 |    P3    | Two NPC interaction architectures still run in parallel (root class behind #1–#3). |

## #14 — Two NPC interaction architectures still run in parallel

**Status:** Confirmed  
**Area:** Interaction architecture  
**Impact:** Migration hazard (root class behind the #1–#3 shop regressions)

Unified relationship interaction runs before several older bespoke handlers.

**Fix direction:** Move all special behavior into one canonical actor interaction system, then delete legacy fallbacks.

**Progress (bounded slice):** Option *construction* is now canonical — `buildRelationshipPopupOptions()` in `src/scenes/snakeSceneActorInteractionSupport.ts` owns the popup's option order, no-menu fallback, disabled-option `-closed` mapping, and pickpocket gating; `SnakeScene.actorInteractionOptions()` only gathers inputs, the dead `shouldSuppressGenericTownOption` husk is deleted, and seven new tests in `snakeSceneActorInteractionAdapter.test.ts` pin the assembly. Dispatch now routes `inspect`, `give-gift`, and every `quest:*` action through `ACTOR_INTENTS`/`GameInteractionMenus.act()` validation (dynamic `quest:` actions accepted by the protocol and gated by the enabled-menu check in `act()`); `inspect` renders the canonical menu description and `give-gift` opens the gift state. Remaining hazard: the bespoke `if (id === ...)` chain in `snakeScene.ts` and the special-shop routing (garage, maneuver trainer, village/goblin shops) still sit outside `ACTOR_INTENTS`/`GameInteractionMenus.act()` validation, and remains actions are still dispatched outside the relationship popup.

---

# Cross-Cutting Root Causes

## 1. “Tick” has no single meaning

The game contains multiple clock domains. The dangerous part is not having multiple clocks; it is moving values between them without explicit units. Prefer names such as `durationMs`, `remainingActionSteps`, `remainingActorSteps`, `manualTurns`. Avoid generic `ticks` unless the clock domain is explicit in the type/name.

## 2. Presentation still mutates simulation

Fixed for cosmetics (#44/#45), but the architectural rule stands:

> **Presentation may observe simulation. Presentation must not advance or create authoritative simulation state.**

This matters for eventual multiplayer/replay support.

## 3. “Current room” optimizations coexist with run-lifetime global registries

Hot paths still risk `getAll().filter(...)` or scans over all cached rooms. Indexes and compressed historical state are becoming necessary, not premature optimization (see #41).

## 4. Persistence is not canonical

The desired architecture (see #33):

```text
Runtime systems
    ↓
Canonical Save Snapshot Builder
    ↓
Validation / size checks
    ↓
Serialized write queue
    ↓
Durable storage
```

No gameplay subsystem should directly choose which persistence backend/schema it writes.

---

# Profiling / Regression Tests Worth Adding

## Frame-rate invariance suite

Run equivalent simulations for a fixed real duration at 30/60/75/120/144 FPS and assert identical or intentionally bounded results for movement counts, fishing outcomes, timed buffs, vehicle obstacle courses, and gameplay RNG sequences.

## Long-run scaling suite

Progressively larger runs (50/250/1,000+ actors) measuring scene-update CPU, actor clock CPU, village presentation CPU, snapshot build count, save JSON size, and save write latency.

## Save torture suite

Rapid quick-save, manual save overlapping autosave, quota exhaustion, large construction/actor state, cross-room Minecraft edits, dirty chunk eviction, save/load RNG continuity, catch journal persistence, autosave skill-tree persistence.

---

# Next Audit Targets

Continue the bounty hunt in these areas:

1. **Load correctness:** every saved subsystem should round-trip exactly.
2. **Death / revival / reset:** stale state surviving resets, duplicated rewards, missing cleanup.
3. **Skill/equipment modifiers:** duplicate application, restore-order bugs, frame/tick unit mismatches.
4. **Construction/gardening:** per-frame work, stale room caches, save bloat, duplicated authored/runtime state.
5. **Combat:** bullet/enemy/hazard clocks, cooldown units, room-transition edge cases.
6. **World generation:** deterministic vs sequential RNG use, cache mutation, regeneration after load.
7. **Shops/interactions:** continue the ActorSystem migration audit beyond garage/goblin/village.
8. **Renderer:** actual RenderTexture/static-layer caching, first-person render ownership, object-pool churn.
9. **Session snapshots:** quantify snapshot build frequency and move toward one snapshot per publish boundary.
10. **Long-run memory:** Maps/Sets/timers/listeners that grow for the lifetime of the scene/run.

---

# Resolved Ledger (archived)

IDs are stable and never reused. The 2026-10-05 audit pass resolved the items below; full original findings remain in git history at this file's earlier revisions.

- **#1 / #2 / #3 (P0):** Special garage, village, and goblin services now route ahead of generic shops, including actor-menu Shop choices.
- **#4 / #42 (P1):** Village/biome ambience uses a bounded 60 Hz accumulator; resident effect probabilities account for elapsed time.
- **#5 / #6 / #7 / #8 / #9 / #10 (P1):** Retained static render textures, conditional first-person construction, observation-only minimap reads, retained minimap terrain, cached presentation geometry/spatial data, single first-person render owner.
- **#11 / #43 (P1):** Room-indexed actor queries and revision-aware retained semantic presentation; positions/bobbing remain live.
- **#12 / #13 (P2):** Live pause/title getters; queued masonry expiry with structured coordinates (also fixes colon-containing layer IDs).
- **#15 / #16 / #17 / #18 (P3):** Removed legacy movement/tick aliases, canonical minimap runtime flags, corrected quest ownership/path documentation.
- **#19 / #20 / #23 / #24 (P0):** Preserved scheduler remainder/phase, fixed-step fishing, elapsed Minecraft hunger, millisecond Kami buffs.
- **#21 / #22 / #25 / #26 / #27 (P1/P2):** One snapshot per clock publication, retained Minecraft HUD/listeners, conditional manual-clock redraws, fishing listener cleanup, intermediate car collision substeps.
- **#28 / #29 / #40 (P1/P2):** Indexed actor work sets and bounded hot room working set. Cold room archives preserve world history; construction saves omit recomputable geometry.
- **#30 / #31 (P2/P1):** Bounded notification dedupe; event-aware 30 Hz archaeology publication with one snapshot.
- **#32 / #34 / #35 / #39 (P0):** Global serialized save writes, prepared subsystem state, awaited initial save, automatic quota recovery. Retains at most 20 runs and five checkpoints per run.
- **#36 / #37 / #38 (P0):** Cross-room Minecraft persistence and hydration, protected edited/restored chunks, fishing journal round-trip.
- **#46 (P1):** Minecraft survival loop restored. Interactions resolve through `getEffectiveBlock()` (override layer + generated chunks); deterministic trees with leaf-seed drops; bare-hand mining for tier ≤ 1 blocks; hand-crafting UI (X key) plus full-recipe table UI; `craft()` now consumes real ingredients (partial stacks no longer free); placement consumes held items via `HELD_BLOCK_SOURCES` item→block mapping; farmland tilling wired to dirt/grass right-click/R; double drop grants and free-dirt placement fallback removed. Regression suite: `src/minecraft/__tests__/survivalLoop.test.ts`.
- **#44 / #45 (P0):** Independent cosmetic RNG and saved gameplay RNG state.
- **#46 follow-up (P2):** Minecraft block grid and hover outline rendered below the opaque room floor (depth 3/4 vs. floor RenderTexture 9.99), so no breakable blocks were visible in Minecraft mode. Moved both into the (9.99, 14.99) band as `MINECRAFT_BLOCK_DEPTH` (12) / `MINECRAFT_HOVER_DEPTH` (13) — above the floor, below walls and all gameplay sprites — and raised block fill alpha 0.35→0.6 (outline 0.5) for readability. Regression suite: `src/minecraft/__tests__/renderLayer.test.ts`.
- **#46 follow-up (P2) — exit + breakability punch list:** (1) Leaving Minecraft mode left the block grid painted over the snake room because the depth-12 block Graphics is only wiped inside `render()`; `MinecraftFeature.onRender` now calls `renderLayer.clear()` whenever `minecraftMode` is off — a clean break with no lingering blocks. (2) `toggleMode`'s exit branch now calls `saveToScene`, so inventory/blocks/mobs/time are staged into the `minecraft.save` flag on the way out. The landscape was never actually re-created on re-entry (chunks persist in the in-memory `ChunkManager`; only `restoreFromScene` on new-game/character-load clears them, terrain is deterministic, edits mark chunks dirty and are eviction-protected) — the "recreated" feel was the stale-render residue plus first-ever visibility after the depth fix. (3) Added a shared `getBlockBreakability()` gate (`breakable`/`too-hard`/`unbreakable`) in `blockInteraction.ts`, reused by `tryBreakBlock` and the render layer; the hover outline is now tinted green/amber/red so players can see which blocks they can break without wasting a swing. The hover itself was never fed — `MinecraftFeature.updateHoveredBlock()` existed but had no caller, so there was no highlight at all; `onRender` now polls `scene.input.activePointer` every frame and feeds it in (polling beats a `pointermove` listener because the world scrolls under a stationary mouse). Regression tests: `src/minecraft/__tests__/renderLayer.test.ts`, `src/minecraft/__tests__/blockInteraction.test.ts`.
- **#46 follow-up (P2) — sky overlay + cursor-targeted mining:** (1) The day/night sky overlay was doubly buried: created at depth 0 (under the opaque floor RenderTexture at 9.99) and left at object alpha 0 (never reset), so the night tint was invisible. It now renders at depth 9.995 — just above the floor, below every obstacle layer (mobs 10, blocks 12, walls 15, snake 22) — and `onRender` sets `setAlpha(1)` while MC mode renders, letting `getSkyAlpha()` drive the tint (0 day → 0.6 night). It washes the ground without ever hiding a real obstacle. (2) Mining targeted the wrong tile: `Q` (`handleKeyboardBreak`) broke the snake's head tile while the hover highlight followed the mouse cursor, so the visible target never matched what got mined. `MinecraftFeature` now caches the hover as `hoveredTileX/Y` and Q mines that tile (falling back to the head when off-room); the loot popup follows the mined tile. The mouse-break branch was also dead code — gated on `button === 1` (middle click) while the scene only forwards `button === 0` — now fixed to left click, so clicking a block mines it at the cursor. Regression tests: `src/minecraft/__tests__/breakTargeting.test.ts`.
- **#46 follow-up (P2) — MC key fallthrough, Q/R swap, facing-only editing, feedback replay:** (1) Every Minecraft direction press moved two tiles and R announced "Digestive Choice is not unlocked": the MC key block in `handleKeyDown` claimed the key but never returned, so WASD fell through to the manual-hold branch (a second `takeManualTurn` = two tiles per press) and R fell through to `ability.context`. Claimed keys now `preventDefault` and `return` outright; unclaimed keys still fall through. (2) Q and R swapped by user request: Q places, R breaks — `keyActions.ts`, the controller mapping (West places, North breaks), the controls text, the mode-toggle message, and the farming messages all follow. (3) Mouse block editing removed entirely (supersedes the cursor-targeted mining and right-click placement above, by user request): Q and R now always target the tile directly in front of the snake (`head + getDirection()`), the highlight follows the facing tile every frame via `MinecraftFeature.updateFacingTarget()`, `handlePointerDown` is left-click mob fighting only, the scene forwards only `button === 0`, the feature's `hoveredTileX/Y` cache is gone (the render layer owns highlight state), and the `tileToScreen` e2e bridge helper was removed with the last caller. (4) The item-pickup animation replayed on the next move: `SnakeGame.setFlag` queues every gameplay-feedback flag independently of the flag store, and the next authoritative outcome drains that queue back onto the screen — `presentMinecraftFeedback()` now drains `drainGameplayFeedback()` and presents the queue at once, so feedback fires exactly once. Tests: `keyActions.test.ts` (swapped bindings), rewritten `breakTargeting.test.ts` / `placeTargeting.test.ts` (facing-tile-only in all four directions; mouse claims nothing), and rewritten `tests/e2e/minecraft.smoke.spec.ts` (one-tile-per-press movement and a Q/R block round trip in a real browser).
- **#46 follow-up (P2) — MC input work order:** (1) Drops and interaction messages arrived only after the next move: `loot.itemPicked` and `ui.questInteraction` are consumed by the outcome pipeline, which runs only on action steps, while MC interactions run outside it — the scene now calls `presentMinecraftFeedback()` (`presentStepNotifications` + `handlePredationFeedback`) immediately after any claimed MC action, so loot popups and messages appear at once. (2) Nothing could be placed: R was swallowed by the `ability.context` binding before the MC block; right-click never reached the (fully implemented) interaction branch — the scene's `pointer.button !== 0` filter dropped it first, the browser context menu stole the click (`preventDefault` on pointerdown does not stop `contextmenu`; the canvas now has a dedicated listener, active only in MC mode), and an empty target tile returned early before placement could run (the `!blockType` gate moved inside the left-click branch — it also blocked attacking mobs standing on empty tiles). R and right-click now place on the hovered tile, falling back to the tile in front of the snake when there is no hover. (3) The controls text floated in world space: every MC HUD object (controls text, HUD text/bars, palette, crafting container, sky/border overlays) is now pinned with `setScrollFactor(0)`. (4) Q and R were dead: Q is `ability.primary` — `usePrimaryAbility` always returns true, so the skill tree consumed it unconditionally before the MC block; R is `ability.context` (swallowed the same way); F (fishing) also intercepted before the armor keys. Key mapping is now extracted into `src/minecraft/keyActions.ts` — keyboard (`getMinecraftKeyAction`) and controller (`getMinecraftControllerAction`: West breaks, North places) — and routed through `handleMinecraftKey` ahead of the swallowing branches; unclaimed keys (pause, inventory, tabs) still fall through to the shared handlers. Bonus: the Shift+armor-unequip slots were rotated by one (Shift+F dropped the chestplate instead of the helmet) — Shift on an armor key now unequips the slot it equips. Regression tests: `src/minecraft/__tests__/keyActions.test.ts`, `src/minecraft/__tests__/placeTargeting.test.ts`, updated `breakTargeting.test.ts`, and new `tests/e2e/minecraft.smoke.spec.ts` (real right-click placement in a browser).

- **#46 follow-up (P2) — MC audit pass (mobs, chunks, lighting, juice):** (1) Mobs spawned in room-local coordinates, so every chase, attack, and creeper blast landed in rooms away from the origin, and the spawn loop used `cols` for the Y axis, dropping mobs below the floor into dead space; `spawnMobsForRoom` now takes `gridCols`/`gridRows` and spawns inside the room's offset-inclusive world-tile band, and the hostile/passive branches push the actually-spawned mob instead of whatever happened to be first in the map. (2) Mobs drew via raw `mob.x * cellSize` on the scene graphics (depth 10), buried under the semi-transparent block fill; they now render on a dedicated `mobGraphics` at depth 13.5 in room-local space via `RenderContext.mobs`, with colors read from `MOB_DEFINITIONS` through the new `getMobColorHex()` (the feature's private duplicate color map is gone). (3) Blocks and chunk loading ignored the room offset: the render layer drew world tiles at screen position `world * cell` (a whole room off-screen outside the origin) and centered chunk loading on a room-local tile plus a `cell / 2` unit mixup; both now subtract the room origin, fully off-screen cells are culled, and `handlePointerDown`'s room-bounds check compares local tiles (it used to reject every click outside the origin room). (4) Chunk saves carried every block of every dirty chunk and `deserialize` replaced chunks instead of regenerating terrain, so sparse saves left render/walkability holes and saves were bloated; `ChunkState` now tracks the player-made delta (`edits`) and tombstones (`removed`), only dirty chunks serialize, deserialize regenerates terrain before applying the delta, re-placing lifts a tombstone, and mining empty air writes no phantom removal. Mined cells travel to `MinecraftSaveData.removedBlocks` (optional; legacy saves default to `[]`) — previously mined blocks silently resurrected on load. `initFromSave` groups save entries by chunk (the old code hardcoded `/16` and fed single-block entries through). (5) Lighting was dead code: `addLightSource`/`removeLightSource` had zero callers, so the light map was always empty and the `LIGHT_LEVEL_MOB_SPAWN_THRESHOLD` spawn gate never saw a torch. Torch placement (survival + creative), breaking (survival, creative, creeper explosions), and save hydration (torches re-seeded from restored blocks) now wire the lighting system. (6) `handleMobDeath` read the mob after `onMobDeath` removed it, so `mobType` always fell back to `'zombie'` and every kill handed out zombie loot/XP; the lookup now happens before removal. (7) `handleCreeperExplosion` only deleted from `room.minecraftBlocks`, ignoring `chunkManager`, so exploded blocks came back on the next effective-block resolution; explosions now go through `chunkManager.removeBlock` (tombstones included) and drop torch light. A dead `['creeper','cow']` block-type guard (block ids are never mob ids) was removed. (8) `parseRoomCoordinates` used `??`, which does not catch NaN, so non-coordinate room ids ('room1', 'saved-room') poisoned `tileToWorld` and mob spawns with NaN; it now guards with `Number.isFinite`. (9) All juice/particle call sites hand-rolled `tile * cell + cell/2` and ignored the room offset; they now route through `scene.tileToWorld()`. Regression tests: new `roomCoordinates.test.ts`, plus additions to `chunk.test.ts` (delta-only saves, tombstone round-trip, tombstone lifting, no phantom tombstones), `minecraftSave.test.ts` (removedBlocks round-trip + legacy default), `mobManager.test.ts` (world-band spawns, NaN-room guard, `getMobColorHex`), and `renderLayer.test.ts` (offset-room positions, viewport culling, mob layer depth/colors).

**Still open from that pass:** #14 full actor service migration.

Regression coverage from that pass includes quota recovery across runs, concurrent session retention, real browser New Game at quota, archived-room edits after reference collection, non-churning world iteration, masonry layer IDs/rebuilding, car substeps, and geometry-free construction round trips.

- **#47 (P2) — geometry-skill wall code stripped; legacy flags normalized at load:** The geometry branch skills were removed from the catalog with refunds (`src/systems/skillMigration.ts`), but their flags still gated gameplay: `geometry.faultLineEnabled` → `applyFaultLine()`, `geometry.collapseControlEnabled` → `triggerCollapseControl()`, and the `geometry.canEatWalls`/`geometry.terraShield`/`traversal.ghostShield` → `tryConsumeWall()` → `geometry.wallEaten` → `handleWallEaten()`/`geometry.worldEaterReward` chain — unreachable in new runs (no writer exists), yet legacy saves could still carry them through flag-map restore. Stripped: `applyFaultLine`, `triggerCollapseControl`, `handleWallEaten`, and `rechargeTerraShield` (snakeGame); `tryConsumeWall` plus its per-step `geometry.wallEaten`/`geometry.terraShieldTriggered` cleanup and wall-eater branch (snakeState); the whole dead feedback chain (`ui.faultLine`, `ui.wallChomp`, `ui.collapseControl` manifest keys, scene consumers, `juice.wallChomp`/`faultLineSweep`/`collapseControl`, and the `wallChomp` e2e trace entry); and the dead geometry partners in the three surviving equipment branches — masonry OR, seismic-radius sum, and wall-sense base are now equipment-only (one source of truth). `equipment.wallSmiteEnabled` (Jade Katana) is untouched: still live, still achievement-tracked. `loadFromData` now drops `RETIRED_GEOMETRY_FLAG_KEYS` while replaying `data.flags`, so legacy saves behave exactly like new runs. Regression tests: new `src/game/__tests__/retiredGeometryWalls.test.ts` (walls stay lethal under retired flags, grace hold included; fault-line and collapse gates inert; Jade Katana smite still breaks walls; legacy flag maps stripped on load while live equipment flags survive), and the presentation/e2e feedback tests re-vechled off `ui.wallChomp` onto `ui.bombExplosion`.
- **#33 (P0) — one authoritative persistence pipeline; legacy writers dead:** The legacy single-slot writer (`snakeGameSave`) and the V2/session pipeline were both live, so a subsystem could report a save the player's load path never reads, and `loadGameFromSession`'s `loadGame` command resolved against a slot nothing in the V2 world ever wrote. Every `AuthoritativeGameSession` now owns a canonical `SaveStore` — the injected one, or a new `MemorySaveStore` (`src/storage/MemorySaveStore.ts`, structured-clone on save and load) default — and the hidden legacy fallbacks in `save()`/`saveGame()`/`loadGame()`/`hasSave*()`/`clearSave*()` are gone; `setSavedGameData` has zero production callers. The synchronous runtime contract works off the session's checkpoint mirror (`saveGame` publishes it synchronously and queues the store write; `hasSaveSync` reads it; `clearSaveSync` nulls it and queues the store clear), while async `executeCommand` reads the store directly; both paths now bake the character-creation choices from the command payload into the checkpoint (`applySaveChoices`) and restore through one shared `applyLoadedCheckpoint` (the old async path dropped the choices). `SnakeGame.saveGame/loadGame/hasSaveFile/clearSaveFile` survive only as the legacy compatibility adapter (`legacySaveAdapter.test.ts`), and `saveManager.ts` is migration-only. `SaveManagerV2` folds any leftover `snakeGameSave` payload into a `legacy-snakeGameSave` session on first list and removes the key, so pre-migration runs stay loadable. The pause-menu load (`loadGameFromSession`) reads back through `saveManagerV2.loadLatestSaveForRun(currentSessionId)` — the newest save of the current run, falling back to the most recent session — so the SAVE button and the load menu can never disagree; multiplayer keeps the authoritative command path. Regression tests: new `src/session/__tests__/savePipeline.test.ts` (legacy slot stays dead across all three save paths; sync round trip; command choices baked into the stored checkpoint; cross-session restore through a shared store; store-honest has/clear), new `src/storage/__tests__/memorySaveStore.test.ts` (clone isolation, slot independence), and additions to `src/game/__tests__/saveManagerV2.test.ts` (`loadLatestSaveForRun` run-preference and fallbacks, null case, legacy single-slot fold). Existing contracts pass untouched: `localGameSession.test.ts`, `legacySaveAdapter.test.ts`, `authoritativeTransport.test.ts`, `saveWorldDeterminism.test.ts`.
- **#41 (P1) — actor lifecycle tiers; historical actors compressed:** The bounty's disposable tier (pruning dead, unknown, thin enemy/animal actors) already existed, but dead historical actors — corpses and tombstones — stayed in the registry and in saves in full living shape forever: memory, opinions, personality, schedule, goals, combat, brain, soul, and lore accumulated and serialized on every save. `compressHistoricalActor` (`src/actors/actorRegistry.ts`) now defines the compressed historical tier — keeps identity, remains, presence, social links (ally burials read them), flags, and death markers; strips everything a living actor carries for schedules, memories, opinions, goals, and combat — and applies it at three canonical points: the death transition (`preserveActorRemains`), the `toSaveData` boundary, and `loadSaveData` normalization of legacy full-shape corpses. Verified every corpse consumer reads only retained fields (`frontierProps`, the remains interaction menu, `tickFrontierRemains` ally burial, `canInteractWithActor`); no actor revival system exists, so compression is one-way and safe. Regression suite: `src/actors/__tests__/actorHistoryCompaction.test.ts` (death-transition compression, save-boundary compression, legacy load normalization, consumer-field readability, relative save shrink, disposable pruning intact). **Amendment (merge `c4d4a3d3`):** the upstream nemesis-resurrection path (`resurrectConsumedActor` — an eaten bandit can return two days later) invalidated #41's “no actor revival system exists” premise. Compression moved wholly to the save/load boundary: the death transition now keeps the corpse whole, and dead actors carrying `flags.nemesisResurrectionPending` are exempt via `isCompressibleDeadActor`, so a resurrected nemesis returns with memory, opinions, personality, brain, soul, and lore intact. Regression suite grew a death-wholeness case and a nemesis exemption/whole-return case.
- **#48 (P2) — full Playwright suite cured; browser movement is command-driven, not placement-driven:** The “red suite” was six stale or broken specs plus one flake, not a broken game. (1) `clientParity` + `authoritative` movement: browser clients connect with `turnSteps=1` (`WebSocketGameConnection` → `createGameServer` → `session.enableMovementGrace`), which backs `actionElapsed` off by `TURN_COMMIT_GRACE_MS` (120 ms), so the first step never committed inside a single `advance()`; the specs now drive the clock in bounded loops (16 frames at 20 ms) with an early break, leaving the session grace/interval semantics untouched. (2) `agriculture` was a stale test against a redesigned farming system, rewritten for tool-mode farming with an authoritative-tool wait and a produce-count helper. (3) `serverInteractions` room transition: a placed direction alone never moves a session — the movement system needs a queued direction *command*, so the spec presses `ArrowRight` before the bounded `advance()` loop. (4) `specialtyServices` guild: the fixture merchant sat 20 manhattan tiles from the snake against `canInteractWithActor`'s `<= 2` gate; moved to `{6,6}` (the fence-rejection and score assertions were also stale). (5) `specialtyServices` excavation: `pick(page, 'date')` was unreachable — `date` is a `DatingScenePopup` button, not a snake-scene capability option (`isSnakeSceneSupportedActorInteraction` whitelists `romance`), and `getPresentation()` never exposes the dating popup; git archaeology (`git show 9efa3a7a`) proved the step was born stale, so it was deleted — `talk` → foreman bark → `showQuestDialogue` is what sets `quest.title`, which the assertion already checks. (6) `perf.smoke.spec.ts:210` (unicorn glitter ambient) confirmed a load flake, not a defect. Result: full chromium project **36 passed / 1 skipped** (the skip is the intentional `mobileControls` touch-device gate) and chromium-touch **1 passed**; `--workers=1 --reporter=line` is the deterministic triage baseline.
