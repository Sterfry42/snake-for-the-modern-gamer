# Terrain formations

New worlds resolve regional terrain masks before room archetypes. Ordinary `#` collision and biome palettes remain authoritative; no new terrain sprites, elevation or one-way movement rules are introduced.

- One candidate formation per deterministic 8×8 room planning region, with bounded attempts and a rockiness-weighted family selection.
- Nine geometry families: outcrops, mesa, peninsula, escarpment, ridge, spurs, basin/hollow, canyon and mountain. Size, orientation and stepped contour vary by seed; no literal lava or volcano biome is required.
- Solid masks are normalized across internal room seams before projection. Both sides of a seam agree on blockage and a traversable lane must have five safe tiles. Connected, three-tile-wide route backbones are protected from later placement.
- Candidate regions avoid existing town districts/perimeters, regional roads, the starting neighborhood, Elderwood and its immediate cardinal thresholds, Mosaic Coast and oceans. Existing rivers and smaller shared barriers yield to the formation's reserved solid and open lanes where they overlap.
- Classic random obstacles still run on unprotected empty cells; themed room archetypes yield to classic in formation footprints to avoid painting NPCs or facilities into rock.
- Exterior town wall ends may have a 4×4 setback projection, at least five tiles from the perpendicular seam. Gate/road reservations win. Interior walls and visual palettes are unchanged.
- Worlds with an explicit older generation identity (missing `terrainVersion`) retain legacy geography and wall geometry. New identities use version 1. One-way ledges are deferred.

## Atlas

Render actual generated terrain, not an idealized drawing:

```sh
npx tsx scripts/print-terrain-atlas.ts terrain-preview -10 -10 20 20 0 --formation-bounds > terrain.svg
npx tsx scripts/print-terrain-atlas.ts terrain-preview -10 -10 20 20 0 --no-formations > baseline.svg
npx tsx scripts/print-terrain-atlas.ts terrain-preview -10 -10 20 20 0 --no-random > terrain-no-random.svg
```

Arguments are seed, left room, top room, width, height and z. Output is SVG by default; use `--ascii` for terminal output. Metadata and solid fraction go to stderr. The random toggle only disables the ordinary rectangle pass, not older cross-room barriers, forests, trees or structures. Bounds overlays are debug-only.

## Validation

Run the existing format/type/lint/test gates plus:

```sh
npx vitest run src/world/generation/__tests__/terrainFormations.test.ts src/world/__tests__/worldGenerationFairness.test.ts src/world/__tests__/multiRoomStructureGeneration.test.ts
```

The formation tests measure mask-level route detours and compare old/new town geometry, in addition to bidirectional seam and full-pipeline checks. Audit distribution and actual playability across seeds, especially river intersections, narrow hollows, perimeter approaches, long snakes, and hosted generation latency. Initial rockiness values, shape weights and footprint size ranges are tuning defaults, not final balance.
