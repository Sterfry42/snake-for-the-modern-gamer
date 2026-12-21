# Watt the Snek

The reference build is `too-big-to-snek` at `5391e739276e1d74141e3dd165075ef7eca18156`. The new field keeps the original solar angles, shadow heights, sprite projections, three samples per tile and linear texture filter.

## Try it

- Use SnakePhone → Light to toggle a short directional beam. Turn the snake to aim. The Traveler Lantern remains steady and hands-free. Home lamp switches use the existing deed state.
- Compare clear night (23% darkness) with a storm on the grassland (35%), Sable Depths (92%) and the pitch-black treasure cave (98%). Darkness here means the field's ambient overlay before local sources, contact shade and scene tint. Actual monitor luminance varies.
- Drive in the rain, look across a room boundary in survey view, and compare the tavern with a closed shop. Watch for stale light when a moving source leaves a room.
- Compare the two views using the same lamp. The first-person renderer samples light at tile centers. Stylized post, window and crystal details are overhead artwork.
- Run `node scripts/lighting-lab.mjs` in a checkout containing the baseline commit, then open `dist/lighting-lab.html`. Pass an alternate Git ref to compare another compatible field. This local tool bundles the selected revision's field and atmosphere resolver against the current shared dependencies. The terrain is a diagnostic grid. It omits Phaser, the live scene collector, the HUD and sprite artwork. Move the pointer to carry a light. Use the arrows to aim the phone.

## CPU comparison at `16f5add`

Run `node --import tsx scripts/benchmark-lighting.mjs` at each revision, copying the same harness to the reference checkout. These are medians across three Node 24 runs after 300 warm-up iterations per case. Each run measures 1,200 frames in one 32 by 24 room, including a typed array copy when the image changes. Values are milliseconds per frame. The tail columns are medians of the three within-run 95th percentiles.

| Case | Base mean | New mean | Base p95 | New p95 | Writes per run |
| --- | ---: | ---: | ---: | ---: | ---: |
| 24 steady lights | 0.012 | 0.017 | 0.02 | 0.03 | 0 |
| One flame among 24 | 0.044 | 0.014 | 0.20 | 0.05 | 200 |
| Moving nine-tile light among 24 | 0.538 | 0.212 | 0.86 | 0.36 | 1,200 |
| Five moving lights plus one flame among 24 | 0.952 | 0.412 | 1.52 | 0.68 | 1,200 |
| Sun advancing every frame | 0.322 | 0.118 | 0.61 | 0.19 | 1,200 |

Stationary bookkeeping rose by about 0.005 ms in this sample. The unchanged field still skips all texture writes. Moving lights subtract their previous footprint and add the new one. Only touched samples are composited. Sun rays stop at the maximum possible projection of geometry actually present. This last improvement depends on the room's tallest obstacle. The measurement excludes source discovery, field construction, actual GPU uploads, draw calls and browser frame pacing.

## ROT.js experiment

With a separate checkout of ROT.js at `46782e2`, run `node --import tsx scripts/benchmark-rot-lighting.mjs /path/to/rot.js/dist/rot.js`. The comparison uses twelve six-tile lights with one moving in a repeated circuit. On this host the game field averaged 0.096 ms, ROT precise shadowcasting 0.327 ms and two-pass ROT lighting 0.439 ms. These methods have different falloff and resolution. ROT emits tile callbacks while the game computes sub-tile RGBA. Treat these results as a workload comparison only.

The production renderer uses the existing Phaser texture path with contact shade, a small same-side fill, reflective water highlights and localized glow. There is no additional fullscreen shader pass or radiosity simulation. Run a browser profiler on a busy town and a nine-room survey before drawing conclusions about end-to-end frame time.
