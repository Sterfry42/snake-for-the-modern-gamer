# Tile and Decoration Update

## Visual contract

- Snake remains a tile-based game: a 24px grid, clearly filled and outlined solid barriers, readable passages, familiar player/food contrast.
- Prop artwork is a small transparent pixel motif, ordinarily contained within one cell. Decoration does not imply a new interaction, collision, safe area, or inventory item.
- Preserve the existing ordinary wilderness barrier appearance and biome-specific treatments. Specialized restaurant and garage walls add restrained internal texture while retaining their original fill and outline.
- Distinguish the underlying terrain, its gameplay tags, and its decorative appearance. Never reassign a legacy glyph globally just to fix one structure.

## Implementation

`src/ui/spriteRecipes/structurePropArt.ts` contains the reusable prop catalogue. New art uses a six-pixel motif within the existing eight-pixel sprite grid, so the object has surrounding ground. The existing furniture recipe registers these variants. Both top-down and first-person presentation use the same contextual resolver, `src/ui/presentation/roomDecoration.ts`. Existing layouts and metadata are retained rather than regenerated or migrated wholesale.

The contextual resolver is the compatibility layer for authored legacy glyphs: it uses structure metadata and local coordinates to resolve visual identity and optional floor color. A null variant intentionally suppresses an unrelated legacy sprite. Generic home furniture keeps its legacy interpretation outside relevant structure context. Additional decoration is visual only. New structures should reuse the prop catalogue rather than add independent Phaser drawing branches. A future explicit authoring layer can replace legacy inference when it is justified by new content; do not add new ambiguous glyph aliases.

The renderer's existing static room cache retains the top-down scenery. The first-person asset resolver caches the expanded furniture texture catalogue; actor-created campfires use the shared prop artwork too.

## Restoration audit

| Location | Legacy problem | Treatment |
| --- | --- | --- |
| Hunting/fishing camps | T = door trim; L = lamp | Tent and campfire; supply/fishing props |
| Fishing derby | No tent or fire by design | Fishing gear on free reserved tiles |
| Goblin/Tengu camps | Canopy, town symbols, household lamps | Faction tent art, campfires, supplies; no extra collision |
| McDonald's | C = couch; R = mature garden; M = generic sign | Suppress couch at cashier, toilet, sign/menu boards, register, seating, equipment, floor materials |
| Cane's | V = cave entrance; T = door trim | Sign/menu boards, table/chair art, equipment and flooring |
| Lavender farm | L = lamp | Lavender rows |
| Cheese shop | C = couch | Cheese display shelving |
| Koi pond | Dead koi-placement loop; K = kitchen, L = lamp | Decorative koi projected on existing liquid tiles, shoreline stones |
| Jade shrine | T = door trim; S = canopy | Torii, offering box, sacred rope |
| Ramen stand | R = mature garden | Ramen bowls and lantern |
| Garage | C/K/T = residential furniture | Toolbox, tire, workbench; metal detailing on existing walls |
| Moleman dig site | C/K/D = residential furniture/garden | Crates, tools and excavation pit |
| Villages | L = household lamps | Outdoor lanterns and archetype-dependent props |
| Quest houses | Sparse shell | Small furnishings on existing wood floor |
| All-Nite Diner | Abstract display and furniture glyphs | Tables, chairs, stove, diner sign |
| Firework stand | Generic red displays | Firework merchandise and crates |
| Jackalope lodge | Abstract M/P/F | Tables, antlers, benches and central campfire |
| Roadside monument | Abstract M/N/L/P | Plaques, lanterns and flags |
| Motel pool ruins | Dry O = boat rendering | Concrete pool treatment, ladder and poolside chair |
| Billboard maze | Abstract N signage | Billboard art on existing sign positions |
| Road crew | No distinct equipment | Cones on neighboring clear ground |
| Gridiron yard | L = lamp; N = abstract sign | Lanterns/scoreboard |
| Residential district | P fence runs produce plants | Low decorative fences; window-like R accents in building bounds |
| Town interiors | A/R/S/M/P/K/L/F reused across functions | Counters, tables, display objects, books, potion/crystal racks, maps, civic documents and guild chests selected by interior template |

Some historic stamps have no documented intended meaning; interpretations such as window-like exterior R accents or lodge table details are art-direction choices, not newly inferred gameplay requirements.

## Developer atlas

Run `npm run dev` and visit `/structure-atlas.html` on the Vite server. The page uses real standalone structure placers on open test terrain and renders the same underlying layout with legacy glyph mapping and contextual art. Toggle collision and raw glyphs, choose a seed and biome, and inspect the real sprite recipes at 24px and enlarged. It is a semantic preview, **not** a captured Phaser playthrough: NPCs, weather, biome-specific detailed render effects and other dynamic overlays are omitted.

## Validation and remaining work

Run:

```sh
npm run format
npm run typecheck
npm run lint
npm run test -- src/ui/presentation/__tests__/roomDecoration.test.ts
npm run test
npm run build
```

The regression suite checks actual generated camps, restaurants, lavender/cheese layouts, koi and single-cell sprite dimensions. Manually inspect the world atlas and gameplay at normal scale, during darkness, first-person view and helicopter survey, including interactions at restaurants, village crop plots, shrine locations and vehicle paths.

Remaining follow-up: dedicated transit station and cave-template visual audit, Mosaic Coast/temperature relief special cases, exact old-vs-new Phaser screenshots, and optional explicit semantic decoration authoring for new locations. Do not claim a full visual or performance validation until the game is run.
