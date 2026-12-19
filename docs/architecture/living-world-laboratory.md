# Living world laboratory

Run independently of Phaser, a server, a save file or a playthrough:

```sh
npm run simulate -- --seed living-world-1 --seconds 10
npm run simulate -- --seed living-world-1 --days 1
npm run simulate -- --seed living-world-1 --days 30 --out .simulation-runs/history.jsonl
npm run simulate -- --seconds 30 --goals
```

The default is one in-game day, using the actual atmosphere phase durations. A fixed 15×15 surface region is centered at the origin if it contains a complete living town. Otherwise a separate deterministic membership probe searches outward (default radius 40) and relocates the region around a naturally generated town in the same seed. The real authority generation must independently confirm at least one complete town; there is no forced town or silent seed substitution. Search failure is explicit. Room generation can create connected rooms outside the square, including interiors and chasm previews.

The authority initializes persistent Actors using normal room population and frontier seeding. Settlements, wilderness camps, and subsequently encountered town interiors/frontier parties/conflicts receive detailed NPC simulation. Promotions are sticky, bounded to the region's surface rooms and its town interiors; existing coarse/nearby Actor travel applies elsewhere, and Actors may logically leave the study region. This is an experimental observation policy, not identical to ordinary gameplay. Room generation, population, detailed simulation and cache residency remain separate.

The virtual clock advances by 100 ms without sleeps; it runs atmosphere, Actor scheduling/brains/travel, faction conflicts, frontier parties, Actor projectiles, conversations, rumor and business-recovery paths. A single global Actor tick is used for each step. No fake player or fake exploration is added. The bootstrap player object still exists internally; the lab suppresses player participation on its selected paths. The player action, encounter director, hazard and autonomous legacy enemy/animal clocks are intentionally excluded in this first version: the hazard clock (`hazardClockStep`) is player-head centric (temperature, radiation, lightning and traffic versus the bootstrap snake), and legacy enemy/animal movement duplicates Actor brains. The `run.start` record declares both `clocks` and `excluded` explicitly, and `scripts/simulate-living-world.test.ts` pins them so this declaration cannot drift from the docs. Exploration-gated raids, event expiry and other visit-count logic retain their real gates; the lab does not change them to create more activity. It is not yet an all-systems or perfect playerless simulation.

## Output contract

Every line is a JSON object with schema-independent envelope `seq`, `simMs`, `type`, `data`. The first run.start record declares schema 1, the actual clock and fidelity policies, Node version and Git HEAD when available. No human prose is mixed into the file. The writer batches up to 256 KiB (or one larger record), does not overwrite an existing file, flushes at checkpoints, and closes on completion or failure. Ctrl+C is handled at the next cooperative yield. Wall timings and production event wall timestamps are retained; compare virtual times for simulation chronology.

- `region.selected`: actual seed, region coordinates, full natural town descriptors.
- `actor.initial/created/delta/removed`: raw canonical Actor fields, including position, health, combat, memories, opinions, relationships, goals, flags, dialogue and inventory. A delta contains changed fields with previous and next values (an absent JSON key represents undefined). These capture committed registry mutations, not arbitrary in-place mutations; periodic checkpoints provide complete Actor state.
- `actor.telemetry`: unfiltered existing telemetry, including actual goal reasons, travel failures, conversation lines where supplied, combat and per-tick metrics.
- `goal.began/ended`: commitment identity changes; ended means replaced, cleared or removed, not proof of successful completion. Target-position-only updates remain in raw deltas.
- `world.event`: raw event at emission before bounded in-game event logs can evict it.
- `faction.state`, `rumor.state`: changed raw state sampled at each completed 100 ms quantum; `scenario.phase` records observed faction-event phase transitions.
- `fidelity.focus`, `scope.enter/exit`: detailed-room promotions and observed coordinate travel across the study boundary.
- `world.phase`, `checkpoint.*`: atmospheric transitions, full Actor and system checkpoints, changed room snapshots by revision, with explicit removal records. Room snapshots are sampled, not every tile mutation.
- `invariant.violation/cleared`: concrete mismatches between an Actor's canonical room and presence room, checked once per virtual second and at completion.
- `performance.sample`, `simulation.end`, `run.error`: runtime cost and run status.

Console output contains only region/scenario/phase milestones, goal counts, concrete invariant failures, and final throughput. Use `--goals` to print every commitment change (slower). The JSONL stream remains equally deep without it. No narrative generator, scoring, or speculative behavioral judgments are included.

The laboratory is meant for natural experiments; not a replacement for production gameplay stories. To compare runs use the exact seed, branch, region, duration and policy, and ignore wall-time-only fields. Deterministic replay of the complete game has not been established by this tool.
