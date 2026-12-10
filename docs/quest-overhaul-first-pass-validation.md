# Quest overhaul: first-pass validation

## Playtest checklist

- Start a fresh run. Find a notice board, accept Novice Eater, eat five world apples. Confirm progress begins at zero, HUD uses the name, and the reward is delivered once.
- Visit a wizard or potion maker. Profession quests are offered by a stable per-actor chance or trust; not every NPC has work. Read the introductory tome / Phase Potion recipe, and brew at the existing bench or provided portable station.
- Catch a qualifying fish before talking to a fisherman. Accept The Big One and confirm the NPC acknowledges existing progress and pays out immediately.
- Find a farming village with three empty teaching plots. Accept A Helping Hand from a resident/shopkeeper; plant and water each assigned plot. Confirm other fields remain private, repeated watering is not extra progress, and crops remain after completion. Save/reload mid-quest and repeat in multiplayer.
- Find a moleman dig site and accept Museum Curator. Recover two distinct artifacts in real excavations. The authoritative minigame owns the recovery counters.
- Open World > Quests with more than five accepted quests. Check active/completed/inactive sections, click to select/track/untrack, read objectives and rewards, and check map filtering. A non-geographic tracked quest must not display unrelated markers.
- Test a staged adventure, a story chapter, and Starforged Heliopause. Check return markers, quest history, and save/restore.

## Scope and remaining work

- Retired quest IDs remain registered so previous saves/rewards still resolve. Suspended regional/garden/bird-watcher offers need live system verification or replacement. Kappa and Tanuki keep their contextual encounter paths.
- Bounties remain once-per-run, as the existing controller is ID-based. Repeatable contracts/delivery, more advanced farming orders, specific treasure hunts, and authored regional storylines need another pass.
- Profession offers currently use deterministic actor eligibility plus trust, not a complete per-NPC quest-instance scheduler. Giver metadata is stored for the journal; existing staged adventures still need actor-bound turn-in migration.
- Quest cap raised to 12 for optional quests. Required wedding progression may exceed the cap.
- UI copy/reward previews are curated first-pass metadata, not yet a fully declarative objective/reward system. Full localization and UI layout/controller validation remain.
- No claim of passing tests or successful in-game validation: run the test suite and play through the scenarios above.

## Second pass additions

- Board bounties recur on a subsequent world day. One current cycle per quest ID; the journal shows the persistent completion tally. Repeat acceptance resets the progress baseline.
- Mappers now offer The Gilded Remains: a marked surface chest, with a new destination if a room cannot support it. The old generic two-chest quest is retired but remains registered.
- Farming villages offer Growing Pains (harvest three self-planted crops) and Harvest Order (deliver four units of a selected seasonal crop; all quality grades count). The latter consumes produce only after a valid NPC handoff, and tracks the giver's known location.
- Test an authored adventure from a mobile NPC, move/relocate the NPC, and confirm its explicit completion verb and map marker follow the correct giver. Static old-save quest givers retain room-based fallback. Wedding and radioactive escape keep their specialized flows.
- Test stale offers when another player fills teaching plots before acceptance; they should be rejected without creating a stranded quest.

No local test execution was possible through the GitHub connector. The local environment cannot resolve github.com to clone the repository; the existing CI workflows target main. No regional quests with unverified counters were re-enabled.
