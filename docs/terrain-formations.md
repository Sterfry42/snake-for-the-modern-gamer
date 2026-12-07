# Terrain formations

The version-1 implementation described below resolved regional terrain masks before room archetypes. See Geography 2.0 / 3.0 for the current default. Ordinary `#` collision and biome palettes remain authoritative; no new terrain sprites, elevation or one-way movement rules are introduced.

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

## Geography 2.0 / 3.0

New identities use `terrainVersion: 2`; version 1 remains the original bounded 8×8-region formation algorithm and version 0 omits formations and exterior towers. Version 2 samples rockiness, ruggedness, moisture and relief continuously with deterministic lattice interpolation. Biome palettes bias (but do not exclusively own) shape families. A 12×12 region can contain a primary compound landscape plus one nearby subordinate formation, with a common landscape ID. New open-space families include valleys, saddles, meadows, ravines, basin networks and calderas. The geometry remains grid-native ordinary walls. Seam strips use joint normalization rather than unconditionally extending every encountered rock tile. Specialized transitions remain excluded.

The planning dependency is geography → eligible town sites → road segments → room projection. The existing four district modules can occupy compact 2×2 or linear 1×4 / 4×1 cores. The exterior ring participates in site rejection; the site score favors less rugged locations. Roads search entry-aware states with terrain cost and test the exact five-tile segment footprint against planned rock, never intentionally clearing formation walls. Existing smaller cross-room barriers yield coherently to the formation; rivers terminate before a formation and resume beyond it rather than stamping through rock. Local village, dig-site, camp and farm selection is modestly biased by nearby terrain.

Atlas diagnostics observe actual RoomGenerator pipeline stages without changing gameplay snapshots. The audit reports shared seams, run-ups, retained classic obstacle cells, lost planned rock, blocked protected routes, connected components, enclosed ordinary floor candidates, 3×3 clearance fraction, sampled actual detour ratios and a midpoint-blocked alternative-route probe. These are static walking diagnostics, not proof that every long snake, actor, car, portal or post-generation WorldService feature can traverse the region.

```sh
npx tsx scripts/print-terrain-atlas.ts geography-preview -12 -12 24 24 0 --formation-bounds --audit --routes > geography.svg
npx tsx scripts/print-terrain-atlas.ts geography-preview -12 -12 24 24 0 --protected --classic --rockiness > debug.svg
npx tsx scripts/print-terrain-atlas.ts geography-preview -12 -12 24 24 0 --terrain-version=1 > geography-v1.svg
```

All outputs use the actual room pipeline. Regression coverage is in `src/world/generation/__tests__/geographyV2.test.ts`; the original version-1 fixture tests explicitly select version 1 so their original assertions remain intact. SVG overlays are opt-in and diagnostics go to stderr. `--no-formations` also disables geography-aware settlement/road planning for comparison. Use fresh runs to test V2; do not migrate existing cached room geometry mid-world. Ledges, cave shortcuts, player-facing geographic names and discovery remain deferred.


## Geography 2.1 inspection

Modern (terrain version 2) generation now tries a major formation before related
minor features, retries rejected footprints at smaller sizes, and may add up to
three neighboring formations under the same landscape identity. The regional
budget and all existing mask, seam and route validators remain in force.

Atlas JSON includes `audit.planningRegions` (per-family attempts, acceptances,
rejection reasons and planning milliseconds), `rockyRooms` and
`rockyFormationRooms` (rockiness at least 45 among sampled ordinary rooms), and
`specialSeamGroups` (biome pair, issue kind and edge tiles). Region timing is
recorded at plan creation and is not the same as per-room stage latency. Inspect
both before increasing budgets further.

Modern rivers derive finite paths from a coarse source lattice, favor lower
relief and higher moisture, share canonical edge lanes, and may branch. They avoid
formation footprints and specialized biome transitions instead of restarting on
the far side of a rock mass. This is terrain-guided routing, not a full drainage
simulation. Existing protected passages and later room safety operations retain
authority.

Compare multiple 40-by-40 seeds with normal and --no-random atlases; compare
formation coverage (initial target 8–15%), rocky coverage (20–35%), family
distribution, detours, seam violations, classic obstacles, and regional timing.
Terrain version 2 geometry changes with this tuning; regenerate cached rooms
consistently when inspecting rather than combining old and new atlases.


The atlas also reports attempted/accepted footprint histograms, successful
size fallbacks, geometry-validation time, regional substep totals/maxima,
and shared/mismatched water lanes. The water counters include all water
tiles (including ocean and authored water), not just modern rivers.
Special-seam groups distinguish town gates, one-sided reservations,
two-sided reservations and unreserved lanes; these are audit categories,
not automatic exemptions. Modern rivers select seam lanes outside the
canonical entrance reservation where possible and terminate in small pools.


