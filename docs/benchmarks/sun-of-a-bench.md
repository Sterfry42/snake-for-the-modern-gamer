# Sun of a Bench

## Reproduce a spike

Run with Node 22+ and an installed project. Keep the machine idle and alternate revisions. For older revisions, copy the benchmark script into the same scripts directory. Do not compare simultaneous test and benchmark runs.

```sh
node --import tsx scripts/benchmark-sun.ts 300 80
node --import tsx scripts/benchmark-sun.ts 300 80 --spread --trace
node --cpu-prof --import tsx scripts/benchmark-sun.ts 300 80
node --import tsx scripts/benchmark-lighting.ts
npx playwright test tests/e2e/profile.smoke.spec.ts --project chromium
```

The first argument is the number of measured steps per scenario, the second is the number of added commuters. Both simulations warm up for 40 steps. Use the printed zero-based step index to reproduce an outlier. In the world and actor stages, logical time in milliseconds is (step + 41) × 100. Trace mode attaches actor telemetry to the four slowest ticks. Compare total time to actor time, path counts, materializations, schedule and offscreen times. Snapshot and hydration splits in the combined row are from the **same step**. Profiling and tracing add overhead. Inspect a CPU profile in DevTools to distinguish JavaScript hot paths from GC and runtime pauses.

- World uses the 225-room living-world lab with seed `living-world-1`. This intentionally runs multiple populated rooms at high fidelity. It is heavier than ordinary single-player play.
- Gameplay uses `local-step-benchmark`, 128 historical rooms and the public actor clock. Commuters are added before room entry so real NPC bodies participate. Movement is measured separately, with revival on death as in the local-step benchmark. The combined row models a full publication on every actor step, independent of the actual network cadence.
- Compare actor hashes at equal step counts and equal scene settings. The digest covers IDs, presence, goals, relationships and memory. It is a regression signal, not a full replay proof.
- Lighting measures a 32 × 24 CPU field, with separate sun changes, 12 flickering lamps, one moving lamp among 12 and cache hits. It excludes texture upload, GPU and simulation. Use the browser harness for frame pacing.

## Initial comparison against ede6ab8

Two alternating pairs of 300 measured steps on the same virtual Linux host. Values below are milliseconds, shown in run order. No telemetry or CPU recording was enabled for these timings.

| Stage | Baseline median | Branch median | Baseline p95 | Branch p95 |
|---|---|---|---|---|
| World | 37.09 / 37.73 | 16.85 / 23.61 | 58.44 / 56.14 | 26.21 / 43.59 |
| Actor clock | 3.32 / 2.88 | 2.81 / 2.14 | 6.12 / 5.04 | 6.52 / 3.94 |
| Snapshot | 2.36 / 2.05 | 2.20 / 1.68 | 4.36 / 3.72 | 4.87 / 2.80 |
| Hydrate | 4.39 / 3.66 | 4.07 / 3.40 | 7.29 / 6.58 | 9.46 / 5.28 |
| Actor plus snapshot and hydration | 10.29 / 8.87 | 9.44 / 7.28 | 16.08 / 13.20 | 21.05 / 11.49 |
| Movement | 0.15 / 0.14 | 0.15 / 0.13 | 1.33 / 0.51 | 1.05 / 0.36 |

All four runs ended with 287 world actors and 245 materialized, digest `9e0ed07b35025e8d`. The gameplay room had 81 materialized actors, digest `e12850a08e5a379c`. World ticks improved in both pairs. Gameplay tails were variable. One combined p95 exceeded the 16.67 ms budget for an entire 60 Hz frame even before rendering.

In a separate baseline 100-step spread CPU trace, 2,294 of 5,229 samples under advanceLivingWorld included syncTown. Build per-sync location indexes and only construct complete residents on first insertion. Retain schedule merging on every visit. In crowded rooms scatter listeners into five-tile neighborhoods in stable order, reuse position snapshots and reject ineligible conversations before querying threats. No deferred relationship decisions. Hydration still spends much of its time in structuredClone. Keep the ownership boundary intact until a separate experiment verifies mutation isolation.

## Lighting contract

The local renderer projects shadows from walls, tree canopies and town buildings using dawn, day and dusk progress. Weather attenuates direct light. Underground rooms, interiors, night and eclipses exclude direct sunlight. Static fixture visibility and moving light visibility are cached separately from solar projection. The overhead texture uses three samples per tile axis, while first-person walls and floors sample the same model in the current room. Shadows stop at room boundaries. This is visual only. No changes to stealth, spawning, saved state, network traffic or the world's clock.
