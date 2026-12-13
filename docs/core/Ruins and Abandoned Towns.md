# Ruins and abandoned towns

Terrain generation version 4 adds ordinary wilderness ruins, ancient temples, ruined forts,
churches (chapel, church and desecrated variants), wizard towers and abandoned settlements.
Version 3 and earlier generation identities keep their previous behavior.

An abandoned town is a condition of a normal modular town placement, not a new village
generator. It retains the same district footprints, street plan and generated building
identities, but strips active town services, residents, safe tiles and layer entrances.
Exterior wall breaches use a shared-edge deterministic key. Broken gates have real open
collision geometry. Some settlements are empty; others contain one-time bandit encounters.
The current starting-town exclusion and probabilities are tuning choices. Some ruined lots contain ordinary treasure chests, with forts and ancient temples favored.

Each ruin owns explicit local cells and an identifier. Decorations and semantic floor
colors are separate from collision glyphs. Claim a cleared-of-hostiles room through Farm Tools → Territory. Use Construction & defenses → Demolish existing structures to clear generated lots or player structures. Existing construction permissions govern both. Uncleared ruin cells reject construction and tilling; cleared sites remain as persistent tombstones. Other features and shared lot cells are not erased. The new purchasable small homestead and stone road use ordinary placement. A player-built stone road is a walkable paved floor, not a new regional traffic route. Do not treat the ruined-town identity as a live town ID.

The wizard tower is a three-floor structure: an octagonal ground floor, a servants’ floor, and a sanctum with the wizard combat encounter. Interior layers use registered stairs and exact return positions. Defeating the wizard releases surviving servants, awards normal magic-combat loot, and unlocks reclamation once upstairs is empty. Churches preserve special layouts for later cult stories; no cult questline is introduced.

## Preview and verification

The developer structure atlas includes the five standalone structures and a ruined town
sample. Use the same seed and layout when comparing a living and ruined town. New world
generation requires a new version-4 world; old saves are not retroactively converted.

Suggested checks:
- `npm run format`, `npm run typecheck`, `npm run lint`
- `npx vitest run src/world/ruins.test.ts`
- Inspect all church styles in the 32x24 grid, both directions across a wall breach,
  broken gates, the absence of civilian services, and persistence after defeating bandits.
- Verify ruined town geometry and decoration persistence through save/load and multiplayer.