## Geography 2.2 — scale and continuity

Version 2 now distinguishes the bounding rectangle from actual claimed rooms.
Large primary candidates can retain a connected compatible subset of their
rectangle; unclaimed rooms are never painted, and exposed five-tile rims and
incomplete corner junctions remain open in the formation mask. Occupancy and
connectivity are measured on claimed rooms. The planner searches for a larger
primary before settling for a small provisional candidate, with family-specific
minimum room counts for major landforms. Subordinate features retain the
regional budget. No global presence-probability increase was made.

Moist valley, ravine, canyon, meadow and basin-network candidates can contain
a three-tile-wide regional channel spanning multiple claimed rooms. The wet
mask is accepted only if it passes the same connectivity, seam and
maneuverability checks as the dry mask. Failed wet candidates remain dry.
Planned water is protected, audited separately and avoided by road placement;
it is not yet connected into the external river network. A minority of ordinary
river sources now produce longer, wider channels with expanded terminal pools.

Road searches reuse invariant segment-fit and terrain results within a block,
avoid re-searching failed endpoint pairs as the available graph shrinks, and
prune states that cannot reach the destination within the existing room limit.
Town internal seams use both district templates to retain mutually safe lanes,
with a minimal three-wide fallback corridor where feasible. Closed gates and
locked doors retain their existing authority. Modern ocean shore corners use
a shared four-room land check and fixed five-tile shore width.

The atlas `--formation-bounds` overlay traces actual claimed-room boundaries.
Inspect `audit.footprintSizes`, `formationWaterCells`, `lostPlannedWater`,
`specialSeamGroups` and regional timing. The existing detour probe still
measures the enclosing rectangle, which can include unclaimed rooms.

```sh
npx vitest run src/world/generation/__tests__/geographyV2.test.ts src/world/generation/__tests__/terrainFormations.test.ts src/world/__tests__/worldGenerationFairness.test.ts src/world/__tests__/multiRoomStructureGeneration.test.ts
npx tsx scripts/print-terrain-atlas.ts geography-preview -20 -20 40 40 0 --formation-bounds --audit --routes > geography-2.2.svg
```

Use a fresh version-2 world. These changes alter deterministic geometry for
version-2 identities; version 0 and 1 remain on their legacy algorithms.


## Geography 2.3 — natural geography and hydrology

Modern ocean-ocean transitions no longer reserve generic land openings.
Coast corners and two-room ship decks provide actual physical crossings;
their transition contracts describe terrain-owned run-ups without carving
new floor. Coast profiles vary with seeded noise while sharing corner caps.
Land-ocean transitions retain the ordinary shoreline access contract.

Large primary footprints grow a connected subset around a scored nucleus,
even when the entire candidate rectangle was eligible. Rock prefers relief
and rockiness; lake families prefer moisture and lower relief. Ordinary
lakes, great lakes and connected lake networks are selected within the
existing regional formation budget and project as water through the same
occupancy, connectivity, seam and route validators as rock. They require
connected water geometry; no isolated islands are created deliberately.
Local optional lakes are larger and irregular, and reject candidates that
fragment existing traversable floor. Legacy local ponds remain unchanged.

Rivers keep canonical straight seam leads and bridge positions but use
seeded bent tile-level paths within each room. Some major rivers terminate
in irregular lake-sized pools. Independent regional lakes are not yet
connected to the external river path network. Classic obstacle counts scale
with the geography field, without increasing the regional formation
presence probability. Settlement clustering and vegetation remain deferred.

Validate with fresh worlds and the existing atlas commands. Check
formation water retention, ordinary seam flags, ocean deck/shore lanes,
protected run-ups, classic obstacle coexistence and road performance.


## Cartography and regional crossings

The pause-menu World Atlas uses a fixed 4×4 tile aggregation of known room snapshots, with biome-derived background tints and coverage-based water, rock, structure and bridge layers. It retains the existing zoom, room selection, roads, claims, farms and quest markers. The tactical minimap is unchanged. Atlas rendering does not generate rooms; summaries are cached by room/layout identity.

Modern canyon walls use stepped variation, tapered ends and side ravines. Valley channels bend inside rooms while preserving straight five-tile seam leads. Regional lake and valley masks can contain five-wide bridge decks, and lakes can contain protected island land with a bridge to shore. Bridge approaches reserve five dry tiles; the optional features are accepted only if the regional seam and existing route validators pass. Rejected variants fall back to the original lake or dry/wet valley. Island buildings and NPCs are not authored by this pass. Inspect `formationBridgeCells`, `formationIslandCells`, `lostPlannedBridge` and `footprintSizes` island/crossing flags, along with the existing water and run-up audit.
